import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="wrap mt-14 mb-8 pt-6 border-t border-[var(--line)] text-[var(--muted)] text-sm flex flex-col sm:flex-row justify-between gap-3">
      <div>
        <strong className="text-[var(--ink)]">TimLomba</strong> — Platform networking lomba
        untuk mahasiswa Indonesia.
      </div>
      <div className="flex gap-4">
        <Link href="/lomba" className="no-underline text-[var(--muted)] hover:text-[var(--ink)]">
          Info lomba
        </Link>
        <Link href="/tim" className="no-underline text-[var(--muted)] hover:text-[var(--ink)]">
          Cari tim
        </Link>
        <Link href="/talenta" className="no-underline text-[var(--muted)] hover:text-[var(--ink)]">
          Cari talenta
        </Link>
      </div>
    </footer>
  );
}
