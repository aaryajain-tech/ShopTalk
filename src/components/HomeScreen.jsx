import { LANGUAGES, UI_LABELS } from '../data/dictionaries.js';
import { DEMO_STEPS } from '../data/demoScript.js';
import { computeTodaySummary, formatRupees } from '../engine/askYourShop.js';
import { computeDraftTotal } from '../engine/shopReducer.js';
import PendingPrompt from './PendingPrompt.jsx';
import VoiceBar from './VoiceBar.jsx';

/**
 * Primary ShopTalk Home screen with Role Toggle, Language Picker,
 * Today's Total, Always-Focused Wispr Flow Input, Mic Backup, Undo, and Demo Mode.
 */
export default function HomeScreen({
  state,
  voice,
  recognisedText,
  replyText,
  localizedReply,
  geminiEnabled,
  demoIndex,
  onRoleChange,
  onLanguageChange,
  onAutoSubmitChange,
  onCommand,
  onPickCandidate,
  onSelectPayment,
  onStartDemo,
  onNextDemoStep,
  onStopDemo,
  onOpenBill,
}) {
  const labels = UI_LABELS[state.language] || UI_LABELS.en;
  const today = computeTodaySummary(state.ledger);
  const draftTotal = computeDraftTotal(state.draftBill);
  const activeDemoStep = demoIndex !== null ? DEMO_STEPS[demoIndex] : null;

  return (
    <div className="screen-content">
      {/* Role Toggle (no login) */}
      <section className="card-row" aria-label="Role switch">
        <button
          type="button"
          className={`toggle-btn ${state.role === 'owner' ? 'toggle-btn-active' : ''}`}
          onClick={() => onRoleChange('owner')}
        >
          {labels.owner}
        </button>
        <button
          type="button"
          className={`toggle-btn ${state.role === 'staff' ? 'toggle-btn-active' : ''}`}
          onClick={() => onRoleChange('staff')}
        >
          {labels.staff}
        </button>
      </section>

      {/* Language Picker */}
      <section className="lang-picker" aria-label="Language picker">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            type="button"
            className={`lang-btn ${state.language === lang.code ? 'lang-btn-active' : ''}`}
            onClick={() => onLanguageChange(lang.code)}
          >
            {lang.label}
          </button>
        ))}
      </section>

      {/* Today's Total + Live Draft Pill */}
      <section className="summary-strip" aria-label="Today summary">
        <div>
          <div className="summary-label">{labels.todayTotal}</div>
          <div className="summary-amount">₹{formatRupees(today.salesTotal)}</div>
        </div>
        {state.draftBill.length > 0 && (
          <button type="button" className="draft-pill-btn" onClick={onOpenBill}>
            Draft: {state.draftBill.length} items · ₹{formatRupees(draftTotal)}
          </button>
        )}
      </section>

      <VoiceBar
        language={state.language}
        voice={voice}
        autoSubmitMs={state.autoSubmitMs}
        onAutoSubmitChange={onAutoSubmitChange}
        recognisedText={recognisedText}
        replyText={replyText}
        localizedReply={localizedReply}
        geminiEnabled={geminiEnabled}
        onClearError={voice.clearSpeechError}
      />

      <PendingPrompt
        pendingAction={state.pendingAction}
        customers={state.customers}
        onCommand={onCommand}
        onPickCandidate={onPickCandidate}
        onSelectPayment={onSelectPayment}
      />

      {/* Demo Mode & Undo Controls */}
      <section className="action-row" aria-label="Quick actions">
        <button
          type="button"
          className="demo-btn"
          onClick={demoIndex === null ? onStartDemo : onNextDemoStep}
        >
          {demoIndex === null
            ? labels.demoMode
            : demoIndex < DEMO_STEPS.length - 1
              ? `Next Demo Step (${demoIndex + 1}/${DEMO_STEPS.length})`
              : 'Finish Demo'}
        </button>

        <button
          type="button"
          className="undo-btn"
          onClick={() => onCommand('undo')}
        >
          {labels.undo}
        </button>
      </section>

      {activeDemoStep && (
        <section className="demo-panel" aria-label="Demo script progress">
          <div className="demo-panel-header">
            <strong>{activeDemoStep.title}</strong>
            <button type="button" className="demo-stop-btn" onClick={onStopDemo}>
              Stop Demo
            </button>
          </div>
          <div className="demo-command">Spoken: &ldquo;{activeDemoStep.command}&rdquo;</div>
          <div className="demo-note">{activeDemoStep.note}</div>
        </section>
      )}
    </div>
  );
}
