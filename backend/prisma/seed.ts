import { PrismaClient, CompetitionCategory, TeamPostStatus, ApplicationType, ApplicationStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai seeding database TimLomba...');

  // Bersihkan data lama agar seed idempoten
  await prisma.teamApplication.deleteMany();
  await prisma.teamPost.deleteMany();
  await prisma.portfolio.deleteMany();
  await prisma.userSkill.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.competition.deleteMany();

  // 1. Skills
  const skillNames = [
    { name: 'React', category: 'Frontend' },
    { name: 'Next.js', category: 'Frontend' },
    { name: 'TypeScript', category: 'Engineering' },
    { name: 'Node.js', category: 'Backend' },
    { name: 'AWS', category: 'Cloud' },
    { name: 'PostgreSQL', category: 'Database' },
    { name: 'Figma', category: 'UI/UX' },
    { name: 'User Research', category: 'UI/UX' },
    { name: 'Prototyping', category: 'UI/UX' },
    { name: 'Business Analysis', category: 'Bisnis' },
    { name: 'Pitching', category: 'Bisnis' },
    { name: 'Financial Modeling', category: 'Bisnis' },
    { name: 'Academic Writing', category: 'Riset' },
    { name: 'Data Analysis', category: 'Riset' },
    { name: 'Python', category: 'Engineering' },
    { name: 'Machine Learning', category: 'AI/Data' },
  ];

  const skillMap = new Map<string, string>();
  for (const s of skillNames) {
    const created = await prisma.skill.create({ data: s });
    skillMap.set(s.name, created.id);
  }

  // 2. Users & Profiles
  const aulia = await prisma.user.create({
    data: {
      email: 'aulia.rahman@usk.ac.id',
      cognitoSub: 'demo-aulia-rahman',
      profile: {
        create: {
          fullName: 'Aulia Rahman',
          major: 'Informatika',
          university: 'Universitas Syiah Kuala',
          graduationYear: 2027,
          bio: 'Fullstack developer yang senang membangun produk cloud dan ikut hackathon nasional. Terbuka untuk kolaborasi lintas jurusan.',
          openToTeam: true,
        },
      },
    },
    include: { profile: true },
  });

  const nadia = await prisma.user.create({
    data: {
      email: 'nadia.putri@itb.ac.id',
      cognitoSub: 'demo-nadia-putri',
      profile: {
        create: {
          fullName: 'Nadia Putri',
          major: 'Desain Komunikasi Visual',
          university: 'Institut Teknologi Bandung',
          graduationYear: 2027,
          bio: 'UI/UX Designer & UX Researcher. Fokus pada aksesibilitas dan desain produk digital mahasiswa.',
          openToTeam: true,
        },
      },
    },
    include: { profile: true },
  });

  const dimas = await prisma.user.create({
    data: {
      email: 'dimas.pratama@ui.ac.id',
      cognitoSub: 'demo-dimas-pratama',
      profile: {
        create: {
          fullName: 'Dimas Pratama',
          major: 'Manajemen',
          university: 'Universitas Indonesia',
          graduationYear: 2026,
          bio: 'Hustler dan Business Strategist. Berpengalaman menyusun business model canvas, validasi pasar, dan pitching deck.',
          openToTeam: true,
        },
      },
    },
    include: { profile: true },
  });

  const siti = await prisma.user.create({
    data: {
      email: 'siti.zahra@ugm.ac.id',
      cognitoSub: 'demo-siti-zahra',
      profile: {
        create: {
          fullName: 'Siti Zahra',
          major: 'Teknik Industri',
          university: 'Universitas Gadjah Mada',
          graduationYear: 2027,
          bio: 'Peneliti muda untuk lomba karya tulis ilmiah (LKTI) dan analisis data kebijakan publik serta keberlanjutan.',
          openToTeam: false,
        },
      },
    },
    include: { profile: true },
  });

  const bima = await prisma.user.create({
    data: {
      email: 'bima.santoso@its.ac.id',
      cognitoSub: 'demo-bima-santoso',
      profile: {
        create: {
          fullName: 'Bima Santoso',
          major: 'Sistem Informasi',
          university: 'Institut Teknologi Sepuluh Nopember',
          graduationYear: 2028,
          bio: 'Backend & AI Engineer. Tertarik lomba hackathon, Gemastik, dan pengembangan sistem terdistribusi.',
          openToTeam: true,
        },
      },
    },
    include: { profile: true },
  });

  // Hubungkan UserSkill
  const userSkillsData: Array<{ profileId: string; skills: Array<{ name: string; level: string }> }> = [
    {
      profileId: aulia.profile!.id,
      skills: [
        { name: 'React', level: 'Mahir' },
        { name: 'Node.js', level: 'Mahir' },
        { name: 'AWS', level: 'Menengah' },
        { name: 'PostgreSQL', level: 'Menengah' },
      ],
    },
    {
      profileId: nadia.profile!.id,
      skills: [
        { name: 'Figma', level: 'Mahir' },
        { name: 'User Research', level: 'Mahir' },
        { name: 'Prototyping', level: 'Mahir' },
      ],
    },
    {
      profileId: dimas.profile!.id,
      skills: [
        { name: 'Business Analysis', level: 'Mahir' },
        { name: 'Pitching', level: 'Mahir' },
        { name: 'Financial Modeling', level: 'Menengah' },
      ],
    },
    {
      profileId: siti.profile!.id,
      skills: [
        { name: 'Academic Writing', level: 'Mahir' },
        { name: 'Data Analysis', level: 'Mahir' },
        { name: 'Python', level: 'Menengah' },
      ],
    },
    {
      profileId: bima.profile!.id,
      skills: [
        { name: 'TypeScript', level: 'Mahir' },
        { name: 'Node.js', level: 'Mahir' },
        { name: 'Machine Learning', level: 'Menengah' },
        { name: 'Python', level: 'Mahir' },
      ],
    },
  ];

  for (const item of userSkillsData) {
    for (const sk of item.skills) {
      const skillId = skillMap.get(sk.name);
      if (skillId) {
        await prisma.userSkill.create({
          data: {
            profileId: item.profileId,
            skillId,
            level: sk.level,
          },
        });
      }
    }
  }

  // 3. Portfolio (Riwayat lomba & prestasi)
  await prisma.portfolio.createMany({
    data: [
      {
        profileId: aulia.profile!.id,
        title: 'Aplikasi Tanggap Bencana Berbasis Cloud',
        achievement: 'Juara 2 Hackathon Kampus 2025',
        competitionName: 'Hackathon Kampus USK 2025',
        year: 2025,
        description: 'Membangun dashboard pelaporan cepat berbasis peta dan notifikasi real-time.',
      },
      {
        profileId: aulia.profile!.id,
        title: 'Platform Kolaborasi Riset Mahasiswa',
        achievement: 'Finalis Gemastik 2026',
        competitionName: 'GEMASTIK XIX - Pengembangan Perangkat Lunak',
        year: 2026,
        description: 'Bertanggung jawab sebagai Lead Fullstack Developer.',
      },
      {
        profileId: nadia.profile!.id,
        title: 'Redesign Aplikasi Transportasi Publik Ramah Disabilitas',
        achievement: 'Juara 1 UI/UX Design Competition 2025',
        competitionName: 'Compfest UI/UX 2025',
        year: 2025,
        description: 'Melakukan riset lapangan dengan 20 responden dan menyusun design system lengkap di Figma.',
      },
      {
        profileId: dimas.profile!.id,
        title: 'Ekonomi Sirkular Limbah Kemasan UMKM',
        achievement: 'Juara Harapan 1 Business Plan Nasional',
        competitionName: 'National Business Case Summit 2025',
        year: 2025,
        description: 'Menyusun proyeksi keuangan 3 tahun dan strategi go-to-market.',
      },
      {
        profileId: siti.profile!.id,
        title: 'Optimasi Rantai Pasok Pangan Lokal',
        achievement: 'Best Paper LKTI Nasional 2025',
        competitionName: 'LKTI Nasional Agritech 2025',
        year: 2025,
        description: 'Analisis kuantitatif rantai pasok di Jawa Tengah.',
      },
    ],
  });

  // 4. Competitions
  const compCloud = await prisma.competition.create({
    data: {
      title: 'Hackathon Nasional Cloud 2026',
      category: CompetitionCategory.HACKATHON,
      organizer: 'Asosiasi Cloud Mahasiswa Indonesia',
      description: 'Kompetisi membangun solusi digital inovatif berbasis cloud dalam 48 jam untuk tantangan kota cerdas dan pendidikan.',
      deadline: new Date('2026-12-15T23:59:59Z'),
      tags: ['AWS', 'Backend', 'Cloud'],
      prizePool: 'Total hadiah Rp 45.000.000',
      registrationUrl: 'https://timlomba.example.com/lomba/hackathon-cloud-2026',
      isActive: true,
    },
  });

  const compUiux = await prisma.competition.create({
    data: {
      title: 'Kompetisi UI/UX Mahasiswa Nasional',
      category: CompetitionCategory.UI_UX,
      organizer: 'Himpunan Desain Digital Nusantara',
      description: 'Rancang pengalaman pengguna yang inklusif untuk aplikasi layanan kesehatan mental mahasiswa.',
      deadline: new Date('2026-12-20T23:59:59Z'),
      tags: ['Figma', 'Riset', 'Prototype'],
      prizePool: 'Total hadiah Rp 25.000.000',
      registrationUrl: 'https://timlomba.example.com/lomba/uiux-2026',
      isActive: true,
    },
  });

  const compBiz = await prisma.competition.create({
    data: {
      title: 'Business Plan Competition 2027',
      category: CompetitionCategory.BUSINESS_PLAN,
      organizer: 'Fakultas Ekonomi & Bisnis UI',
      description: 'Kompetisi rencana bisnis berkelanjutan bagi mahasiswa S1/D3 seluruh Indonesia.',
      deadline: new Date('2027-01-05T23:59:59Z'),
      tags: ['Bisnis', 'Pitching', 'Keuangan'],
      prizePool: 'Total hadiah Rp 30.000.000 + Inkubasi',
      registrationUrl: 'https://timlomba.example.com/lomba/bpc-2027',
      isActive: true,
    },
  });

  const compLkti = await prisma.competition.create({
    data: {
      title: 'Lomba Karya Tulis Ilmiah Nasional',
      category: CompetitionCategory.KARYA_TULIS,
      organizer: 'BEM Universitas Gadjah Mada',
      description: 'Ajang gagasan tertulis mahasiswa untuk transisi energi terbarukan dan ketahanan pangan.',
      deadline: new Date('2027-01-10T23:59:59Z'),
      tags: ['Riset', 'Menulis', 'Analisis Data'],
      prizePool: 'Total hadiah Rp 18.000.000',
      registrationUrl: 'https://timlomba.example.com/lomba/lkti-2027',
      isActive: true,
    },
  });

  await prisma.competition.create({
    data: {
      title: 'Gemastik Pengembangan Perangkat Lunak',
      category: CompetitionCategory.HACKATHON,
      organizer: 'Kemendikbudristek / BPTI',
      description: 'Divisi Pengembangan Perangkat Lunak GEMASTIK untuk solusi teknologi berdampak sosial.',
      deadline: new Date('2027-01-30T23:59:59Z'),
      tags: ['Fullstack', 'Arsitektur Sistem', 'Testing'],
      prizePool: 'Medali Nasional & Dana Pembinaan',
      registrationUrl: 'https://timlomba.example.com/lomba/gemastik-ppl',
      isActive: true,
    },
  });

  await prisma.competition.create({
    data: {
      title: 'Desain Aplikasi Kampus Pintar',
      category: CompetitionCategory.UI_UX,
      organizer: 'Forum Inovasi Kampus',
      description: 'Lomba perancangan antarmuka aplikasi terintegrasi untuk kehidupan akademik dan kemahasiswaan.',
      deadline: new Date('2027-02-12T23:59:59Z'),
      tags: ['Prototype', 'Design System', 'UI/UX'],
      prizePool: 'Total hadiah Rp 15.000.000',
      registrationUrl: 'https://timlomba.example.com/lomba/desain-kampus',
      isActive: true,
    },
  });

  // 5. TeamPosts
  const postAwanBiru = await prisma.teamPost.create({
    data: {
      authorId: aulia.id,
      competitionId: compCloud.id,
      teamName: 'Tim Awan Biru',
      neededRole: 'UI/UX Designer',
      description: 'Kami sudah punya 1 Backend/Cloud dan 1 Frontend. Butuh UI/UX Designer yang mahir Figma untuk merancang prototype interaktif dan pitch deck visual.',
      requiredSkills: ['Figma', 'User Research', 'Prototyping'],
      slots: 1,
      status: TeamPostStatus.OPEN,
    },
  });

  const postRencanaMuda = await prisma.teamPost.create({
    data: {
      authorId: dimas.id,
      competitionId: compBiz.id,
      teamName: 'Tim Rencana Muda',
      neededRole: 'Business Analyst & Keuangan',
      description: 'Mencari mahasiswa akuntansi/manajemen/teknik yang terbiasa menyusun proyeksi keuangan dan riset kompetitor.',
      requiredSkills: ['Business Analysis', 'Financial Modeling'],
      slots: 1,
      status: TeamPostStatus.OPEN,
    },
  });

  await prisma.teamPost.create({
    data: {
      authorId: siti.id,
      competitionId: compLkti.id,
      teamName: 'Tim Pena Kita',
      neededRole: 'Peneliti dan Penulis Metodologi',
      description: 'Fokus topik transisi energi desa. Sudah ada kerangka abstrak, butuh rekan untuk pengolahan data statistik dan penulisan bab analisis.',
      requiredSkills: ['Academic Writing', 'Data Analysis'],
      slots: 2,
      status: TeamPostStatus.OPEN,
    },
  });

  await prisma.teamPost.create({
    data: {
      authorId: nadia.id,
      competitionId: compUiux.id,
      teamName: 'Tim Pixel Nusantara',
      neededRole: 'UX Researcher & Copywriter',
      description: 'Butuh rekan yang kuat di riset kualitatif dan penyusunan narasi studi kasus desain.',
      requiredSkills: ['User Research', 'Academic Writing'],
      slots: 1,
      status: TeamPostStatus.OPEN,
    },
  });

  // 6. TeamApplication contoh (1 APPLY, 1 INVITE)
  await prisma.teamApplication.create({
    data: {
      teamPostId: postAwanBiru.id,
      applicantId: nadia.id,
      senderId: nadia.id,
      type: ApplicationType.APPLY,
      message: 'Halo Aulia! Saya tertarik bergabung sebagai UI/UX Designer untuk Tim Awan Biru. Portofolio Figma saya sudah saya lampirkan di profil.',
      status: ApplicationStatus.PENDING,
    },
  });

  await prisma.teamApplication.create({
    data: {
      teamPostId: postRencanaMuda.id,
      applicantId: aulia.id,
      senderId: dimas.id,
      type: ApplicationType.INVITE,
      message: 'Halo Aulia, tim kami butuh perspektif teknis untuk estimasi biaya infrastruktur produk di Business Plan. Tertarik gabung?',
      status: ApplicationStatus.PENDING,
    },
  });

  console.log('Seeding database TimLomba selesai.');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
