# ShopTalk — `docker compose up` then open http://localhost:3000

```bash
docker compose up
```

Then open **http://localhost:3000** in your browser (no `.env` file or secret keys required; rebuild with `docker compose up --build`).

**Speak your bills. Track your udhaar.**

ShopTalk is a voice-first billing and credit (`udhaar`) web app for small shops in southern India — built with **React + Vite + plain CSS**, powered by a deterministic multilingual rule-based parser, persisted in `localStorage` with **no backend** and **no API keys required**.

- **Live Deployment**: [https://shoptalk-ivory.vercel.app](https://shoptalk-ivory.vercel.app)
- **Repository**: [https://github.com/dpkpaswan/ShopTalk](https://github.com/dpkpaswan/ShopTalk)

---

## Using Voice Input (Wispr Flow & Browser-Mic Backup)

- **Wispr Flow (Primary)**: The large dictation box on **Home** and **Bill** is always focused. Trigger your Wispr Flow hotkey and speak naturally (even mixed languages, capitals, and full stops like `"Two kilo rice, one Surf Excel, three Parle-G."`). ShopTalk displays the recognised text and acts when you press `Enter` or after the configurable auto-send pause (`1.5s` default, adjustable in the header Settings menu). Incomplete half-sentences (such as `"2 kg rice,"`) wait instead of submitting early.
- **Browser-Mic Backup**: Tap **Mic** next to the text box to dictate via the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`). It shows a listening pulse, stops automatically after **5 seconds of silence**, and displays a clear notice with a **Retry** button if the browser lacks mic support or internet.
- **Spoken Replies**: Uses browser `speechSynthesis` in the selected language when a matching voice exists, falling back cleanly to text-only display.

---

## Key Features

- **6 Languages & Mixed Speech**: Tamil, Telugu, Kannada, Malayalam, Hindi, and English — mixed speech is always accepted, with multilingual number words (`rendu`, `irandu`, `irudu`, `do`, `moonu`), context-aware homophones (`to`/`too` → `2` and `for` → `4` before currency/units), item aliases (`arisi`, `chawal`, `biyyam`, `akki` → **Rice**), fuzzy matching, and remembered owner-confirmed aliases.
- **Landing Page (Offline & Non-Blocking)**: Choose language, **Continue as guest**, open **Try Demo Mode**, or save a local-only **Owner/Shop profile** in `localStorage` (no password, no server); remembers completion across refreshes with a small header **Home** link to return.
- **Simpler Home Screen & Header Settings**: Home keeps only Today's Total, the always-focused text box + Mic, and Demo Mode. Role toggle (**Owner** / **Counter Staff**), **Language** dropdown, and **Auto-send pause** live in the compact header bar.
- **Chat-Style Offline Demo Mode**: Shows each step as a **Shopkeeper** bubble, waits `1.5s`, then appends and speaks a **ShopTalk** reply bubble across all 9 scripted steps (including a deliberate missing-name failure) with a step counter, **Next** button, and optional slow **Auto-play** — works offline with no mic.
- **Ledger, Reminders by Link & Daily Report (Owner only)**:
  - **Daily Report** card: total bills today, Owner vs Counter Staff bill split, total sales, Cash/UPI/Udhaar breakdown, plus **Send report on WhatsApp** and **Send report by SMS** links.
  - **Customer Udhaar Dues**: simulated reminder preview plus **Send on WhatsApp** (`https://wa.me/...`) and **Send by SMS** (`sms:...`) links in the active app language with URL-encoded messages and fake demo phone numbers (disabled when balance is `0`).
  - **Ask Your Shop**: answers `"Aaj kitna bika?"`, `"how many bills today"`, `"kitne bill bane aaj"`, `"Who owes me the most?"`, `"Which items are running low?"`, and `"Deepak's balance"` strictly from local ledger/stock data.
- **Safety & Confirmations**: Money writes (udhaar, payments, item price setup, qty > 50, total > ₹5000) require explicit confirmation; ambiguous items (`"surf"`) and duplicate names (`"Which Deepak?"`) show big voice+tap buttons.

---

## Optional Gemini AI Fallback

All core features are 100% rule-based and work with no `.env` file. If `VITE_GEMINI_KEY` is unset, ShopTalk displays `"AI key not set, using basic mode"`.

To test optional Gemini phrasing normalization (never used for money calculations):

```bash
cp .env.example .env
# set VITE_GEMINI_KEY=your_key_here
docker compose up --build
```

---

## Local Development & Verification

```bash
npm install
npm test      # Runs automated tests (node --test tests/*.test.mjs)
npm run dev   # Starts Vite dev server
npm run build # Production static build (dist/)
```
