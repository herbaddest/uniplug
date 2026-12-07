'use client';

import React, { useState } from 'react';
import { getImageUrl } from '@/lib/r2/client';

interface UserAvatarProps {
  name?: string | null;
  avatarKey?: string | null;
  avatarUrl?: string | null;
  size?: string; // e.g. "w-8 h-8", "w-11 h-11", "w-12 h-12"
  className?: string;
  textSize?: string;
}

export function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function UserAvatar({
  name,
  avatarKey,
  avatarUrl,
  size = 'w-10 h-10',
  className = '',
  textSize = 'text-xs',
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(name);
  const rawSource = avatarKey || avatarUrl;
  const resolvedUrl = rawSource && !rawSource.includes('unsplash.com') ? getImageUrl(rawSource) : null;

  if (resolvedUrl && !imgError) {
    return (
      <img
        src={resolvedUrl}
        alt={name || 'User'}
        onError={() => setImgError(true)}
        className={`${size} rounded-full object-cover border border-stone-200 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${size} rounded-full bg-[#D97745] text-white font-bold flex items-center justify-center shrink-0 border border-stone-200 shadow-2xs select-none ${textSize} ${className}`}
      title={name || 'User'}
    >
      {initials}
    </div>
  );
}
