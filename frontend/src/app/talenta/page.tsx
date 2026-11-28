'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, UserPlus, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StudentProfile, TeamPost } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';

const POPULAR_SKILLS = ['React', 'Figma', 'Node.js', 'AWS', 'Business Analysis', 'Python'];

export default function TalentaPage() {
  const router = useRouter();
  const { isAuthenticated, profile: myProfile } = useAuth();

  const [profiles, setProfiles] = useState<StudentProfile[]>([]);
  const [myTeamPosts, setMyTeamPosts] = useState<TeamPost[]>([]);
  const [q, setQ] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [majorFilter, setMajorFilter] = useState('');
  const [onlyOpenToTeam, setOnlyOpenToTeam] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal Invite
  const [inviteTarget, setInviteTarget] = useState<StudentProfile | null>(null);
  const [selectedPostId, setSelectedPostId] = useState('');
  const [inviteMsg, setInviteMsg] = useState('');
  const [inviting, setInviting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getProfiles({
        q: q.trim() || undefined,
        skill: skillFilter.trim() || undefined,
        major: majorFilter.trim() || undefined,
        openToTeam: onlyOpenToTeam ? true : undefined,
      });
      setProfiles(res.data);
    } catch {
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, [q, skillFilter, majorFilter, onlyOpenToTeam]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    async function loadMyPosts() {
      if (!isAuthenticated || !myProfile?.userId) return;
      try {
        const res = await api.getTeamPosts({
          authorId: myProfile.userId,
          status: 'OPEN',
        });
        setMyTeamPosts(res.data);
        if (res.data.length > 0) setSelectedPostId(res.data[0].id);
      } catch {
        setMyTeamPosts([]);
      }
    }
    loadMyPosts();
  }, [isAuthenticated, myProfile?.userId]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget || !selectedPostId) return;
    setInviting(true);
    setStatusMsg(null);
    try {
      await api.sendApplication({
        teamPostId: selectedPostId,
        type: 'INVITE',
        applicantId: inviteTarget.userId,
        message: inviteMsg.trim() || undefined,
      });
      setStatusMsg(`Undangan tim berhasil dikirim ke ${inviteTarget.fullName}!`);
      setInviteTarget(null);
      setInviteMsg('');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Gagal mengirim undangan.');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="wrap py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight m-0 mb-1">
          Cari Talenta Mahasiswa
        </h1>
        <p className="text-[var(--muted)] m-0">
          Temukan rekan tim berdasarkan skill, jurusan, kampus, dan status Open to Team.
        </p>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="card border-[var(--brand)] mb-5 text-sm flex justify-between items-center"
        >
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-xs underline text-[var(--muted)] bg-transparent border-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Filter Panel */}
      <div className="card mb-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama atau kampus..."
              className="input-field pl-10"
            />
          </div>

          <input
            type="text"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            placeholder="Filter skill (mis. React, Figma)"
            className="input-field"
          />

          <input
            type="text"
            value={majorFilter}
            onChange={(e) => setMajorFilter(e.target.value)}
            placeholder="Filter jurusan (mis. Informatika)"
            className="input-field"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--muted)] font-semibold">Skill populer:</span>
            {POPULAR_SKILLS.map((sk) => (
              <button
                key={sk}
                type="button"
                className="chip text-xs py-1 px-3"
                aria-pressed={skillFilter.toLowerCase() === sk.toLowerCase()}
                onClick={() =>
                  setSkillFilter((prev) =>
                    prev.toLowerCase() === sk.toLowerCase() ? '' : sk
                  )
                }
              >
                {sk}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyOpenToTeam}
              onChange={(e) => setOnlyOpenToTeam(e.target.checked)}
              className="w-4 h-4 accent-[var(--brand)]"
            />
            <span>Hanya yang Open to Team</span>
          </label>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse h-56" />
          ))}
        </div>
      ) : profiles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profiles.map((p) => {
            const isMe = myProfile?.id === p.id;
            return (
              <article key={p.id} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <Avatar name={p.fullName} avatarUrl={p.avatarUrl} size="md" />
                  {p.openToTeam && <span className="badge-open">Open to Team</span>}
                </div>

                <div>
                  <h2 className="m-0 text-lg font-bold">{p.fullName}</h2>
                  <div className="text-sm text-[var(--muted)]">
                    {p.major} · {p.university}
                  </div>
                </div>

                {p.bio && (
                  <p className="text-sm text-[var(--muted)] m-0 line-clamp-2">{p.bio}</p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {p.skills.slice(0, 5).map((s) => (
                    <span key={s.id} className="tag">
                      {s.name}
                    </span>
                  ))}
                </div>

                <div className="text-xs text-[var(--muted)]">
                  {p.portfolios.length} prestasi lomba tercatat
                </div>

                <div className="mt-auto pt-2 flex gap-2">
                  <Link
                    href={`/talenta/${p.id}`}
                    className="btn btn-ghost text-xs py-2 px-3 flex-1 no-underline"
                  >
                    Lihat Profil
                  </Link>
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!isAuthenticated) {
                          router.push('/masuk');
                          return;
                        }
                        setInviteTarget(p);
                      }}
                      className="btn text-xs py-2 px-3"
                    >
                      <UserPlus size={14} /> Undang
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card border-dashed text-center py-10 text-[var(--muted)]">
          Belum ada mahasiswa yang cocok dengan kriteria pencarian.
        </div>
      )}

      {/* Modal Undang ke Tim */}
      {inviteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <div className="card max-w-md w-full relative">
            <button
              type="button"
              onClick={() => setInviteTarget(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] cursor-pointer"
              aria-label="Tutup modal undangan"
            >
              <X size={16} />
            </button>
            <h2 className="text-xl font-extrabold m-0 mb-1">
              Undang {inviteTarget.fullName}
            </h2>
            <p className="text-sm text-[var(--muted)] m-0 mb-4">
              {inviteTarget.major} · {inviteTarget.university}
            </p>

            {myTeamPosts.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-[var(--muted)] m-0">
                  Kamu belum memiliki lowongan tim yang terbuka. Buat lowongan tim terlebih
                  dahulu sebelum mengundang anggota.
                </p>
                <Link href="/tim" className="btn w-full no-underline">
                  Buat Lowongan Tim
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSendInvite} className="space-y-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">
                    Pilih Lowongan Tim Kamu
                  </label>
                  <select
                    required
                    value={selectedPostId}
                    onChange={(e) => setSelectedPostId(e.target.value)}
                    className="input-field"
                  >
                    {myTeamPosts.map((post) => (
                      <option key={post.id} value={post.id}>
                        {post.teamName} — Butuh {post.neededRole} ({post.competition.title})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1">
                    Pesan Undangan (opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={inviteMsg}
                    onChange={(e) => setInviteMsg(e.target.value)}
                    className="input-field"
                    placeholder="Jelaskan peran yang kamu tawarkan di tim..."
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteTarget(null)}
                    className="btn btn-ghost"
                  >
                    Batal
                  </button>
                  <button type="submit" disabled={inviting} className="btn">
                    {inviting ? 'Mengirim...' : 'Kirim Undangan'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
