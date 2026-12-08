import React from 'react';

interface LolipopLogoProps {
  size?: number;
  className?: string;
}

export const LolipopLogo: React.FC<LolipopLogoProps> = ({ size = 34, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Lollipop stick */}
      <rect
        x="18.2"
        y="25"
        width="3.6"
        height="13"
        rx="1.8"
        fill="#E2D9EC"
      />
      <rect
        x="18.2"
        y="25"
        width="1.4"
        height="13"
        rx="0.7"
        fill="#F4EFFA"
      />
      {/* Candy circle */}
      <circle cx="20" cy="15.5" r="13.5" fill="url(#lolipop-candy-grad)" />
      {/* Glossy swirl */}
      <path
        d="M20 7.5C24.4183 7.5 28 11.0817 28 15.5C28 19.9183 24.4183 23.5 20 23.5C16.6863 23.5 14 20.8137 14 17.5C14 14.849 16.149 12.7 18.8 12.7C20.9201 12.7 22.6 14.3799 22.6 16.5C22.6 18.1569 21.2569 19.5 19.6 19.5"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
      {/* Specular highlight */}
      <ellipse
        cx="14"
        cy="10"
        rx="3.2"
        ry="1.6"
        transform="rotate(-32 14 10)"
        fill="white"
        fillOpacity="0.45"
      />
      <defs>
        <linearGradient
          id="lolipop-candy-grad"
          x1="7"
          y1="4"
          x2="32"
          y2="29"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FF3B7F" />
          <stop offset="0.52" stopColor="#FF7A45" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  );
};
