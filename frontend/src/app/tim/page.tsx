'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, Search, Check, X as XIcon, Users, Inbox, Clock3 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDeadlineId } from '@/lib/format';
import { Competition, TeamApplication, TeamPost } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';

const CATEGORIES = ['Semua', 'Hackathon', 'UI/UX', 'Business Plan', 'Karya Tulis'];

function TeamFinderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCompId = searchParams.get('competitionId') || '';

  const { isAuthenticated, profile } = useAuth();
  const [tab, setTab] = useState<'posts' | 'applications' | 'history'>('posts');
  const [posts, setPosts] = useState<TeamPost[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [applications, setApplications] = useState<TeamApplication[]>([]);
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');
  const [compFilter, setCompFilter] = useState(initialCompId);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  // Modal buat lowongan tim
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [competitionId, setCompetitionId] = useState(initialCompId);
  const [neededRole, setNeededRole] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [slots, setSlots] = useState(1);
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [creatingCompetition, setCreatingCompetition] = useState(false);
  const [newCompetitionTitle, setNewCompetitionTitle] = useState('');
  const [newCompetitionCategory, setNewCompetitionCategory] = useState('Hackathon');
  const [newCompetitionOrganizer, setNewCompetitionOrganizer] = useState('');
  const [newCompetitionDeadline, setNewCompetitionDeadline] = useState('');
  const [newCompetitionDescription, setNewCompetitionDescription] = useState('');

  // Modal lamar tim
  const [applyTarget, setApplyTarget] = useState<TeamPost | null>(null);
  const [applyMsg, setApplyMsg] = useState('');
  const [applying, setApplying] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const [postRes, compRes] = await Promise.all([
        api.getTeamPosts({
          category,
          q: query.trim() || undefined,
          competitionId: compFilter || undefined,
          status: 'OPEN',
        }),
        api.getCompetitions({ activeOnly: false }),
      ]);
      setPosts(postRes.data);
      setCompetitions(compRes.data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [category, query, compFilter]);

  const loadApplications = useCallback(async () => {
    if (!isAuthenticated) {
      setApplications([]);
      return;
    }
    try {
      const res = await api.getApplications('all');
      setApplications(res.data);
    } catch {
      setApplications([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    if (tab === 'applications' || tab === 'history') {
      loadApplications();
    }
  }, [tab, loadApplications]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      let targetCompetitionId = competitionId;

      if (creatingCompetition) {
        if (!newCompetitionDeadline) {
          throw new Error('Tanggal lomba wajib diisi.');
        }
        const competitionRes = await api.createCompetition({
          title: newCompetitionTitle,
          category: newCompetitionCategory,
          organizer: newCompetitionOrganizer,
          description: newCompetitionDescription,
          deadline: new Date(`${newCompetitionDeadline}T23:59:59Z`).toISOString(),
          tags: [],
        });
        targetCompetitionId = competitionRes.data.id;
      }

      await api.createTeamPost({
        competitionId: targetCompetitionId,
        teamName,
        neededRole,
        description,
        requiredSkills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        slots,
      });
      setShowCreateModal(false);
      setTeamName('');
      setNeededRole('');
      setSkillsText('');
      setDescription('');
      setSlots(1);
      setCreatingCompetition(false);
      setNewCompetitionTitle('');
      setNewCompetitionOrganizer('');
      setNewCompetitionDeadline('');
      setNewCompetitionDescription('');
      setMessage('Lowongan anggota tim berhasil dipublikasikan!');
      await loadPosts();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal membuat lowongan tim.');
    } finally {
      setCreating(false);
    }
  };

  const handleSendApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    setApplying(true);
    try {
      await api.sendApplication({
        teamPostId: applyTarget.id,
        type: 'APPLY',
        message: applyMsg.trim() || undefined,
      });
      setApplyTarget(null);
      setApplyMsg('');
      setMessage(`Lamaran ke ${applyTarget.teamName} berhasil dikirim!`);
      await loadPosts();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal mengirim lamaran.');
    } finally {
      setApplying(false);
    }
  };

  const handleRespond = async (id: string, status: 'ACCEPTED' | 'REJECTED') => {
    try {
      await api.respondApplication(id, status);
      setMessage(
        status === 'ACCEPTED'
          ? 'Berhasil menerima kandidat/undangan!'
          : 'Lamaran/undangan telah ditolak.'
      );
      await loadApplications();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal memproses respons.');
    }
  };

  const incomingApps = applications.filter(
    (app) =>
      (app.type === 'APPLY' && app.teamPost.authorId === profile?.userId) ||
      (app.type === 'INVITE' && app.applicantId === profile?.userId)
  );
  const outgoingApps = applications.filter(
    (app) =>
      (app.type === 'APPLY' && app.applicantId === profile?.userId) ||
      (app.type === 'INVITE' && app.senderId === profile?.userId)
  );

  return (
    <div className="wrap py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight m-0 mb-1">Team Finder</h1>
          <p className="text-[var(--muted)] m-0">
            Posting pencarian anggota tim atau lamar ke tim yang membutuhkan skill kamu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              router.push('/masuk');
              return;
            }
            if (!competitionId && competitions.length > 0) {
              setCompetitionId(competitions[0].id);
            }
            setShowCreateModal(true);
          }}
          className="btn"
        >
          <Plus size={18} />
          Buat Lowongan Tim
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          type="button"
          className="chip flex items-center gap-2"
          aria-pressed={tab === 'posts'}
          onClick={() => setTab('posts')}
        >
          <Users size={15} />
          Lowongan Tim
        </button>
        <button
          type="button"
          className="chip flex items-center gap-2"
          aria-pressed={tab === 'applications'}
          onClick={() => setTab('applications')}
        >
          <Inbox size={15} />
          Lamaran & Undangan
        </button>
        <button
          type="button"
          className="chip flex items-center gap-2"
          aria-pressed={tab === 'history'}
          onClick={() => setTab('history')}
        >
          <Clock3 size={15} />
          Riwayat Undangan
        </button>
      </div>

      {message && (
        <div
          role="status"
          className="card border-[var(--brand)] mb-5 text-sm flex justify-between items-center"
        >
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-xs underline text-[var(--muted)] bg-transparent border-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {tab === 'posts' ? (
        <>
          <div className="card mb-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="chip"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama tim, role (mis. UI/UX), atau skill..."
                  className="input-field pl-10"
                />
              </div>

              <select
                value={compFilter}
                onChange={(e) => setCompFilter(e.target.value)}
                className="input-field"
                aria-label="Filter berdasarkan lomba"
              >
                <option value="">Semua lomba</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card animate-pulse h-32" />
              ))}
            </div>
          ) : posts.length > 0 ? (
            <div className="space-y-3.5">
              {posts.map((post) => {
                const isOwnPost = profile?.userId === post.authorId;
                const myApp = post.myApplication;

                return (
                  <article
                    key={post.id}
                    className="post-card flex flex-col md:flex-row justify-between gap-4 md:items-center"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tag">{post.competition.categoryLabel}</span>
                        <span className="text-xs text-[var(--muted)]">
                          Deadline lomba: {formatDeadlineId(post.competition.deadline)}
                        </span>
                      </div>

                      <div>
                        <h2 className="m-0 text-xl font-bold">{post.teamName}</h2>
                        <div className="text-[var(--brand)] font-semibold">
                          Butuh {post.neededRole} ({post.slots} orang)
                        </div>
                        <div className="text-sm text-[var(--muted)]">
                          Untuk: <strong>{post.competition.title}</strong>
                        </div>
                      </div>

                      <p className="text-sm text-[var(--muted)] m-0">{post.description}</p>

                      {post.requiredSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {post.requiredSkills.map((sk) => (
                            <span key={sk} className="tag">
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}

                      {post.author.profile && (
                        <div className="flex items-center gap-2 pt-1 text-xs text-[var(--muted)]">
                          <Avatar
                            name={post.author.profile.fullName}
                            avatarUrl={post.author.profile.avatarUrl}
                            size="sm"
                          />
                          <div>
                            Diposting oleh{' '}
                            <Link
                              href={`/talenta/${post.author.profile.id}`}
                              className="font-semibold text-[var(--ink)] no-underline hover:underline"
                            >
                              {post.author.profile.fullName}
                            </Link>{' '}
                            ({post.author.profile.major} · {post.author.profile.university})
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="shrink-0">
                      {isOwnPost ? (
                        <span className="tag font-semibold">Lowongan milikmu</span>
                      ) : myApp ? (
                        <button type="button" disabled className="btn btn-done">
                          {myApp.status === 'ACCEPTED'
                            ? 'Diterima'
                            : myApp.status === 'REJECTED'
                            ? 'Ditolak'
                            : 'Lamaran terkirim'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!isAuthenticated) {
                              router.push('/masuk');
                              return;
                            }
                            setApplyTarget(post);
                          }}
                          className="btn"
                        >
                          Kirim lamaran
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card border-dashed text-center py-10 text-[var(--muted)]">
              Belum ada lowongan tim yang cocok. Yuk buat lowongan tim pertamamu!
            </div>
          )}
        </>
      ) : !isAuthenticated ? (
        <div className="card text-center py-10">
          <p className="text-[var(--muted)] mb-4">
            Masuk terlebih dahulu untuk melihat lamaran dan undangan tim.
          </p>
          <Link href="/masuk" className="btn no-underline">
            Masuk sekarang
          </Link>
        </div>
      ) : tab === 'history' ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold m-0">Riwayat Undangan Tim</h2>
            <p className="text-sm text-[var(--muted)] mt-1 mb-0">
              Semua undangan masuk dan undangan yang pernah dikirim.
            </p>
          </div>
          {applications.filter((app) => app.type === 'INVITE').length === 0 ? (
            <div className="card border-dashed text-sm text-[var(--muted)] text-center py-10">
              Belum ada riwayat undangan tim.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {applications
                .filter((app) => app.type === 'INVITE')
                .map((app) => {
                  const sentByMe = app.senderId === profile?.userId;
                  return (
                    <article key={app.id} className="card space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="tag">{sentByMe ? 'Undangan Terkirim' : 'Undangan Masuk'}</span>
                        <span className="tag font-semibold">
                          {app.status === 'PENDING'
                            ? 'Menunggu'
                            : app.status === 'ACCEPTED'
                            ? 'Diterima'
                            : 'Ditolak'}
                        </span>
                      </div>
                      <h3 className="m-0 text-lg">{app.teamPost.teamName}</h3>
                      <div className="text-sm text-[var(--muted)]">
                        {app.teamPost.neededRole} · {app.teamPost.competition.title}
                      </div>
                      <div className="text-sm">
                        {sentByMe ? 'Kepada: ' : 'Dikirim oleh: '}
                        <strong>
                          {sentByMe
                            ? app.applicant.profile?.fullName || app.applicant.email
                            : app.sender.profile?.fullName || 'Ketua Tim'}
                        </strong>
                      </div>
                      {app.message && (
                        <p className="text-sm text-[var(--muted)] bg-[var(--bg)] p-2.5 rounded-xl m-0">
                          "{app.message}"
                        </p>
                      )}
                      <div className="text-xs text-[var(--muted)]">
                        Tanggal: {new Date(app.createdAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </div>
                    </article>
                  );
                })}
            </div>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Kotak Masuk */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold m-0">Kotak Masuk ({incomingApps.length})</h2>
            <p className="text-sm text-[var(--muted)] m-0">
              Pelamar yang mendaftar ke tim kamu & undangan dari tim lain untukmu.
            </p>
            {incomingApps.length === 0 ? (
              <div className="card border-dashed text-sm text-[var(--muted)]">
                Belum ada lamaran atau undangan masuk.
              </div>
            ) : (
              incomingApps.map((app) => (
                <div key={app.id} className="card space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="badge-open">
                      {app.type === 'APPLY' ? 'Lamaran Masuk' : 'Undangan Tim'}
                    </span>
                    <span className="tag">{app.status}</span>
                  </div>

                  <div>
                    <div className="font-bold">
                      {app.teamPost.teamName} — {app.teamPost.neededRole}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      Lomba: {app.teamPost.competition.title}
                    </div>
                  </div>

                  <div className="text-sm">
                    {app.type === 'APPLY' ? (
                      <>
                        Pelamar:{' '}
                        <strong>
                          {app.applicant.profile?.fullName || app.applicant.email}
                        </strong>
                        {app.applicant.profile && (
                          <span className="text-[var(--muted)]">
                            {' '}
                            ({app.applicant.profile.major} ·{' '}
                            {app.applicant.profile.university})
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        Diundang oleh:{' '}
                        <strong>{app.sender.profile?.fullName || 'Ketua Tim'}</strong>
                      </>
                    )}
                  </div>

                  {app.message && (
                    <p className="text-sm text-[var(--muted)] bg-[var(--bg)] p-2.5 rounded-xl m-0">
                      "{app.message}"
                    </p>
                  )}

                  {app.status === 'PENDING' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleRespond(app.id, 'ACCEPTED')}
                        className="btn text-xs py-2 px-3 flex-1"
                      >
                        <Check size={14} /> Terima
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespond(app.id, 'REJECTED')}
                        className="btn btn-ghost text-xs py-2 px-3 flex-1"
                      >
                        <XIcon size={14} /> Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>

          {/* Kotak Keluar */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold m-0">Terkirim ({outgoingApps.length})</h2>
            <p className="text-sm text-[var(--muted)] m-0">
              Lamaran yang kamu kirim dan undangan yang kamu kirim ke mahasiswa lain.
            </p>
            {outgoingApps.length === 0 ? (
              <div className="card border-dashed text-sm text-[var(--muted)]">
                Belum ada lamaran atau undangan terkirim.
              </div>
            ) : (
              outgoingApps.map((app) => (
                <div key={app.id} className="card space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="tag">
                      {app.type === 'APPLY' ? 'Lamaran Saya' : 'Undangan Terkirim'}
                    </span>
                    <span
                      className={`tag font-semibold ${
                        app.status === 'ACCEPTED' ? 'border-[var(--brand)] text-[var(--brand)]' : ''
                      }`}
                    >
                      {app.status === 'PENDING'
                        ? 'Menunggu'
                        : app.status === 'ACCEPTED'
                        ? 'Diterima'
                        : 'Ditolak'}
                    </span>
                  </div>
                  <div className="font-bold">
                    {app.teamPost.teamName} — {app.teamPost.neededRole}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    Lomba: {app.teamPost.competition.title}
                  </div>
                  {app.type === 'INVITE' && (
                    <div className="text-sm">
                      Kandidat:{' '}
                      <strong>
                        {app.applicant.profile?.fullName || app.applicant.email}
                      </strong>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* Modal Buat Lowongan Tim */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <div className="card max-w-lg w-full max-h-[90vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="absolute right-4 top-4 p-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] cursor-pointer"
              aria-label="Tutup modal"
            >
              <XIcon size={16} />
            </button>
            <h2 className="text-xl font-extrabold m-0 mb-4">Buat Lowongan Anggota Tim</h2>

            {formError && (
              <div className="p-3 mb-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreatePost} className="space-y-3">
              <div>
                <label className="block text-sm font-semibold mb-1">Pilih Lomba</label>
                <select
                  required
                  value={creatingCompetition ? '__new__' : competitionId}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setCreatingCompetition(true);
                      setCompetitionId('');
                    } else {
                      setCreatingCompetition(false);
                      setCompetitionId(e.target.value);
                    }
                  }}
                  className="input-field"
                >
                  <option value="">-- Pilih lomba --</option>
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.categoryLabel})
                    </option>
                  ))}
                  <option value="__new__">Tambah lomba baru</option>
                </select>
              </div>
              {creatingCompetition && (
                <div className="border border-[var(--line)] rounded-xl p-3 space-y-3 bg-[var(--bg)]">
                  <div className="text-sm font-bold">Informasi Lomba Baru</div>
                  <div>
                    <label className="block text-sm font-semibold mb-1">Nama Lomba</label>
                    <input
                      required
                      value={newCompetitionTitle}
                      onChange={(e) => setNewCompetitionTitle(e.target.value)}
                      className="input-field"
                      placeholder="Contoh: Oprec Nasional 2026"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-semibold mb-1">Kategori</label>
                      <select
                        value={newCompetitionCategory}
                        onChange={(e) => setNewCompetitionCategory(e.target.value)}
                        className="input-field"
                      >
                        <option value="Hackathon">Hackathon</option>
                        <option value="UI/UX">UI/UX</option>
                        <option value="Business Plan">Business Plan</option>
                        <option value="Karya Tulis">Karya Tulis</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-1">Batas Pendaftaran</label>
                      <input
                        required
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        value={newCompetitionDeadline}
                        onChange={(e) => setNewCompetitionDeadline(e.target.value)}
                        className="input-field"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1">Penyelenggara</label>
                    <input
                      required
                      value={newCompetitionOrganizer}
                      onChange={(e) => setNewCompetitionOrganizer(e.target.value)}
                      className="input-field"
                      placeholder="Nama panitia atau organisasi"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1">Deskripsi Lomba</label>
                    <textarea
                      required
                      rows={2}
                      value={newCompetitionDescription}
                      onChange={(e) => setNewCompetitionDescription(e.target.value)}
                      className="input-field"
                      placeholder="Jelaskan lomba atau kegiatan yang akan diikuti..."
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold mb-1">Nama Tim</label>
                <input
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="input-field"
                  placeholder="Contoh: Tim Garuda Cloud"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">Role Dibutuhkan</label>
                  <input
                    required
                    value={neededRole}
                    onChange={(e) => setNeededRole(e.target.value)}
                    className="input-field"
                    placeholder="UI/UX Designer"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Jumlah Orang</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={slots}
                    onChange={(e) => setSlots(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Skill yang Dicari (pisahkan koma)
                </label>
                <input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="input-field"
                  placeholder="Figma, Prototyping, User Research"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Deskripsi Kebutuhan</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field"
                  placeholder="Ceritakan komposisi tim saat ini dan peran anggota yang dicari..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-ghost"
                >
                  Batal
                </button>
                <button type="submit" disabled={creating} className="btn">
                  {creating ? 'Mempublikasikan...' : 'Publikasikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Lamar ke Tim */}
      {applyTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <div className="card max-w-md w-full relative">
            <button
              type="button"
              onClick={() => setApplyTarget(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] cursor-pointer"
              aria-label="Tutup modal lamaran"
            >
              <XIcon size={16} />
            </button>
            <h2 className="text-xl font-extrabold m-0 mb-1">Lamar ke {applyTarget.teamName}</h2>
            <p className="text-sm text-[var(--muted)] m-0 mb-4">
              Posisi: <strong>{applyTarget.neededRole}</strong> ({applyTarget.competition.title})
            </p>
            <form onSubmit={handleSendApply} className="space-y-3">
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Pesan perkenalan singkat
                </label>
                <textarea
                  rows={3}
                  value={applyMsg}
                  onChange={(e) => setApplyMsg(e.target.value)}
                  className="input-field"
                  placeholder="Ceritakan pengalaman lomba atau skill kamu yang relevan..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApplyTarget(null)}
                  className="btn btn-ghost"
                >
                  Batal
                </button>
                <button type="submit" disabled={applying} className="btn">
                  {applying ? 'Mengirim...' : 'Kirim Lamaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TimPage() {
  return (
    <Suspense fallback={<div className="wrap py-8 text-[var(--muted)]">Memuat Team Finder...</div>}>
      <TeamFinderContent />
    </Suspense>
  );
}
