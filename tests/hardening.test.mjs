import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SEED_CUSTOMERS, SEED_ITEMS } from '../src/data/seedData.js';
import { parseUtterance } from '../src/engine/sentenceParser.js';
import { computeDraftTotal, executeIntent } from '../src/engine/shopReducer.js';
import { loadState, saveState } from '../src/utils/storage.js';
import { findVoiceForLanguage, speakReply } from '../src/voice/speechReply.js';
import { isIncompleteUtterance } from '../src/voice/useVoiceInput.js';

function makeState(overrides = {}) {
  return {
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

test('Req 3: exact multi-item bill avoids ambiguity while vague "surf" triggers ambiguity', () => {
  const s = makeState();

  const exactRes = runVoice(s, '2 kg rice, 1 surf excel, 3 Parle-G');
  assert.equal(exactRes.nextState.pendingAction, null);
  assert.equal(computeDraftTotal(exactRes.nextState.draftBill), 170);
  assert.equal(exactRes.reply, 'Total 170 rupees. Say done to confirm.');

  for (const vague of ['surf', '1 surf']) {
    const ambRes = runVoice(s, vague);
    assert.equal(ambRes.nextState.pendingAction?.type, 'DISAMBIGUATE_ITEM');
    const names = ambRes.nextState.pendingAction.candidates.map((c) => c.name);
    assert.deepEqual(names, ['Surf Excel', 'Surf Excel Matic']);
  }
});

test('Req 4: half-sentence guard prevents premature 1.5s auto-submit and supports configurable pause', () => {
  // Incomplete fragments must be deferred
  for (const half of [
    '2 kg',
    '2 kg rice,',
    '2 kg rice and',
    '2 kg rice, 1',
    '2 kg rice, 3 kg',
    'put on',
    'make',
    'add 1 more',
    'send reminder to',
  ]) {
    assert.equal(isIncompleteUtterance(half), true, `Expected incomplete: "${half}"`);
  }

  // Complete commands must be allowed to auto-submit
  for (const full of [
    '2 kg rice, 1 surf excel, 3 Parle-G',
    'yes',
    'no',
    'done',
    'surf',
    '15',
    '15 rupees',
    'make rice 3 kg',
    'Deepak paid 200',
    "Put on Deepak's account",
    'Aaj kitna bika?',
  ]) {
    assert.equal(isIncompleteUtterance(full), false, `Expected complete: "${full}"`);
  }

  // Simulate configurable debounce pause + incomplete-sentence defer using mock timers
  test.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const submitted = [];
    let timer = null;
    let buffer = '';

    const typeChunk = (nextVal, pauseMs) => {
      buffer = nextVal;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (!isIncompleteUtterance(buffer)) {
          submitted.push(buffer.trim());
        }
      }, pauseMs);
    };

    // Pause 1.5s after "2 kg rice," -> must NOT submit half sentence
    typeChunk('2 kg rice,', 1500);
    test.mock.timers.tick(1500);
    assert.deepEqual(submitted, []);

    // Pause 1.5s after "2 kg rice, 1" -> must NOT submit half sentence
    typeChunk('2 kg rice, 1', 1500);
    test.mock.timers.tick(1500);
    assert.deepEqual(submitted, []);

    // Complete sentence with custom 2500ms pause -> does NOT submit at 1500ms, submits at 2500ms
    typeChunk('2 kg rice, 1 surf excel, 3 Parle-G', 2500);
    test.mock.timers.tick(1500);
    assert.deepEqual(submitted, []);
    test.mock.timers.tick(1000);
    assert.deepEqual(submitted, ['2 kg rice, 1 surf excel, 3 Parle-G']);
  } finally {
    test.mock.timers.reset();
  }
});

test('Req 5: exact values 170 -> Deepak 482 -> paid 200 -> 282 -> stock reduced only after confirmation', () => {
  let s = makeState();

  // Draft bill total 170; stock must NOT decrease yet
  let res = runVoice(s, '2 kg rice, 1 surf excel, 3 Parle-G');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 170);
  assert.equal(s.items.find((i) => i.id === 'rice').stock, 50);
  assert.equal(s.items.find((i) => i.id === 'surf_excel').stock, 25);
  assert.equal(s.items.find((i) => i.id === 'parle_g').stock, 40);

  // "done" -> still not reduced
  res = runVoice(s, 'done');
  s = res.nextState;
  assert.equal(s.items.find((i) => i.id === 'rice').stock, 50);

  // Put on Deepak's account -> asks confirmation -> balance still 312
  res = runVoice(s, "Put on Deepak's account");
  s = res.nextState;
  assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 312);

  // Confirm yes -> Deepak balance becomes 482, stock reduced
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 482);
  assert.equal(s.items.find((i) => i.id === 'rice').stock, 48);
  assert.equal(s.items.find((i) => i.id === 'surf_excel').stock, 24);
  assert.equal(s.items.find((i) => i.id === 'parle_g').stock, 37);

  // Deepak paid 200 -> confirm yes -> balance becomes 282
  res = runVoice(s, 'Deepak paid 200');
  s = res.nextState;
  assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 482);
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.customers.find((c) => c.id === 'deepak').balance, 282);
});

