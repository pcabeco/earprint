# Earprint: setup

Earprint is your personal Spotify stats app. It's a single web page that runs on your phone and talks directly to Spotify. No server, no Claude, no third party.

You need: a Spotify Premium account (Spotify requires the developer app's owner to have Premium) and your GitHub account. Total time: about 15 minutes.

---

## 1. Put the app online with GitHub Pages

1. Go to https://github.com/new
   - Repository name: `earprint`
   - Visibility: **Public** (free GitHub Pages needs a public repo; only the app's code goes there, never your listening data)
   - Click **Create repository**.
2. On the new repo page, click **uploading an existing file**, drag in these 6 files, then press **Commit changes**:
   `index.html`, `manifest.webmanifest`, `icon-180.png`, `icon-192.png`, `icon-512.png`, `SETUP.md`
3. Go to **Settings → Pages**. Under *Build and deployment*, set Source to **Deploy from a branch**, Branch **main**, folder **/ (root)**, then **Save**.
4. After a minute or two, the page shows your address:
   `https://YOUR-GITHUB-USERNAME.github.io/earprint/`

## 2. Create your Spotify developer app

1. Go to https://developer.spotify.com/dashboard and log in with your Spotify account.
2. Click **Create app**:
   - App name: `Earprint` (anything works)
   - App description: `Personal listening stats`
   - Redirect URIs: add **exactly** your address from step 1, with the slash at the end:
     `https://YOUR-GITHUB-USERNAME.github.io/earprint/`
     (Optional, for testing on your Mac: also add `http://127.0.0.1:8000/`)
   - Tick **Web API**, accept the terms, and **Save**.
3. Open the app's **Settings** and copy the **Client ID** (32 letters and numbers). You don't need the Client Secret.
4. If Spotify later says it refused access, go to **User Management** in the same app and add your own name and Spotify email.

## 3. Install it on your iPhone

1. Open your `https://…github.io/earprint/` address in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. Open **Earprint** from your home screen, paste the Client ID, then tap **Connect Spotify** and approve.

Log in from the home-screen icon, not from the Safari tab: on iPhone, the installed app keeps its own separate storage.

*Tip:* to skip pasting the Client ID, open `index.html` on GitHub (pencil icon to edit). Put your ID between the quotes in `const CLIENT_ID_DEFAULT = '';` and commit.

From then on, the app refreshes every time you open it, or when you pull down at the top or tap the refresh arrow.

## 4. Get your full listening history (everything since you joined)

Spotify's live connection only shares your last 50 plays. For your complete history:

1. Go to https://www.spotify.com/account/privacy/
2. Tick **Extended streaming history**, press **Request data**, and confirm via the email Spotify sends you.
3. Spotify says the download can take up to 30 days. When the email arrives, download the zip on your phone (it lands in the Files app).
4. In Earprint, scroll to **Your whole story** → **Import history file** → pick the zip.

Earprint also saves every play it sees from Spotify's last-50 list each time you open it, so your record keeps growing after the export. Open it at least once a day to avoid gaps. You can also request a fresh export from Spotify now and then and import it; that fills any gaps, and duplicates are skipped.

## 5. Keep a backup

Your history lives on the phone where you imported it. In **Your whole story**:
- **Save backup** creates an `earprint-backup-….json` file. Import it into Earprint on any device to restore everything.
- **Export spreadsheet (CSV)** gives you every play in a file Excel, Numbers or Google Sheets can open.

## Updating the app later

Replace `index.html` in the GitHub repo with a new version (**Add file → Upload files**, same name). Your phone picks it up the next time the app opens, and your saved history and login stay as they were.

## What Spotify no longer provides

Since Spotify's 2024–2026 API changes, personal apps can't get popularity scores, follower counts, audio features (energy, danceability…) or recommendations. Earprint works with what is still available.
