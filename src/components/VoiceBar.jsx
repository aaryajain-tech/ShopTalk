import { UI_LABELS } from '../data/dictionaries.js';
import { AUTO_SUBMIT_OPTIONS } from '../utils/storage.js';

/**
 * Shared always-focused Wispr Flow text box, backup Web Speech mic button,
 * configurable auto-submit pause, recognised text banner, reply box, and status notes.
 */
export default function VoiceBar({
  language,
  voice,
  autoSubmitMs,
  onAutoSubmitChange,
  recognisedText,
  replyText,
  localizedReply,
  geminiEnabled,
  onClearError,
}) {
  const labels = UI_LABELS[language] || UI_LABELS.en;
  const showLocalizedSubline =
    language !== 'en' && localizedReply && localizedReply !== replyText;

  return (
    <section className="voice-section" aria-label="Voice and dictation input">
      <div className="voice-input-row">
        <textarea
          ref={voice.inputRef}
          className="wispr-input"
          rows={2}
          value={voice.inputValue}
          onChange={voice.handleInputChange}
          onCompositionStart={voice.handleCompositionStart}
          onCompositionEnd={voice.handleCompositionEnd}
          onKeyDown={voice.handleInputKeyDown}
          placeholder={labels.speakPlaceholder}
          aria-label="Wispr Flow voice text input"
          autoFocus
        />
        <div className="voice-btn-col">
          <button
            type="button"
            className={`mic-btn ${voice.isListening ? 'mic-btn-active' : ''}`}
            onClick={voice.isListening ? voice.stopListening : voice.startListening}
            aria-label={voice.isListening ? 'Stop microphone' : 'Start microphone'}
          >
            {!voice.speechSupported ? 'No Mic' : voice.isListening ? 'Stop' : 'Mic'}
          </button>
          <button
            type="button"
            className="send-btn"
            onClick={voice.submitNow}
            aria-label="Submit command"
          >
            Go
          </button>
        </div>
      </div>

      <div className="pause-config-row">
        <label htmlFor="pause-select" className="pause-label">
          Auto-send pause:
        </label>
        <select
          id="pause-select"
          className="pause-select"
          value={autoSubmitMs}
          onChange={(e) => onAutoSubmitChange(Number(e.target.value))}
        >
          {AUTO_SUBMIT_OPTIONS.map((opt) => (
            <option key={opt.ms} value={opt.ms}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {!voice.speechSupported && (
        <div className="error-banner" role="status">
          <span>
            Browser voice mic is unavailable here. Wispr Flow / text input works normally.
          </span>
        </div>
      )}

      {voice.isListening && (
        <div className="listening-banner" role="status">
          <span className="pulse-dot" aria-hidden="true" />
          <span>{labels.listening}</span>
        </div>
      )}

      {voice.speechError && (
        <div className="error-banner" role="alert">
          <span>{voice.speechError}</span>
          {voice.speechSupported && (
            <button
              type="button"
              className="retry-btn"
              onClick={() => {
                onClearError();
                voice.startListening();
              }}
            >
              {labels.retry}
            </button>
          )}
        </div>
      )}

      {recognisedText !== null && (
        <div className="recognised-box" aria-live="polite">
          <span className="recognised-label">{labels.recognised}:</span>{' '}
          <span className="recognised-value">
            {recognisedText ? `"${recognisedText}"` : '(empty)'}
          </span>
        </div>
      )}

      {replyText && (
        <div className="reply-box" role="status" aria-live="polite">
          <div className="reply-main">{replyText}</div>
          {showLocalizedSubline && (
            <div className="reply-localized">{localizedReply}</div>
          )}
        </div>
      )}

      {!geminiEnabled && (
        <p className="ai-note">AI key not set, using basic mode</p>
      )}
    </section>
  );
}
