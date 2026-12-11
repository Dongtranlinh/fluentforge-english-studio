import React, { useId } from 'react';

export const BRAND_DEFAULT_NAME = 'Fateleanring';

interface BrandCatIconProps {
  size?: number;
  className?: string;
}

export const BrandCatIcon: React.FC<BrandCatIconProps> = ({ size = 36, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `cat-bg-${uid}`;
  const bodyGradId = `cat-body-${uid}`;
  const sheenGradId = `cat-sheen-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <defs>
        <linearGradient id={bgGradId} x1="32" y1="2" x2="32" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3EEFF" />
          <stop offset="55%" stopColor="#D7C3FF" />
          <stop offset="100%" stopColor="#A67EFF" />
        </linearGradient>
        <radialGradient
          id={bodyGradId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(22 36) rotate(42) scale(34 32)"
        >
          <stop offset="0%" stopColor="#352D46" />
          <stop offset="48%" stopColor="#121017" />
          <stop offset="100%" stopColor="#050507" />
        </radialGradient>
        <linearGradient id={sheenGradId} x1="14" y1="18" x2="26" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Lavender Squircle Background */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgGradId})`} />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="15.5"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
      />

      {/* Glossy Black Cat Silhouette */}
      <path
        d="M19.2 12.2C21.1 11.4 23.8 14.3 25.8 17.6C29.4 16.9 33.4 17 37 17.8C39.2 14.2 42 11.2 43.9 11.9C46 12.7 46.8 18.6 46.6 24.4C49.8 30.8 52.3 39.6 50.8 45.7C49.1 52.4 40.6 54.4 31.8 54.3C22.4 54.2 13.8 52.4 12.5 45.2C11.3 38.7 15.1 28.4 17.4 23.2C17.2 17.8 17.4 13 19.2 12.2Z"
        fill={`url(#${bodyGradId})`}
      />

      {/* Subtle Left Rim Highlight */}
      <path
        d="M18.6 23.8C16.7 28.6 13.7 37.8 14.6 43.6C15.1 46.8 17.2 49.1 20.6 50.5C17.4 48.2 16.1 45.4 16.2 41.8C16.4 36.2 18.7 28.4 20.3 24.2C20.5 23.6 19 23 18.6 23.8Z"
        fill={`url(#${sheenGradId})`}
      />

      {/* Expressive White Oval Eyes */}
      <ellipse
        cx="25.6"
        cy="34.4"
        rx="3.7"
        ry="6.6"
        transform="rotate(9 25.6 34.4)"
        fill="#FFFFFF"
      />
      <ellipse
        cx="38.2"
        cy="35.3"
        rx="4"
        ry="7"
        transform="rotate(7 38.2 35.3)"
        fill="#FFFFFF"
      />
    </svg>
  );
};
