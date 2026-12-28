#!/usr/bin/env python3
"""Put your full Spotify history in the private earprint-data repository, so every device can load it.

Usage: python3 collector/share_history.py ~/Downloads/my_spotify_data.zip

Only what Earprint shows is sent: time, length, song, artist, album, Spotify link, and whether it was skipped
or a podcast. IP addresses, countries and devices are left out. A newer file replaces the older one.
"""
import datetime, gzip, json, pathlib, re, subprocess, sys, tempfile, zipfile

REPO = "https://github.com/pcabeco/earprint-data.git"


def convert(r):
    # Must match parseHist in index.html.
    song, episode = r.get("master_metadata_track_name"), r.get("episode_name")
    if not (song or episode) or not r.get("ts"):
        return None
    when = datetime.datetime.fromisoformat(r["ts"].replace("Z", "+00:00"))
    p = {"t": int(when.timestamp() * 1000), "ms": r.get("ms_played") or 0, "tr": song or episode,
         "ar": (r.get("master_metadata_album_artist_name") if song else r.get("episode_show_name")) or "",
         "al": (r.get("master_metadata_album_album_name") if song else "") or "",
         "u": r.get("spotify_track_uri") or r.get("spotify_episode_uri") or "", "s": "x"}
    if not song:
        p["p"] = 1
    if r.get("skipped"):
        p["k"] = 1
    return p


def read(path):
    with zipfile.ZipFile(path) as z:
        names = [n for n in z.namelist() if re.search(r"Streaming_?History.*\.json$", n, re.I)]
        rows = [r for n in names for r in json.loads(z.read(n))]
    if not rows or "ts" not in rows[0]:
        sys.exit("That is not Spotify's Extended streaming history file. Nothing was sent.")
    return sorted(filter(None, map(convert, rows)), key=lambda p: p["t"])


def pack(plays):
    data = json.dumps({"app": "earprint", "v": 1, "plays": plays}, ensure_ascii=False, separators=(",", ":"))
    return gzip.compress(data.encode(), 9, mtime=0)


def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 collector/share_history.py path/to/my_spotify_data.zip")
    plays = read(sys.argv[1])
    with tempfile.TemporaryDirectory() as tmp:
        git = lambda *a: subprocess.run(["git", *a], cwd=tmp, check=True)
        git("clone", "-q", "--depth", "1", REPO, "data")
        (pathlib.Path(tmp) / "data" / "plays" / "history.json.gz").write_bytes(pack(plays))
        git("-C", "data", "add", "plays/history.json.gz")
        if subprocess.run(["git", "-C", "data", "diff", "--cached", "--quiet"], cwd=tmp).returncode == 0:
            sys.exit("This history is already there.")
        git("-C", "data", "commit", "-q", "-m", "Add full Spotify history")
        git("-C", "data", "push", "-q")
    print(f"Done. {len(plays):,} entries saved. Every connected device loads them the next time it opens Earprint.")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError:
        sys.exit("Could not save to earprint-data. See the message above, then run this again.")
