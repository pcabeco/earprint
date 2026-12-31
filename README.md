# Earprint

A personal dashboard of your Spotify listening, as one web page you can install on your phone.

**Open it: https://pcabeco.github.io/earprint/** (choose *Sample data* to look around without logging in)

## What it shows

- **Now:** your week in numbers, your last plays, and which artists are rising or fading
- **Top:** artists, songs and albums for the last 4 weeks, 6 months, year, all time or any single year
- **Story:** hours, streaks, listening habits and milestones, for all time or any year
- **Settings:** your history file, backups, the collector and your account

Albums rank in two ways. **Total hours** simply adds up the time. **Whole albums** rewards listening to the whole thing: each song counts for at most twice the album's typical (median) song, and an album needs at least 5 songs you have played.

Your history file has no pictures, so Earprint looks up missing covers and artist photos on Spotify, a few at a time, and keeps them on your device.

Without your full history, recent artists and songs use Spotify's own rankings instead.

## Where your data goes

Earprint has no server of its own. Your browser talks directly to Spotify (and, if you use the collector, to your private GitHub repository) and keeps your history, login and settings on your device. This repository contains only code. Fonts load from Google Fonts.

It asks Spotify for read-only access, so it cannot change your account or control playback. The Client ID in the code is public by design; the app uses [PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow) and has no client secret.

## Your full history

Spotify's API only returns the last 50 plays. For everything since you joined:

1. Request **Extended streaming history** at https://www.spotify.com/account/privacy/ and confirm by email. It can take up to 30 days.
2. In Earprint, go to **Settings → Import history file** and pick the zip.

Importing again later fills gaps without counting anything twice. Use **Save backup** now and then, because the history lives only on that device unless you use the collector below.

## Collector (optional)

A scheduled GitHub Actions job in a separate private repository saves new plays through the day, so nothing depends on opening the app. It is scheduled twice an hour because GitHub delays or skips some scheduled runs. Earprint reads them with a read-only GitHub key that stays on your device. The same repository can hold your full history, so you import it once instead of on every device. See [SETUP.md](SETUP.md#optional-the-hourly-collector).

## Keeping it running

New plays arrive by themselves. Only these need you now and then:

| When | What you notice | What to do |
|---|---|---|
| The GitHub key expires (you chose the date when creating it) | The collector box in Earprint says GitHub no longer accepts the key | [Renew the GitHub key](#renew-the-github-key) |
| The collector's Spotify login expires, 180 days after connecting | GitHub emails you about a failed run (if Actions notifications are on), and Earprint says there is nothing new for a week | [Reconnect the collector](#reconnect-the-collector) |
| A device's Spotify login expires, 180 days after logging in there | Earprint shows the login screen | Log in to Spotify again on that device |
| Once or twice a year, if you like | Nothing | [Refresh the full history](#refresh-the-full-history) |

### Renew the GitHub key

1. Open https://github.com/settings/personal-access-tokens and choose the key you made for Earprint.
2. Click **Regenerate token**, pick a new expiry date and copy the new key. Its access stays the same, and the old key stops working.
3. On each device, open Earprint and go to **Settings → Hourly collector**. If an old key is still there, tap **Remove key from this device**. Paste the new key and tap **Connect**.

The collector does not use this key, so it keeps saving plays in the meantime.

### Reconnect the collector

You need a computer with Python 3, Git and a copy of this repository.

1. Copy the **Client secret** from your app at https://developer.spotify.com/dashboard. Do not create a new one.
2. In the folder with this code, run the command below. Paste the Client secret (it stays invisible), press Enter and approve the access in the browser.

   ```bash
   python3 collector/connect.py
   ```

3. In the `earprint-data` repository, open **Actions → Collect plays**. Click **Enable workflow** if it is shown, then **Run workflow**.

Do this within a few days, because Spotify only keeps your last 50 plays. Refreshing the full history fills any gap.

If you ever create a new Client secret, first update `SPOTIFY_CLIENT_SECRET` in `earprint-data` under **Settings → Secrets and variables → Actions**, then follow these steps with the new one.

### Refresh the full history

The collector does not see podcasts or skipped songs, and it counts every song at its full length. Spotify's own file corrects that and fills any gaps.

1. Request **Extended streaming history** again at https://www.spotify.com/account/privacy/ and confirm by email.
2. When the zip arrives, run the command below with the path to it. Every device with the key loads the new history by itself.

   ```bash
   python3 collector/share_history.py ~/Downloads/my_spotify_data.zip
   ```

### If new plays stop appearing

Open **Actions → Collect plays** in `earprint-data`. Gaps of a few hours between runs are normal. A failed run says what is wrong; if the workflow is disabled, reconnect the collector.

**Never share or commit** the Client secret, the GitHub key or Spotify's zip file.

## Use it with your own Spotify account

A personal Spotify developer app only works for its owner and a few people they add, so make your own copy. You need Spotify Premium.

1. Fork this repository and turn on GitHub Pages (**Settings → Pages**, branch `main`, folder `/`).
2. Create an app at https://developer.spotify.com/dashboard with your Pages address as the redirect URI, including the final slash.
3. Put its Client ID in `CLIENT_ID_DEFAULT` near the top of the script in `index.html`. For the collector, also change the repository and Client ID in `index.html` and `collector/connect.py`.

[SETUP.md](SETUP.md) has the detailed steps, including installing it on an iPhone.

## Working on the code

| File | Purpose |
|---|---|
| `index.html` | The whole app: styles, logic and views. No build step, no dependencies |
| `manifest.webmanifest`, `icon-*.png` | What makes it installable |
| `collector/connect.py` | Connects the hourly collector to Spotify |
| `collector/share_history.py` | Puts your full history in the private repository, so every device loads it |
| `tests/` | Tests for history imports, merging, login renewal and the collector |

Run it locally, then open http://127.0.0.1:8000 (sample data works straight away; a real login also needs `http://127.0.0.1:8000/` as a redirect URI):

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Run the tests with Node 20 or newer:

```bash
node --test tests/*.mjs
```

## Known limits

- Spotify no longer gives personal apps popularity scores, audio features or recommendations.
- Spotify logins last 180 days, then you connect again (see [Keeping it running](#keeping-it-running)).

Earprint is a personal project and is not affiliated with Spotify.
