'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Award, ExternalLink, GraduationCap } from 'lucide-react';
import { api } from '@/lib/api';
import { StudentProfile } from '@/types';
import { Avatar } from '@/components/Avatar';

export default function TalentaDetailPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.getProfileById(id);
        if (active) setProfile(res.data);
      } catch (err) {
        if (active)
          setError(err instanceof Error ? err.message : 'Profil tidak ditemukan.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="wrap py-8 text-[var(--muted)]">Memuat profil mahasiswa...</div>;
  }

  if (error || !profile) {
    return (
      <div className="wrap py-8">
        <div className="card text-center py-10">
          <p className="text-[var(--muted)] mb-4">{error || 'Profil tidak ditemukan.'}</p>
          <Link href="/talenta" className="btn no-underline">
            Kembali ke daftar talenta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap py-8 max-w-3xl">
      <Link
        href="/talenta"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] no-underline hover:text-[var(--ink)] mb-5"
      >
        <ArrowLeft size={16} /> Kembali ke Cari Talenta
      </Link>

      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={profile.fullName} avatarUrl={profile.avatarUrl} size="lg" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-2xl font-extrabold m-0">{profile.fullName}</h1>
              {profile.openToTeam && <span className="badge-open">Open to Team</span>}
            </div>
            <div className="text-[var(--muted)] flex items-center gap-1.5 text-sm">
              <GraduationCap size={16} />
              <span>
                {profile.major} · {profile.university}
                {profile.graduationYear ? ` (Angkatan/Lulus ${profile.graduationYear})` : ''}
              </span>
            </div>
          </div>
        </div>

        {profile.bio && <p className="mt-4 mb-0 text-sm leading-relaxed">{profile.bio}</p>}

        <div className="mt-5 pt-4 border-t border-[var(--line)]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--muted)] m-0 mb-2.5">
            Tech Stack & Skill
          </h2>
          <div className="flex flex-wrap gap-2">
            {profile.skills.length > 0 ? (
              profile.skills.map((sk) => (
                <span key={sk.id} className="tag text-sm px-3 py-1">
                  {sk.name}
                  {sk.level ? ` · ${sk.level}` : ''}
                </span>
              ))
            ) : (
              <span className="text-sm text-[var(--muted)]">Belum ada skill ditambahkan.</span>
            )}
          </div>
        </div>
      </div>

      {/* Riwayat Lomba & Sertifikat */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold m-0 flex items-center gap-2">
          <Award size={20} className="text-[var(--warm)]" />
          Riwayat Lomba & Sertifikat Prestasi
        </h2>

        {profile.portfolios.length === 0 ? (
          <div className="card border-dashed text-sm text-[var(--muted)]">
            Belum ada riwayat lomba yang dicatat.
          </div>
        ) : (
          profile.portfolios.map((pf) => (
            <article key={pf.id} className="card space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="badge-open">{pf.achievement}</span>
                <span className="text-xs text-[var(--muted)] font-semibold">{pf.year}</span>
              </div>
              <h3 className="m-0 text-lg font-bold">{pf.title}</h3>
              <div className="text-sm text-[var(--brand)] font-medium">
                {pf.competitionName}
              </div>
              {pf.description && (
                <p className="text-sm text-[var(--muted)] m-0">{pf.description}</p>
              )}
              {pf.certificateUrl && (
                <div className="pt-2">
                  <a
                    href={pf.certificateUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)] no-underline hover:underline"
                  >
                    Lihat Sertifikat Prestasi <ExternalLink size={13} />
                  </a>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
