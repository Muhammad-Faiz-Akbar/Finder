'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Plus, Search, Users, Award, X } from 'lucide-react';
import { api } from '@/lib/api';
import { daysUntil, formatDeadlineId } from '@/lib/format';
import { Competition } from '@/types';
import { useAuth } from '@/context/AuthContext';

const CATEGORIES = ['Semua', 'Hackathon', 'UI/UX', 'Business Plan', 'Karya Tulis'];

export default function LombaPage() {
  const { isAuthenticated } = useAuth();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');
  const [deadlineFilter, setDeadlineFilter] = useState<'all_active' | '7' | '30' | 'include_past'>(
    'all_active'
  );
  const [sort, setSort] = useState<'deadline_asc' | 'deadline_desc' | 'newest'>('deadline_asc');
  const [loading, setLoading] = useState(true);
  const [selectedComp, setSelectedComp] = useState<Competition | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form tambah lomba
  const [title, setTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Hackathon');
  const [organizer, setOrganizer] = useState('');
  const [deadline, setDeadline] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [prizePool, setPrizePool] = useState('');
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadCompetitions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getCompetitions({
        category,
        q: query.trim() || undefined,
        activeOnly: deadlineFilter !== 'include_past',
        deadlineWithinDays:
          deadlineFilter === '7' ? 7 : deadlineFilter === '30' ? 30 : undefined,
        sort,
      });
      setCompetitions(res.data);
    } catch {
      setCompetitions([]);
    } finally {
      setLoading(false);
    }
  }, [category, query, deadlineFilter, sort]);

  useEffect(() => {
    loadCompetitions();
  }, [loadCompetitions]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const isoDeadline = new Date(`${deadline}T23:59:59Z`).toISOString();
      await api.createCompetition({
        title,
        category: newCategory,
        organizer,
        description,
        deadline: isoDeadline,
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        prizePool: prizePool || null,
        registrationUrl: registrationUrl.trim() || null,
      });
      setShowAddModal(false);
      setTitle('');
      setOrganizer('');
      setDeadline('');
      setTagsText('');
      setPrizePool('');
      setRegistrationUrl('');
      setDescription('');
      setSuccessMessage('Informasi lomba berhasil ditambahkan.');
      await loadCompetitions();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambah lomba.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="wrap py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight m-0 mb-1">
            Direktori Info Lomba
          </h1>
          <p className="text-[var(--muted)] m-0">
            Temukan kompetisi aktif mahasiswa berdasarkan kategori dan batas pendaftaran.
          </p>
        </div>

        {isAuthenticated ? (
          <button type="button" onClick={() => setShowAddModal(true)} className="btn">
            <Plus size={18} />
            Tambah Info Lomba
          </button>
        ) : (
          <Link href="/masuk" className="btn btn-ghost no-underline">
            Masuk untuk tambah lomba
          </Link>
        )}
      </div>

      {successMessage && (
        <div
          role="status"
          className="card border-[var(--brand)] mb-5 text-sm flex justify-between items-center"
        >
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs underline text-[var(--muted)] bg-transparent border-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Filter Bar */}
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama lomba, penyelenggara, atau tag..."
              className="input-field pl-10"
            />
          </div>

          <select
            value={deadlineFilter}
            onChange={(e) =>
              setDeadlineFilter(
                e.target.value as 'all_active' | '7' | '30' | 'include_past'
              )
            }
            className="input-field"
            aria-label="Filter batas pendaftaran"
          >
            <option value="all_active">Semua lomba aktif</option>
            <option value="7">Deadline dalam 7 hari</option>
            <option value="30">Deadline dalam 30 hari</option>
            <option value="include_past">Tampilkan termasuk yang lewat</option>
          </select>

          <select
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as 'deadline_asc' | 'deadline_desc' | 'newest')
            }
            className="input-field"
            aria-label="Urutkan lomba"
          >
            <option value="deadline_asc">Urutkan: Deadline terdekat</option>
            <option value="deadline_desc">Urutkan: Deadline terjauh</option>
            <option value="newest">Urutkan: Baru ditambahkan</option>
          </select>
        </div>
      </div>

      {/* Daftar Lomba */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card animate-pulse h-48" />
          ))}
        </div>
      ) : competitions.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {competitions.map((comp) => {
            const sisa = daysUntil(comp.deadline);
            return (
              <article key={comp.id} className="card flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg)] border border-[var(--line)]">
                    {comp.categoryLabel}
                  </span>
                  {sisa >= 0 && sisa <= 14 && (
                    <span className="badge-open">{sisa} hari lagi</span>
                  )}
                </div>

                <h2 className="m-0 text-lg font-bold leading-snug">{comp.title}</h2>
                <div className="text-xs text-[var(--muted)]">{comp.organizer}</div>

                <p className="text-sm text-[var(--muted)] m-0 line-clamp-2">
                  {comp.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {comp.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-3 border-t border-[var(--line)] flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[var(--brand)] flex items-center gap-1">
                    <Calendar size={14} />
                    {formatDeadlineId(comp.deadline)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedComp(comp)}
                    className="btn btn-ghost text-xs py-1.5 px-3"
                  >
                    Detail
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card border-dashed text-center py-10 text-[var(--muted)]">
          Belum ada lomba yang sesuai dengan filter yang dipilih.
        </div>
      )}

      {/* Modal Detail Lomba */}
      {selectedComp && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <div className="card max-w-lg w-full max-h-[90vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setSelectedComp(null)}
              className="absolute right-4 top-4 p-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] cursor-pointer"
              aria-label="Tutup detail"
            >
              <X size={16} />
            </button>
            <span className="tag mb-2">{selectedComp.categoryLabel}</span>
            <h2 className="text-2xl font-extrabold m-0 mb-1 pr-8">{selectedComp.title}</h2>
            <p className="text-sm text-[var(--muted)] m-0 mb-4">
              Penyelenggara: {selectedComp.organizer}
            </p>
            <p className="text-sm leading-relaxed mb-4">{selectedComp.description}</p>

            <div className="space-y-2 text-sm mb-5 bg-[var(--bg)] p-3.5 rounded-xl border border-[var(--line)]">
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-[var(--brand)]" />
                <span>
                  Batas pendaftaran:{' '}
                  <strong>{formatDeadlineId(selectedComp.deadline)}</strong>
                </span>
              </div>
              {selectedComp.prizePool && (
                <div className="flex items-center gap-2">
                  <Award size={16} className="text-[var(--warm)]" />
                  <span>Hadiah: {selectedComp.prizePool}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Users size={16} className="text-[var(--brand)]" />
                <span>{selectedComp.openTeamsCount ?? 0} tim sedang mencari anggota</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/tim?competitionId=${selectedComp.id}`}
                className="btn flex-1 no-underline"
              >
                Cari / Buat Tim di Lomba Ini
              </Link>
              {selectedComp.registrationUrl && (
                <a
                  href={selectedComp.registrationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost no-underline"
                >
                  Situs Resmi
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah Lomba */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4">
          <div className="card max-w-lg w-full max-h-[90vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="absolute right-4 top-4 p-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] cursor-pointer"
              aria-label="Tutup form"
            >
              <X size={16} />
            </button>
            <h2 className="text-xl font-extrabold m-0 mb-4">Tambah Info Lomba Baru</h2>

            {formError && (
              <div className="p-3 mb-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-sm font-semibold mb-1">Judul Lomba</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                  placeholder="Contoh: Hackathon Kampus Merdeka 2026"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">Kategori</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="input-field"
                  >
                    <option value="Hackathon">Hackathon</option>
                    <option value="UI/UX">UI/UX</option>
                    <option value="Business Plan">Business Plan</option>
                    <option value="Karya Tulis">Karya Tulis</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Batas Daftar</label>
                  <input
                    required
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Penyelenggara</label>
                <input
                  required
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  className="input-field"
                  placeholder="Contoh: BEM Fakultas Ilmu Komputer"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Tag Skill (pisahkan koma)
                </label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="input-field"
                  placeholder="React, Figma, Pitching"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Hadiah (opsional)</label>
                <input
                  value={prizePool}
                  onChange={(e) => setPrizePool(e.target.value)}
                  className="input-field"
                  placeholder="Total hadiah Rp 20.000.000"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Situs Pendaftaran (opsional)
                </label>
                <input
                  type="url"
                  value={registrationUrl}
                  onChange={(e) => setRegistrationUrl(e.target.value)}
                  className="input-field"
                  placeholder="https://contoh-lomba.com/daftar"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Deskripsi Lomba</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field"
                  placeholder="Jelaskan tema dan ketentuan singkat lomba..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn btn-ghost"
                >
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="btn">
                  {submitting ? 'Menyimpan...' : 'Simpan Info Lomba'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
