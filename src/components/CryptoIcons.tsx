import React, { useState } from 'react';

interface CryptoIconProps {
  symbol: string;
  iconUrl?: string;
  className?: string;
}

export const CryptoIcon: React.FC<CryptoIconProps> = ({
  symbol,
  iconUrl,
  className = 'w-10 h-10',
}) => {
  const [imgError, setImgError] = useState(false);

  if (iconUrl && !imgError) {
    return (
      <div
        className={`${className} rounded-full overflow-hidden bg-[#121824] border border-white/12 flex items-center justify-center shrink-0`}
      >
        <img
          src={iconUrl}
          alt={`${symbol} logo`}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  switch (symbol.toUpperCase()) {
    case 'USDT':
      return (
        <div className={`${className} rounded-full bg-[#26A17B]/15 border border-[#26A17B]/35 flex items-center justify-center shrink-0`}>
          <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
            <circle cx="16" cy="16" r="14" fill="#26A17B" />
            <path
              d="M17.922 17.383v-.002c-.11.008-.677.042-1.942.042-1.01 0-1.721-.03-1.971-.042v.003c-3.888-.171-6.79-.848-6.79-1.658 0-.809 2.902-1.486 6.79-1.66v2.644c.254.018.982.061 1.988.061 1.207 0 1.812-.05 1.925-.06v-2.643c3.88.173 6.775.85 6.775 1.658 0 .81-2.895 1.485-6.775 1.657zm0-3.59v-2.366h5.414V7.819H8.595v3.608h5.414v2.365c-4.4.202-7.709 1.074-7.709 2.118 0 1.044 3.309 1.915 7.709 2.118v7.582h3.913v-7.584c4.393-.202 7.694-1.073 7.694-2.116 0-1.043-3.301-1.914-7.694-2.117z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      );
    case 'TON':
      return (
        <div className={`${className} rounded-full bg-[#0098EA]/15 border border-[#0098EA]/35 flex items-center justify-center shrink-0`}>
          <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
            <circle cx="16" cy="16" r="14" fill="#0098EA" />
            <path
              d="M21.2 10.5H10.8c-1.8 0-2.9 1.9-2 3.4l6.3 10.1c.4.7 1.4.7 1.8 0l6.3-10.1c.9-1.5-.2-3.4-2-3.4zM15.1 21.1l-4.5-7.2c-.3-.5.1-1.1.6-1.1h3.9v8.3zm1.8 0v-8.3h3.9c.6 0 .9.6.6 1.1l-4.5 7.2z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      );
    default:
      return (
        <div className={`${className} rounded-full bg-[#0EA5E9]/15 border border-[#0EA5E9]/35 flex items-center justify-center shrink-0 text-xs font-bold text-[#38BDF8]`}>
          {symbol.slice(0, 4)}
        </div>
      );
  }
};
