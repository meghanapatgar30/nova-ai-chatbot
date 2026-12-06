import React from 'react';

interface NovaLogoProps {
  className?: string;
}

export const NovaLogo: React.FC<NovaLogoProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-lg bg-blue-600 text-white shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-5 h-5"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2.5L14.3 9.7L21.5 12L14.3 14.3L12 21.5L9.7 14.3L2.5 12L9.7 9.7L12 2.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
    </div>
  );
};
