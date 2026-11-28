import React from 'react';

/**
 * Concept 2: The "Rupee Voice Pill" (Currency + Audio Waves)
 * An authentic GSAP-style minimal vector logo combining the Indian Rupee (₹)
 * currency symbol with dynamic broadcast soundwaves inside a 100px-radius capsule.
 */
export default function ShopTalkLogo({ size = 32, showText = true, className = '' }) {
  return (
    <div className={`shoptalk-logo-wrap ${className}`}>
      <svg
        className="shoptalk-logo-svg"
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Capsule pill boundary with subtle hairline outline */}
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="17"
          className="logo-pill-bg"
        />
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="17"
          className="logo-pill-border"
          stroke="currentColor"
          strokeWidth="1.25"
          opacity="0.5"
        />

        {/* Indian Rupee (₹) symbol */}
        {/* Top horizontal crossbar */}
        <path
          d="M10.5 10.5H19"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Mid horizontal crossbar */}
        <path
          d="M10.5 14.5H18"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Curved bowl & diagonal leg */}
        <path
          d="M14.5 14.5C17.2 14.5 18.5 16.2 18.5 18.2C18.5 20.4 16.8 21.8 14.2 21.8H11.5L18.2 27.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 2 Dynamic Soundwave / Voice Pulse arcs in Shockingly Green */}
        <path
          d="M21.5 12.5C22.8 13.8 23.6 15.5 23.6 17.5C23.6 19.5 22.8 21.2 21.5 22.5"
          stroke="var(--color-shockingly-green)"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="logo-wave-inner"
        />
        <path
          d="M24.8 9.8C26.8 12 27.8 14.6 27.8 17.5C27.8 20.4 26.8 23 24.8 25.2"
          stroke="var(--color-shockingly-green)"
          strokeWidth="1.75"
          strokeLinecap="round"
          opacity="0.85"
          className="logo-wave-outer"
        />
      </svg>

      {showText && (
        <span className="shoptalk-wordmark">
          <span className="wordmark-shop">Shop</span>
          <span className="wordmark-talk">Talk</span>
        </span>
      )}
    </div>
  );
}
