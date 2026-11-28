import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEMO_STEPS } from '../src/data/demoScript.js';
import { buildReminderMessage, LANGUAGE_BY_CODE } from '../src/data/dictionaries.js';
import { OWNER_PHONE, SEED_CUSTOMERS, SEED_ITEMS } from '../src/data/seedData.js';
import { computeTodaySummary } from '../src/engine/askYourShop.js';
import { parseUtterance } from '../src/engine/sentenceParser.js';
import {
  computeDraftTotal,
  enterAppAsGuest,
  executeIntent,
  returnToLandingScreen,
  saveLocalProfileState,
} from '../src/engine/shopReducer.js';
import {
  buildDailyReportMessage,
  buildSmsLink,
  buildWhatsAppLink,
  canSendReminder,
} from '../src/utils/links.js';
import { createInitialState, loadState, saveState } from '../src/utils/storage.js';

function makeState(overrides = {}) {
  return {
    hasPassedLanding: true,
    profile: { ownerName: '', shopName: '' },
    role: 'owner',
    language: 'en',
    autoSubmitMs: 1500,
    items: SEED_ITEMS.map((it) => ({ ...it, aliases: [...it.aliases] })),
    customers: SEED_CUSTOMERS.map((c) => ({ ...c })),
    learnedAliases: {},
    draftBill: [],
    ledger: [],
    lastReminder: null,
    pendingAction: null,
    undoStack: [],
    ...overrides,
  };
}

function runVoice(state, text) {
  const intent = parseUtterance(text, state);
  return executeIntent(intent, state);
}

test('Part A.3: capitalized Wispr sentence with full stops matches lowercase clean billing', () => {
  const cleanRes = runVoice(makeState(), '2 kg rice, 1 surf excel, 3 Parle-G');
  const wisprRes = runVoice(makeState(), 'Two kilo rice, one Surf Excel, three Parle-G.');
  const multiPeriodRes = runVoice(makeState(), 'Two kilo rice. One Surf Excel. Three Parle-G.');

  assert.equal(wisprRes.nextState.pendingAction, null);
  assert.equal(computeDraftTotal(wisprRes.nextState.draftBill), 170);
  assert.equal(
    computeDraftTotal(wisprRes.nextState.draftBill),
    computeDraftTotal(cleanRes.nextState.draftBill)
  );
  assert.deepEqual(wisprRes.nextState.draftBill, cleanRes.nextState.draftBill);
  assert.deepEqual(multiPeriodRes.nextState.draftBill, cleanRes.nextState.draftBill);
});

