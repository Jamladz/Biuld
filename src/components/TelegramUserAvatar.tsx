import React, { useEffect, useMemo, useState } from 'react';
import { getTelegramAvatarCandidates } from '../utils/telegram';

interface TelegramUserAvatarProps {
  telegramId?: string | number;
  username?: string;
  photoUrl?: string;
  initials: string;
  gradientClass: string;
  alt: string;
  sizeClassName?: string;
  textClassName?: string;
  ringClassName?: string;
}

export const TelegramUserAvatar: React.FC<TelegramUserAvatarProps> = ({
  telegramId,
  username,
  photoUrl,
  initials,
  gradientClass,
  alt,
  sizeClassName = 'w-11 h-11',
  textClassName = 'text-sm',
  ringClassName = 'ring-2 ring-[#0EA5E9]/35 shadow-[0_0_20px_rgba(42,171,238,0.22)]',
}) => {
  const candidates = useMemo(
    () =>
      getTelegramAvatarCandidates({
        photoUrl,
        username,
        telegramId,
      }),
    [photoUrl, username, telegramId]
  );

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [isImageValid, setIsImageValid] = useState(false);

  const candidatesKey = candidates.join('|');
  useEffect(() => {
    setCandidateIndex(0);
    setIsImageValid(false);
  }, [candidatesKey]);

  const activeSrc =
    candidateIndex < candidates.length ? candidates[candidateIndex] : undefined;

  const advanceCandidate = () => {
    setIsImageValid(false);
    setCandidateIndex((prev) => prev + 1);
  };

  return (
    <div
      className={`relative ${sizeClassName} rounded-full bg-gradient-to-br ${gradientClass} flex items-center justify-center overflow-hidden shrink-0 ${ringClassName}`}
    >
      {/* Initials fallback shown until a verified Telegram profile photo (>4x4px) finishes loading */}
      {!isImageValid && (
        <span
          className={`font-display ${textClassName} font-bold tracking-wider text-white select-none`}
        >
          {initials}
        </span>
      )}

      {activeSrc && (
        <img
          key={activeSrc}
          src={activeSrc}
          alt={alt}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            const img = e.currentTarget;
            // Telegram's t.me/i/userpic returns a 1x1 pixel when a user has no public photo
            if (img.naturalWidth <= 4 || img.naturalHeight <= 4) {
              advanceCandidate();
              return;
            }
            setIsImageValid(true);
          }}
          onError={advanceCandidate}
          className={`absolute inset-0 w-full h-full object-cover rounded-full transition-opacity duration-150 ${
            isImageValid ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}
    </div>
  );
};
