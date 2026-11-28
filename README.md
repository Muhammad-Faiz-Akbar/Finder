# TimLomba

Platform networking lomba untuk mahasiswa Indonesia — temukan info lomba aktif, cari rekan tim lintas jurusan berdasarkan skill & portofolio, dan kelola pendaftaran/undangan tim dalam satu tempat.

## Teknologi

- **Frontend**: Next.js (App Router) + Tailwind CSS + `amazon-cognito-identity-js`
- **Backend**: Node.js + Express (`/backend`)
- **Database**: PostgreSQL + Prisma ORM
- **Autentikasi**: Amazon Cognito (dengan mode demo lokal opsional via `ALLOW_DEV_AUTH=true`)
- **Upload File**: Amazon S3 (Presigned PUT URL untuk foto profil & sertifikat prestasi)

## Struktur Proyek

```text
.
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma   # Skema User, Profile, Skill, UserSkill, Portfolio, Competition, TeamPost, TeamApplication
│   │   └── seed.ts         # Data awal (lomba, profil mahasiswa, skill, lowongan tim)
│   ├── src/
│   │   ├── config/         # Konfigurasi environment
│   │   ├── lib/            # Prisma client & helper S3 presigned URL
│   │   ├── middleware/     # Verifikasi JWT Cognito & error handler
│   │   └── routes/         # /api/profiles, /api/competitions, /api/team-posts, /api/applications, /api/uploads, /api/skills
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/            # Beranda (/), Info Lomba (/lomba), Team Finder (/tim), Cari Talenta (/talenta), Profil (/profil), Masuk (/masuk)
│   │   ├── components/     # Navbar, Footer, Avatar
│   │   ├── context/        # AuthContext, ThemeContext (light/dark mode)
│   │   └── lib/            # Client API, Cognito helper, formatter
│   └── .env.example
├── docker-compose.yml      # Container PostgreSQL lokal
├── .env.example            # Contoh variabel environment utama
└── TimLomba.html           # Referensi desain UI
```

## Cara Menjalankan Lokal

### 1. Prasyarat

- Node.js v20+ dan npm
- Docker & Docker Compose (atau PostgreSQL lokal yang sudah berjalan)

### 2. Salin File Environment

Salin file contoh environment dan sesuaikan kredensialnya (jangan pernah commit file `.env`):

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Pastikan `DATABASE_URL` pada `backend/.env` sesuai dengan PostgreSQL kamu. Jika memakai `docker-compose.yml` bawaan dengan nilai default:

```env
DATABASE_URL="postgresql://timlomba:timlomba_dev_password@localhost:5432/timlomba_db?schema=public"
```

### 3. Jalankan PostgreSQL

```bash
docker compose up -d
```

### 4. Setup Backend & Database Prisma

```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```

Backend akan berjalan di `http://localhost:4000` (health check: `http://localhost:4000/api/health`).

### 5. Jalankan Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

## Konfigurasi Amazon Cognito & Amazon S3

- **Amazon Cognito**: Isi `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`, `NEXT_PUBLIC_COGNITO_USER_POOL_ID`, dan `NEXT_PUBLIC_COGNITO_CLIENT_ID` di `.env` masing-masing. Selama pengembangan lokal sebelum Cognito dikonfigurasi, `ALLOW_DEV_AUTH=true` memungkinkan login cepat memakai akun contoh di halaman `/masuk`. Set `ALLOW_DEV_AUTH=false` di production.
- **Amazon S3**: Isi `S3_BUCKET_NAME`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, dan `AWS_REGION` di `backend/.env`. Endpoint `POST /api/uploads/presign` akan menghasilkan presigned PUT URL untuk upload langsung dari browser ke S3. Pastikan CORS pada bucket S3 mengizinkan method `PUT` dari origin frontend.

## Daftar Endpoint REST API

- `GET /api/health` — Status layanan backend
- `GET /api/profiles` — Cari mahasiswa (`?q=...&skill=...&major=...&university=...&openToTeam=true`)
- `GET /api/profiles/me` & `PUT /api/profiles/me` — Ambil & perbarui profil sendiri
- `POST /api/profiles/me/portfolios` & `DELETE /api/profiles/me/portfolios/:portfolioId` — Kelola riwayat lomba & sertifikat
- `GET /api/profiles/:id` — Detail profil mahasiswa
- `GET /api/competitions`, `GET /api/competitions/:id`, `POST /api/competitions` — Direktori info lomba (filter `category`, `q`, `deadlineWithinDays`, `activeOnly`, `sort`)
- `GET /api/team-posts`, `GET /api/team-posts/:id`, `POST /api/team-posts`, `PATCH /api/team-posts/:id`, `DELETE /api/team-posts/:id` — Team Finder
- `GET /api/applications`, `POST /api/applications`, `PATCH /api/applications/:id` — Lamaran (`APPLY`) & Undangan (`INVITE`)
- `POST /api/uploads/presign` — Buat S3 Presigned URL untuk `avatars` / `certificates`
- `GET /api/skills` — Daftar tag skill