test('Part D: WhatsApp and SMS reminder links encode app-language text and fake phone numbers', () => {
  for (const cust of SEED_CUSTOMERS) {
    assert.match(cust.phone, /^91999990000\d$/);
  }

  const deepak = SEED_CUSTOMERS.find((c) => c.id === 'deepak');
  const msg = buildReminderMessage(deepak, 'hi');
  const waUrl = buildWhatsAppLink('+91 99999-00001', msg);
  const smsUrl = buildSmsLink(deepak.phone, msg);

  assert.equal(
    waUrl,
    `https://wa.me/919999900001?text=${encodeURIComponent(msg)}`
  );
  assert.equal(smsUrl, `sms:919999900001?body=${encodeURIComponent(msg)}`);
  assert.match(decodeURIComponent(waUrl.split('?text=')[1]), /312/);

  // Legacy saved customer without phone gets backfilled cleanly from seed data
  const prevWindow = globalThis.window;
  try {
    globalThis.window = {
      localStorage: {
        getItem: () =>
          JSON.stringify({
            customers: [{ id: 'deepak', name: 'Deepak', balance: 312 }],
          }),
        setItem: () => {},
      },
    };
    const loaded = loadState();
    assert.equal(loaded.customers[0].phone, '919999900001');
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('Part E: daily report counts 2 owner + 1 staff = 3, handles legacy bills, answers voice, encodes report links', () => {
  let s = makeState({ role: 'owner' });

  s = runVoice(s, '1 kg rice').nextState;
  s = runVoice(s, 'done').nextState;
  s = runVoice(s, 'cash').nextState;

  s = runVoice(s, '1 kg sugar').nextState;
  s = runVoice(s, 'done').nextState;
  s = runVoice(s, 'upi').nextState;

  s = { ...s, role: 'staff' };
  s = runVoice(s, '1 Parle-G').nextState;
  s = runVoice(s, 'done').nextState;
  s = runVoice(s, 'cash').nextState;

  assert.equal(s.ledger[0].createdByRole, 'staff');
  assert.equal(s.ledger[1].createdByRole, 'owner');
  assert.equal(s.ledger[2].createdByRole, 'owner');

  const summary = computeTodaySummary(s.ledger);
  assert.equal(summary.billCount, 3);
  assert.equal(summary.ownerBillCount, 2);
  assert.equal(summary.staffBillCount, 1);
  assert.equal(summary.salesTotal, 115);
  assert.equal(summary.cashTotal, 70);
  assert.equal(summary.upiTotal, 45);
  assert.equal(summary.udhaarTotal, 0);

  s = { ...s, role: 'owner' };
  assert.equal(
    runVoice(s, 'how many bills today').reply,
    '3 bills today: 2 by Owner, 1 by Counter Staff.'
  );
  assert.equal(
    runVoice(s, 'kitne bill bane aaj').reply,
    '3 bills today: 2 by Owner, 1 by Counter Staff.'
  );

  const reportMsg = buildDailyReportMessage(summary);
  assert.equal(
    buildWhatsAppLink(OWNER_PHONE, reportMsg),
    `https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent(reportMsg)}`
  );
  assert.equal(
    buildSmsLink(OWNER_PHONE, reportMsg),
    `sms:${OWNER_PHONE}?body=${encodeURIComponent(reportMsg)}`
  );
  assert.match(reportMsg, /3 bills today \(2 Owner, 1 Staff\)/);
  assert.match(reportMsg, /Total sales Rs 115/);

  const legacySummary = computeTodaySummary([
    {
      id: 'legacy_1',
      kind: 'bill',
      dateKey: s.ledger[0].dateKey,
      paymentMode: 'cash',
      total: 50,
    },
    s.ledger[0],
    s.ledger[1],
  ]);
  assert.equal(legacySummary.billCount, 3);
  assert.equal(legacySummary.ownerBillCount, 2);
  assert.equal(legacySummary.staffBillCount, 1);
  assert.equal(legacySummary.salesTotal, 105);
});

test('Part G: README start lines, gitignore, env.example, and docker-check.yml assertions', () => {
  const root = process.cwd();
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const firstLines = readme.split(/\r?\n/).slice(0, 8).join('\n');
  assert.match(firstLines, /docker compose up/);
  assert.match(firstLines, /http:\/\/localhost:3000/);
  assert.match(readme, /Wispr Flow/i);
  assert.match(readme, /Web Speech/i);

  const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.match(gitignore, /^\.env$/m);

  const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
  assert.match(envExample, /^VITE_GEMINI_KEY=\s*$/m);

  const workflow = fs.readFileSync(
    path.join(root, '.github', 'workflows', 'docker-check.yml'),
    'utf8'
  );
  assert.match(workflow, /docker compose up --build/);
  assert.match(workflow, /http:\/\/localhost:3000/);
  assert.match(workflow, /ShopTalk/);
  assert.match(workflow, /Welcome to nginx/);
});

test('Part H: reminder uses app language (Telugu -> Hindi), disables 0-balance Aarya, ignores old customer language', () => {
  const dhruv = SEED_CUSTOMERS.find((c) => c.id === 'dhruv');
  const aarya = SEED_CUSTOMERS.find((c) => c.id === 'aarya');

  // 1. Same customer gives Telugu message when app language is 'te' and Hindi when changed to 'hi'
  const teluguMsg = buildReminderMessage(dhruv, 'te');
  const hindiMsg = buildReminderMessage(dhruv, 'hi');
  assert.notEqual(teluguMsg, hindiMsg);
  assert.match(teluguMsg, /నమస్తే Dhruv.*85/);
  assert.match(hindiMsg, /नमस्ते Dhruv.*85/);
  assert.equal(LANGUAGE_BY_CODE.te.label, 'Telugu');

  // Reducer SEND_REMINDER uses app language too
  let s = makeState({ language: 'te' });
  let res = runVoice(s, 'send reminder to Dhruv');
  assert.equal(res.nextState.lastReminder.lang, 'te');
  assert.equal(res.nextState.lastReminder.message, teluguMsg);

  // 2. Aarya (balance 0) has no active reminder button & reducer declines 0-balance reminder
  assert.equal(aarya.balance, 0);
  assert.equal(canSendReminder(aarya), false);
  assert.equal(canSendReminder(dhruv), true);
  res = runVoice(s, 'send reminder to Aarya');
  assert.equal(res.nextState.lastReminder, null);
  assert.match(res.reply, /no pending balance/i);

  // 3. Old saved data with per-customer language/preferredLang field loads cleanly and is ignored
  const prevWindow = globalThis.window;
  try {
    globalThis.window = {
      localStorage: {
        getItem: () =>
          JSON.stringify({
            language: 'hi',
            customers: [
              { id: 'dhruv', name: 'Dhruv', balance: 85, language: 'ta', preferredLang: 'ta' },
            ],
          }),
        setItem: () => {},
      },
    };
    const loaded = loadState();
    assert.equal(loaded.language, 'hi');
    assert.equal(loaded.customers[0].language, undefined);
    assert.equal(loaded.customers[0].preferredLang, undefined);
    assert.equal(buildReminderMessage(loaded.customers[0], loaded.language), hindiMsg);
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('Part I: landing guest/demo paths, local profile in header, refresh persistence, and landing language -> reminder', () => {
  const prevWindow = globalThis.window;
  let store = {};

  try {
    globalThis.window = {
      localStorage: {
        getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
        setItem: (k, v) => {
          store[k] = v;
        },
      },
    };

    // Initial state starts on landing
    const fresh = createInitialState();
    assert.equal(fresh.hasPassedLanding, false);

    // 1. Guest path reaches app and refresh keeps user inside app
    const guestState = enterAppAsGuest(fresh);
    assert.equal(guestState.hasPassedLanding, true);
    saveState(guestState);
    const afterRefreshGuest = loadState();
    assert.equal(afterRefreshGuest.hasPassedLanding, true);

    // "Home" link returns to landing page
    const backToLanding = returnToLandingScreen(afterRefreshGuest);
    assert.equal(backToLanding.hasPassedLanding, false);

    // 2. Demo path from landing enters app and runs Demo Mode steps cleanly
    let demoState = enterAppAsGuest({ ...backToLanding, role: 'owner', language: 'te' });
    assert.equal(demoState.hasPassedLanding, true);
    const step0Res = runVoice(demoState, DEMO_STEPS[0].command);
    assert.equal(computeDraftTotal(step0Res.nextState.draftBill), 170);

    // 3. Local profile saves owner + shop name in localStorage (no password) and persists on refresh
    const profileState = saveLocalProfileState(fresh, 'Deepak', 'Sri Lakshmi Stores');
    assert.equal(profileState.hasPassedLanding, true);
    assert.equal(profileState.profile.ownerName, 'Deepak');
    assert.equal(profileState.profile.shopName, 'Sri Lakshmi Stores');
    saveState(profileState);
    const afterRefreshProfile = loadState();
    assert.equal(afterRefreshProfile.hasPassedLanding, true);
    assert.equal(afterRefreshProfile.profile.shopName, 'Sri Lakshmi Stores');

    // 4. Language chosen on landing ('te') persists as global language and drives reminders
    const landingLangState = { ...profileState, language: 'te' };
    saveState(landingLangState);
    const reloadedLang = loadState();
    assert.equal(reloadedLang.language, 'te');
    const reminderRes = runVoice(reloadedLang, 'send reminder to Dhruv');
    assert.equal(reminderRes.nextState.lastReminder.lang, 'te');
    assert.match(reminderRes.nextState.lastReminder.message, /నమస్తే Dhruv/);
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});
