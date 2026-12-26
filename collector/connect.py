#!/usr/bin/env python3
"""Connect (or reconnect) the hourly collector to Spotify.

Asks for the Spotify Client Secret, opens Spotify so you can approve read access to your recent plays, then
saves that login, encrypted with the Client Secret, in the private earprint-data repository.
Nothing secret is printed or kept on this computer.
"""
import base64, getpass, json, os, pathlib, secrets, subprocess, sys, tempfile
import urllib.error, urllib.parse, urllib.request, webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer

CLIENT_ID = "d947b112b94d49c08fe77b2723057961"
REPO = "https://github.com/pcabeco/earprint-data.git"
REDIRECT = "http://127.0.0.1:8888/callback"


def approve():
    state, answer = secrets.token_urlsafe(16), {}

    class Page(BaseHTTPRequestHandler):
        def do_GET(self):
            url = urllib.parse.urlsplit(self.path)
            q = {k: v[0] for k, v in urllib.parse.parse_qs(url.query).items()}
            ok = url.path == "/callback" and secrets.compare_digest(q.get("state", "").encode(), state.encode())
            if ok:
                answer.update(q)
            self.send_response(200 if ok else 404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(b"Done. You can close this tab and go back to the Terminal." if ok else b"Not found")

        def log_message(self, *args):
            pass

    with HTTPServer(("127.0.0.1", 8888), Page) as server:
        url = "https://accounts.spotify.com/authorize?" + urllib.parse.urlencode({
            "response_type": "code", "client_id": CLIENT_ID, "redirect_uri": REDIRECT,
            "scope": "user-read-recently-played", "state": state})
        print("Opening Spotify in your browser. Approve the access there.\nIf nothing opens, visit:\n" + url)
        webbrowser.open(url)
        while not answer:
            server.handle_request()
    if "code" not in answer:
        sys.exit("Spotify access was not approved. Nothing was changed.")
    return answer["code"]


def exchange(code, secret):
    basic = base64.b64encode(f"{CLIENT_ID}:{secret}".encode()).decode()
    body = urllib.parse.urlencode({"grant_type": "authorization_code", "code": code, "redirect_uri": REDIRECT}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request("https://accounts.spotify.com/api/token", data=body,
                                    headers={"Authorization": "Basic " + basic}), timeout=20) as r:
            return json.load(r)["refresh_token"]
    except urllib.error.HTTPError as e:
        sys.exit(f"Spotify refused the login ({e.code}). Check the Client Secret and try again.")


def save(refresh, secret):
    # Must match collect.py in earprint-data.
    sealed = subprocess.run(["openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-md", "sha256", "-a",
                             "-pass", "env:EARPRINT_KEY"], input=refresh.encode(), stdout=subprocess.PIPE, check=True,
                            env={**os.environ, "EARPRINT_KEY": secret}).stdout
    with tempfile.TemporaryDirectory() as tmp:
        git = lambda *a: subprocess.run(["git", *a], cwd=tmp, check=True)
        git("clone", "-q", "--depth", "1", REPO, "data")
        (pathlib.Path(tmp) / "data" / "token.enc").write_bytes(sealed)
        git("-C", "data", "add", "token.enc")
        git("-C", "data", "commit", "-q", "-m", "Connect Spotify")
        git("-C", "data", "push", "-q")


def main():
    secret = getpass.getpass("Spotify Client Secret (hidden while you paste, then press Enter): ").strip()
    if not secret:
        sys.exit("No Client Secret given. Nothing was changed.")
    save(exchange(approve(), secret), secret)
    print("Connected. The collector uses this login from its next run.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("\nStopped. Nothing was changed.")
    except subprocess.CalledProcessError:
        sys.exit("Could not save to earprint-data. See the message above, then run this again.")
