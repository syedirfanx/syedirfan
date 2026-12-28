export interface SocialLink {
  id: string;
  label: string;
  href: string;
}

export interface EducationItem {
  id: string;
  period: string;
  degree: string;
  institution: string;
  location: string;
  note: string;
}

export interface CapabilityGroup {
  id: string;
  title: string;
  items: string;
}

export interface MusicTrack {
  id: string;
  spotifyUrl: string;
  note?: string;
}

export interface ProfileData {
  name: string;
  monogram: string;
  role: string;
  location: string;
  availability: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroImage: string;
  heroImageAlt: string;
  heroCaption: string;
  bioIntro: string;
  bioParagraphs: string[];
  philosophyQuote: string;
  capabilities: CapabilityGroup[];
  education: EducationItem[];
  recognition: string[];
  projectCategories?: string[];
  blogCategories?: string[];
  music?: MusicTrack[];
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  location: string;
  discipline: string;
  summary: string;
  highlights: string[];
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectFinding {
  id: string;
  title: string;
  image: string;
  caption?: string;
}

export type ProjectCategory = string;

export interface ProjectItem {
  id: string;
  slug: string;
  index: string;
  title: string;
  subtitle: string;
  year: string;
  category: ProjectCategory;
  role: string;
  location: string;
  stack: string;
  coAuthors?: string;
  supervisor?: string;
  image: string;
  imageAlt: string;
  summary: string;
  problem: string;
  approach: string;
  architecture: string;
  outcome: string;
  metrics: ProjectMetric[];
  findings?: ProjectFinding[];
  liveUrl: string;
  repoUrl: string;
  publicationUrl?: string;
  linkedinPostUrl?: string;
}

export type BlogBlockType = 'paragraph' | 'heading' | 'quote' | 'code' | 'image';

export interface BlogBlock {
  id: string;
  type: BlogBlockType;
  content: string;
  caption?: string;
  language?: string;
}

export type BlogCategory = string;
export type PostStatus = 'draft' | 'published';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  category: BlogCategory;
  status: PostStatus;
  blocks: BlogBlock[];
}

export interface GalleryItem {
  id: string;
  title: string;
  album?: string;
  albumDescription?: string;
  location: string;
  year: string;
  medium: string;
  camera: string;
  caption: string;
  image: string;
  imageAlt: string;
  aspect: 'landscape' | 'portrait';
}

export interface ExtracurricularItem {
  id: string;
  category: string;
  title: string;
  period: string;
  organization: string;
  description: string;
  linkLabel: string;
  linkUrl: string;
}

export interface ContactData {
  headline: string;
  lead: string;
  email: string;
  responseNote: string;
  locationNote: string;
  socials: SocialLink[];
}

export interface SiteContent {
  profile: ProfileData;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  posts: BlogPost[];
  gallery: GalleryItem[];
  extracurriculars: ExtracurricularItem[];
  contact: ContactData;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface BlogComment {
  id: string;
  postSlug: string;
  name: string;
  content: string;
  createdAt: string;
}

export interface AdminStatus {
  needsSetup: boolean;
  authenticated: boolean;
  managedByEnv: boolean;
}
