import { formatRupees } from '../engine/askYourShop.js';

/**
 * Interactive confirmation and disambiguation prompt card.
 * Every button executes a real voice-equivalent choice and returns focus to the input box.
 */
export default function PendingPrompt({
  pendingAction,
  customers,
  onCommand,
  onPickCandidate,
  onSelectPayment,
}) {
  if (!pendingAction) return null;

  if (pendingAction.type === 'DISAMBIGUATE_ITEM') {
    return (
      <section className="prompt-card" aria-label="Choose item">
        <h3 className="prompt-title">Choose exact item:</h3>
        <div className="prompt-btn-grid">
          {pendingAction.candidates.map((item) => (
            <button
              key={item.id}
              type="button"
              className="big-choice-btn"
              onClick={() => onPickCandidate(item.id)}
            >
              {item.name} — ₹{formatRupees(item.price)}/{item.unit}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="cancel-choice-btn"
          onClick={() => onCommand('no')}
        >
          Cancel
        </button>
      </section>
    );
  }

  if (pendingAction.type === 'DISAMBIGUATE_CUSTOMER') {
    return (
      <section className="prompt-card" aria-label="Choose customer">
        <h3 className="prompt-title">Which {pendingAction.firstName}?</h3>
        <div className="prompt-btn-grid">
          {pendingAction.candidates.map((cust) => (
            <button
              key={cust.id}
              type="button"
              className="big-choice-btn"
              onClick={() => onPickCandidate(cust.id)}
            >
              {cust.name} (Due ₹{formatRupees(cust.balance)})
            </button>
          ))}
        </div>
        <button
          type="button"
          className="cancel-choice-btn"
          onClick={() => onCommand('no')}
        >
          Cancel
        </button>
      </section>
    );
  }

  if (pendingAction.type === 'PAYMENT_CHOICE') {
    return (
      <section className="prompt-card" aria-label="Select payment mode">
        <h3 className="prompt-title">
          Total ₹{formatRupees(pendingAction.total)} — Cash, UPI, or Udhaar?
        </h3>
        <div className="prompt-btn-grid">
          <button
            type="button"
            className="big-choice-btn"
            onClick={() => onSelectPayment('cash')}
          >
            Cash
          </button>
          <button
            type="button"
            className="big-choice-btn"
            onClick={() => onSelectPayment('upi')}
          >
            UPI
          </button>
          <button
            type="button"
            className="big-choice-btn big-choice-warn"
            onClick={() => onCommand('udhaar')}
          >
            Udhaar
          </button>
        </div>
        <button
          type="button"
          className="cancel-choice-btn"
          onClick={() => onCommand('no')}
        >
          Back to Draft
        </button>
      </section>
    );
  }

  if (pendingAction.type === 'UDHAAR_CUSTOMER_PROMPT') {
    return (
      <section className="prompt-card" aria-label="Choose udhaar customer">
        <h3 className="prompt-title">Say or tap customer account:</h3>
        <div className="prompt-btn-grid">
          {customers.map((cust) => (
            <button
              key={cust.id}
              type="button"
              className="big-choice-btn"
              onClick={() => onCommand(cust.name)}
            >
              {cust.name} (₹{formatRupees(cust.balance)})
            </button>
          ))}
        </div>
        <button
          type="button"
          className="cancel-choice-btn"
          onClick={() => onCommand('no')}
        >
          Cancel
        </button>
      </section>
    );
  }

  if (pendingAction.type === 'UNKNOWN_ITEM_PRICE') {
    return (
      <section className="prompt-card" aria-label="Unknown item price">
        <h3 className="prompt-title">
          Unknown item: {pendingAction.itemName}
        </h3>
        <p className="prompt-subtext">
          Speak or type the price in rupees (e.g. &ldquo;15 rupees&rdquo;) or say &ldquo;same as Rice&rdquo;.
        </p>
        <button
          type="button"
          className="cancel-choice-btn"
          onClick={() => onCommand('no')}
        >
          Cancel
        </button>
      </section>
    );
  }

  // Yes / No confirmations (Udhaar, Payment, Large Order, Alias)
  return (
    <section className="prompt-card" aria-label="Confirmation required">
      <h3 className="prompt-title">Confirm action by voice (&ldquo;yes&rdquo;) or tap:</h3>
      <div className="prompt-btn-grid">
        <button
          type="button"
          className="big-choice-btn"
          onClick={() => onCommand('yes')}
        >
          Yes, Confirm
        </button>
        <button
          type="button"
          className="cancel-choice-btn"
          onClick={() => onCommand('no')}
        >
          No, Cancel
        </button>
      </div>
    </section>
  );
}
