'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  ALLOW_DEV_AUTH,
  confirmSignUpWithCognito,
  isCognitoConfigured,
  signUpWithCognito,
} from '@/lib/cognito';

const DEMO_USERS = [
  { label: 'Aulia Rahman (Informatika · USK)', email: 'aulia.rahman@usk.ac.id' },
  { label: 'Nadia Putri (DKV · ITB)', email: 'nadia.putri@itb.ac.id' },
  { label: 'Dimas Pratama (Manajemen · UI)', email: 'dimas.pratama@ui.ac.id' },
];

export default function MasukPage() {
  const router = useRouter();
  const { loginWithCognito, loginDemo } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'confirm'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleCognitoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithCognito(email, password);
        router.push('/profil');
      } else if (mode === 'register') {
        await signUpWithCognito(email, password, fullName);
        setInfo('Kode verifikasi telah dikirim ke email kamu. Masukkan kode di bawah.');
        setMode('confirm');
      } else {
        await confirmSignUpWithCognito(email, code);
        setInfo('Akun berhasil diverifikasi! Silakan masuk menggunakan email & kata sandi.');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    try {
      await loginDemo(demoEmail);
      router.push('/profil');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk mode demo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wrap py-10 max-w-md">
      <div className="card space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold m-0 mb-1">
            {mode === 'login'
              ? 'Masuk ke TimLomba'
              : mode === 'register'
              ? 'Daftar Akun Mahasiswa'
              : 'Verifikasi Email Cognito'}
          </h1>
          <p className="text-sm text-[var(--muted)] m-0">
            Autentikasi didukung oleh Amazon Cognito.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}
        {info && (
          <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--brand)] text-sm">
            {info}
          </div>
        )}

        {/* Form Amazon Cognito */}
        <form onSubmit={handleCognitoSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-semibold mb-1">Nama Lengkap</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field"
                placeholder="Nama lengkap mahasiswa"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold mb-1">Email Kampus / Pribadi</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="nama@kampus.ac.id"
            />
          </div>

          {mode !== 'confirm' ? (
            <div>
              <label className="block text-sm font-semibold mb-1">Kata Sandi</label>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Minimal 8 karakter"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold mb-1">Kode Verifikasi</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="input-field"
                placeholder="6 digit kode dari email"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isCognitoConfigured}
            className="btn w-full"
          >
            <ShieldCheck size={16} />
            {loading
              ? 'Memproses...'
              : mode === 'login'
              ? 'Masuk dengan Amazon Cognito'
              : mode === 'register'
              ? 'Daftar dengan Amazon Cognito'
              : 'Verifikasi Akun'}
          </button>

          {!isCognitoConfigured && (
            <p className="text-xs text-[var(--muted)] m-0">
              Amazon Cognito belum diisi di <code>.env.local</code>. Gunakan Mode Demo Lokal di
              bawah untuk pengujian langsung.
            </p>
          )}
        </form>

        <div className="flex justify-between text-xs text-[var(--muted)] pt-1">
          {mode === 'login' ? (
            <button
              type="button"
              onClick={() => setMode('register')}
              className="bg-transparent border-0 text-[var(--brand)] font-semibold cursor-pointer p-0"
            >
              Belum punya akun? Daftar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="bg-transparent border-0 text-[var(--brand)] font-semibold cursor-pointer p-0"
            >
              Sudah punya akun? Masuk
            </button>
          )}
          {mode !== 'confirm' && (
            <button
              type="button"
              onClick={() => setMode('confirm')}
              className="bg-transparent border-0 text-[var(--muted)] underline cursor-pointer p-0"
            >
              Punya kode verifikasi?
            </button>
          )}
        </div>

        {/* Mode Demo Lokal */}
        {ALLOW_DEV_AUTH && (
          <div className="pt-4 border-t border-[var(--line)] space-y-2.5">
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <Sparkles size={15} className="text-[var(--warm)]" />
              <span>Masuk Cepat (Mode Demo Lokal)</span>
            </div>
            <p className="text-xs text-[var(--muted)] m-0">
              Tersedia saat <code>ALLOW_DEV_AUTH=true</code> untuk mencoba fitur tanpa
              konfigurasi AWS Cognito.
            </p>
            <div className="space-y-2">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin(u.email)}
                  className="btn btn-ghost w-full text-xs justify-start py-2"
                >
                  Masuk sebagai {u.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