test('Req 6: missing/throwing localStorage and missing speechSynthesis/voices never crash', () => {
  const prevWindow = globalThis.window;

  try {
    // 1. Completely missing window
    delete globalThis.window;
    assert.equal(loadState().items.length, 15);
    assert.equal(saveState(makeState()), false);
    assert.equal(findVoiceForLanguage('ta'), null);
    assert.deepEqual(speakReply(null, 'hi'), { spoken: false, localizedText: '' });
    assert.deepEqual(speakReply('Total 170 rupees.', 'ta'), {
      spoken: false,
      localizedText: 'Total 170 rupees.',
    });

    // 2. Throwing localStorage getter + speechSynthesis null/throwing getVoices
    globalThis.window = {
      get localStorage() {
        throw new Error('SecurityError');
      },
      speechSynthesis: {
        getVoices() {
          throw new Error('Voices unavailable');
        },
        speak() {
          throw new Error('Speak blocked');
        },
      },
    };
    assert.equal(loadState().customers.length, 4);
    assert.equal(saveState(makeState()), false);
    assert.equal(findVoiceForLanguage('en'), null);
    assert.equal(speakReply('Total 170 rupees.', 'en').spoken, false);

    // 3. Corrupt JSON / wrong shapes in localStorage
    let stored = '{not-json';
    globalThis.window = {
      localStorage: {
        getItem: () => stored,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      },
      speechSynthesis: null,
    };
    assert.equal(loadState().items.length, 15);

    stored = 'null';
    assert.equal(loadState().items.length, 15);

    stored = JSON.stringify({ role: 'hacker', language: 'xx', items: [{}], undoStack: 'bad' });
    const recovered = loadState();
    assert.equal(recovered.role, 'owner');
    assert.equal(recovered.language, 'en');
    assert.equal(recovered.items.length, 15);
    assert.deepEqual(recovered.undoStack, []);
    assert.equal(saveState(recovered), false);
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
  }
});

test('Req 2: Docker, nginx, and compose files have no .env requirement and replace default nginx', () => {
  const root = process.cwd();
  const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.match(gitignore, /^\.env$/m);
  const dockerignore = fs.readFileSync(path.join(root, '.dockerignore'), 'utf8');
  assert.match(dockerignore, /^\.env$/m);

  const dockerfile = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /rm -rf \/usr\/share\/nginx\/html\/\* \/etc\/nginx\/conf\.d\/default\.conf/);
  assert.match(dockerfile, /COPY --from=builder \/app\/dist \/usr\/share\/nginx\/html/);

  const compose = fs.readFileSync(path.join(root, 'docker-compose.yml'), 'utf8');
  assert.match(compose, /"3000:80"/);
  assert.doesNotMatch(compose, /env_file:/);

  const nginx = fs.readFileSync(path.join(root, 'nginx.conf'), 'utf8');
  assert.match(nginx, /try_files \$uri \$uri\/ \/index\.html;/);
});

test('Parser Bug 1: "one more mango", "another", "also", "more" strip fillers and add 1 item', () => {
  let s = makeState();

  // "one more mango" must ask for "Mango", NOT "More Mango"
  let res = runVoice(s, 'one more mango');
  s = res.nextState;
  assert.equal(s.pendingAction?.type, 'UNKNOWN_ITEM_PRICE');
  assert.equal(s.pendingAction?.itemName, 'Mango');
  assert.equal(s.pendingAction?.qty, 1);

  // Set price 20 -> adds 1 Mango (Rs 20)
  res = runVoice(s, '20 rupees');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 20);
  assert.equal(s.draftBill.find((l) => l.name === 'Mango')?.qty, 1);

  // "another mango", "also mango", "more mango" each add 1 more Mango
  res = runVoice(s, 'another mango');
  s = res.nextState;
  assert.equal(s.draftBill.find((l) => l.name === 'Mango')?.qty, 2);

  res = runVoice(s, 'also mango');
  s = res.nextState;
  assert.equal(s.draftBill.find((l) => l.name === 'Mango')?.qty, 3);

  res = runVoice(s, 'more mango');
  s = res.nextState;
  assert.equal(s.draftBill.find((l) => l.name === 'Mango')?.qty, 4);
  assert.equal(computeDraftTotal(s.draftBill), 80);
});

