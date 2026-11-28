# ShopTalk

**Speak your bills. Track your udhaar.**

A voice-first billing and credit (`udhaar`) web app for small shops in southern India — built with **React + Vite + plain CSS**, powered by a deterministic multilingual rule-based parser, persisted in `localStorage` with **no backend** and **no API keys required**.

- **Live Deployment**: [https://shoptalk-ivory.vercel.app](https://shoptalk-ivory.vercel.app)
- **Repository**: [https://github.com/dpkpaswan/ShopTalk](https://github.com/dpkpaswan/ShopTalk)

---

## Quick Start (One Command with Docker)

Prerequisites: [Docker](https://docs.docker.com/get-docker/) with Docker Compose (`docker compose`).

No `.env` file or secret keys are required. Start ShopTalk with:

```bash
docker compose up
```

Then open [http://localhost:3000](http://localhost:3000) in your browser (`docker-compose.yml` maps port `3000:80` to a multi-stage `nginx:alpine` production build).

To rebuild after local edits:

```bash
docker compose up --build
```

---

## Key Features

### Voice Input (Wispr Flow + Web Speech Backup)
- **Always-Focused Dictation Box**: On the **Home** and **Bill** screens, the large voice input box stays focused so Wispr Flow dictation works immediately. It submits on `Enter` or after a configurable pause (`1.0s`, `1.5s` default, `2.5s`, `3.5s`, or `Manual`), with a half-sentence & IME composition guard so incomplete phrases (e.g. `"2 kg rice,"`) aren't cut off.
- **Browser Mic Backup**: Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) button with a pulsing listening indicator, automatic stop after **5 seconds of silence**, and clear offline/unsupported error handling + **Retry**.
- **Voice Feedback**: Always shows recognised text before acting, and replies via browser `speechSynthesis` in the chosen language when a matching voice exists (falling back cleanly to text-only otherwise). Replies stay short and repeat all numbers.

### Multilingual & Mixed Speech
- **6-Language Picker**: Tamil, Telugu, Kannada, Malayalam, Hindi, and English — mixed speech is always accepted regardless of which UI language is selected.
- **Multilingual Dictionaries & Fuzzy Matching**:
  - Item aliases across Romanized & native scripts (e.g. `arisi`, `chawal`, `biyyam`, `akki`, `அரிசி`, `चावल` → **Rice**).
  - Number words across all 6 languages (`rendu`, `irandu`, `irudu`, `do`, `moonu`, `ek`, `das`, etc.) plus context-aware homophones (`"to"`/`"too"` → `2` and `"for"` → `4` when directly followed by `rupees`, `rs`, `₹`, or units like `kg`, `g`, `l`, `pc`).
  - Owner-confirmed fuzzy or taught aliases are saved in `localStorage`.

### Roles (Toggle on Home — No Login)
- **Owner**: item setup, billing, udhaar credit, ledger, simulated reminders, undo, and Ask Your Shop.
- **Counter Staff**: billing and payments (`Cash`, `UPI`, or `"<name> paid <amount>"`) only. Any owner-only action responds `"Please ask the owner"` and makes no changes.

### Screens (Bottom Bar)
- **Home**: Role toggle, language picker, today's total, always-focused Wispr box, Mic backup, pause selector, Demo Mode, and Undo.
- **Bill**: Live draft bill (item, quantity, rate, line total, grand total), quick `+/-`/remove buttons, and payment flow (`Cash`, `UPI`, `Udhaar`).
- **Ledger** *(Owner only)*: Today's sales with Cash/UPI/Udhaar split, customer dues, `"Send reminder to <name>"` showing a simulated message in the customer's language, stock table with low-stock indicators, remembered aliases, and seed-data reset.

### Offline Demo Mode
- One button on **Home** plays a 9-step scripted walkthrough (multi-item bill, correction, udhaar charge + confirmation, 3 Ask Your Shop questions, and 1 deliberate missing-customer failure) completely offline without a microphone or API key.

---

## Voice Command Examples

| Action | Example Spoken / Typed Input | Result |
| :--- | :--- | :--- |
| **Setup item price** *(Owner)* | `Parle-G, ten rupees` / `mango 20 rupees` | Prompts confirmation, then saves item & price |
| **Multi-item billing** | `2 kg rice, 1 surf excel, 3 Parle-G` | Builds live draft bill (`Rs 170`) |
| **Mixed-language billing** | `rendu kilo arisi, do surf excel, moonu parle-g` | Computes `2×60 + 2×20 + 3×10 = Rs 190` |
| **Corrections** | `remove Parle-G` / `make rice 3 kg` / `add 1 more Surf Excel` | Updates draft bill and repeats new total |
| **Confirm & pay** | `done` → `Cash` / `UPI` / `Put on Deepak's account` | Saves bill, decrements stock; udhaar asks `"yes"` |
| **Record payment** | `Deepak paid 200` → `yes` | Reduces customer udhaar balance |
| **Ask Your Shop** *(Owner)* | `Aaj kitna bika?` / `Who owes me the most?` / `Which items are running low?` / `Deepak's balance` | Answers strictly from local ledger & stock |
| **Undo** *(Owner)* | `undo` | Reverses the last committed action |

### Safety & Error Handling
- **No silent money writes**: Udhaar, customer payments, item price setup, and large orders (`qty > 50` or `total > Rs 5000`) require explicit `"yes"` confirmation.
- **Ambiguity & duplicates**: Vague `"surf"` prompts `Surf Excel` vs `Surf Excel Matic` with two big voice+tap buttons; duplicate first names prompt `"Which Deepak?"`.
- **Unknown items**: Multi-item sentences add all recognized items immediately and queue unknown items one by one for price input (Owner only).
- **Unknown data**: Never guesses — returns `"I don't have that data."` for missing customers or untracked metrics.

---

## Seed Data

- **15 Starter Items**: Rice (`₹60/kg`, stock `50`), Sugar (`₹45/kg`, stock `30`), Parle-G (`₹10/pkt`, stock `40`), Surf Excel (`₹20/pkt`, stock `25`), Surf Excel Matic (`₹110/pkt`, stock `3`), Tea Powder (`₹90/pkt`, stock `18`), Oil (`₹140/L`, stock `20`), Salt (`₹22/kg`, stock `35`), Milk (`₹28/pkt`, stock `5`), Soap (`₹35/pc`, stock `30`), Dal (`₹130/kg`, stock `22`), Atta (`₹55/kg`, stock `28`), Maggi (`₹14/pkt`, stock `45`), Coffee (`₹85/pkt`, stock `4`), Tide (`₹20/pkt`, stock `22`).
- **4 Starter Customers**: `Deepak` (`₹312`, Hindi), `Aarya` (`₹0`, Tamil), `Darshan` (`₹150`, Kannada), `Dhruv` (`₹85`, Telugu).

---

## Project Structure

```text
ShopTalk/
├── Dockerfile                         # Multi-stage Node 22 build -> nginx:alpine
├── docker-compose.yml                 # Exposes 3000:80 with no .env required
├── nginx.conf                         # SPA routing + UTF-8 + static asset cache
├── .env.example                       # Optional VITE_GEMINI_KEY placeholder
├── .github/workflows/docker-check.yml # CI test + Docker build & curl verification
├── src/
│   ├── App.jsx                        # App state, role guard, Demo Mode, routing
│   ├── index.css                      # Mobile-first high-contrast CSS (4-color palette)
│   ├── data/
│   │   ├── seedData.js                # 15 items, 4 customers, thresholds
│   │   ├── dictionaries.js            # 6-language numbers, units, templates, reminders
│   │   └── demoScript.js              # Offline 9-step demo script
│   ├── engine/
│   │   ├── fuzzyMatch.js              # Homophones, filler stripping, fuzzy & name match
│   │   ├── sentenceParser.js          # Rule-based intent & multi-item parser
│   │   ├── shopReducer.js             # Deterministic state transitions & money math
│   │   ├── askYourShop.js             # Ledger/stock/balance Q&A engine
│   │   └── geminiFallback.js          # Optional phrasing normalizer (never calculates money)
│   ├── voice/
│   │   ├── useVoiceInput.js           # Wispr Flow box, half-sentence guard, 5s mic backup
│   │   └── speechReply.js             # Language-matched speechSynthesis with text fallback
│   ├── utils/
│   │   └── storage.js                 # Hardened localStorage persistence
│   └── components/
│       ├── HomeScreen.jsx
│       ├── BillScreen.jsx
│       ├── LedgerScreen.jsx
│       ├── VoiceBar.jsx
│       ├── PendingPrompt.jsx
│       └── BottomNav.jsx
└── tests/
    ├── engine.test.mjs                # Core flows, roles, mixed speech, Ask Your Shop
    └── hardening.test.mjs             # Exact values, timers, parser edge cases, fallbacks
```

---

## Optional Gemini AI Fallback

All core features are 100% rule-based and work without any API key or `.env` file. When `VITE_GEMINI_KEY` is unset, ShopTalk displays `"AI key not set, using basic mode"`.

If you want optional Gemini phrasing normalization (never used for money, prices, or balances):

```bash
cp .env.example .env
# add VITE_GEMINI_KEY=your_key_here
docker compose up --build
```

> Note: Vite embeds `VITE_*` environment variables at build time into the static frontend bundle — avoid putting private keys in public client builds unless intended for testing.

---

## Local Development & Tests (Without Docker)

Prerequisites: Node.js 20+ and npm.

```bash
npm install
npm test      # Runs 16 unit tests (node --test tests/*.test.mjs)
npm run dev   # Starts Vite dev server
```

To create and preview the production bundle:

```bash
npm run build
npm run preview
```
