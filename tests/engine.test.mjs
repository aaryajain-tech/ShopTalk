import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_STEPS } from '../src/data/demoScript.js';
import { SEED_CUSTOMERS, SEED_ITEMS } from '../src/data/seedData.js';
import { computeDraftTotal, executeIntent } from '../src/engine/shopReducer.js';
import { parseUtterance } from '../src/engine/sentenceParser.js';

function makeState(overrides = {}) {
  return {
    role: 'owner',
    language: 'en',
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

test('seed data has 15 items and 4 customers with exact balances', () => {
  assert.equal(SEED_ITEMS.length, 15);
  assert.equal(SEED_CUSTOMERS.length, 4);
  assert.deepEqual(
    SEED_CUSTOMERS.map((c) => [c.name, c.balance]),
    [
      ['Deepak', 312],
      ['Aarya', 0],
      ['Darshan', 150],
      ['Dhruv', 85],
    ]
  );
});

test('billing, corrections, done, udhaar, stock decrement, and payment flow', () => {
  let s = makeState();

  // 1. Setup (requires spoken confirmation)
  let res = runVoice(s, 'Parle-G, ten rupees');
  s = res.nextState;
  assert.equal(s.pendingAction?.type, 'CONFIRM_SETUP_ITEM');
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.match(res.reply, /Parle-G, 10 rupees\. Saved\./);

  // 2. Billing: 2 kg rice (120) + 1 surf excel (20) + 3 Parle-G (30) = 170
  res = runVoice(s, '2 kg rice, 1 surf excel, 3 Parle-G');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 170);
  assert.equal(res.reply, 'Total 170 rupees. Say done to confirm.');

  // 3. Corrections
  res = runVoice(s, 'remove Parle-G');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 140);

  res = runVoice(s, 'make rice 3 kg');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 200);

  res = runVoice(s, 'add 1 more Surf Excel');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 220);

  // Undo last correction -> back to 200
  res = runVoice(s, 'undo');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 200);

  // Done -> Cash/UPI/Udhaar prompt (no money saved yet)
  res = runVoice(s, 'done');
  s = res.nextState;
  assert.match(res.reply, /Cash, UPI, or udhaar\?/);
  assert.equal(s.ledger.length, 0);

  // Put on Deepak's account -> asks yes confirmation
  res = runVoice(s, "Put on Deepak's account");
  s = res.nextState;
  assert.match(res.reply, /Put 200 rupees on Deepak's account\?/);
  assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 312);

  // Confirm yes -> balance 512, stock decremented
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 512);
  assert.equal(s.items.find((i) => i.id === 'rice').stock, 47);
  assert.equal(s.items.find((i) => i.id === 'surf_excel').stock, 24);
  assert.equal(s.draftBill.length, 0);

  // Deepak paid 200 -> requires yes -> balance 312
  res = runVoice(s, 'Deepak paid 200');
  s = res.nextState;
  assert.match(res.reply, /Say yes to confirm/);
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 312);
});

test('mixed South Indian & Hindi language billing and number words', () => {
  let s = makeState();
  const res = runVoice(s, 'rendu kilo arisi, do surf excel, moonu parle-g');
  // 2*60 + 2*20 + 3*10 = 190
  assert.equal(computeDraftTotal(res.nextState.draftBill), 190);
});

test('counter staff role restriction blocks owner-only actions', () => {
  const s = makeState({ role: 'staff' });
  for (const cmd of [
    'Parle-G, ten rupees',
    'Aaj kitna bika?',
    'undo',
    "Put on Deepak's account",
    'send reminder to Deepak',
  ]) {
    const res = runVoice(s, cmd);
    assert.equal(res.reply, 'Please ask the owner');
    assert.equal(res.nextState, s);
  }

  // Staff CAN bill and accept cash
  let res = runVoice(s, '2 kg rice');
  assert.equal(computeDraftTotal(res.nextState.draftBill), 120);
  res = runVoice(res.nextState, 'done');
  res = runVoice(res.nextState, 'cash');
  assert.equal(res.nextState.ledger[0].total, 120);
});

