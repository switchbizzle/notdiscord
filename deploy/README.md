# Self-hosting NotDiscord

Run your own NotDiscord server with Docker. You need:

- A Linux box reachable from the internet (a small VPS, or a machine at home
  with the ports forwarded), with about **10 GB of free disk** for the first
  build
- Docker with the compose plugin
- A domain with **two DNS A records** pointing at the box, e.g.
  `chat.example.com` (the server) and `livekit.example.com` (voice/video)
- Ports **80** and **443** free for Caddy, plus TCP **7881** and UDP
  **50000-50100** open for voice and video (see [below](#voicevideo-ports))

## Quickstart

```bash
git clone https://github.com/switchbizzle/notdiscord.git
cd notdiscord/deploy
cp .env.example .env
nano .env          # two domains, two random strings for LiveKit
docker compose up -d --build
```

The first build takes a while (it compiles the server, the web app and the
music bot from source), and Caddy fetches TLS certificates the first time
your domains are hit, so give it a minute after that.

Then open `https://chat.example.com/app` in a browser. Nobody has an account
yet, so it offers to **set the server up**: name it, create your account
(which is the admin), and choose the invite code everyone else will need.
That's the whole setup. There is no config file to edit afterwards.

Everything else is configured in the app under **Server settings**: channels
and categories, roles and members, the invite code, the upload size limit,
how long uploads are kept, the storage cap, and the bot (its personality,
model and keys). **Server settings are in the Windows desktop app**; the
web app doesn't have them yet, so the admin needs Windows for those.

## What's included

- **The server**: chat, voice, video, files, the works
- **The web app** at `/app`, built into the image. It's the full app in any
  browser (Mac and Linux users included), and it installs to a phone's home
  screen with push notifications, so nobody needs an app store
- **The music bot**, which joins a voice channel and plays links on request:
  SoundCloud, YouTube and most other sites yt-dlp understands, plus Spotify
  links, which are matched to the same song elsewhere
- **LiveKit** for voice and video, and **Caddy** for automatic HTTPS

## The bot's keys

All optional, all set in the desktop app under **Server settings → Bot**, with
no file editing and no restart:

| Key | What it turns on |
| --- | --- |
| OpenRouter | `@NotBot` answering questions, describing images, drawing |
| GIPHY | the GIF button |
| SoundCloud | a `cookies.txt`, for the original-quality stream where it's offered |
| Spotify | the client ID and secret, so Spotify links resolve to the right song |

Each feature simply stays quiet until its key is there. They're stored on
your server and never shown again once saved.

## Email (optional)

With mail set up, people can attach an email address and reset a forgotten
password from the login screen. Point `NOTDISCORD_SMTP_ADDR` and
`NOTDISCORD_MAIL_FROM` in `.env` at any SMTP server you can relay through
(a local postfix on `127.0.0.1:25` is the usual answer on a VPS).

Without it, accounts work fine but **a forgotten password can't be reset**:
there's no admin reset yet. If you skip mail, keep your own password
somewhere safe.

## The desktop client

The desktop client is a single `NotDiscord.exe` for Windows. Download it from
[notdiscord.switchbhost.com/download](https://notdiscord.switchbhost.com/download)
(any NotDiscord server's `/download` works), or build it yourself on Windows
with `cargo build --release -p client`. The result is
`target/release/client.exe`; rename it to `NotDiscord.exe`.

When the client asks for a server, give it `https://chat.example.com` (your
`DOMAIN`). One client can be on several servers at once, so people can be
on yours and their friends' servers together.

### Serving client auto-updates (optional)

If you drop these three files into `deploy/client/`, your server will offer
downloads and auto-updates to its members:

- `NotDiscord.exe`: the client build
- `version.txt`: its version, e.g. `0.99.11`
- `changelog.json`: copied from the repo root

Without them the server runs fine; the web app works either way, and clients
just won't see update banners from your instance.

## Voice/video ports

LiveKit needs UDP `50000-50100` and TCP `7881` open in your firewall/cloud
security group, in addition to `80`/`443` for the web tier. If a
participant's NAT is hostile they'll fall back to TCP 7881 automatically.

## Backups

All state lives in `deploy/data/`: the SQLite database and the uploads.
Stop the server before copying it (`docker compose stop notdiscord`, then
`docker compose start notdiscord` afterwards), or the copy of the database
can be caught mid-write. Back up that folder and you've backed up the server.

## Updating

```bash
cd notdiscord && git pull
cd deploy && docker compose up -d --build
```

Database migrations run automatically on boot.

## When something's wrong

- **Voice connects but nobody hears anyone:** almost always UDP
  `50000-50100` being blocked, by the box's firewall or your provider's.
- **The browser says the certificate is wrong:** the DNS records aren't
  pointing at the box yet, or haven't spread. Caddy keeps retrying, and it
  sorts itself out once they do.
- **Logs:** `docker compose logs -f notdiscord` (or `music`, `livekit`,
  `caddy`).
