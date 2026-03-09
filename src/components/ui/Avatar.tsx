'use client';

import { useState } from 'react';

interface AvatarProps {
  name: string;
  photoUrl?: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-12 h-12 text-base',
  lg: 'w-16 h-16 text-xl',
} as const;

export default function Avatar({ name, photoUrl, color, size = 'md' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const initial = name.charAt(0).toUpperCase();
  const showImage = photoUrl && !imgError;

  return (
    <div
      className={`
        ${sizeMap[size]}
        relative rounded-full overflow-hidden
        flex items-center justify-center
        font-display font-bold text-white
        ring-2 ring-transparent
        hover:ring-gold
        transition-all duration-300 ease-out
        shrink-0 select-none
      `}
      style={showImage ? undefined : { backgroundColor: color }}
    >
      {showImage ? (
        <img
          src={photoUrl}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}
