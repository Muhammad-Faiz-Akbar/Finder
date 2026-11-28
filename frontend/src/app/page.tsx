'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { formatDeadlineId } from '@/lib/format';
import { Competition, StudentProfile, TeamPost } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';

const CATEGORIES = ['Semua', 'Hackathon', 'UI/UX', 'Business Plan', 'Karya Tulis'];

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, profile: myProfile } = useAuth();

  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [teamPosts, setTeamPosts] = useState<TeamPost[]>([]);
  const [featuredProfile, setFeaturedProfile] = useState<StudentProfile | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [appliedPostIds, setAppliedPostIds] = useState<Record<string, boolean>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      setLoading(true);
      setApiError(null);
      try {
        const [compRes, postRes, profRes] = await Promise.all([
          api.getCompetitions({
            category: selectedCategory,
            q: appliedQuery,
            activeOnly: true,
          }),
          api.getTeamPosts({ status: 'OPEN' }),
          api.getProfiles({ openToTeam: true }),
        ]);

        if (!active) return;
        setCompetitions(compRes.data.slice(0, 6));
        setTeamPosts(postRes.data.slice(0, 4));

        const initialApplied: Record<string, boolean> = {};
        for (const p of postRes.data) {
          if (p.myApplication) {
            initialApplied[p.id] = true;
          }
        }
        setAppliedPostIds(initialApplied);

        if (profRes.data.length > 0) {
          setFeaturedProfile(profRes.data[0]);
        }
      } catch (err) {
        if (!active) return;
        setApiError(
          err instanceof Error
            ? err.message
            : 'Tidak dapat terhubung ke server backend TimLomba.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, [selectedCategory, appliedQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQuery(searchInput.trim());
    document.getElementById('lomba')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleApply = async (post: TeamPost) => {
    if (!isAuthenticated) {
      router.push('/masuk');
      return;
    }
    setApplyingId(post.id);
    setFeedbackMsg(null);
    try {
      await api.sendApplication({
        teamPostId: post.id,
        type: 'APPLY',
        message: `Halo ${post.teamName}, saya tertarik bergabung sebagai ${post.neededRole}.`,
      });
      setAppliedPostIds((prev) => ({ ...prev, [post.id]: true }));
      setFeedbackMsg(`Lamaran ke ${post.teamName} berhasil dikirim!`);
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : 'Gagal mengirim lamaran.');
    } finally {
      setApplyingId(null);
    }
  };

  const sidebarProfile = myProfile || featuredProfile;

  return (
    <div className="wrap">
      {/* Hero */}
      <header className="pt-10 pb-7">
        <h1 className="text-[clamp(2.2rem,6vw,4rem)] leading-[1.05] tracking-[-0.03em] font-extrabold max-w-[15ch] m-0 mb-3.5">
          Punya ide, cari tim yang pas.
        </h1>
        <p className="text-[var(--muted)] max-w-[52ch] text-[1.1rem] m-0 mb-6">
          Temukan lomba nasional dan internasional, lihat portofolio calon anggota, lalu bentuk
          tim lintas jurusan dalam satu tempat. Tidak perlu lagi mencari lewat grup WA dan
          Instagram.
        </p>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 max-w-[560px]">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari lomba atau skill, misalnya UI/UX"
            aria-label="Cari lomba atau skill"
            className="input-field flex-1"
          />
          <button type="submit" className="btn">
            Cari
          </button>
        </form>
      </header>

      {apiError && (
        <div className="card border-[var(--warm)] mb-6 text-sm">
          <strong className="text-[var(--ink)]">Koneksi API belum aktif:</strong>{' '}
          <span className="text-[var(--muted)]">
            {apiError}. Pastikan backend Express dan PostgreSQL berjalan sesuai panduan README.
          </span>
        </div>
      )}

      {feedbackMsg && (
        <div
          role="status"
          className="card border-[var(--brand)] mb-6 text-sm flex items-center justify-between gap-3"
        >
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-xs text-[var(--muted)] underline cursor-pointer bg-transparent border-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Info Lomba Terbaru */}
      <section id="lomba" className="mt-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[1.6rem] tracking-[-0.02em] font-bold m-0 mb-1.5">
              Info lomba terbaru
            </h2>
            <p className="text-[var(--muted)] m-0 mb-4">
              Pilih kategori untuk menyaring daftar.
            </p>
          </div>
          <Link
            href="/lomba"
            className="text-sm font-semibold text-[var(--brand)] no-underline mb-4"
          >
            Lihat semua lomba →
          </Link>
        </div>

        <div className="chips flex flex-wrap gap-2 mb-4">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={selectedCategory === c}
              onClick={() => setSelectedCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card animate-pulse h-36" />
            ))}
          </div>
        ) : competitions.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {competitions.map((comp) => (
              <article key={comp.id} className="card flex flex-col gap-2">
                <span className="text-[var(--muted)] text-sm">{comp.categoryLabel}</span>
                <h3 className="m-0 text-[1.1rem] font-bold">{comp.title}</h3>
                <div className="flex flex-wrap gap-1.5 my-1">
                  {comp.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="text-[var(--brand)] font-semibold text-sm mt-auto pt-1">
                  Batas daftar: {formatDeadlineId(comp.deadline)}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="p-5 border-[1.5px] border-dashed border-[var(--line)] rounded-[14px] text-[var(--muted)]">
            Belum ada lomba yang cocok. Coba kata kunci lain atau pilih kategori Semua.
          </div>
        )}
      </section>

      {/* Cari Tim & Profil Sidebar */}
      <section id="tim" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[1.6rem] tracking-[-0.02em] font-bold m-0 mb-1.5">
              Tim yang sedang mencari anggota
            </h2>
            <p className="text-[var(--muted)] m-0 mb-4">
              Cocokkan skill kamu dengan peran yang dibutuhkan.
            </p>
          </div>
          <div className="flex gap-4 mb-4">
            <Link
              href="/talenta"
              className="text-sm font-semibold text-[var(--brand)] no-underline"
            >
              Cari talenta →
            </Link>
            <Link
              href="/tim"
              className="text-sm font-semibold text-[var(--brand)] no-underline"
            >
              Semua lowongan →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-5 items-start">
          {/* Team Posts */}
          <div className="flex flex-col gap-3">
            {teamPosts.length > 0 ? (
              teamPosts.map((post) => {
                const isApplied = appliedPostIds[post.id] || Boolean(post.myApplication);
                return (
                  <div
                    key={post.id}
                    className="post-card flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5"
                  >
                    <div>
                      <h3 className="m-0 mb-1 text-[1.05rem] font-bold">{post.teamName}</h3>
                      <div className="text-[var(--ink)] font-medium">
                        Butuh {post.neededRole}
                      </div>
                      <div className="text-[var(--muted)] text-sm">
                        Untuk: {post.competition.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isApplied || applyingId === post.id}
                      onClick={() => handleApply(post)}
                      className={`btn shrink-0 ${isApplied ? 'btn-done' : ''}`}
                    >
                      {isApplied
                        ? 'Lamaran terkirim'
                        : applyingId === post.id
                        ? 'Mengirim...'
                        : 'Kirim lamaran'}
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="p-5 border-[1.5px] border-dashed border-[var(--line)] rounded-[14px] text-[var(--muted)]">
                Belum ada postingan tim terbuka saat ini.{' '}
                <Link href="/tim" className="text-[var(--brand)] font-semibold">
                  Buat lowongan tim
                </Link>
              </div>
            )}
          </div>

          {/* Sticky Profile Card */}
          <aside id="profil" className="card p-5 md:sticky md:top-20">
            {sidebarProfile ? (
              <>
                <div className="mb-2.5">
                  <Avatar
                    name={sidebarProfile.fullName}
                    avatarUrl={sidebarProfile.avatarUrl}
                    size="md"
                  />
                </div>
                <h3 className="m-0 text-lg font-bold">{sidebarProfile.fullName}</h3>
                <div className="text-[var(--muted)] text-sm">
                  {sidebarProfile.major} · {sidebarProfile.university}
                </div>

                {sidebarProfile.openToTeam && (
                  <p className="my-2.5">
                    <span className="badge-open">Open to Team</span>
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 my-2.5">
                  {sidebarProfile.skills.slice(0, 5).map((s) => (
                    <span key={s.id} className="tag">
                      {s.name}
                    </span>
                  ))}
                </div>

                <ul className="pl-4 my-2.5 text-[var(--muted)] text-sm space-y-1">
                  {sidebarProfile.portfolios.slice(0, 2).map((pf) => (
                    <li key={pf.id}>{pf.achievement}</li>
                  ))}
                  <li>{sidebarProfile.portfolios.length} riwayat prestasi tercatat</li>
                </ul>

                <Link
                  href={myProfile ? '/profil' : `/talenta/${sidebarProfile.id}`}
                  className="btn btn-ghost w-full no-underline mt-2"
                >
                  {myProfile ? 'Kelola portofolio saya' : 'Lihat portofolio'}
                </Link>
              </>
            ) : (
              <div>
                <h3 className="m-0 mb-2 text-lg font-bold">Lengkapi Profil Mahasiswa</h3>
                <p className="text-sm text-[var(--muted)] mb-4">
                  Tampilkan jurusan, skill, riwayat lomba, dan aktifkan status Open to Team
                  agar mudah ditemukan tim lain.
                </p>
                <Link href="/masuk" className="btn w-full no-underline">
                  Masuk / Buat Profil
                </Link>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