test('Parser Bug 2: "to"/"too" -> 2 and "for" -> 4 ONLY before rupees/rs/₹/units', () => {
  let s = makeState();

  // Units: kg, l, pc, g
  let res = runVoice(s, 'to kg rice');
  s = res.nextState;
  assert.equal(s.draftBill.find((l) => l.itemId === 'rice')?.qty, 2);
  assert.equal(computeDraftTotal(s.draftBill), 120);

  res = runVoice(s, 'too l oil');
  s = res.nextState;
  assert.equal(s.draftBill.find((l) => l.itemId === 'oil')?.qty, 2);
  assert.equal(computeDraftTotal(s.draftBill), 400); // 120 + 280

  res = runVoice(s, 'for pc parle-g');
  s = res.nextState;
  assert.equal(s.draftBill.find((l) => l.itemId === 'parle_g')?.qty, 4);
  assert.equal(computeDraftTotal(s.draftBill), 440); // 400 + 40

  res = runVoice(s, 'for g salt');
  s = res.nextState;
  assert.equal(s.draftBill.find((l) => l.itemId === 'salt')?.qty, 4);
  assert.equal(computeDraftTotal(s.draftBill), 528); // 440 + 88

  // Non-unit/non-currency "to" must still work ("put it to Deepak's account")
  res = runVoice(s, 'done');
  s = res.nextState;
  res = runVoice(s, "put it to Deepak's account");
  s = res.nextState;
  assert.equal(s.pendingAction?.type, 'CONFIRM_UDHAAR');
  assert.equal(s.pendingAction?.customerName, 'Deepak');
  assert.equal(s.pendingAction?.amount, 528);

  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.customers.find((c) => c.id === 'deepak')?.balance, 840); // 312 + 528

  // Currency homophones: "too rs" and "for ₹"
  res = runVoice(s, 'mango too rs');
  s = res.nextState;
  assert.equal(s.pendingAction?.type, 'CONFIRM_SETUP_ITEM');
  assert.equal(s.pendingAction?.price, 2);
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.items.find((i) => i.name === 'Mango')?.price, 2);

  res = runVoice(s, 'guava for ₹');
  s = res.nextState;
  assert.equal(s.pendingAction?.type, 'CONFIRM_SETUP_ITEM');
  assert.equal(s.pendingAction?.price, 4);
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.items.find((i) => i.name === 'Guava')?.price, 4);
});

test('Parser Bug 3: multi-item with unknown item adds known items immediately and queues unknowns', () => {
  let s = makeState();

  // Single unknown in the middle: Rice (120) + Parle-G (30) added immediately -> 150, then asks Mango
  let res = runVoice(s, '2 kg rice, 1 mango, 3 Parle-G');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 150);
  assert.equal(s.draftBill.find((l) => l.itemId === 'rice')?.qty, 2);
  assert.equal(s.draftBill.find((l) => l.itemId === 'parle_g')?.qty, 3);
  assert.equal(s.pendingAction?.type, 'UNKNOWN_ITEM_PRICE');
  assert.equal(s.pendingAction?.itemName, 'Mango');

  // Provide Mango price 20 -> draft updates to 170
  res = runVoice(s, '20 rupees');
  s = res.nextState;
  assert.equal(s.pendingAction, null);
  assert.equal(computeDraftTotal(s.draftBill), 170);
  assert.equal(s.draftBill.find((l) => l.name === 'Mango')?.qty, 1);

  // Multiple unknowns queued one by one: "2 kg sugar, 1 kiwi, 2 guava, 1 tide"
  s = makeState();
  res = runVoice(s, '2 kg sugar, 1 kiwi, 2 guava, 1 tide');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 110); // 2*45 + 20
  assert.equal(s.pendingAction?.type, 'UNKNOWN_ITEM_PRICE');
  assert.equal(s.pendingAction?.itemName, 'Kiwi');

  res = runVoice(s, '30 rupees');
  s = res.nextState;
  assert.equal(computeDraftTotal(s.draftBill), 140); // 110 + 30
  assert.equal(s.pendingAction?.type, 'UNKNOWN_ITEM_PRICE');
  assert.equal(s.pendingAction?.itemName, 'Guava');

  res = runVoice(s, '15 rupees');
  s = res.nextState;
  assert.equal(s.pendingAction, null);
  assert.equal(computeDraftTotal(s.draftBill), 170); // 140 + 2*15
});

test('Parser Bug 4 & 5: "mango 20 rupees" and screenshot input "one more mango to rupees"', () => {
  // Case A: "mango 20 rupees" sets price 20 after confirmation without extra price question
  let s = makeState();
  let res = runVoice(s, 'mango 20 rupees');
  s = res.nextState;
  assert.equal(s.pendingAction?.type, 'CONFIRM_SETUP_ITEM');
  assert.equal(s.pendingAction?.itemName, 'Mango');
  assert.equal(s.pendingAction?.price, 20);
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.pendingAction, null);
  assert.equal(s.items.find((i) => i.name === 'Mango')?.price, 20);

  // Case B: screenshot input "one more mango to rupees" -> item "Mango", price 2 after confirmation, NOT "More Mango To"
  s = makeState();
  res = runVoice(s, 'one more mango to rupees');
  s = res.nextState;
  assert.equal(s.pendingAction?.type, 'CONFIRM_SETUP_ITEM');
  assert.equal(s.pendingAction?.itemName, 'Mango');
  assert.equal(s.pendingAction?.price, 2);
  res = runVoice(s, 'yes');
  s = res.nextState;
  assert.equal(s.pendingAction, null);
  assert.equal(s.items.find((i) => i.name === 'Mango')?.price, 2);
  assert.equal(s.items.some((i) => /more mango/i.test(i.name)), false);
});
