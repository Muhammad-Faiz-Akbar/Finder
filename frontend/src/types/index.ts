export type CompetitionCategory = 'UI_UX' | 'HACKATHON' | 'BUSINESS_PLAN' | 'KARYA_TULIS';

export interface SkillItem {
  id: string;
  name: string;
  category?: string | null;
  level?: string | null;
}

export interface PortfolioItem {
  id: string;
  profileId: string;
  title: string;
  achievement: string;
  competitionName: string;
  year: number;
  description?: string | null;
  certificateUrl?: string | null;
  certificateKey?: string | null;
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  avatarKey?: string | null;
  major: string;
  university: string;
  graduationYear?: number | null;
  bio?: string | null;
  openToTeam: boolean;
  skills: SkillItem[];
  portfolios: PortfolioItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Competition {
  id: string;
  title: string;
  category: CompetitionCategory;
  categoryLabel: string;
  organizer: string;
  description: string;
  deadline: string;
  tags: string[];
  registrationUrl?: string | null;
  prizePool?: string | null;
  isActive: boolean;
  openTeamsCount?: number;
}

export interface TeamPostAuthorProfile {
  id: string;
  fullName: string;
  major: string;
  university: string;
  avatarUrl?: string | null;
}

export interface TeamPost {
  id: string;
  authorId: string;
  competitionId: string;
  teamName: string;
  neededRole: string;
  description: string;
  requiredSkills: string[];
  slots: number;
  status: 'OPEN' | 'FILLED' | 'CLOSED';
  createdAt: string;
  competition: {
    id: string;
    title: string;
    category: CompetitionCategory;
    categoryLabel: string;
    deadline: string;
  };
  author: {
    id: string;
    email?: string;
    profile?: TeamPostAuthorProfile | null;
  };
  myApplication?: {
    id: string;
    type: 'APPLY' | 'INVITE';
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  } | null;
  applicationsCount?: number;
}

export interface TeamApplication {
  id: string;
  teamPostId: string;
  applicantId: string;
  senderId: string;
  type: 'APPLY' | 'INVITE';
  message?: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: string;
  teamPost: {
    id: string;
    authorId: string;
    teamName: string;
    neededRole: string;
    competition: {
      id: string;
      title: string;
      category: CompetitionCategory;
      deadline: string;
    };
    author: {
      id: string;
      profile?: TeamPostAuthorProfile | null;
    };
  };
  applicant: {
    id: string;
    email: string;
    profile?: (TeamPostAuthorProfile & {
      openToTeam: boolean;
      skills: Array<{ skill: SkillItem }>;
    }) | null;
  };
  sender: {
    id: string;
    profile?: {
      id: string;
      fullName: string;
      major: string;
      university: string;
    } | null;
  };
}

export interface PresignResult {
  uploadUrl: string | null;
  fileKey: string;
  publicUrl: string;
  mode: 's3' | 'mock';
  expiresInSeconds: number;
}