test('error handling: empty input, ambiguity, unknown item, large qty, duplicate Deepak', () => {
  let s = makeState();

  // Empty keeps draft
  let res = runVoice(s, '1 kg sugar');
  s = res.nextState;
  res = runVoice(s, '   ');
  assert.equal(res.reply, "I didn't catch that. Please say it again.");
  assert.equal(computeDraftTotal(res.nextState.draftBill), 45);

  // Ambiguous item (Surf Excel vs Surf Excel Matic)
  res = runVoice(s, '1 surf');
  s = res.nextState;
  assert.equal(s.pendingAction.type, 'DISAMBIGUATE_ITEM');
  assert.equal(s.pendingAction.candidates.length, 2);
  res = runVoice(s, 'Surf Excel Matic');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 155); // 45 + 110

  // Unknown item -> ask price -> add item
  res = runVoice(s, '2 samosa');
  s = res.nextState;
  assert.equal(s.pendingAction.type, 'UNKNOWN_ITEM_PRICE');
  res = runVoice(s, '15 rupees');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 185); // 155 + 30

  // Large quantity > 50 needs spoken confirmation
  res = runVoice(s, '60 kg rice');
  s = res.nextState;
  assert.equal(s.pendingAction.type, 'CONFIRM_LARGE_ORDER');
  res = runVoice(s, 'no');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 185);

  // Duplicate customer first name -> "Which Deepak?"
  res = runVoice(s, 'add customer Deepak Verma');
  s = res.nextState;
  res = runVoice(s, "Deepak's balance");
  s = res.nextState;
  assert.equal(s.pendingAction.type, 'DISAMBIGUATE_CUSTOMER');
  assert.equal(res.reply, 'Which Deepak?');
});

test('Ask Your Shop answers strictly from ledger and demo script completes cleanly', () => {
  let s = makeState();
  for (const step of DEMO_STEPS) {
    const res = runVoice(s, step.command);
    s = res.nextState;
    if (step.id === 'bill') assert.equal(computeDraftTotal(s.draftBill), 170);
    if (step.id === 'correction') assert.equal(computeDraftTotal(s.draftBill), 230);
    if (step.id === 'udhaar_confirm') {
      assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 542);
    }
    if (step.id === 'ask_sales') {
      assert.match(res.reply, /Today's sales: 230 rupees.*Udhaar 230 rupees/);
    }
    if (step.id === 'ask_most') {
      assert.match(res.reply, /Deepak owes the most: 542 rupees/);
    }
    if (step.id === 'ask_low') {
      assert.match(res.reply, /Surf Excel Matic/);
    }
    if (step.id === 'ask_missing') {
      assert.match(res.reply, /^I don't have that data/);
    }
  }
});

test('owner fuzzy alias learning, amount over Rs5000 guard, reminder, and unclear query', () => {
  let s = makeState();

  // Fuzzy alias confirmation ("arisy" -> Rice)
  let res = runVoice(s, '2 kg arisy');
  s = res.nextState;
  assert.equal(s.pendingAction.type, 'CONFIRM_FUZZY_LINE');
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.learnedAliases.arisy, 'rice');
  assert.equal(computeDraftTotal(s.draftBill), 120);

  // Subsequent bill uses remembered alias directly without prompting
  res = runVoice(s, '1 kg arisy');
  s = res.nextState;
  assert.equal(s.pendingAction, null);
  assert.equal(computeDraftTotal(s.draftBill), 180);

  // Amount > Rs 5000 requires confirmation
  res = runVoice(s, '40 oil');
  s = res.nextState;
  assert.equal(s.pendingAction.type, 'CONFIRM_LARGE_ORDER');
  res = runVoice(s, 'no');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 180);

  // Simulated reminder in app language (Hindi)
  s = { ...s, language: 'hi' };
  res = runVoice(s, 'send reminder to Deepak');
  s = res.nextState;
  assert.equal(s.lastReminder.customerName, 'Deepak');
  assert.equal(s.lastReminder.lang, 'hi');
  assert.match(s.lastReminder.message, /312/);

  // Unclear question -> one short clarifying question
  res = runVoice(s, 'How is business?');
  assert.match(res.reply, /today's sales, low stock items, or a customer's balance\?/);
});
