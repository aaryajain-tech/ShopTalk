import { useEffect, useRef } from 'react';
import { UI_LABELS } from '../data/dictionaries.js';
import { DEMO_STEPS } from '../data/demoScript.js';
import { computeTodaySummary, formatRupees } from '../engine/askYourShop.js';
import { computeDraftTotal } from '../engine/shopReducer.js';
import PendingPrompt from './PendingPrompt.jsx';
import VoiceBar from './VoiceBar.jsx';

/**
 * Simplified Home screen showing only: Today's Total, the always-focused Wispr text box + Mic,
 * active confirmation prompts (when pending), and Demo Mode (chat transcript).
 */
export default function HomeScreen({
  state,
  voice,
  recognisedText,
  replyText,
  localizedReply,
  geminiEnabled,
  demoChat,
  onCommand,
  onPickCandidate,
  onSelectPayment,
  onStartDemo,
  onNextDemoStep,
  onToggleDemoAutoPlay,
  onStopDemo,
  onOpenBill,
}) {
  const labels = UI_LABELS[state.language] || UI_LABELS.en;
  const today = computeTodaySummary(state.ledger);
  const draftTotal = computeDraftTotal(state.draftBill);
  const chatScrollRef = useRef(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [demoChat?.messages?.length, demoChat?.phase]);

  return (
    <div className="screen-content">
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

      {/* Demo Mode Trigger or Interactive Demo Chat */}
      {!demoChat ? (
        <button type="button" className="demo-btn" onClick={onStartDemo}>
          {labels.demoMode}
        </button>
      ) : (
        <section className="demo-chat-card" aria-label="Demo Mode chat">
          <div className="demo-chat-header">
            <span className="demo-step-counter">
              Step {demoChat.stepIndex + 1} / {DEMO_STEPS.length}
            </span>
            <div className="demo-header-actions">
              <button
                type="button"
                className={`demo-auto-btn ${demoChat.autoPlay ? 'demo-auto-btn-on' : ''}`}
                onClick={onToggleDemoAutoPlay}
              >
                {demoChat.autoPlay ? 'Auto: On' : 'Auto: Off'}
              </button>
              <button type="button" className="demo-stop-btn" onClick={onStopDemo}>
                Stop
              </button>
            </div>
          </div>

          <div ref={chatScrollRef} className="demo-chat-messages" aria-live="polite">
            {demoChat.messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-bubble-row ${
                  msg.sender === 'shopkeeper' ? 'chat-row-user' : 'chat-row-bot'
                }`}
              >
                <div
                  className={`chat-bubble ${
                    msg.sender === 'shopkeeper' ? 'chat-bubble-user' : 'chat-bubble-bot'
                  }`}
                >
                  <div className="chat-sender">
                    {msg.sender === 'shopkeeper' ? 'Shopkeeper' : 'ShopTalk'}
                  </div>
                  <div className="chat-text">{msg.text}</div>
                  {msg.localizedText && msg.localizedText !== msg.text && (
                    <div className="chat-localized">{msg.localizedText}</div>
                  )}
                </div>
              </div>
            ))}

            {demoChat.phase === 'thinking' && (
              <div className="chat-bubble-row chat-row-bot">
                <div className="chat-bubble chat-bubble-bot chat-thinking">
                  ShopTalk replying…
                </div>
              </div>
            )}
          </div>

          <div className="demo-chat-footer">
            <button
              type="button"
              className="demo-next-btn"
              disabled={demoChat.phase === 'thinking'}
              onClick={onNextDemoStep}
            >
              {demoChat.phase === 'thinking'
                ? 'Wait 1.5s…'
                : demoChat.stepIndex < DEMO_STEPS.length - 1
                  ? 'Next'
                  : 'Finish Demo'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
