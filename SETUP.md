# Earprint: setup

Earprint is your personal Spotify stats app. It's a single web page that runs on your phone and talks directly to Spotify. No server, no Claude, no third party.

You need: a Spotify Premium account (Spotify requires the developer app's owner to have Premium) and your GitHub account. Total time: about 15 minutes.

---

## 1. Put the app online with GitHub Pages

The code lives in the public repository https://github.com/pcabeco/earprint (only the app's code is there, never your listening data).

1. Go to https://github.com/pcabeco/earprint/settings/pages
2. Under *Build and deployment*, set Source to **Deploy from a branch**, Branch **main**, folder **/ (root)**, then **Save**.
3. After a minute or two, the app is live at:
   **https://pcabeco.github.io/earprint/**

## 2. Create your Spotify developer app

1. Go to https://developer.spotify.com/dashboard and log in with your Spotify account.
2. Click **Create app**:
   - App name: `Earprint` (anything works)
   - App description: `Personal listening stats`
   - Redirect URIs: add **exactly** your address from step 1, with the slash at the end:
     `https://pcabeco.github.io/earprint/`
     (Optional, for testing on your Mac: also add `http://127.0.0.1:8000/`)
   - Tick **Web API**, accept the terms, and **Save**.
3. Open the app's **Settings** and copy the **Client ID** (32 letters and numbers). You don't need the Client Secret.
4. If Spotify later says it refused access, go to **User Management** in the same app and add your own name and Spotify email.

## 3. Install it on your iPhone

1. Open your https://pcabeco.github.io/earprint/ address in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. Open **Earprint** from your home screen, tap **Connect Spotify** and approve. The Client ID is already built in.

Log in from the home-screen icon, not from the Safari tab: on iPhone, the installed app keeps its own separate storage.

From then on, the app refreshes every time you open it, or when you pull down at the top or tap the refresh arrow.

## 4. Get your full listening history (everything since you joined)

Spotify's live connection only shares your last 50 plays. For your complete history:

1. Go to https://www.spotify.com/account/privacy/
2. Tick **Extended streaming history**, press **Request data**, and confirm via the email Spotify sends you.
3. Spotify says the download can take up to 30 days. When the email arrives, download the zip on your phone (it lands in the Files app).
4. In Earprint, scroll to **Your whole story** → **Import history file** → pick the zip.

Earprint also saves the plays it sees in Spotify's last-50 list whenever you open it. You don't have to open it regularly: a long break only leaves a gap in **Your whole story**. Request a fresh file from Spotify once or twice a year and import it; it fills the gaps, and duplicates are skipped.

## Optional: the hourly collector

A job in the private repository https://github.com/pcabeco/earprint-data saves your new plays, even with your phone and Mac off. It is scheduled twice an hour because GitHub skips many scheduled runs.

1. **Spotify:** in your app at https://developer.spotify.com/dashboard, add the redirect URI `http://127.0.0.1:8888/callback`. Copy the **Client secret** from the same page.
2. **GitHub:** open https://github.com/pcabeco/earprint-data/settings/secrets/actions/new. Name: `SPOTIFY_CLIENT_SECRET`. Secret: the Client secret. Press **Add secret**.
3. **Mac:** in the `spotify-stats` folder, run `python3 collector/connect.py`, paste the Client secret and approve the access in your browser.
4. **Try it:** on https://github.com/pcabeco/earprint-data/actions, choose **Collect plays → Run workflow**.
5. **Phone:** create a key at https://github.com/settings/personal-access-tokens/new. Repository access: **Only select repositories → earprint-data**. Permissions: **Contents: Read-only**. Paste it in Earprint under **Your whole story → Hourly collector**.
6. **Full history on every device:** when Spotify sends your history file, run `python3 collector/share_history.py ~/Downloads/my_spotify_data.zip`. Every device with the key then loads it by itself. IP addresses, countries and device names are left out. Run it again whenever you get a newer file.

Spotify logins last 180 days. When yours expires, the job pauses itself; see [Keeping it running](README.md#keeping-it-running) for how to reconnect.

## 5. Keep a backup

Your history lives on the phone where you imported it. In **Your whole story**:
- **Save backup** creates an `earprint-backup-….json` file. Import it into Earprint on any device to restore everything.
- **Export spreadsheet (CSV)** gives you every play in a file Excel, Numbers or Google Sheets can open.

## Updating the app later

Edit the files in the `spotify-stats` folder on your Desktop and push them to GitHub (or upload the changed file on github.com with **Add file → Upload files**). Your phone picks it up the next time the app opens, and your saved history and login stay as they were.

## What Spotify no longer provides

Since Spotify's 2024–2026 API changes, personal apps can't get popularity scores, follower counts, audio features (energy, danceability…) or recommendations. Earprint works with what is still available.
