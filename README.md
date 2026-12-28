# Earprint

A personal dashboard of your Spotify listening, as one web page you can install on your phone.

**Open it: https://pcabeco.github.io/earprint/** (choose *Sample data* to look around without logging in)

## What it shows

- **Top artists and songs** for the last 4 weeks, 6 months and 12 months
- **How your taste is moving:** new obsessions, constants and artists you are drifting away from
- **Lately:** your last 50 plays, when you listened and what was on repeat
- **Your whole story:** hours, streaks, top artists and songs for any year, from Spotify's own history file
- **Liked songs:** how the library grew and which decades it comes from

## Where your data goes

Earprint has no server of its own. Your browser talks directly to Spotify (and, if you use the collector, to your private GitHub repository) and keeps your history, login and settings on your device. This repository contains only code. Fonts load from Google Fonts.

It asks Spotify for read-only access, so it cannot change your account or control playback. The Client ID in the code is public by design; the app uses [PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow) and has no client secret.

## Your full history

Spotify's API only returns the last 50 plays. For everything since you joined:

1. Request **Extended streaming history** at https://www.spotify.com/account/privacy/ and confirm by email. It can take up to 30 days.
2. In Earprint, go to **Your whole story → Import history file** and pick the zip.

Importing again later fills gaps without counting anything twice. Use **Save backup** now and then, because the history lives only on that device.

## Hourly collector (optional)

A scheduled GitHub Actions job in a separate private repository saves new plays every hour, so nothing depends on opening the app. Earprint reads them with a read-only GitHub key that stays on your device. The same repository can hold your full history, so you import it once instead of on every device. See [SETUP.md](SETUP.md#optional-the-hourly-collector).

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

- Spotify no longer gives personal apps popularity scores, audio features or recommendations. Genres appear only if Spotify sends them.
- The Spotify login lasts 180 days, then you connect again.

Earprint is a personal project and is not affiliated with Spotify.
