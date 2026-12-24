export type EditorialTone = 'stone' | 'sage' | 'terracotta' | 'slate' | 'ochre';

export interface CircleProfile {
  name: string;
  tagline: string;
  description: string;
  school: string;
  established: string;
  basecamp: string;
  instagram: string;
  logoUrl: string;
  coverImageUrl: string;
  coverCaption: string;
}

export interface GallerySlide {
  id: string;
  /** Optional title */
  title: string;
  /** Optional caption */
  caption: string;
  /** Optional location/date tag */
  location: string;
  imageUrl: string;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
  nickname: string;
  role: string;
  bio: string;
  instagram: string;
  /** Data URL (upload) or external URL */
  avatarUrl: string;
  tone: EditorialTone;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  updateNote: string;
  createdAt: string;
}

export interface ArchiveEntry {
  memberId: string;
  name: string;
  nickname: string;
  avatarUrl: string;
  score: number;
  rank: number;
}

export interface ArchiveEdition {
  id: string;
  categoryId: string;
  categoryName: string;
  label: string;
  savedAt: string;
  topEntries: ArchiveEntry[];
}

/** scores[categoryId][memberId] = numeric score (curated by admin) */
export type ScoreBoard = Record<string, Record<string, number>>;

/** previousRanks[categoryId][memberId] = rank before last admin publish */
export type PreviousRankMap = Record<string, Record<string, number>>;

export interface AppData {
  circle: CircleProfile;
  gallery: GallerySlide[];
  members: Member[];
  categories: Category[];
  scores: ScoreBoard;
  previousRanks: PreviousRankMap;
  archives: ArchiveEdition[];
  adminEmail: string;
  adminPassword: string;
  lastUpdated: string;
}

export interface RankedMember extends Member {
  score: number;
  rank: number;
  /** previousRank - currentRank (+1 means moved UP 1 spot, -1 means dropped 1 spot) */
  rankDelta: number;
}

export type PublicView = 'home' | 'warga' | 'leaderboard';
