'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Plus, Trash2, Upload, ExternalLink, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';
import { PortfolioItem } from '@/types';

export default function ProfilPage() {
  const { isAuthenticated, loading: authLoading, profile, email, refreshProfile } = useAuth();

  // Form profil
  const [fullName, setFullName] = useState('');
  const [major, setMajor] = useState('');
  const [university, setUniversity] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [bio, setBio] = useState('');
  const [openToTeam, setOpenToTeam] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarKey, setAvatarKey] = useState<string | null>(null);
  const [skills, setSkills] = useState<Array<{ name: string; level?: string }>>([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState('Menengah');

  // State simpan & upload
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form tambah prestasi / portofolio
  const [pfTitle, setPfTitle] = useState('');
  const [pfAchievement, setPfAchievement] = useState('');
  const [pfCompetition, setPfCompetition] = useState('');
  const [pfYear, setPfYear] = useState(String(new Date().getFullYear()));
  const [pfDesc, setPfDesc] = useState('');
  const [pfCertUrl, setPfCertUrl] = useState<string | null>(null);
  const [pfCertKey, setPfCertKey] = useState<string | null>(null);
  const [pfCertName, setPfCertName] = useState<string | null>(null);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [addingPortfolio, setAddingPortfolio] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setMajor(profile.major || '');
      setUniversity(profile.university || '');
      setGraduationYear(profile.graduationYear ? String(profile.graduationYear) : '');
      setBio(profile.bio || '');
      setOpenToTeam(profile.openToTeam);
      setAvatarUrl(profile.avatarUrl || null);
      setAvatarKey(profile.avatarKey || null);
      setSkills(
        profile.skills.map((s) => ({
          name: s.name,
          level: s.level || 'Menengah',
        }))
      );
    }
  }, [profile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await api.uploadFileToS3('avatars', file);
      setAvatarKey(res.fileKey);
      if (res.mode === 's3') {
        setAvatarUrl(res.publicUrl);
        setStatusMsg('Foto profil berhasil diunggah ke Amazon S3. Klik Simpan Profil.');
      } else {
        // Preview lokal via FileReader ketika S3 dalam mode mock lokal
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setAvatarUrl(reader.result);
          }
        };
        reader.readAsDataURL(file);
        setStatusMsg(
          'Mode lokal: Presigned URL S3 disimulasikan. Konfigurasikan bucket S3 di .env untuk upload cloud.'
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah foto profil.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCertUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCert(true);
    setErrorMsg(null);
    try {
      const res = await api.uploadFileToS3('certificates', file);
      setPfCertUrl(res.publicUrl);
      setPfCertKey(res.fileKey);
      setPfCertName(file.name);
      setStatusMsg(
        res.mode === 's3'
          ? `Sertifikat "${file.name}" berhasil diunggah ke Amazon S3!`
          : `Sertifikat "${file.name}" siap dilampirkan (mode simulasi S3 lokal).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah sertifikat.');
    } finally {
      setUploadingCert(false);
    }
  };

  const handleAddSkill = () => {
    const clean = newSkillName.trim();
    if (!clean) return;
    if (skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setNewSkillName('');
      return;
    }
    setSkills((prev) => [...prev, { name: clean, level: newSkillLevel }]);
    setNewSkillName('');
  };

  const handleRemoveSkill = (name: string) => {
    setSkills((prev) => prev.filter((s) => s.name !== name));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await api.updateMyProfile({
        fullName,
        major,
        university,
        graduationYear: graduationYear ? Number(graduationYear) : null,
        bio: bio || null,
        openToTeam,
        avatarUrl,
        avatarKey,
        skills,
      });
      await refreshProfile();
      setStatusMsg('Profil mahasiswa berhasil disimpan!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingPortfolio(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await api.addPortfolio({
        title: pfTitle,
        achievement: pfAchievement,
        competitionName: pfCompetition,
        year: Number(pfYear),
        description: pfDesc || undefined,
        certificateUrl: pfCertUrl,
        certificateKey: pfCertKey,
      });
      setPfTitle('');
      setPfAchievement('');
      setPfCompetition('');
      setPfDesc('');
      setPfCertUrl(null);
      setPfCertKey(null);
      setPfCertName(null);
      await refreshProfile();
      setStatusMsg('Prestasi & riwayat lomba berhasil ditambahkan!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menambah prestasi.');
    } finally {
      setAddingPortfolio(false);
    }
  };

  const handleDeletePortfolio = async (item: PortfolioItem) => {
    try {
      await api.deletePortfolio(item.id);
      await refreshProfile();
      setStatusMsg('Item prestasi dihapus.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus prestasi.');
    }
  };

  if (authLoading) {
    return <div className="wrap py-8 text-[var(--muted)]">Memuat sesi akun...</div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="wrap py-12 max-w-lg">
        <div className="card text-center py-10 space-y-4">
          <h1 className="text-2xl font-extrabold m-0">Masuk ke Akun TimLomba</h1>
          <p className="text-sm text-[var(--muted)] m-0">
            Kelola profil mahasiswa, status Open to Team, skill tags, dan upload sertifikat
            prestasi ke Amazon S3.
          </p>
          <Link href="/masuk" className="btn no-underline">
            Masuk / Daftar Sekarang
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap py-8 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight m-0 mb-1">
          Profil Mahasiswa Saya
        </h1>
        <p className="text-[var(--muted)] m-0">
          Akun aktif: <strong>{email}</strong>
        </p>
      </div>

      {statusMsg && (
        <div role="status" className="card border-[var(--brand)] mb-5 text-sm">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="card border-red-500/40 bg-red-500/10 mb-5 text-sm text-red-600 dark:text-red-400">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 items-start">
        {/* Form Edit Profil */}
        <form onSubmit={handleSaveProfile} className="card space-y-4">
          <h2 className="text-xl font-bold m-0">Identitas & Skill</h2>

          {/* Foto Profil */}
          <div className="flex items-center gap-4">
            <Avatar name={fullName || email} avatarUrl={avatarUrl} size="lg" />
            <div>
              <label className="btn btn-ghost text-xs py-2 px-3 cursor-pointer inline-flex">
                <Upload size={14} />
                {uploadingAvatar ? 'Mengunggah...' : 'Unggah Foto Profil (S3)'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  disabled={uploadingAvatar}
                />
              </label>
              <div className="text-xs text-[var(--muted)] mt-1">
                JPG, PNG, atau WebP (maks. 3 MB)
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Nama Lengkap</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field"
              placeholder="Contoh: Aulia Rahman"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Jurusan / Prodi</label>
              <input
                required
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="input-field"
                placeholder="Informatika"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Kampus / Universitas</label>
              <input
                required
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="input-field"
                placeholder="Universitas Syiah Kuala"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-sm font-semibold mb-1">
                Perkiraan Tahun Lulus
              </label>
              <input
                type="number"
                min={2020}
                max={2035}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="input-field"
                placeholder="2027"
              />
            </div>
            <div className="pt-5">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={openToTeam}
                  onChange={(e) => setOpenToTeam(e.target.checked)}
                  className="w-4 h-4 accent-[var(--brand)]"
                />
                <span className="font-semibold text-sm">Status: Open to Team</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Bio Singkat</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="input-field"
              placeholder="Ceritakan minat lomba, pengalaman peran di tim, dan fokus belajarmu..."
            />
          </div>

          {/* Skill Tags */}
          <div>
            <label className="block text-sm font-semibold mb-1.5">Tech Stack / Skill Tags</label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {skills.map((sk) => (
                <span key={sk.name} className="tag inline-flex items-center gap-1.5 py-1">
                  <span>
                    {sk.name}
                    {sk.level ? ` (${sk.level})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(sk.name)}
                    className="bg-transparent border-0 text-[var(--muted)] hover:text-red-500 cursor-pointer p-0 leading-none"
                    aria-label={`Hapus skill ${sk.name}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Tambah skill (mis. React, Figma)"
                className="input-field flex-1"
              />
              <select
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(e.target.value)}
                className="input-field sm:w-36"
              >
                <option value="Pemula">Pemula</option>
                <option value="Menengah">Menengah</option>
                <option value="Mahir">Mahir</option>
              </select>
              <button type="button" onClick={handleAddSkill} className="btn btn-ghost">
                Tambah
              </button>
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn w-full">
            <Save size={16} />
            {saving ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>

        {/* Riwayat Lomba & Sertifikat Prestasi */}
        <div className="space-y-5">
          <form onSubmit={handleAddPortfolio} className="card space-y-3">
            <h2 className="text-xl font-bold m-0 flex items-center gap-2">
              <Award size={20} className="text-[var(--warm)]" />
              Tambah Riwayat Lomba
            </h2>
            {!profile && (
              <p className="text-xs text-[var(--muted)] m-0">
                Simpan profil di sebelah kiri terlebih dahulu sebelum menambah prestasi.
              </p>
            )}
            <div>
              <label className="block text-sm font-semibold mb-1">Judul Proyek / Karya</label>
              <input
                required
                value={pfTitle}
                onChange={(e) => setPfTitle(e.target.value)}
                className="input-field"
                placeholder="Aplikasi Tanggap Bencana Cloud"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-sm font-semibold mb-1">Pencapaian</label>
                <input
                  required
                  value={pfAchievement}
                  onChange={(e) => setPfAchievement(e.target.value)}
                  className="input-field"
                  placeholder="Juara 2 / Finalis"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Tahun</label>
                <input
                  required
                  type="number"
                  min={2015}
                  max={2035}
                  value={pfYear}
                  onChange={(e) => setPfYear(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Nama Lomba</label>
              <input
                required
                value={pfCompetition}
                onChange={(e) => setPfCompetition(e.target.value)}
                className="input-field"
                placeholder="GEMASTIK XIX"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Keterangan (opsional)</label>
              <textarea
                rows={2}
                value={pfDesc}
                onChange={(e) => setPfDesc(e.target.value)}
                className="input-field"
                placeholder="Peran kamu di tim dan hasil karya..."
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Sertifikat Prestasi (Amazon S3)
              </label>
              <label className="btn btn-ghost text-xs py-2 px-3 cursor-pointer w-full">
                <Upload size={14} />
                {uploadingCert
                  ? 'Mengunggah sertifikat...'
                  : pfCertName
                  ? `Terunggah: ${pfCertName}`
                  : 'Pilih File Sertifikat (PDF/JPG/PNG)'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleCertUpload}
                  className="hidden"
                  disabled={uploadingCert}
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={!profile || addingPortfolio}
              className="btn w-full"
            >
              <Plus size={16} />
              {addingPortfolio ? 'Menambahkan...' : 'Tambah Prestasi'}
            </button>
          </form>

          {/* List Prestasi */}
          <div className="space-y-2.5">
            <h3 className="text-base font-bold m-0">
              Daftar Prestasi ({profile?.portfolios.length ?? 0})
            </h3>
            {profile?.portfolios && profile.portfolios.length > 0 ? (
              profile.portfolios.map((pf) => (
                <div key={pf.id} className="card space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="badge-open">{pf.achievement}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--muted)]">{pf.year}</span>
                      <button
                        type="button"
                        onClick={() => handleDeletePortfolio(pf)}
                        className="p-1 text-[var(--muted)] hover:text-red-500 bg-transparent border-0 cursor-pointer"
                        aria-label="Hapus prestasi"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="font-bold text-sm">{pf.title}</div>
                  <div className="text-xs text-[var(--muted)]">{pf.competitionName}</div>
                  {pf.certificateUrl && (
                    <a
                      href={pf.certificateUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[var(--brand)] font-semibold no-underline pt-1"
                    >
                      Lihat Sertifikat <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              ))
            ) : (
              <div className="card border-dashed text-xs text-[var(--muted)]">
                Belum ada riwayat lomba ditambahkan.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
