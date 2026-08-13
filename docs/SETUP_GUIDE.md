# NoteMind — New User Setup Guide

**Free AI meeting & lecture notes · No cloud · No API keys**

---

## What is NoteMind?

NoteMind is a Chrome extension that:

- Records **tab audio** (YouTube, Google Meet, Zoom web, etc.) or your **microphone**
- **Transcribes** speech locally in your browser (Whisper AI)
- **Summarizes** with action items using Ollama on your computer

All data stays on your device. Nothing is sent to NoteMind servers.

---

## What you need

| Requirement | Required for |
|-------------|--------------|
| Google Chrome | Extension |
| ~4 GB free RAM | Smooth transcription & summaries |
| Internet (first time only) | Download AI models |
| Ollama (free) | Summaries only — optional for recording |

**Cost: $0** — no subscriptions, no API keys.

---

## Part 1 — Install NoteMind

### Option A: Chrome Web Store (easiest)

1. Open the NoteMind page on the Chrome Web Store
2. Click **Add to Chrome**
3. Click the NoteMind icon in your toolbar to open the side panel

### Option B: Manual install (from GitHub)

1. Download or clone the NoteMind project
2. Open PowerShell / Terminal in the project folder
3. Run:
   ```
   npm install
   npm run build
   ```
4. Open Chrome → go to `chrome://extensions`
5. Turn on **Developer mode** (top right)
6. Click **Load unpacked**
7. Select the folder: `.output\chrome-mv3`
8. Click the NoteMind icon to open the side panel

---

## Part 2 — One-time Ollama setup (for summaries)

Recording and transcription work **without** Ollama.  
Summaries and action items need this one-time setup (~5 minutes).

### Step 1: Install Ollama

1. Go to **https://ollama.com/download**
2. Download and install for your system (Windows, Mac, or Linux)
3. Open Ollama — it should appear in your system tray (Windows) or menu bar (Mac)

### Step 2: Download the AI model

Open **Terminal** (Mac/Linux) or **PowerShell** (Windows) and run:

```
ollama pull llama3.2
```

This is a one-time download (~2 GB). Wait until it finishes.

### Step 3: Allow Chrome to connect (CORS)

Chrome needs permission to talk to Ollama on your computer.

#### Windows

1. Open **PowerShell**
2. Paste and run:
   ```
   [Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', 'chrome-extension://*', 'User')
   ```
3. **Quit Ollama completely** from the system tray (right-click → Quit)
4. Open Ollama again from the Start menu

**Alternative:** If you have the project folder, run:
```
.\scripts\setup-ollama.ps1
```

#### macOS

1. Open **Terminal**
2. Run:
   ```
   echo 'export OLLAMA_ORIGINS="chrome-extension://*"' >> ~/.zshrc
   source ~/.zshrc
   ```
3. Quit Ollama from the menu bar and reopen it

#### Linux

1. Open **Terminal**
2. Run:
   ```
   echo 'export OLLAMA_ORIGINS="chrome-extension://*"' >> ~/.bashrc
   source ~/.bashrc
   ```
3. Restart Ollama:
   ```
   sudo systemctl restart ollama
   ```
   Or quit and reopen the Ollama app.

### Step 4: Verify setup

1. Open the NoteMind side panel
2. Click **?** (setup guide) or complete the first-run wizard
3. Click **Test** — you should see:
   - Ollama running ✓
   - AI model installed ✓
   - Chrome connection OK ✓

Status bar should say: **Ready to record & summarize**

---

## Part 3 — How to use NoteMind

### Record a meeting or lecture

1. Open the NoteMind side panel
2. Choose a **session type**:
   - **Meeting** — decisions, owners, follow-ups
   - **Lecture** — concepts, definitions, study notes
   - **Interview** — Q&A highlights
   - **General** — balanced notes
3. Click **Record Tab** or **Record Mic**

#### Record Tab (YouTube, Meet, Zoom web)

1. Click **Record Tab**
2. Chrome shows a **Share** dialog
3. Select **Chrome Tab**
4. Pick your video or meeting tab
5. Enable **Share tab audio** (important!)
6. Click **Share**

#### Record Mic (in-person)

1. Click **Record Mic**
2. Allow microphone access when Chrome asks

### Stop and get notes

1. Click **Stop & Process**
2. First run: Whisper model downloads (~75 MB, one-time)
3. NoteMind transcribes locally, then summarizes with Ollama
4. Review:
   - Executive summary
   - Topics & key points
   - Decisions
   - Action items (checkboxes)

### Copy or export notes

- **Copy** — summary text to clipboard
- **Markdown** — full notes including transcript
- **Regenerate** — re-run summary if the first result was weak

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Summaries fail with **403 CORS** | Complete Part 2 Step 3, then restart Ollama |
| **Ollama offline** | Start Ollama from Start menu / menu bar |
| **Model not found** | Run `ollama pull llama3.2` |
| **No tab audio** in recording | Enable "Share tab audio" in Chrome's share dialog |
| **Empty transcript** | Record longer; ensure audio is audible |
| **Slow first transcription** | Normal — Whisper model is downloading once |
| Recording works, no summary | Ollama setup incomplete — click **?** for guide |

---

## Privacy

- Recordings, transcripts, and summaries are stored **only in Chrome on your device**
- No data is sent to NoteMind or any cloud AI service
- Transcription runs in your browser; summarization runs on localhost via Ollama
- See `PRIVACY.md` in the project for full details

---

## Quick reference

| Setting | Default |
|---------|---------|
| Ollama URL | `http://127.0.0.1:11434` |
| Summary model | `llama3.2` |
| Transcription model | `Xenova/whisper-base.en` |

---

## Need help?

- Click **?** in the NoteMind side panel for the in-app setup wizard
- Check **Settings** (⚙) for Ollama connection test
- Open an issue on the project GitHub repository

---

*NoteMind — MIT License · Version 1.0.0*
