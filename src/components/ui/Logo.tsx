import React from "react";

type LogoProps = {
  size?: number;
  className?: string;
};

export function Logo({ size = 24, className }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        {/* Left blue cap gradient */}
        <linearGradient id="logo-blue-left" x1="24" y1="15" x2="50" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00c6ff" />
          <stop offset="100%" stopColor="#0072ff" />
        </linearGradient>
        {/* Right blue cap gradient */}
        <linearGradient id="logo-blue-right" x1="76" y1="15" x2="50" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0072ff" />
          <stop offset="100%" stopColor="#0033aa" />
        </linearGradient>
        {/* Left dark wing gradient */}
        <linearGradient id="logo-wing-left" x1="24" y1="27" x2="50" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0d1b2a" />
          <stop offset="100%" stopColor="#020408" />
        </linearGradient>
        {/* Right dark wing gradient */}
        <linearGradient id="logo-wing-right" x1="76" y1="27" x2="50" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1b263b" />
          <stop offset="100%" stopColor="#080c14" />
        </linearGradient>
        {/* Mask to cut out the V separator dynamically */}
        <mask id="logo-v-mask">
          <rect width="100" height="100" fill="#ffffff" />
          <path
            d="M 24 27 L 36 27 L 50 56 L 64 27 L 76 27 L 50 80 Z"
            fill="#000000"
          />
        </mask>
      </defs>

      <g mask="url(#logo-v-mask)">
        {/* Left Shield Wing */}
        <path
          d="M 50 85 C 33 73 24 53 24 27 L 50 56 Z"
          fill="url(#logo-wing-left)"
        />

        {/* Right Shield Wing */}
        <path
          d="M 50 85 C 67 73 76 53 76 27 L 50 56 Z"
          fill="url(#logo-wing-right)"
        />

        {/* Left Blue Cap */}
        <path
          d="M 50 15 L 24 27 L 38 33 L 50 55 Z"
          fill="url(#logo-blue-left)"
        />

        {/* Right Blue Cap */}
        <path
          d="M 50 15 L 76 27 L 62 33 L 50 55 Z"
          fill="url(#logo-blue-right)"
        />
      </g>
    </svg>
  );
}
