# NotDiscord

Self-hosted, Discord-style chat for a private group of friends. Full-Rust stack:

- **Desktop client**: [Dioxus](https://dioxuslabs.com) desktop app (Windows), with voice, video, and screen share via the [LiveKit](https://livekit.io) Rust SDK
- **Web app**: the same app compiled to WebAssembly with Dioxus, served by the server at `/app`. It works in any browser and installs to a phone's home screen with push notifications
- **Server**: [axum](https://github.com/tokio-rs/axum) with plain WebSockets for real-time events, SQLite via sqlx
- **Shared**: one crate of protocol types (REST DTOs + WebSocket events) used by every side, so clients and server can never disagree about the wire format
- **Voice/video**: self-hosted LiveKit SFU. The desktop client does its own audio processing: RNNoise noise suppression, WebRTC echo cancellation, push-to-talk, and voice-activity gating
- **Music bot**: a small sidecar that joins a voice channel and plays links through yt-dlp and ffmpeg

## What it does

Text channels (public or private) with categories, DMs (with real privacy:
scoped broadcasts), replies, mentions with autocomplete, pins, full-text
search, reactions, custom emoji, stickers and tags, GIF search, drafts that
stay where you left them, file/image/video uploads with progress, retention
and a storage cap, profiles, avatars and presence (including do not
disturb), roles, kick and ban, voice channels, DM calls that ring, screen
share with sound, webcam video, a music bot for voice channels, and
`@NotBot`, a resident bot that answers questions, draws with `/image`, and
keeps `/remindme` reminders. The desktop app adds in-app updates with a
changelog screen and a system tray. Built rapidly by a crew that wanted
their own Discord: [changelog.json](changelog.json) is the release-by-release
story, and what the app shows under What's new.

## Get the app

**Windows:** download `NotDiscord.exe` from your server's `/download` page
(the crew's is [notdiscord.switchbhost.com/download](https://notdiscord.switchbhost.com/download)).
It's a single exe. Run it and it offers to install itself: a copy in
`%LOCALAPPDATA%\Programs\NotDiscord`, a Start Menu shortcut, and an entry in
Apps & features, which is also how you uninstall it. Say *Not now* and it
runs standalone from wherever you saved it; `NotDiscord.exe --portable` never
asks. Updates arrive in-app either way. Login and settings live in
`%APPDATA%\NotDiscord` and survive both installing and uninstalling.

**Everywhere else (phones, Macs, Linux):** open `/app` on your server in a
browser. It's the whole app: chat, voice and video calls, uploads, and a
desktop layout on a wide window. On a phone, add it to the home screen for
push notifications. One thing is still Windows-only: **Server settings**
(channels, roles, the invite code, the bot's keys) live in the desktop app.

### Code signing policy

Free code signing provided by [SignPath.io](https://signpath.io), certificate
by [SignPath Foundation](https://signpath.org).

Signed Windows releases will be built by GitHub Actions
(`.github/workflows/client.yml`) from a tagged commit of this repository and
submitted to SignPath, which verifies that the binary came from that build
before signing it. Every release is approved by hand.

**Team**

| Role | Who |
|---|---|
| Author, Reviewer, Approver | [switchbizzle](https://github.com/switchbizzle) (switchb) |

Signed releases begin once the SignPath application is approved; builds
before that are unsigned, so Windows SmartScreen shows "Windows protected
your PC" on first run (More info → Run anyway), and Defender's heuristics
can occasionally quarantine the exe. If that happens, report it as a false
positive at <https://www.microsoft.com/en-us/wdsi/filesubmission>.

### Privacy policy

This program will not transfer any information to other networked systems
unless specifically requested by the user or the person installing or
operating it.

In practice: the desktop client talks to the NotDiscord server you sign in
to and to the voice server that server hands it. The update check asks your
own server, and there is no telemetry. The exceptions are content people put
in chat: a picture, video or GIF posted as a link loads from the site that
hosts it, GIF search results load from GIPHY, a YouTube or SoundCloud player
loads from that site when you press play, and links you click open in your
browser. Uninstall from Windows' Apps & features, or run
`NotDiscord.exe --uninstall`; your settings in `%APPDATA%\NotDiscord` are
left for you to delete.

## Run your own server

See **[deploy/README.md](deploy/README.md)**: a Docker Compose stack (the
server with the web app built in, the music bot, LiveKit, and Caddy with
automatic HTTPS). The first build compiles everything from source and takes
a while; after that, setting the server up takes a few minutes in the
browser.

## Repository layout

```text
crates/
|-- shared/      # Wire types: entities, REST bodies, ClientEvent/ServerEvent enums
|-- server/      # axum REST + WebSocket server, SQLite storage, auth, NotBot
|-- client/      # Dioxus desktop client (voice.rs, share.rs, camera.rs for A/V)
|-- webclient/   # Dioxus web app (wasm) + pwa/ (service worker, manifest, call glue)
`-- music-bot/   # Music sidecar: LiveKit audio publisher driving yt-dlp + ffmpeg
deploy/          # Self-hosting kit: docker-compose, Caddy, LiveKit config
Dockerfile       # Server image, with the web app built in
Dockerfile.music # Music sidecar image
changelog.json   # Release notes, shown in the app under What's new
scripts/         # Icon and logo generation
```

## Development

Prerequisites: Rust (stable, via [rustup](https://rustup.rs)). On Windows you
also need MSVC Build Tools and the WebView2 runtime (preinstalled on
Windows 11). The repo's `.cargo/config.toml` sets `+crt-static`, because
LiveKit's prebuilt libwebrtc links the static CRT.

```bash
cargo run -p server            # defaults to 127.0.0.1:3000, ./notdiscord.db
cargo build --release -p client && target/release/client.exe
```

The web app is built with the Dioxus CLI (`cargo install dioxus-cli
--version 0.7.10 --locked`, plus `rustup target add wasm32-unknown-unknown`):

```bash
cd crates/webclient && dx build --platform web --release
```

The server serves it at `/app` from `NOTDISCORD_WEBAPP_DIR`: the contents of
`target/dx/webclient/release/web/public/` plus the files in
`crates/webclient/pwa/` (the [Dockerfile](Dockerfile) does exactly this).

On a fresh server, the first client to connect offers to set it up: name the
server, create the first account (the admin), and choose an invite code.
Open a second client to see real-time delivery.

### Server configuration

| Env var | Default | Purpose |
|---|---|---|
| `NOTDISCORD_ADDR` | `127.0.0.1:3000` | Listen address |
| `NOTDISCORD_DB` | `notdiscord.db` | SQLite database path |
| `NOTDISCORD_UPLOADS` | `uploads` | Upload storage directory |
| `NOTDISCORD_WEBAPP_DIR` | `./webapp` | Built web app, served at `/app` |
| `NOTDISCORD_CLIENT_DIR` | `client` | Desktop client served at `/download` and for updates: `NotDiscord.exe`, `version.txt`, `changelog.json` (optional) |
| `NOTDISCORD_INVITE` | *(unset)* | Invite code seed for the first boot; after that admins manage it in Server settings |
| `NOTDISCORD_PUBLIC_URL` | *(unset)* | Public base URL of this instance; required for the bot to post generated images |
| `NOTDISCORD_SMTP_ADDR` / `NOTDISCORD_MAIL_FROM` | *(unset)* | SMTP relay (`host:port`) and sender address for email verification and password resets (optional) |
| `NOTDISCORD_OPENROUTER_KEY` | *(unset)* | OpenRouter API key that lets @NotBot answer questions and draw (optional; release announcements work without it) |
| `NOTDISCORD_GIPHY_KEY` | *(unset)* | GIPHY API key for GIF search (optional) |
| `NOTDISCORD_SOUNDCLOUD_COOKIE` | *(unset)* | A logged-in SoundCloud `cookies.txt`, for the original-quality stream where it's offered (optional) |
| `NOTDISCORD_SPOTIFY_ID` / `NOTDISCORD_SPOTIFY_SECRET` | *(unset)* | Spotify app credentials, so Spotify links resolve to the right song (optional) |
| `NOTDISCORD_BOT_MODEL` | `google/gemini-2.5-flash-lite` | OpenRouter model id NotBot thinks with |
| `NOTDISCORD_BOT_IMAGE_MODEL` | `google/gemini-2.5-flash-image` | OpenRouter model id `/image` draws with |
| `NOTDISCORD_MUSIC_URL` | `http://127.0.0.1:3001` | The music sidecar's address (see `Dockerfile.music`). With nothing listening there, music commands politely fail |
| `LIVEKIT_URL` | *(unset)* | LiveKit websocket URL, e.g. `wss://livekit.example.com` |
| `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | *(unset)* | LiveKit credentials (voice/video off without them) |
| `NOTDISCORD_LIVEKIT_API_URL` | derived from `LIVEKIT_URL` | LiveKit's HTTP API, used to reconcile the voice roster. Set this when the public URL only proxies `/rtc` (e.g. `http://127.0.0.1:7880`) |
| `NOTDISCORD_LIVEKIT_ROOM_PREFIX` | *(empty)* | Prefix for room names, needed only when two NotDiscord servers share one LiveKit, so their calls stay apart |

The keys, the SoundCloud cookie and both bot models can also be set by an
admin in Server settings → Bot. A value set there wins over the environment,
and changing it needs no restart.
