'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, Sun, Menu, X, LogOut } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';

const NAV_LINKS = [
  { href: '/', label: 'Beranda' },
  { href: '/lomba', label: 'Info lomba' },
  { href: '/tim', label: 'Cari tim' },
  { href: '/talenta', label: 'Cari talenta' },
  { href: '/profil', label: 'Profil' },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, profile, email, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="border-b border-[var(--line)] bg-[var(--bg)]/95 backdrop-blur sticky top-0 z-40">
      <div className="wrap flex items-center justify-between py-4">
        <Link
          href="/"
          className="font-extrabold text-[1.25rem] tracking-[-0.02em] no-underline text-[var(--ink)]"
        >
          Tim<span className="text-[var(--brand)]">Lomba</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-5" aria-label="Navigasi utama">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[0.95rem] no-underline transition-colors ${
                  active
                    ? 'text-[var(--ink)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
            aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profil"
                className="text-sm font-semibold text-[var(--ink)] no-underline px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)]"
              >
                {profile?.fullName || email?.split('@')[0] || 'Akun'}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label="Keluar"
                title="Keluar"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link href="/masuk" className="btn text-sm py-2 px-4 no-underline">
              Masuk
            </Link>
          )}
        </nav>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
            aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="p-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-[var(--line)] bg-[var(--surface)] px-5 py-4 flex flex-col gap-3">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`py-1.5 text-[1rem] no-underline ${
                  active ? 'font-semibold text-[var(--brand)]' : 'text-[var(--ink)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-[var(--line)]">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--muted)]">
                  {profile?.fullName || email}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                  }}
                  className="btn btn-ghost text-sm py-2 px-3"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <Link
                href="/masuk"
                onClick={() => setMenuOpen(false)}
                className="btn w-full no-underline text-center"
              >
                Masuk / Daftar
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
