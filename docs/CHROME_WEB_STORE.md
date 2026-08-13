# Publish NoteMind to the Chrome Web Store

Follow these steps so **anyone** can install NoteMind with one click — no developer mode required.

## What you need

| Item | Cost | Notes |
|------|------|-------|
| Google account | Free | Same as Gmail |
| Chrome Web Store developer account | **$5 one-time** | [Register here](https://chrome.google.com/webstore/devconsole) |
| Privacy policy URL | Free | Host `PRIVACY.md` on GitHub Pages or your website |
| Screenshots | Free | At least 1 (1280×800 recommended), max 5 |
| Extension icon | Done | 128×128 PNG included in `public/icon/` |

## Step 1 — Build the store package

```bash
cd C:\Notemind
npm install
npm run build
npm run zip
```

This creates `.output/notemind-<version>-chrome.zip` — upload **this file** to the store.

## Step 2 — Register as a Chrome Web Store developer

1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Pay the one-time $5 registration fee
3. Accept the developer agreement

## Step 3 — Create a new item

1. Click **New item**
2. Upload the zip from Step 1
3. Fill in the listing:

### Store listing (copy/paste)

**Name:** NoteMind — AI Meeting & Lecture Summarizer

**Summary (132 chars max):**
Free local AI notes from meetings & lectures. Record tab or mic, transcribe in browser, summarize with Ollama.

**Description:**
```
NoteMind turns meetings, lectures, and videos into structured notes — completely free and local.

✓ Record tab audio (Google Meet, Zoom, YouTube, etc.)
✓ Record microphone for in-person lectures
✓ Transcribe locally in Chrome — no cloud, no API keys
✓ AI summaries, key points, topics, and action items via Ollama
✓ Copy notes as Markdown

REQUIREMENTS
• Google Chrome
• Ollama (free) — for summaries only; recording works without it
  Download: https://ollama.com/download
• One-time setup: ollama pull llama3.2

PRIVACY
All data stays on your device. Nothing is sent to NoteMind servers.

SETUP HELP
The extension includes a built-in setup wizard for Ollama configuration.
```

**Category:** Productivity

**Language:** English

### Privacy

- **Single purpose:** Meeting and lecture note-taking with local AI
- **Privacy policy URL:** Link to hosted `PRIVACY.md` (e.g. GitHub Pages raw URL or your site)
- **Data usage:** Check "Does not collect user data" if accurate for your deployment (all local)

### Permission justifications (if asked)

| Permission | Justification |
|------------|---------------|
| tabCapture | Capture audio from user-selected browser tab |
| storage | Save session notes locally on user's device |
| sidePanel | Display the NoteMind interface |
| tabs | List tabs in current window for recording context |
| activeTab | Access tab when user clicks extension icon |
| localhost | Connect to Ollama running on user's computer |
| huggingface.co | Download speech-to-text model to browser (one-time) |

## Step 4 — Submit for review

1. Upload screenshots showing: setup wizard, recording UI, summary output
2. Click **Submit for review**
3. Review typically takes **1–3 business days** (sometimes longer for AI-related extensions)

## Step 5 — After approval

Share the store link:
```
https://chrome.google.com/webstore/detail/<your-extension-id>
```

Users install with **Add to Chrome** — no developer mode.

## Updating the extension

1. Bump version in `package.json` and/or `wxt.config.ts`
2. Run `npm run zip`
3. Upload new zip in Developer Dashboard → **Package** → Upload new version
4. Submit updated listing if permissions changed

## Hosting the privacy policy

Easiest options:

1. **GitHub Pages** — push repo, enable Pages on `main`, URL: `https://<user>.github.io/notemind/PRIVACY.html`
2. **GitHub raw markdown** — some reviewers accept `https://github.com/<user>/notemind/blob/main/PRIVACY.md`
3. **Notion / Google Doc** — public link

Convert `PRIVACY.md` to HTML or host as rendered markdown.

## What users still need after installing from the store

The store handles extension install. Each user still needs:

1. **Ollama** installed ([ollama.com](https://ollama.com))
2. **`ollama pull llama3.2`** (one-time)
3. **CORS setup** — guided by the in-app Setup wizard

Recording and transcription work without Ollama; summaries require the one-time Ollama setup.
