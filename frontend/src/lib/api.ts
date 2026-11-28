import {
  Competition,
  PresignResult,
  SkillItem,
  StudentProfile,
  TeamApplication,
  TeamPost,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

let authTokenGetter: () => string | null = () => null;

export function setApiTokenGetter(getter: () => string | null) {
  authTokenGetter = getter;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = authTokenGetter();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Profiles
  async getProfiles(params?: {
    q?: string;
    skill?: string;
    major?: string;
    university?: string;
    openToTeam?: boolean;
  }) {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.skill) sp.set('skill', params.skill);
    if (params?.major) sp.set('major', params.major);
    if (params?.university) sp.set('university', params.university);
    if (params?.openToTeam !== undefined) sp.set('openToTeam', String(params.openToTeam));
    const qs = sp.toString();
    return request<{ data: StudentProfile[]; meta: { total: number } }>(
      `/profiles${qs ? `?${qs}` : ''}`
    );
  },

  async getMyProfile() {
    return request<{ data: StudentProfile | null }>('/profiles/me');
  },

  async updateMyProfile(payload: {
    fullName: string;
    major: string;
    university: string;
    graduationYear?: number | null;
    bio?: string | null;
    openToTeam: boolean;
    avatarUrl?: string | null;
    avatarKey?: string | null;
    skills: Array<{ name: string; level?: string }>;
  }) {
    return request<{ data: StudentProfile }>('/profiles/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async getProfileById(id: string) {
    return request<{ data: StudentProfile }>(`/profiles/${id}`);
  },

  async addPortfolio(payload: {
    title: string;
    achievement: string;
    competitionName: string;
    year: number;
    description?: string;
    certificateUrl?: string | null;
    certificateKey?: string | null;
  }) {
    return request<{ data: StudentProfile['portfolios'][number] }>('/profiles/me/portfolios', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deletePortfolio(portfolioId: string) {
    return request<{ message: string }>(`/profiles/me/portfolios/${portfolioId}`, {
      method: 'DELETE',
    });
  },

  // Competitions
  async getCompetitions(params?: {
    category?: string;
    q?: string;
    activeOnly?: boolean;
    deadlineWithinDays?: number;
    sort?: string;
  }) {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== 'Semua') sp.set('category', params.category);
    if (params?.q) sp.set('q', params.q);
    if (params?.activeOnly !== undefined) sp.set('activeOnly', String(params.activeOnly));
    if (params?.deadlineWithinDays)
      sp.set('deadlineWithinDays', String(params.deadlineWithinDays));
    if (params?.sort) sp.set('sort', params.sort);
    const qs = sp.toString();
    return request<{ data: Competition[] }>(`/competitions${qs ? `?${qs}` : ''}`);
  },

  async createCompetition(payload: {
    title: string;
    category: string;
    organizer: string;
    description: string;
    deadline: string;
    tags: string[];
    registrationUrl?: string | null;
    prizePool?: string | null;
  }) {
    return request<{ data: Competition }>('/competitions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Team Posts
  async getTeamPosts(params?: {
    category?: string;
    q?: string;
    competitionId?: string;
    status?: string;
    authorId?: string;
  }) {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== 'Semua') sp.set('category', params.category);
    if (params?.q) sp.set('q', params.q);
    if (params?.competitionId) sp.set('competitionId', params.competitionId);
    if (params?.status) sp.set('status', params.status);
    if (params?.authorId) sp.set('authorId', params.authorId);
    const qs = sp.toString();
    return request<{ data: TeamPost[] }>(`/team-posts${qs ? `?${qs}` : ''}`);
  },

  async createTeamPost(payload: {
    competitionId: string;
    teamName: string;
    neededRole: string;
    description: string;
    requiredSkills: string[];
    slots: number;
  }) {
    return request<{ data: TeamPost }>('/team-posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateTeamPostStatus(id: string, status: 'OPEN' | 'FILLED' | 'CLOSED') {
    return request<{ data: TeamPost }>(`/team-posts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  // Applications & Invites
  async getApplications(box: 'incoming' | 'outgoing' | 'all' = 'all') {
    return request<{ data: TeamApplication[] }>(`/applications?box=${box}`);
  },

  async sendApplication(payload: {
    teamPostId: string;
    type: 'APPLY' | 'INVITE';
    applicantId?: string;
    message?: string;
  }) {
    return request<{ data: TeamApplication }>('/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async respondApplication(id: string, status: 'ACCEPTED' | 'REJECTED') {
    return request<{ data: TeamApplication }>(`/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  // Skills
  async getSkills(q?: string) {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return request<{ data: SkillItem[] }>(`/skills${qs}`);
  },

  // S3 Presigned Upload
  async uploadFileToS3(
    folder: 'avatars' | 'certificates',
    file: File
  ): Promise<{ fileKey: string; publicUrl: string; mode: 's3' | 'mock' }> {
    const { data: presign } = await request<{ data: PresignResult }>('/uploads/presign', {
      method: 'POST',
      body: JSON.stringify({
        folder,
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
      }),
    });

    if (presign.mode === 's3' && presign.uploadUrl) {
      const putRes = await fetch(presign.uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type,
        },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error('Gagal mengunggah file ke Amazon S3.');
      }

      return {
        fileKey: presign.fileKey,
        publicUrl: presign.publicUrl,
        mode: 's3',
      };
    }

    // Mode demo lokal ketika S3 belum dikonfigurasi
    return {
      fileKey: presign.fileKey,
      publicUrl: presign.publicUrl,
      mode: 'mock',
    };
  },
};
