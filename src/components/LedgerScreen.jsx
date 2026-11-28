import { LANGUAGE_BY_CODE } from '../data/dictionaries.js';
import { LOW_STOCK_THRESHOLD } from '../data/seedData.js';
import { computeTodaySummary, formatRupees } from '../engine/askYourShop.js';

/**
 * Owner-only Ledger screen showing today's sales split, customer udhaar balances,
 * simulated multilingual reminders, stock levels, learned aliases, and reset control.
 */
export default function LedgerScreen({
  state,
  onSendReminder,
  onResetDemo,
}) {
  const summary = computeTodaySummary(state.ledger);
  const aliasEntries = Object.entries(state.learnedAliases || {});

  return (
    <div className="screen-content">
      {/* Today's Sales & Split */}
      <section className="ledger-card" aria-label="Today's sales breakdown">
        <h2 className="section-heading">Today&apos;s Sales</h2>
        <div className="sales-total-big">₹{formatRupees(summary.salesTotal)}</div>
        <div className="split-grid">
          <div className="split-box">
            <span className="split-label">Cash</span>
            <strong className="split-val">₹{formatRupees(summary.cashTotal)}</strong>
          </div>
          <div className="split-box">
            <span className="split-label">UPI</span>
            <strong className="split-val">₹{formatRupees(summary.upiTotal)}</strong>
          </div>
          <div className="split-box split-box-warn">
            <span className="split-label">Udhaar</span>
            <strong className="split-val">₹{formatRupees(summary.udhaarTotal)}</strong>
          </div>
        </div>
        {summary.paymentsCollected > 0 && (
          <p className="ledger-subnote">
            Udhaar payments collected today: ₹{formatRupees(summary.paymentsCollected)}
          </p>
        )}
      </section>

      {/* Customer Dues & Simulated Reminders */}
      <section className="ledger-card" aria-label="Customer dues">
        <h2 className="section-heading">Customer Udhaar Dues</h2>
        <div className="customer-list">
          {state.customers.map((cust) => {
            const langName = LANGUAGE_BY_CODE[cust.preferredLang]?.label || 'English';
            return (
              <div key={cust.id} className="customer-row">
                <div>
                  <div className="customer-name">{cust.name}</div>
                  <div className="customer-meta">
                    Balance: <strong>₹{formatRupees(cust.balance)}</strong> · {langName}
                  </div>
                </div>
                <button
                  type="button"
                  className="reminder-btn"
                  onClick={() => onSendReminder(cust.id)}
                >
                  Send reminder to {cust.name}
                </button>
              </div>
            );
          })}
        </div>

        {state.lastReminder && (
          <div className="simulated-reminder" role="status">
            <div className="reminder-header">
              Simulated Message to {state.lastReminder.customerName} (
              {LANGUAGE_BY_CODE[state.lastReminder.lang]?.label || 'English'})
            </div>
            <p className="reminder-body">{state.lastReminder.message}</p>
          </div>
        )}
      </section>

      {/* Recent Ledger Transactions */}
      <section className="ledger-card" aria-label="Recent transactions">
        <h2 className="section-heading">Saved Transactions ({state.ledger.length})</h2>
        {state.ledger.length === 0 ? (
          <p className="empty-text">No bills or payments saved yet.</p>
        ) : (
          <ul className="tx-list">
            {state.ledger.slice(0, 10).map((entry) => (
              <li key={entry.id} className="tx-item">
                {entry.kind === 'bill' ? (
                  <span>
                    Bill · {entry.paymentMode.toUpperCase()}
                    {entry.customerName ? ` (${entry.customerName})` : ''} —{' '}
                    <strong>₹{formatRupees(entry.total)}</strong>
                  </span>
                ) : (
                  <span>
                    Payment · {entry.customerName} —{' '}
                    <strong>₹{formatRupees(entry.amount)}</strong>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Inventory & Stock */}
      <section className="ledger-card" aria-label="Inventory stock">
        <h2 className="section-heading">Stock ({state.items.length} items)</h2>
        <div className="stock-grid">
          {state.items.map((item) => {
            const isLow = item.stock <= LOW_STOCK_THRESHOLD;
            return (
              <div
                key={item.id}
                className={`stock-chip ${isLow ? 'stock-chip-low' : ''}`}
              >
                <span className="stock-name">{item.name}</span>
                <span>
                  ₹{formatRupees(item.price)}/{item.unit} ·{' '}
                  <strong>
                    {formatRupees(item.stock)} {item.unit}
                  </strong>
                  {isLow ? ' LOW' : ''}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {aliasEntries.length > 0 && (
        <section className="ledger-card" aria-label="Remembered aliases">
          <h2 className="section-heading">Remembered Aliases</h2>
          <ul className="tx-list">
            {aliasEntries.map(([alias, itemId]) => {
              const target = state.items.find((it) => it.id === itemId);
              return (
                <li key={alias} className="tx-item">
                  &ldquo;{alias}&rdquo; → {target ? target.name : itemId}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <button type="button" className="reset-demo-btn" onClick={onResetDemo}>
        Reset Seed Data
      </button>
    </div>
  );
}
