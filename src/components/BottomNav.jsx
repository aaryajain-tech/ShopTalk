import { UI_LABELS } from '../data/dictionaries.js';

/**
 * Bottom navigation bar for Home, Bill, and Ledger screens.
 */
export default function BottomNav({
  activeScreen,
  language,
  draftCount,
  onNavigate,
}) {
  const labels = UI_LABELS[language] || UI_LABELS.en;

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button
        type="button"
        className={`nav-btn ${activeScreen === 'home' ? 'nav-btn-active' : ''}`}
        onClick={() => onNavigate('home')}
      >
        {labels.home}
      </button>

      <button
        type="button"
        className={`nav-btn ${activeScreen === 'bill' ? 'nav-btn-active' : ''}`}
        onClick={() => onNavigate('bill')}
      >
        {labels.bill}
        {draftCount > 0 ? ` (${draftCount})` : ''}
      </button>

      <button
        type="button"
        className={`nav-btn ${activeScreen === 'ledger' ? 'nav-btn-active' : ''}`}
        onClick={() => onNavigate('ledger')}
      >
        {labels.ledger}
      </button>
    </nav>
  );
}
