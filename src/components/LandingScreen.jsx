import { useState } from 'react';
import { LANGUAGES } from '../data/dictionaries.js';

/**
 * Small, offline-ready landing screen with guest entry, Demo Mode launch,
 * shared global language selector, and a local-only owner/shop profile setup.
 */
export default function LandingScreen({
  language,
  profile,
  onLanguageChange,
  onContinueGuest,
  onSaveProfile,
  onTryDemo,
}) {
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [ownerName, setOwnerName] = useState(profile?.ownerName || '');
  const [shopName, setShopName] = useState(profile?.shopName || '');

  const handleSubmitProfile = (e) => {
    e.preventDefault();
    onSaveProfile(ownerName, shopName);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-top">
          <div>
            <h1 className="brand-title">ShopTalk</h1>
            <p className="brand-tagline">Speak your bills. Track your udhaar.</p>
          </div>
          <select
            aria-label="Language"
            className="header-lang-select"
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
      </header>

      <main className="landing-main">
        <section className="landing-card" aria-label="About ShopTalk">
          <h2 className="section-heading">Voice Billing &amp; Udhaar</h2>
          <p className="landing-desc">
            Voice-first billing and credit tracking built for small shops across
            southern India.
          </p>
          <p className="landing-desc">
            Works offline in 6 languages — no login, no server, and no API keys
            needed.
          </p>

          <div className="landing-actions">
            <button
              type="button"
              className="landing-primary-btn"
              onClick={onContinueGuest}
            >
              Continue as guest
            </button>

            <button
              type="button"
              className="landing-secondary-btn"
              onClick={() => setShowProfileForm((open) => !open)}
            >
              Sign up / Login
            </button>

            <button
              type="button"
              className="landing-demo-btn"
              onClick={onTryDemo}
            >
              Try Demo Mode
            </button>
          </div>
        </section>

        {showProfileForm && (
          <section className="landing-card" aria-label="Local profile">
            <h2 className="section-heading">Local Profile</h2>
            <p className="landing-profile-note">
              Saved only in this browser (localStorage). No password, no account,
              and no server login.
            </p>
            <form className="profile-form" onSubmit={handleSubmitProfile}>
              <label className="profile-field">
                <span className="settings-label">Owner name</span>
                <input
                  type="text"
                  className="profile-input"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Deepak"
                  required
                />
              </label>

              <label className="profile-field">
                <span className="settings-label">Shop name</span>
                <input
                  type="text"
                  className="profile-input"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Sri Lakshmi Stores"
                  required
                />
              </label>

              <div className="profile-btn-row">
                <button type="submit" className="landing-primary-btn">
                  Save Local Profile
                </button>
                <button
                  type="button"
                  className="cancel-choice-btn"
                  onClick={() => setShowProfileForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
