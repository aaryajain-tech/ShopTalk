import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LANGUAGES } from '../data/dictionaries.js';
import ShopTalkLogo from './ShopTalkLogo.jsx';
import '../styles/gsap-landing.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * WordPopText: Splits strings into individual word spans
 * to enable GSAP kinetic pop-up spring animations.
 */
function WordPopText({ text, className = '' }) {
  if (!text) return null;
  const words = text.split(' ');
  return (
    <span className={`has-word-pop ${className}`}>
      {words.map((word, index) => (
        <span key={index} className="word-pop">
          {word}{index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}

// 3-to-4 word feature highlights for the infinite marquee
const MARQUEE_FEATURES = [
  { tag: 'Speed', text: 'Bolte Hi Bill Taiyar' },
  { tag: 'Voice', text: 'Voice-First Fast Billing' },
  { tag: 'Udhaar', text: '1-Tap WhatsApp Reminders' },
  { tag: 'Privacy', text: 'Zero Cloud Data Leak' },
  { tag: 'Offline', text: '100% Offline Device Safe' },
  { tag: 'Languages', text: 'Tamil Telugu Hindi Supported' },
  { tag: 'Free', text: 'Zero Monthly Subscription Fees' },
  { tag: 'Reports', text: 'Instant Daily Sales Summary' },
  { tag: 'Setup', text: 'Bina App Install Chalu' },
  { tag: 'Bahi-Khata', text: 'Smart Customer Credit Ledger' },
];

// Preset interactive Kirana scenarios for the live hero simulator
const SIM_SCENARIOS = [
  {
    id: 'groceries',
    label: 'Bill & Udhaar',
    speaker: 'Shopkeeper (Voice Input)',
    speech: 'Do kilo chawal, ek Surf Excel, Raju udhaar paanch sau rupaye',
    items: [
      { name: 'Rice (Chawal) 2 kg', price: '₹120' },
      { name: 'Surf Excel 1 pkt', price: '₹145' },
    ],
    total: 265,
    khataTag: 'Raju Udhaar +₹500 Logged',
    khataColor: 'var(--color-pink)',
  },
  {
    id: 'cash_bill',
    label: 'Cash Counter',
    speaker: 'Staff Counter (Voice)',
    speech: 'Paanch kilo atta, do packet Maggie, cash payment',
    items: [
      { name: 'Aashirvaad Atta 5 kg', price: '₹225' },
      { name: 'Maggie Noodles 2 pkts', price: '₹28' },
    ],
    total: 253,
    khataTag: 'Cash Paid · Bill Closed',
    khataColor: 'var(--color-shockingly-green)',
  },
  {
    id: 'hisaab_ai',
    label: 'Dukaan AI',
    speaker: 'Owner Query',
    speech: 'Aaj kitna bika? Kitne bill bane aaj?',
    items: [
      { name: 'Total Bills Today', price: '28 bills' },
      { name: 'Cash ₹3,100 · UPI ₹1,750', price: '₹4,850' },
    ],
    total: 4850,
    khataTag: 'WhatsApp Report Ready',
    khataColor: 'var(--color-turmeric-gold)',
  },
];

export default function LandingScreen({
  language,
  profile,
  onLanguageChange,
  onContinueGuest,
  onSaveProfile,
  onTryDemo,
}) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('shoptalk_theme') || 'dark';
  });
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [ownerName, setOwnerName] = useState(profile?.ownerName || '');
  const [shopName, setShopName] = useState(profile?.shopName || '');

  // Live Simulator State
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);
  const [typedSpeech, setTypedSpeech] = useState('');
  const [animatedTotal, setAnimatedTotal] = useState(SIM_SCENARIOS[0].total);

  const rootRef = useRef(null);
  const heroRef = useRef(null);
  const orb1Ref = useRef(null);
  const orb2Ref = useRef(null);
  const cursorSpotRef = useRef(null);
  const eqBarsRef = useRef([]);
  const horizontalTrackRef = useRef(null);
  const horizontalSectionRef = useRef(null);
  const receiptBoxRef = useRef(null);

  // Sync theme attribute
  useEffect(() => {
    localStorage.setItem('shoptalk_theme', theme);
    if (rootRef.current) {
      rootRef.current.setAttribute('data-theme', theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // 1. Interactive Cursor Spotlight Follower
  useEffect(() => {
    const spot = cursorSpotRef.current;
    if (!spot) return;

    const xTo = gsap.quickTo(spot, 'x', { duration: 0.6, ease: 'power3.out' });
    const yTo = gsap.quickTo(spot, 'y', { duration: 0.6, ease: 'power3.out' });

    const handlePointerMove = (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
    };

    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  // 2. Audio Equalizer Continuous GSAP Animation
  useEffect(() => {
    const bars = eqBarsRef.current.filter(Boolean);
    if (!bars.length) return;

    const tweens = bars.map((bar, i) => {
      return gsap.to(bar, {
        height: () => `${gsap.utils.random(4, 22)}px`,
        duration: 0.2 + (i % 3) * 0.08,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut',
        delay: i * 0.04,
      });
    });

    return () => tweens.forEach((t) => t.kill());
  }, []);

  // 3. Run Scenario Sequence (Typewriter + Number Ticker + Receipt Animation)
  const runScenario = (index) => {
    setActiveScenarioIdx(index);
    const scenario = SIM_SCENARIOS[index];
    const fullText = scenario.speech;

    // Reset typewriter text
    setTypedSpeech('');

    // GSAP animated typewriter simulation
    const typeObj = { charCount: 0 };
    gsap.killTweensOf(typeObj);

    gsap.to(typeObj, {
      charCount: fullText.length,
      duration: 1.4,
      ease: 'none',
      onUpdate: () => {
        setTypedSpeech(fullText.slice(0, Math.round(typeObj.charCount)));
      },
      onComplete: () => {
        // Animate Receipt Roll-out
        if (receiptBoxRef.current) {
          gsap.fromTo(
            receiptBoxRef.current,
            { scale: 0.95, opacity: 0.6, y: -8 },
            { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2)' }
          );
        }

        // Animate Number Counter Ticker
        const countObj = { val: 0 };
        gsap.to(countObj, {
          val: scenario.total,
          duration: 0.8,
          ease: 'power2.out',
          onUpdate: () => setAnimatedTotal(Math.round(countObj.val)),
        });
      },
    });
  };

  // Initial trigger of scenario 0 on mount
  useEffect(() => {
    runScenario(0);
  }, []);

  // 4. GSAP Page Entrance, 3D Orbs & Pinned Horizontal Scroll
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Ambient Floating Orbs Continuous Motion
      if (orb1Ref.current && orb2Ref.current) {
        gsap.to(orb1Ref.current, {
          x: '+=40',
          y: '+=30',
          duration: 6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        gsap.to(orb2Ref.current, {
          x: '-=35',
          y: '-=25',
          duration: 7,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      // Hero Headline Pop Entrance
      const heroWords = heroRef.current?.querySelectorAll('.hero-headline .word-pop');
      if (heroWords && heroWords.length > 0) {
        gsap.from(heroWords, {
          y: 40,
          opacity: 0,
          rotateX: -25,
          filter: 'blur(8px)',
          duration: 0.9,
          stagger: 0.04,
          ease: 'back.out(1.8)',
          delay: 0.1,
        });
      }

      gsap.from('.curly-annotation', {
        y: 16,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
      });

      gsap.from('.hero-subhead', {
        y: 20,
        opacity: 0,
        duration: 0.8,
        delay: 0.4,
        ease: 'power3.out',
      });

      gsap.from('.hero-sim-card', {
        x: 30,
        opacity: 0,
        duration: 0.9,
        delay: 0.35,
        ease: 'power3.out',
      });

      gsap.from('.hero-feature-pills', {
        y: 20,
        opacity: 0,
        duration: 0.8,
        delay: 0.6,
        ease: 'power3.out',
      });

      // ScrollTrigger Word Pop-Up for all Feature Subheads
      const popTargets = gsap.utils.toArray('.tool-subhead .word-pop, .section-header-centered .word-pop');
      const uniqueParents = [...new Set(popTargets.map((el) => el.closest('.has-word-pop')))];

      uniqueParents.forEach((parent) => {
        if (!parent) return;
        const words = parent.querySelectorAll('.word-pop');
        gsap.from(words, {
          scrollTrigger: {
            trigger: parent,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
          opacity: 0,
          y: 35,
          rotateX: -25,
          filter: 'blur(6px)',
          scale: 0.95,
          duration: 0.65,
          stagger: 0.035,
          ease: 'back.out(1.7)',
        });
      });

      // 3D Canvases Soft Scales
      const visualBlocks = gsap.utils.toArray('.tool-3d-canvas');
      visualBlocks.forEach((canvas) => {
        gsap.from(canvas, {
          scrollTrigger: {
            trigger: canvas,
            start: 'top 85%',
            toggleActions: 'play none none none',
          },
          scale: 0.9,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
        });
      });

      // PINNED HORIZONTAL SCROLL CAROUSEL
      if (horizontalTrackRef.current && horizontalSectionRef.current) {
        const track = horizontalTrackRef.current;
        const totalScroll = track.scrollWidth - track.clientWidth + 60;

        if (totalScroll > 0) {
          gsap.to(track, {
            x: () => -totalScroll,
            ease: 'none',
            scrollTrigger: {
              trigger: horizontalSectionRef.current,
              pin: true,
              scrub: 1,
              start: 'top 15%',
              end: () => `+=${totalScroll + 200}`,
              invalidateOnRefresh: true,
            },
          });
        }
      }
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    onSaveProfile(ownerName, shopName);
    setShowProfileModal(false);
  };

  const currentScenario = SIM_SCENARIOS[activeScenarioIdx];

  return (
    <div ref={rootRef} className="gsap-landing-stage" data-theme={theme}>
      {/* Glowing Cursor Spotlight Follower */}
      <div ref={cursorSpotRef} className="cursor-spotlight" />

      {/* 1. Top Infinite Marquee Strip */}
      <aside className="announcement-banner" aria-label="Feature highlights">
        <div className="marquee-track">
          {[...MARQUEE_FEATURES, ...MARQUEE_FEATURES].map((item, idx) => (
            <div key={idx} className="marquee-item">
              <span className="marquee-tag">&#123; {item.tag} &#125;</span>
              <span className="marquee-text">{item.text}</span>
              <span className="marquee-dot">&#10022;</span>
            </div>
          ))}
        </div>
      </aside>

      {/* 2. Navigation Header */}
      <header className="gsap-nav-header">
        <div className="gsap-container">
          <div className="gsap-nav-inner">
            <div onClick={onContinueGuest} style={{ cursor: 'pointer' }}>
              <ShopTalkLogo size={34} showText={true} />
            </div>

            {/* 1. Action Buttons (Moved from Hero to Header Navbar) */}
            <div className="gsap-nav-cta-group">
              <button
                type="button"
                className="gradient-cta-pill nav-cta-pill"
                onClick={onContinueGuest}
              >
                Start Billing (Guest Mode) &rarr;
              </button>

              <button
                type="button"
                className="ghost-pill-btn nav-cta-pill"
                onClick={onTryDemo}
              >
                Watch 9-Step Demo
              </button>

              <button
                type="button"
                className="ghost-pill-btn nav-cta-pill"
                onClick={() => setShowProfileModal(true)}
              >
                Setup Dukaan Profile
              </button>
            </div>

            <div className="gsap-nav-actions">
              {/* Daylight / Night theme toggle */}
              <button
                type="button"
                className="ghost-icon-pill"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to Daylight Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle visual theme"
              >
                {theme === 'dark' ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" />
                    <line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                )}
              </button>

              {/* Language Selector */}
              <select
                aria-label="Select Language"
                className="ghost-lang-select"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value)}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* 3. Hero Display Section with Live Animated Voice Terminal */}
      <section className="hero-stage" ref={heroRef}>
        <div ref={orb1Ref} className="ambient-hero-orb" />
        <div ref={orb2Ref} className="ambient-hero-orb-2" />

        <div className="gsap-container hero-grid">
          {/* Left: Headline & Actions */}
          <div className="hero-left-col">
            <div className="curly-annotation">
              &#123; <span>Voice-First Vyapar</span> · Bol Kar Bill Banao &#125;
            </div>

            <h1 className="hero-headline">
              <span className="hero-headline-line">
                <WordPopText text="Speak your bills." />
              </span>
              <span className="hero-headline-line hero-headline-accent">
                <WordPopText text="Track every udhaar." />
              </span>
            </h1>

            <p className="hero-subhead">
              India's fastest voice billing and credit ledger for Kirana, grocery, and retail stores.
              <strong> Simply speak into your phone</strong> — ShopTalk calculates items, updates customer bahi-khata,
              and prepares WhatsApp payment reminders in seconds.
            </p>

            {/* Feature Quick-Jump Pills (Moved from Header to Hero) */}
            <div className="hero-feature-pills">
              <a href="#voice" className="hero-feature-pill">Voice Billing</a>
              <a href="#udhaar" className="hero-feature-pill">Udhaar Ledger</a>
              <a href="#languages" className="hero-feature-pill">6 Languages</a>
              <a href="#offline" className="hero-feature-pill">Offline Safe</a>
              <a href="#ask" className="hero-feature-pill">Ask Your Shop</a>
            </div>
          </div>

          {/* Right: LIVE ANIMATED VOICE TERMINAL & RECEIPT SIMULATOR */}
          <div className="hero-sim-card">
            <div className="sim-header">
              <div className="sim-title-group">
                <span className="sim-badge-live">
                  <span className="sim-live-dot" /> LIVE MIC
                </span>
                <span className="sim-store-name">Sri Lakshmi Stores</span>
              </div>

              {/* Dynamic Equalizer Waves */}
              <div className="sim-equalizer-bars" aria-label="Audio frequency meter">
                {[...Array(12)].map((_, i) => (
                  <div
                    key={i}
                    ref={(el) => (eqBarsRef.current[i] = el)}
                    className="sim-eq-bar"
                    style={{ height: '8px' }}
                  />
                ))}
              </div>
            </div>

            {/* Simulated Live Speech Bubble */}
            <div className="sim-speech-bubble">
              <span className="sim-speaker-label">{currentScenario.speaker}</span>
              <div className="sim-speech-text">
                &ldquo;{typedSpeech}&rdquo;
                <span className="sim-cursor-caret" />
              </div>
            </div>

            {/* Simulated Printed Receipt Box */}
            <div ref={receiptBoxRef} className="sim-receipt-box">
              {currentScenario.items.map((item, idx) => (
                <div key={idx} className="receipt-item-row">
                  <span className="receipt-item-name">{item.name}</span>
                  <span className="receipt-item-price">{item.price}</span>
                </div>
              ))}

              <div className="receipt-divider" />

              <div className="receipt-total-row">
                <span>Calculated Total</span>
                <span className="receipt-total-val">₹{animatedTotal}</span>
              </div>
            </div>

            {/* Khata Status Tag */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  color: currentScenario.khataColor,
                  border: `1px solid ${currentScenario.khataColor}`,
                  padding: '4px 10px',
                  borderRadius: '100px',
                }}
              >
                &#10003; {currentScenario.khataTag}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--color-surface-50)' }}>
                Response time: 0.35s
              </span>
            </div>

            {/* Scenario Toggles */}
            <div className="sim-actions-grid">
              {SIM_SCENARIOS.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`sim-trigger-btn ${i === activeScenarioIdx ? 'sim-trigger-btn-active' : ''}`}
                  onClick={() => runScenario(i)}
                >
                  &#9654; {sc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <hr className="hairline-divider" />

      {/* 4. Feature Blocks (Kirana & South Indian Vyapar Palette) */}
      <main>
        {/* Block 1: Voice Billing (Vetrilai Electric Green) */}
        <section id="voice" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-green" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">Instant Mic Dictation</div>
                      <div className="floating-card-sub">&ldquo;Teen Maggie, do kilo cheeni&rdquo;</div>
                    </div>
                    <span className="category-green" style={{ fontWeight: 700 }}>0.4s</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; 01 · Counter Speed &#125;</div>
                <div className="category-label category-green">Voice Billing</div>
                <h2 className="tool-subhead">
                  <WordPopText text="Bheed ke waqt, type mat karo. Sirf bolo." />
                </h2>
                <p className="tool-body">
                  When rush hour hits your counter, don't waste time typing on a small keyboard or searching for items.
                  Speak naturally in one go — prices, quantities, and line totals are computed instantly with zero latency.
                </p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    Try Voice Billing &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 2: Udhaar Ledger & Reminders (Kumkum / Bahi-Khata Red) */}
        <section id="udhaar" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid tool-row-reverse">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-pink" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">WhatsApp Payment Due</div>
                      <div className="floating-card-sub">Raju: ₹1,450 pending</div>
                    </div>
                    <span className="category-pink" style={{ fontWeight: 700 }}>1-Tap</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; 02 · Credit Recovery &#125;</div>
                <div className="category-label category-pink">Udhaar Ledger</div>
                <h2 className="tool-subhead">
                  <WordPopText text="Kiska kitna baaki hai, ek tap mein dekho." />
                </h2>
                <p className="tool-body">
                  Say goodbye to lost paper registers and disputed balances. Record credit with customer names
                  directly by voice. Generate polite WhatsApp payment reminders pre-written in their language.
                </p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    Explore Ledger &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 3: 6 Bharat Languages (Neelam Cobalt Blue) */}
        <section id="languages" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-blue" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">Multilingual Recognition</div>
                      <div className="floating-card-sub">Tamil, Telugu, Kannada, Hindi, etc.</div>
                    </div>
                    <span className="category-blue" style={{ fontWeight: 700 }}>6 Langs</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; 03 · Desi Bhasha &#125;</div>
                <div className="category-label category-blue">6 Languages</div>
                <h2 className="tool-subhead">
                  <WordPopText text="Aapki bhasha, aapki dukaan." />
                </h2>
                <p className="tool-body">
                  Understands mixed colloquial speech, localized numbers (<em>rendu, do, moonu</em>),
                  and regional item names (<em>arisi, chawal, biyyam, akki</em>). Your staff can speak comfortably
                  in Tamil, Telugu, Kannada, Malayalam, Hindi, or English.
                </p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    See Language Demo &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 4: 100% Offline & Private (Manjal / Haldi Gold) */}
        <section id="offline" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid tool-row-reverse">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-orange" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">Device Storage Only</div>
                      <div className="floating-card-sub">Zero cloud sync · No subscriptions</div>
                    </div>
                    <span className="category-orange" style={{ fontWeight: 700 }}>Private</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; 04 · No Internet Worries &#125;</div>
                <div className="category-label category-orange">100% Offline</div>
                <h2 className="tool-subhead">
                  <WordPopText text="Net band ho ya slow, hisaab hamesha chalu." />
                </h2>
                <p className="tool-body">
                  Zero cloud servers, no forced app updates, and no leaking customer phone numbers.
                  All ledger entries, inventory prices, and bills remain 100% securely inside your phone&rsquo;s browser.
                </p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    Start Safe Billing &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 5: Ask Your Shop / Hisaab AI (Temple Lotus Violet) */}
        <section id="ask" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-lilac" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">&ldquo;Aaj kitna bika?&rdquo;</div>
                      <div className="floating-card-sub">Daily summary: ₹4,850 across 28 bills</div>
                    </div>
                    <span className="category-lilac" style={{ fontWeight: 700 }}>Voice AI</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; 05 · Dukaan Intelligence &#125;</div>
                <div className="category-label category-lilac">Ask Your Shop</div>
                <h2 className="tool-subhead">
                  <WordPopText text="Dukaan ke sawal, aasan jawab." />
                </h2>
                <p className="tool-body">
                  Just ask your phone: <em>&ldquo;How many bills today?&rdquo;</em>, <em>&ldquo;Who owes the most credit?&rdquo;</em>,
                  or <em>&ldquo;Which items are running low?&rdquo;</em>. Get instant spoken replies without doing late-night math.
                </p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onTryDemo}>
                    Test &ldquo;Ask Your Shop&rdquo; &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* 5. PINNED HORIZONTAL SCROLL SHOWCASE (GSAP ScrollTrigger Scrub) */}
        <section ref={horizontalSectionRef} className="horizontal-scroll-section">
          <div className="gsap-container">
            <div className="section-header-centered">
              <div className="curly-annotation">&#123; Real Kirana Voice Scenarios &#125;</div>
              <h2 className="tool-subhead">
                <WordPopText text="Scroll to Glide Through Voice Demos" />
              </h2>
              <p className="tool-body">
                Watch how natural conversational speech turns directly into ledger accounts.
              </p>
            </div>
          </div>

          <div className="horizontal-track-wrapper">
            <div ref={horizontalTrackRef} className="horizontal-track">
              <div className="showcase-card">
                <div className="showcase-eyebrow category-green">Billing</div>
                <h3 className="showcase-title">&ldquo;Two kilo rice, one oil packet&rdquo;</h3>
                <p className="showcase-desc">
                  Recognizes quantities, units (kg, liter, packet), and matches shop prices instantly.
                </p>
                <div className="showcase-code-snippet">&rarr; Rice: ₹120 | Oil: ₹145 | Total: ₹265</div>
              </div>

              <div className="showcase-card">
                <div className="showcase-eyebrow category-pink">Credit / Udhaar</div>
                <h3 className="showcase-title">&ldquo;Raju udhaar paanch sau rupaye&rdquo;</h3>
                <p className="showcase-desc">
                  Finds Raju in your customer contacts and adds ₹500 to his outstanding ledger balance.
                </p>
                <div className="showcase-code-snippet">&rarr; Raju balance updated: ₹1,450</div>
              </div>

              <div className="showcase-card">
                <div className="showcase-eyebrow category-orange">Regional Numbers</div>
                <h3 className="showcase-title">&ldquo;Rendu kilo arisi, moonu Parle-G&rdquo;</h3>
                <p className="showcase-desc">
                  Tamil/Telugu number words automatically converted to numbers without failure.
                </p>
                <div className="showcase-code-snippet">&rarr; 2 Rice + 3 Parle-G added to bill</div>
              </div>

              <div className="showcase-card">
                <div className="showcase-eyebrow category-blue">WhatsApp Dues</div>
                <h3 className="showcase-title">&ldquo;Deepak ka reminder bhejo&rdquo;</h3>
                <p className="showcase-desc">
                  Opens WhatsApp with pre-filled message: "Vanakkam Deepak, your balance is ₹282".
                </p>
                <div className="showcase-code-snippet">&rarr; wa.me link generated instantly</div>
              </div>

              <div className="showcase-card">
                <div className="showcase-eyebrow category-lilac">Daily Reports</div>
                <h3 className="showcase-title">&ldquo;Aaj kitne bill bane?&rdquo;</h3>
                <p className="showcase-desc">
                  Calculates cash vs UPI vs credit breakdown and prepares WhatsApp daily report for the owner.
                </p>
                <div className="showcase-code-snippet">&rarr; Spoken readout + WhatsApp share link</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 6. Footer */}
      <footer className="gsap-footer">
        <div className="gsap-container">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <ShopTalkLogo size={36} showText={true} />
              <p className="footer-tagline">
                Voice-first billing and credit ledger for small retail &amp; Kirana stores across Bharat.
                Private, offline-ready, and 100% free forever.
              </p>
            </div>

            <div>
              <h4 className="footer-col-title">Discipline Pillars</h4>
              <ul className="footer-list">
                <li><a href="#voice" className="footer-link">Voice Billing</a></li>
                <li><a href="#udhaar" className="footer-link">Udhaar Ledger</a></li>
                <li><a href="#languages" className="footer-link">Regional Languages</a></li>
                <li><a href="#offline" className="footer-link">Offline Security</a></li>
                <li><a href="#ask" className="footer-link">Ask Your Shop</a></li>
              </ul>
            </div>

            <div>
              <h4 className="footer-col-title">Quick Actions</h4>
              <ul className="footer-list">
                <li>
                  <button type="button" className="ghost-nav-link" onClick={onContinueGuest}>
                    Start Billing
                  </button>
                </li>
                <li>
                  <button type="button" className="ghost-nav-link" onClick={onTryDemo}>
                    Try Offline Demo
                  </button>
                </li>
                <li>
                  <button type="button" className="ghost-nav-link" onClick={() => setShowProfileModal(true)}>
                    Configure Shop Name
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom-row">
            <div>
              &copy; {new Date().getFullYear()} ShopTalk. Built with GSAP &amp; PP Mori for Indian Dukandaars.
            </div>

            <div className="regional-chips">
              <span className="regional-chip">&#2340;&#2350;&#2367;&#2354;&#2381; (Tamil)</span>
              <span className="regional-chip">&#3108;&#3142;&#3122;&#3137;&#3095;&#3137; (Telugu)</span>
              <span className="regional-chip">&#3221;&#3240;&#3277;&#3240;&#3233; (Kannada)</span>
              <span className="regional-chip">&#3374;&#3378;&#3375;&#3390;&#3379;&#3330; (Malayalam)</span>
              <span className="regional-chip">&#2361;&#2369;&#2344;&#2381;&#2342;&#2368; (Hindi)</span>
            </div>
          </div>
        </div>
      </footer>

      {/* 7. Interactive Shop Profile Setup Modal */}
      {showProfileModal && (
        <div className="modal-overlay" onClick={() => setShowProfileModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="curly-annotation">&#123; Local Storage &#125;</div>
            <h3 className="modal-title">Setup Dukaan Profile</h3>
            <p className="modal-note">
              Saved strictly in your browser. No passwords, no phone verification, and zero cloud uploads.
            </p>

            <form className="modal-form" onSubmit={handleProfileSubmit}>
              <label className="modal-field">
                <span className="modal-label">Owner Name (Aapka Naam)</span>
                <input
                  type="text"
                  className="modal-input"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  required
                />
              </label>

              <label className="modal-field">
                <span className="modal-label">Shop Name (Dukaan Ka Naam)</span>
                <input
                  type="text"
                  className="modal-input"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Sri Lakshmi Kirana Stores"
                  required
                />
              </label>

              <div className="modal-btn-row">
                <button type="submit" className="gradient-cta-pill">
                  Save &amp; Enter Shop &rarr;
                </button>
                <button
                  type="button"
                  className="ghost-pill-btn"
                  onClick={() => setShowProfileModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
