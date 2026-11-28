import { LANGUAGE_BY_CODE } from '../data/dictionaries.js';
import { SEED_CUSTOMERS, SEED_ITEMS } from '../data/seedData.js';

const STORAGE_KEY = 'shoptalk_state_v1';
export const DEFAULT_AUTO_SUBMIT_MS = 1500;
export const AUTO_SUBMIT_OPTIONS = [
  { label: '1.0s', ms: 1000 },
  { label: '1.5s', ms: 1500 },
  { label: '2.5s', ms: 2500 },
  { label: '3.5s', ms: 3500 },
  { label: 'Manual', ms: 0 },
];

function getSafeLocalStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Returns a fresh default state seeded from code.
 */
export function createInitialState() {
  return {
    role: 'owner',
    language: 'en',
    autoSubmitMs: DEFAULT_AUTO_SUBMIT_MS,
    items: SEED_ITEMS.map((item) => ({
      ...item,
      aliases: [...item.aliases],
    })),
    customers: SEED_CUSTOMERS.map((cust) => ({ ...cust })),
    learnedAliases: {},
    draftBill: [],
    ledger: [],
    lastReminder: null,
    pendingAction: null,
    undoStack: [],
  };
}

function isValidItem(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.price === 'number' &&
    Number.isFinite(item.price) &&
    typeof item.stock === 'number' &&
    Number.isFinite(item.stock)
  );
}

function isValidCustomer(cust) {
  return (
    cust &&
    typeof cust === 'object' &&
    typeof cust.id === 'string' &&
    typeof cust.name === 'string' &&
    typeof cust.balance === 'number' &&
    Number.isFinite(cust.balance)
  );
}

/**
 * Loads persisted ShopTalk state from localStorage, falling back cleanly to seed data
 * if localStorage is missing, blocked, or contains invalid/corrupt JSON.
 */
export function loadState() {
  const storage = getSafeLocalStorage();
  if (!storage) return createInitialState();

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createInitialState();
    }

    const fresh = createInitialState();
    const validItems =
      Array.isArray(parsed.items) && parsed.items.length > 0 && parsed.items.every(isValidItem)
        ? parsed.items.map((it) => ({
            ...it,
            aliases: Array.isArray(it.aliases) ? it.aliases : [],
          }))
        : fresh.items;

    const validCustomers =
      Array.isArray(parsed.customers) &&
      parsed.customers.length > 0 &&
      parsed.customers.every(isValidCustomer)
        ? parsed.customers
        : fresh.customers;

    const validAutoSubmitMs =
      typeof parsed.autoSubmitMs === 'number' &&
      AUTO_SUBMIT_OPTIONS.some((opt) => opt.ms === parsed.autoSubmitMs)
        ? parsed.autoSubmitMs
        : DEFAULT_AUTO_SUBMIT_MS;

    return {
      ...fresh,
      role: parsed.role === 'staff' ? 'staff' : 'owner',
      language:
        typeof parsed.language === 'string' && LANGUAGE_BY_CODE[parsed.language]
          ? parsed.language
          : 'en',
      autoSubmitMs: validAutoSubmitMs,
      items: validItems,
      customers: validCustomers,
      learnedAliases:
        parsed.learnedAliases &&
        typeof parsed.learnedAliases === 'object' &&
        !Array.isArray(parsed.learnedAliases)
          ? parsed.learnedAliases
          : {},
      draftBill: Array.isArray(parsed.draftBill) ? parsed.draftBill : [],
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
      lastReminder:
        parsed.lastReminder && typeof parsed.lastReminder === 'object'
          ? parsed.lastReminder
          : null,
      undoStack: Array.isArray(parsed.undoStack) ? parsed.undoStack : [],
      pendingAction: null,
    };
  } catch {
    return createInitialState();
  }
}

/**
 * Persists ShopTalk state to localStorage without throwing if storage is unavailable or full.
 */
export function saveState(state) {
  const storage = getSafeLocalStorage();
  if (!storage || !state || typeof state !== 'object') return false;

  try {
    const serializable = {
      role: state.role,
      language: state.language,
      autoSubmitMs: state.autoSubmitMs,
      items: state.items,
      customers: state.customers,
      learnedAliases: state.learnedAliases,
      draftBill: state.draftBill,
      ledger: state.ledger,
      lastReminder: state.lastReminder,
      undoStack: Array.isArray(state.undoStack) ? state.undoStack.slice(-20) : [],
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    return true;
  } catch {
    return false;
  }
}
