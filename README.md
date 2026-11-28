# ShopTalk

**Speak your bills. Track your udhaar.**

A voice-first billing and credit (udhaar) web app for small shops in southern India.

## Quick Start (Docker)

Prerequisites: [Docker](https://docs.docker.com/get-docker/) with Docker Compose (`docker compose`).

No `.env` file or API keys are required. Start the app with a single command:

```bash
docker compose up
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

To rebuild after code changes:

```bash
docker compose up --build
```

## Features

- **Wispr Flow + Web Speech Backup**: Always-focused voice/dictation input box on **Home** and **Bill** screens (submits on `Enter` or 1.5s pause), plus a browser Web Speech API mic button (auto-stops after 5s silence) and localized `speechSynthesis` replies.
- **Multilingual & Mixed Speech**: Supports Tamil, Telugu, Kannada, Malayalam, Hindi, and English with number words (`rendu`, `irandu`, `do`, etc.), item aliases (`arisi`, `chawal`, `biyyam`, `akki` → Rice), fuzzy matching, and remembered owner-confirmed aliases.
- **Deterministic Money Math**: All prices, line totals, grand totals, stock updates, and udhaar balances are computed strictly by plain JavaScript and persisted to `localStorage`.
- **Role Toggle (No Login)**: **Owner** (setup, billing, udhaar, ledger, reminders, undo, Ask Your Shop) and **Counter Staff** (billing and payments only; owner actions reply `"Please ask the owner"`).
- **Offline Demo Mode**: Plays a 9-step scripted demo (bill, correction, udhaar, 3 Ask Your Shop questions, and 1 deliberate missing-name failure) with no mic or internet needed.

## Optional AI Configuration

Core features are 100% rule-based and work without any API key or `.env` file. If `VITE_GEMINI_KEY` is not set, ShopTalk displays `"AI key not set, using basic mode"`.

To optionally enable Gemini phrasing normalization (never used for money calculations):

```bash
cp .env.example .env
# add VITE_GEMINI_KEY=...
docker compose up --build
```

## Local Development & Verification (Without Docker)

Prerequisites: Node.js 20+ and npm.

```bash
npm install
npm test
npm run dev
```

To build and preview the production bundle locally:

```bash
npm run build
npm run preview
```
