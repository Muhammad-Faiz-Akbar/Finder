import React from 'react';
import { getInitials } from '@/lib/format';

interface AvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export function Avatar({ name, avatarUrl, size = 'md' }: AvatarProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 text-sm'
      : size === 'lg'
      ? 'w-20 h-20 text-2xl'
      : 'w-16 h-16 text-xl';

  const canRenderImg =
    Boolean(avatarUrl) &&
    (avatarUrl!.startsWith('http://') ||
      avatarUrl!.startsWith('https://') ||
      avatarUrl!.startsWith('data:image/'));

  if (canRenderImg && avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'Foto profil'}
        className={`${sizeClass} rounded-full object-cover border border-[var(--line)] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-[var(--brand)] text-[var(--brand-ink)] grid place-items-center font-extrabold shrink-0`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
