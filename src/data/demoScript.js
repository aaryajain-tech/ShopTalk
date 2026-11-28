/**
 * Deterministic offline Demo Mode script.
 * Demonstrates: a multi-item bill, a correction, udhaar, three Ask Your Shop queries,
 * and one deliberate failure (a customer name not in the ledger).
 */

export const DEMO_STEPS = [
  {
    id: 'bill',
    title: '1. Voice Bill (Mixed Items)',
    command: '2 kg rice, 1 surf excel, 3 Parle-G',
    note: 'Builds draft bill: 2x60 + 20 + 3x10 = Rs 170',
  },
  {
    id: 'correction',
    title: '2. Bill Correction',
    command: 'make rice 3 kg',
    note: 'Updates Rice to 3 kg -> new total Rs 230',
  },
  {
    id: 'done',
    title: '3. Finish Draft Bill',
    command: 'done',
    note: 'Prompts for Cash, UPI, or Udhaar before saving',
  },
  {
    id: 'udhaar_request',
    title: '4. Charge to Udhaar',
    command: "Put on Deepak's account",
    note: 'Reads back Deepak and Rs 230, waits for confirmation',
  },
  {
    id: 'udhaar_confirm',
    title: '5. Spoken Confirmation',
    command: 'yes',
    note: 'Saves bill, updates stock, Deepak balance becomes Rs 542',
  },
  {
    id: 'ask_sales',
    title: '6. Ask Your Shop — Sales Split',
    command: 'Aaj kitna bika?',
    note: 'Returns today’s sales with Cash/UPI/Udhaar split from ledger',
  },
  {
    id: 'ask_most',
    title: '7. Ask Your Shop — Highest Debtor',
    command: 'Who owes me the most?',
    note: 'Returns Deepak as highest balance',
  },
  {
    id: 'ask_low',
    title: '8. Ask Your Shop — Low Stock',
    command: 'Which items are running low?',
    note: 'Lists items at or below stock threshold',
  },
  {
    id: 'ask_missing',
    title: '9. Deliberate Failure — Unknown Name',
    command: "Vikram's balance",
    note: 'Demonstrates honest handling when a name is not in the ledger',
  },
];
