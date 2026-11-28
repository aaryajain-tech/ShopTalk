import { useCallback, useEffect, useRef, useState } from 'react';
import BillScreen from './components/BillScreen.jsx';
import BottomNav from './components/BottomNav.jsx';
import HomeScreen from './components/HomeScreen.jsx';
import LedgerScreen from './components/LedgerScreen.jsx';
import { DEMO_STEPS } from './data/demoScript.js';
import { buildReminderMessage } from './data/dictionaries.js';
import { isGeminiEnabled, normalizeWithGemini } from './engine/geminiFallback.js';
import { parseUtterance } from './engine/sentenceParser.js';
import { executeIntent } from './engine/shopReducer.js';
import { createInitialState, loadState, saveState } from './utils/storage.js';
import { speakReply, translateReplyForLang } from './voice/speechReply.js';
import { useVoiceInput } from './voice/useVoiceInput.js';

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeScreen, setActiveScreen] = useState('home');
  const [recognisedText, setRecognisedText] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [localizedReply, setLocalizedReply] = useState('');
  const [demoIndex, setDemoIndex] = useState(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const demoTimerRef = useRef(null);
  const geminiEnabled = isGeminiEnabled();

  useEffect(() => {
    saveState(state);
  }, [state]);

  const stopDemoTimer = useCallback(() => {
    if (demoTimerRef.current) {
      clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopDemoTimer();
  }, [stopDemoTimer]);

  const presentReply = useCallback((text, langCode) => {
    setReplyText(text);
    const { localizedText } = speakReply(text, langCode);
    setLocalizedReply(localizedText);
  }, []);

  const runCommand = useCallback(
    async (rawText) => {
      const current = stateRef.current;
      // Always display recognised text before acting on it
      setRecognisedText(rawText);

      let intent = parseUtterance(rawText, current);

      // Optional Gemini fallback only if VITE_GEMINI_KEY is configured and rule engine failed
      if (intent.type === 'LOW_CONFIDENCE' && geminiEnabled && rawText.trim()) {
        const rewritten = await normalizeWithGemini(
          rawText,
          current.items.map((it) => it.name)
        );
        if (rewritten) {
          intent = parseUtterance(rewritten, stateRef.current);
        }
      }

      const outcome = executeIntent(intent, stateRef.current);
      stateRef.current = outcome.nextState;
      setState(outcome.nextState);
      presentReply(outcome.reply, outcome.nextState.language);

      if (outcome.switchScreen) {
        if (outcome.switchScreen === 'ledger' && outcome.nextState.role !== 'owner') {
          return;
        }
        setActiveScreen(outcome.switchScreen);
      }
    },
    [geminiEnabled, presentReply]
  );

  const voice = useVoiceInput({
    language: state.language,
    activeScreen,
    autoSubmitMs: state.autoSubmitMs,
    onCommand: runCommand,
  });

  const handleAutoSubmitChange = (nextMs) => {
    setState((prev) => {
      const updated = { ...prev, autoSubmitMs: nextMs };
      stateRef.current = updated;
      return updated;
    });
    voice.refocusInput();
  };

  const handleRoleChange = (nextRole) => {
    stopDemoTimer();
    setDemoIndex(null);
    setState((prev) => {
      const updated = { ...prev, role: nextRole, pendingAction: null };
      stateRef.current = updated;
      return updated;
    });
    if (nextRole !== 'owner' && activeScreen === 'ledger') {
      setActiveScreen('home');
    }
    presentReply(
      nextRole === 'owner' ? 'Owner mode active.' : 'Counter staff mode active.',
      stateRef.current.language
    );
    voice.refocusInput();
  };

  const handleLanguageChange = (nextLang) => {
    setState((prev) => {
      const updated = { ...prev, language: nextLang };
      stateRef.current = updated;
      return updated;
    });
    if (replyText) {
      setLocalizedReply(translateReplyForLang(replyText, nextLang));
    }
    voice.refocusInput();
  };

  const handlePickCandidate = (candidateId) => {
    const outcome = executeIntent(
      { type: 'PICK_DISAMBIGUATION', candidateId },
      stateRef.current
    );
    stateRef.current = outcome.nextState;
    setState(outcome.nextState);
    presentReply(outcome.reply, outcome.nextState.language);
    if (outcome.switchScreen) {
      setActiveScreen(outcome.switchScreen);
    }
    voice.refocusInput();
  };

  const handleSelectPayment = (mode) => {
    const outcome = executeIntent(
      { type: 'SELECT_PAYMENT_MODE', mode },
      stateRef.current
    );
    stateRef.current = outcome.nextState;
    setState(outcome.nextState);
    presentReply(outcome.reply, outcome.nextState.language);
    voice.refocusInput();
  };

  const handleSendReminder = (customerId) => {
    const current = stateRef.current;
    if (current.role !== 'owner') {
      presentReply('Please ask the owner', current.language);
      return;
    }
    const cust = current.customers.find((c) => c.id === customerId);
    if (!cust) return;
    const message = buildReminderMessage(cust);
    setState((prev) => ({
      ...prev,
      lastReminder: {
        customerId: cust.id,
        customerName: cust.name,
        lang: cust.preferredLang,
        message,
      },
    }));
    presentReply(
      `Simulated reminder shown for ${cust.name}. Balance is ${cust.balance} rupees.`,
      current.language
    );
  };

  const handleResetDemo = () => {
    stopDemoTimer();
    setDemoIndex(null);
    const fresh = createInitialState();
    stateRef.current = fresh;
    setState(fresh);
    setRecognisedText(null);
    presentReply('Seed data restored.', fresh.language);
    setActiveScreen('home');
  };

  const executeDemoStep = useCallback(
    async (index) => {
      const step = DEMO_STEPS[index];
      if (!step) {
        setDemoIndex(null);
        stopDemoTimer();
        return;
      }
      setDemoIndex(index);
      await runCommand(step.command);

      if (index < DEMO_STEPS.length - 1) {
        stopDemoTimer();
        demoTimerRef.current = setTimeout(() => {
          executeDemoStep(index + 1);
        }, 2500);
      }
    },
    [runCommand, stopDemoTimer]
  );

  const handleStartDemo = () => {
    stopDemoTimer();
    const prepared = {
      ...stateRef.current,
      role: 'owner',
      draftBill: [],
      pendingAction: null,
    };
    stateRef.current = prepared;
    setState(prepared);
    setActiveScreen('home');
    executeDemoStep(0);
    voice.refocusInput();
  };

  const handleNextDemoStep = () => {
    stopDemoTimer();
    if (demoIndex === null) return;
    if (demoIndex >= DEMO_STEPS.length - 1) {
      setDemoIndex(null);
    } else {
      executeDemoStep(demoIndex + 1);
    }
    voice.refocusInput();
  };

  const handleStopDemo = () => {
    stopDemoTimer();
    setDemoIndex(null);
    voice.refocusInput();
  };

  const handleNavigate = (screen) => {
    if (screen === 'ledger' && stateRef.current.role !== 'owner') {
      presentReply('Please ask the owner', stateRef.current.language);
      voice.refocusInput();
      return;
    }
    setActiveScreen(screen);
  };

  return (
    <div
      className="app-shell"
      onClick={(e) => {
        if (
          (activeScreen === 'home' || activeScreen === 'bill') &&
          e.target.tagName !== 'BUTTON' &&
          e.target.tagName !== 'TEXTAREA' &&
          e.target.tagName !== 'SELECT' &&
          e.target.tagName !== 'OPTION'
        ) {
          voice.refocusInput();
        }
      }}
    >
      <header className="app-header">
        <div className="header-top">
          <div>
            <h1 className="brand-title">ShopTalk</h1>
            <p className="brand-tagline">Speak your bills. Track your udhaar.</p>
          </div>
          <span className="role-badge">
            {state.role === 'owner' ? 'Owner' : 'Staff'}
          </span>
        </div>
      </header>

      <main className="app-main">
        {activeScreen === 'home' && (
          <HomeScreen
            state={state}
            voice={voice}
            recognisedText={recognisedText}
            replyText={replyText}
            localizedReply={localizedReply}
            geminiEnabled={geminiEnabled}
            demoIndex={demoIndex}
            onRoleChange={handleRoleChange}
            onLanguageChange={handleLanguageChange}
            onAutoSubmitChange={handleAutoSubmitChange}
            onCommand={(cmd) => {
              runCommand(cmd);
              voice.refocusInput();
            }}
            onPickCandidate={handlePickCandidate}
            onSelectPayment={handleSelectPayment}
            onStartDemo={handleStartDemo}
            onNextDemoStep={handleNextDemoStep}
            onStopDemo={handleStopDemo}
            onOpenBill={() => setActiveScreen('bill')}
          />
        )}

        {activeScreen === 'bill' && (
          <BillScreen
            state={state}
            voice={voice}
            recognisedText={recognisedText}
            replyText={replyText}
            localizedReply={localizedReply}
            geminiEnabled={geminiEnabled}
            onAutoSubmitChange={handleAutoSubmitChange}
            onCommand={(cmd) => {
              runCommand(cmd);
              voice.refocusInput();
            }}
            onPickCandidate={handlePickCandidate}
            onSelectPayment={handleSelectPayment}
          />
        )}

        {activeScreen === 'ledger' && state.role === 'owner' && (
          <LedgerScreen
            state={state}
            onSendReminder={handleSendReminder}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      <BottomNav
        activeScreen={activeScreen}
        language={state.language}
        draftCount={state.draftBill.length}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
