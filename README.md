# NoteMind — AI Meeting & Lecture Summarizer

Free Chrome extension: record meetings or lectures, transcribe locally, summarize with Ollama.

**Cost: $0** — no API keys, no cloud.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Install (for everyone)

### From Chrome Web Store (recommended)

Once published, users install with **Add to Chrome** — no developer mode.

See **[docs/CHROME_WEB_STORE.md](docs/CHROME_WEB_STORE.md)** for publishing steps.

### Manual install (testing)

```bash
npm install
npm run build
```

Load `.output/chrome-mv3` in `chrome://extensions` → Developer mode → Load unpacked.

## User setup (one time)

After installing the extension:

1. Open NoteMind → follow the **Setup wizard** (or click **?**)
2. Install [Ollama](https://ollama.com/download)
3. Run `ollama pull llama3.2`
4. Enable Chrome connection (CORS):
   - **Windows:** `.\scripts\setup-ollama.ps1`
   - **Mac/Linux:** `./scripts/setup-ollama.sh`

Recording & transcription work without Ollama. Summaries need steps 2–4.

**New user?** See **[docs/SETUP_GUIDE.pdf](docs/SETUP_GUIDE.pdf)** (printable setup guide).

## Features

- Record **tab audio** (Meet, Zoom, YouTube) or **microphone**
- **Local transcription** via Whisper in Chrome
- AI summaries, topics, key points, decisions, action items via Ollama
- Copy notes as Markdown
- Session history stored locally

## Build store package

```bash
npm run zip
```

Upload `.output/notemind-*-chrome.zip` to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).

## Privacy

See [PRIVACY.md](PRIVACY.md) — required for Chrome Web Store listing.

## Tech stack

- WXT + React + TypeScript (Manifest V3)
- Transformers.js + Whisper (browser transcription)
- Ollama + Llama 3.2 (local summaries)

## License

MIT
