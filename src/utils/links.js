/**
 * Pure URL and report-text builders for WhatsApp and SMS share links.
 * No external API keys or servers required.
 */

export function canSendReminder(customer) {
  return Boolean(customer && Number(customer.balance) > 0);
}

export function sanitizePhoneNumber(phone) {
  if (!phone || typeof phone !== 'string') return '';
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppLink(phone, message) {
  const digits = sanitizePhoneNumber(phone);
  const encoded = encodeURIComponent(message || '');
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildSmsLink(phone, message) {
  const digits = sanitizePhoneNumber(phone);
  const encoded = encodeURIComponent(message || '');
  return `sms:${digits}?body=${encoded}`;
}

function formatMoney(amount) {
  const rounded = Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/**
 * Formats today's daily sales & owner/staff bill split for WhatsApp/SMS sharing.
 */
export function buildDailyReportMessage(summary) {
  return (
    `ShopTalk Daily Report: ${summary.billCount} bills today ` +
    `(${summary.ownerBillCount} Owner, ${summary.staffBillCount} Staff). ` +
    `Total sales Rs ${formatMoney(summary.salesTotal)} ` +
    `(Cash Rs ${formatMoney(summary.cashTotal)}, ` +
    `UPI Rs ${formatMoney(summary.upiTotal)}, ` +
    `Udhaar Rs ${formatMoney(summary.udhaarTotal)}).`
  );
}
