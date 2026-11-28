import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LANGUAGES } from '../data/dictionaries.js';
import { LANDING_TRANSLATIONS } from '../data/landingTranslations.js';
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

// 3-to-4 word feature highlights for the top infinite marquee (stays constant across languages)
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

export default function LandingScreen({
  language = 'en',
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

  // Active language dictionary (clean English when 'en', native script when regional)
  const t = LANDING_TRANSLATIONS[language] || LANDING_TRANSLATIONS.en;
  const scenarios = t.sim.scenarios;

  // Live Simulator State
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);
  const [typedSpeech, setTypedSpeech] = useState('');
  const [animatedTotal, setAnimatedTotal] = useState(scenarios[0].total);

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
    const safeIdx = index < scenarios.length ? index : 0;
    setActiveScenarioIdx(safeIdx);
    const scenario = scenarios[safeIdx];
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

  // Re-run scenario whenever language changes
  useEffect(() => {
    runScenario(0);
  }, [language]);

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
  }, [language]);

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    onSaveProfile(ownerName, shopName);
    setShowProfileModal(false);
  };

  const currentScenario = scenarios[activeScenarioIdx] || scenarios[0];

  return (
    <div ref={rootRef} className="gsap-landing-stage" data-theme={theme}>
      {/* Glowing Cursor Spotlight Follower */}
      <div ref={cursorSpotRef} className="cursor-spotlight" />

      {/* 1. Top Infinite Marquee Strip (Stays constant with 3-4 word tags) */}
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

            {/* Action Buttons moved to Navbar */}
            <div className="gsap-nav-cta-group">
              <button
                type="button"
                className="gradient-cta-pill nav-cta-pill"
                onClick={onContinueGuest}
              >
                {t.nav.startGuest}
              </button>

              <button
                type="button"
                className="ghost-pill-btn nav-cta-pill"
                onClick={onTryDemo}
              >
                {t.nav.watchDemo}
              </button>

              <button
                type="button"
                className="ghost-pill-btn nav-cta-pill"
                onClick={() => setShowProfileModal(true)}
              >
                {profile?.shopName ? profile.shopName : t.nav.setupProfile}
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
                    {lang.label} ({lang.nativeLabel})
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
          {/* Left: Headline & Feature Quick-Jumps */}
          <div className="hero-left-col">
            <div className="curly-annotation">
              &#123; <span>{t.hero.eyebrow}</span> &#125;
            </div>

            <h1 className="hero-headline">
              <span className="hero-headline-line">
                <WordPopText text={t.hero.headlineLine1} />
              </span>
              <span className="hero-headline-line hero-headline-accent">
                <WordPopText text={t.hero.headlineLine2} />
              </span>
            </h1>

            <p className="hero-subhead">{t.hero.subhead}</p>

            {/* Feature Navigation Pills (Moved from Header to Hero) */}
            <div className="hero-feature-pills">
              <a href="#voice" className="hero-feature-pill">{t.hero.pills[0]}</a>
              <a href="#udhaar" className="hero-feature-pill">{t.hero.pills[1]}</a>
              <a href="#languages" className="hero-feature-pill">{t.hero.pills[2]}</a>
              <a href="#offline" className="hero-feature-pill">{t.hero.pills[3]}</a>
              <a href="#ask" className="hero-feature-pill">{t.hero.pills[4]}</a>
            </div>
          </div>

          {/* Right: LIVE ANIMATED VOICE TERMINAL & RECEIPT SIMULATOR */}
          <div className="hero-sim-card">
            <div className="sim-header">
              <div className="sim-title-group">
                <span className="sim-badge-live">
                  <span className="sim-live-dot" /> {t.sim.liveMic}
                </span>
                <span className="sim-store-name">{t.sim.storeName}</span>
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
                <span>{t.sim.calculatedTotal}</span>
                <span className="receipt-total-val">₹{animatedTotal}</span>
              </div>
            </div>

            {/* Status Tag */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  color: currentScenario.khataColor,
                  border: `1px solid ${currentScenario.khataColor}`,
                  padding: '4px 10px',
                  borderRadius: '100px',
                  whiteSpace: 'nowrap',
                }}
              >
                &#10003; {currentScenario.khataTag}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--color-surface-50)', whiteSpace: 'nowrap' }}>
                {t.sim.responseTime}
              </span>
            </div>

            {/* Scenario Toggles */}
            <div className="sim-actions-grid">
              {scenarios.map((sc, i) => (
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

      {/* 4. Feature Blocks (Dynamically Localized) */}
      <main>
        {/* Block 1: Voice Billing */}
        <section id="voice" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-green" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">{t.features.f1.label}</div>
                      <div className="floating-card-sub">&ldquo;2 kg rice, 1 Surf Excel&rdquo;</div>
                    </div>
                    <span className="category-green" style={{ fontWeight: 700 }}>0.4s</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; {t.features.f1.eyebrow} &#125;</div>
                <div className="category-label category-green">{t.features.f1.label}</div>
                <h2 className="tool-subhead">
                  <WordPopText text={t.features.f1.subhead} />
                </h2>
                <p className="tool-body">{t.features.f1.body}</p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    {t.features.f1.btn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 2: Udhaar Ledger */}
        <section id="udhaar" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid tool-row-reverse">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-pink" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">{t.features.f2.label}</div>
                      <div className="floating-card-sub">Raju: ₹1,450 pending</div>
                    </div>
                    <span className="category-pink" style={{ fontWeight: 700 }}>1-Tap</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; {t.features.f2.eyebrow} &#125;</div>
                <div className="category-label category-pink">{t.features.f2.label}</div>
                <h2 className="tool-subhead">
                  <WordPopText text={t.features.f2.subhead} />
                </h2>
                <p className="tool-body">{t.features.f2.body}</p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    {t.features.f2.btn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 3: 6 Regional Languages */}
        <section id="languages" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-blue" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">{t.features.f3.label}</div>
                      <div className="floating-card-sub">Tamil, Telugu, Kannada, Hindi, etc.</div>
                    </div>
                    <span className="category-blue" style={{ fontWeight: 700 }}>6 Langs</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; {t.features.f3.eyebrow} &#125;</div>
                <div className="category-label category-blue">{t.features.f3.label}</div>
                <h2 className="tool-subhead">
                  <WordPopText text={t.features.f3.subhead} />
                </h2>
                <p className="tool-body">{t.features.f3.body}</p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    {t.features.f3.btn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 4: 100% Offline */}
        <section id="offline" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid tool-row-reverse">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-orange" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">{t.features.f4.label}</div>
                      <div className="floating-card-sub">Zero cloud sync · No subscriptions</div>
                    </div>
                    <span className="category-orange" style={{ fontWeight: 700 }}>Private</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; {t.features.f4.eyebrow} &#125;</div>
                <div className="category-label category-orange">{t.features.f4.label}</div>
                <h2 className="tool-subhead">
                  <WordPopText text={t.features.f4.subhead} />
                </h2>
                <p className="tool-body">{t.features.f4.body}</p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onContinueGuest}>
                    {t.features.f4.btn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <hr className="hairline-divider" />

        {/* Block 5: Ask Your Shop */}
        <section id="ask" className="tool-feature-block">
          <div className="gsap-container">
            <div className="tool-row-grid">
              <div className="tool-visual-col">
                <div className="tool-3d-canvas">
                  <div className="shape-dome shape-dome-lilac" />
                  <div className="visual-card-floating">
                    <div>
                      <div className="floating-card-title">&ldquo;Today's Sales?&rdquo;</div>
                      <div className="floating-card-sub">Daily total: ₹4,850 across 28 bills</div>
                    </div>
                    <span className="category-lilac" style={{ fontWeight: 700 }}>Store AI</span>
                  </div>
                </div>
              </div>

              <div className="tool-info-col">
                <div className="curly-annotation">&#123; {t.features.f5.eyebrow} &#125;</div>
                <div className="category-label category-lilac">{t.features.f5.label}</div>
                <h2 className="tool-subhead">
                  <WordPopText text={t.features.f5.subhead} />
                </h2>
                <p className="tool-body">{t.features.f5.body}</p>
                <div>
                  <button type="button" className="ghost-pill-btn" onClick={onTryDemo}>
                    {t.features.f5.btn}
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
              <div className="curly-annotation">&#123; {t.showcase.eyebrow} &#125;</div>
              <h2 className="tool-subhead">
                <WordPopText text={t.showcase.title} />
              </h2>
              <p className="tool-body">{t.showcase.desc}</p>
            </div>
          </div>

          <div className="horizontal-track-wrapper">
            <div ref={horizontalTrackRef} className="horizontal-track">
              {t.showcase.cards.map((card, idx) => (
                <div key={idx} className="showcase-card">
                  <div className="showcase-eyebrow category-green">{card.tag}</div>
                  <h3 className="showcase-title">{card.title}</h3>
                  <p className="showcase-desc">{card.desc}</p>
                  <div className="showcase-code-snippet">{card.snippet}</div>
                </div>
              ))}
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
              <p className="footer-tagline">{t.footer.tagline}</p>
            </div>

            <div>
              <h4 className="footer-col-title">{t.footer.col1Title}</h4>
              <ul className="footer-list">
                <li><a href="#voice" className="footer-link">{t.hero.pills[0]}</a></li>
                <li><a href="#udhaar" className="footer-link">{t.hero.pills[1]}</a></li>
                <li><a href="#languages" className="footer-link">{t.hero.pills[2]}</a></li>
                <li><a href="#offline" className="footer-link">{t.hero.pills[3]}</a></li>
                <li><a href="#ask" className="footer-link">{t.hero.pills[4]}</a></li>
              </ul>
            </div>

            <div>
              <h4 className="footer-col-title">{t.footer.col2Title}</h4>
              <ul className="footer-list">
                <li>
                  <button type="button" className="ghost-nav-link" onClick={onContinueGuest}>
                    {t.footer.startBtn}
                  </button>
                </li>
                <li>
                  <button type="button" className="ghost-nav-link" onClick={onTryDemo}>
                    {t.footer.demoBtn}
                  </button>
                </li>
                <li>
                  <button type="button" className="ghost-nav-link" onClick={() => setShowProfileModal(true)}>
                    {t.footer.setupBtn}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom-row">
            <div>
              &copy; {new Date().getFullYear()} {t.footer.copyright}
            </div>

            <div className="regional-chips" role="group" aria-label="Language selection">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`regional-chip ${language === lang.code ? 'regional-chip-active' : ''}`}
                  onClick={() => onLanguageChange(lang.code)}
                  title={`Switch language to ${lang.label}`}
                >
                  {lang.code === 'en' ? 'English' : `${lang.nativeLabel} (${lang.label})`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* 7. Interactive Shop Profile Setup Modal */}
      {showProfileModal && (
        <div className="modal-overlay" onClick={() => setShowProfileModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="curly-annotation">&#123; {t.modal.annotation} &#125;</div>
            <h3 className="modal-title">{t.modal.title}</h3>
            <p className="modal-note">{t.modal.note}</p>

            <form className="modal-form" onSubmit={handleProfileSubmit}>
              <label className="modal-field">
                <span className="modal-label">{t.modal.ownerLabel}</span>
                <input
                  type="text"
                  className="modal-input"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder={t.modal.ownerPlaceholder}
                  required
                />
              </label>

              <label className="modal-field">
                <span className="modal-label">{t.modal.shopLabel}</span>
                <input
                  type="text"
                  className="modal-input"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder={t.modal.shopPlaceholder}
                  required
                />
              </label>

              <div className="modal-btn-row">
                <button type="submit" className="gradient-cta-pill">
                  {t.modal.saveBtn}
                </button>
                <button
                  type="button"
                  className="ghost-pill-btn"
                  onClick={() => setShowProfileModal(false)}
                >
                  {t.modal.cancelBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
