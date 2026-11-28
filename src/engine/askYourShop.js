import { LOW_STOCK_THRESHOLD } from '../data/seedData.js';
import { matchCustomer, matchItem, normalizeText } from './fuzzyMatch.js';

/**
 * Formats numbers cleanly without trailing .00 for whole rupee values.
 */
export function formatRupees(amount) {
  const rounded = Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/**
 * Computes today's YYYY-MM-DD local date key for filtering ledger entries.
 */
export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Aggregates today's bill totals and Cash/UPI/Udhaar split strictly from ledger data.
 */
export function computeTodaySummary(ledger) {
  const today = getTodayKey();
  const todayBills = ledger.filter(
    (entry) => entry.dateKey === today && entry.kind === 'bill'
  );
  const todayPayments = ledger.filter(
    (entry) => entry.dateKey === today && entry.kind === 'payment'
  );

  let salesTotal = 0;
  let cashTotal = 0;
  let upiTotal = 0;
  let udhaarTotal = 0;
  let ownerBillCount = 0;
  let staffBillCount = 0;

  for (const bill of todayBills) {
    salesTotal += bill.total;
    if (bill.createdByRole === 'staff') {
      staffBillCount += 1;
    } else {
      // Legacy bills without createdByRole count as owner
      ownerBillCount += 1;
    }
    if (bill.paymentMode === 'cash') cashTotal += bill.total;
    if (bill.paymentMode === 'upi') upiTotal += bill.total;
    if (bill.paymentMode === 'udhaar') udhaarTotal += bill.total;
  }

  const paymentsCollected = todayPayments.reduce((sum, p) => sum + p.amount, 0);

  return {
    salesTotal: Math.round(salesTotal * 100) / 100,
    cashTotal: Math.round(cashTotal * 100) / 100,
    upiTotal: Math.round(upiTotal * 100) / 100,
    udhaarTotal: Math.round(udhaarTotal * 100) / 100,
    billCount: todayBills.length,
    ownerBillCount,
    staffBillCount,
    paymentsCollected: Math.round(paymentsCollected * 100) / 100,
  };
}

/**
 * Answers owner-only "Ask Your Shop" queries strictly from ledger, customer, and stock state.
 * Never invents figures; asks one clarifying question if vague; otherwise returns "I don't have that data".
 */
export function answerShopQuestion(rawQuestion, state) {
  const norm = normalizeText(rawQuestion);

  // Explicit out-of-scope historical/financial data not tracked in local ledger
  if (
    /\b(yesterday|last week|last month|profit|margin|expense|rent|salary|supplier|gst|tax|weather|tomorrow)\b/.test(
      norm
    )
  ) {
    return { status: 'answered', reply: "I don't have that data." };
  }

  // 1a. Today's bill count with owner/staff split ("how many bills today", "kitne bill bane aaj")
  if (
    /(how many bills|kitne bill|bill bane|today bills|bills today)/.test(norm) ||
    (/(aaj|today|innaikku|eroju|ivattu)/.test(norm) && /\bbills?\b/.test(norm))
  ) {
    const summary = computeTodaySummary(state.ledger);
    return {
      status: 'answered',
      reply: `${summary.billCount} bills today: ${summary.ownerBillCount} by Owner, ${summary.staffBillCount} by Counter Staff.`,
    };
  }

  // 1b. Today's sales & payment split ("Aaj kitna bika?", "sales today", "kitna sale")
  if (
    /(aaj|today|innaikku|intha naal|eroju|ivattu|innathe)/.test(norm) &&
    /(bika|sale|sales|sold|total|kamaai|vyapar|collection|split)/.test(norm)
  ) {
    const summary = computeTodaySummary(state.ledger);
    return {
      status: 'answered',
      reply: `Today's sales: ${formatRupees(summary.salesTotal)} rupees (${summary.billCount} bills). Cash ${formatRupees(summary.cashTotal)}, UPI ${formatRupees(summary.upiTotal)}, Udhaar ${formatRupees(summary.udhaarTotal)} rupees.`,
    };
  }

  if (/^(total )?(sales|sale|kitna bika|bika|cash upi udhaar)/.test(norm)) {
    const summary = computeTodaySummary(state.ledger);
    return {
      status: 'answered',
      reply: `Today's sales: ${formatRupees(summary.salesTotal)} rupees (${summary.billCount} bills). Cash ${formatRupees(summary.cashTotal)}, UPI ${formatRupees(summary.upiTotal)}, Udhaar ${formatRupees(summary.udhaarTotal)} rupees.`,
    };
  }

  // 2. Who owes the most ("Who owes me the most?", "highest udhaar", "sabse zyada")
  if (
    /(who owes|owes.*most|most.*owe|highest.*(udhaar|balance|due)|sabse zyada|max.*udhaar|top.*debtor)/.test(
      norm
    )
  ) {
    const debtors = state.customers.filter((c) => c.balance > 0);
    if (debtors.length === 0) {
      return { status: 'answered', reply: 'No customer owes any money right now.' };
    }
    const maxBal = Math.max(...debtors.map((c) => c.balance));
    const top = debtors.filter((c) => c.balance === maxBal);
    const names = top.map((c) => c.name).join(' and ');
    return {
      status: 'answered',
      reply: `${names} owes the most: ${formatRupees(maxBal)} rupees.`,
    };
  }

  // 3. Low stock items ("Which items are running low?", "low stock", "kam stock")
  if (/(running low|low stock|out of stock|kam stock|stock low|finished|khatam)/.test(norm)) {
    const lowItems = state.items
      .filter((it) => it.stock <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.stock - b.stock);

    if (lowItems.length === 0) {
      return {
        status: 'answered',
        reply: `No items are running low. All stock is above ${LOW_STOCK_THRESHOLD}.`,
      };
    }

    const list = lowItems.map((it) => `${it.name} (${it.stock} ${it.unit})`).join(', ');
    return {
      status: 'answered',
      reply: `Running low: ${list}.`,
    };
  }

  // 4. Customer balance query ("Deepak's balance", "Vikram's balance", "how much does Deepak owe")
  if (/(balance|udhaar|owe|owes|due|hisab|khata|baaki|baki)/.test(norm)) {
    const candidateName = norm
      .replace(
        /\b(what|is|the|how|much|does|do|check|show|tell|me|of|for|balance|udhaar|owe|owes|due|hisab|khata|baaki|baki|s)\b/g,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();

    if (!candidateName) {
      const debtors = state.customers.filter((c) => c.balance > 0);
      const totalDue = debtors.reduce((s, c) => s + c.balance, 0);
      return {
        status: 'answered',
        reply: `Total customer udhaar is ${formatRupees(totalDue)} rupees across ${debtors.length} customers.`,
      };
    }

    const matched = matchCustomer(candidateName, state.customers);
    if (matched.status === 'ambiguous') {
      return {
        status: 'ambiguous_customer',
        candidates: matched.candidates,
        firstName: matched.firstName,
        purpose: 'balance',
      };
    }
    if (matched.status === 'unknown') {
      return {
        status: 'answered',
        reply: `I don't have that data. No customer named ${candidateName} in the ledger.`,
      };
    }
    return {
      status: 'answered',
      reply: `${matched.customer.name}'s balance is ${formatRupees(matched.customer.balance)} rupees.`,
    };
  }

  // 5. Item price or stock query
  if (/(price|rate|cost|stock|left|kitna hai)/.test(norm)) {
    const candidateItem = norm
      .replace(/\b(what|is|the|price|rate|cost|stock|left|how|much|many|of|for|kitna|hai)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (candidateItem) {
      const matched = matchItem(candidateItem, state.items, state.learnedAliases);
      if (matched.status === 'exact' || matched.status === 'fuzzy') {
        const it = matched.item;
        return {
          status: 'answered',
          reply: `${it.name} is ${formatRupees(it.price)} rupees per ${it.unit}, stock ${it.stock} ${it.unit}.`,
        };
      }
      return {
        status: 'answered',
        reply: `I don't have that data. ${candidateItem} is not in the catalog.`,
      };
    }
  }

  // 6. Vague question -> one short clarifying question
  if (/(business|shop|report|status|summary|help|tell me|how is|kaisa)/.test(norm)) {
    return {
      status: 'clarify',
      reply: "Do you want today's sales, low stock items, or a customer's balance?",
    };
  }

  return { status: 'answered', reply: "I don't have that data." };
}
