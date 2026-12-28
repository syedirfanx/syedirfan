import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_SITE_CONTENT } from '../data/defaultContent.ts';
import type {
  BlogBlock,
  BlogComment,
  BlogPost,
  CapabilityGroup,
  ContactData,
  ContactMessage,
  EducationItem,
  ExperienceItem,
  ExtracurricularItem,
  GalleryItem,
  PostStatus,
  ProfileData,
  ProjectFinding,
  ProjectItem,
  ProjectMetric,
  SiteContent,
  SocialLink,
} from '../types/site.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import { parseLinkedInPost } from './linkedin.ts';
import { parseSpotifyLink } from './spotify.ts';

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeId(value: unknown, prefix: string, index = 0): string {
  const cleaned = sanitizeText(value, 64).replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length >= 1) return cleaned;
  return `${prefix}-${index + 1}-${Date.now().toString(36)}`;
}

function sanitizeSlug(value: unknown, fallback: string): string {
  const cleaned = sanitizeText(value, 80)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

function sanitizeUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, 600);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function serializeProfile(profile: ProfileData) {
  const capabilities: CapabilityGroup[] = (profile.capabilities || [])
    .slice(0, 12)
    .map((cap, idx) => ({
      id: sanitizeId(cap.id, 'cap', idx),
      title: sanitizeText(cap.title, 100),
      items: sanitizeText(cap.items, 400),
    }));

  const education: EducationItem[] = (profile.education || [])
    .slice(0, 12)
    .map((edu, idx) => ({
      id: sanitizeId(edu.id, 'edu', idx),
      period: sanitizeText(edu.period, 60),
      degree: sanitizeText(edu.degree, 160),
      institution: sanitizeText(edu.institution, 160),
      location: sanitizeText(edu.location, 100),
      note: sanitizeText(edu.note, 400),
    }));

  return {
    name: sanitizeText(profile.name, 100) || 'Portfolio',
    monogram: sanitizeText(profile.monogram, 6) || 'SI',
    role: sanitizeText(profile.role, 120),
    location: sanitizeText(profile.location, 120),
    availability: sanitizeText(profile.availability, 240),
    heroHeadline: sanitizeText(profile.heroHeadline, 200),
    heroSubheadline: sanitizeText(profile.heroSubheadline, 500),
    heroImage: sanitizeUrl(profile.heroImage),
    heroImageAlt: sanitizeText(profile.heroImageAlt, 220),
    heroCaption: sanitizeText(profile.heroCaption, 140),
    bioIntro: sanitizeText(profile.bioIntro, 500),
    bioParagraphs: (profile.bioParagraphs || [])
      .slice(0, 16)
      .map((p) => sanitizeText(p, 2000))
      .filter(Boolean),
    philosophyQuote: sanitizeText(profile.philosophyQuote, 500),
    capabilities,
    education,
    recognition: (profile.recognition || [])
      .slice(0, 20)
      .map((r) => sanitizeText(r, 300))
      .filter(Boolean),
    ...(profile.projectCategories !== undefined
      ? {
          projectCategories: Array.from(
            new Set(
              profile.projectCategories
                .slice(0, 20)
                .map((c) => sanitizeText(c, 60))
                .filter(Boolean)
            )
          ),
        }
      : {}),
    ...(profile.blogCategories !== undefined
      ? {
          blogCategories: Array.from(
            new Set(
              profile.blogCategories
                .slice(0, 20)
                .map((c) => sanitizeText(c, 60))
                .filter(Boolean)
            )
          ),
        }
      : {}),
    ...(profile.music !== undefined
      ? {
          music: profile.music
            .slice(0, 6)
            .map((track, idx) => {
              const parsed = parseSpotifyLink(track.spotifyUrl);
              const normalizedUrl = parsed ? parsed.canonicalUrl : sanitizeUrl(track.spotifyUrl);
              return {
                id: sanitizeId(track.id, 'mus', idx),
                spotifyUrl: normalizedUrl,
                note: sanitizeText(track.note, 200),
              };
            })
            .filter((t) => Boolean(t.spotifyUrl)),
        }
      : {}),
    updatedAt: serverTimestamp(),
  };
}

function serializeContact(contact: ContactData) {
  const socials: SocialLink[] = (contact.socials || [])
    .slice(0, 12)
    .map((s, idx) => ({
      id: sanitizeId(s.id, 'soc', idx),
      label: sanitizeText(s.label, 60),
      href: sanitizeUrl(s.href),
    }))
    .filter((s) => s.label && s.href);

  return {
    headline: sanitizeText(contact.headline, 200),
    lead: sanitizeText(contact.lead, 500),
    email: sanitizeText(contact.email, 160),
    responseNote: sanitizeText(contact.responseNote, 200),
    locationNote: sanitizeText(contact.locationNote, 160),
    socials,
    updatedAt: serverTimestamp(),
  };
}

function serializeExperience(item: ExperienceItem, order: number) {
  return {
    order,
    period: sanitizeText(item.period, 60),
    role: sanitizeText(item.role, 120),
    organization: sanitizeText(item.organization, 140),
    location: sanitizeText(item.location, 100),
    discipline: sanitizeText(item.discipline, 80),
    summary: sanitizeText(item.summary, 600),
    highlights: (item.highlights || [])
      .slice(0, 10)
      .map((h) => sanitizeText(h, 400))
      .filter(Boolean),
    updatedAt: serverTimestamp(),
  };
}

function serializeProject(item: ProjectItem, order: number) {
  const title = sanitizeText(item.title, 120) || 'Untitled Project';
  const metrics: ProjectMetric[] = (item.metrics || [])
    .slice(0, 6)
    .map((m) => ({
      label: sanitizeText(m.label, 80),
      value: sanitizeText(m.value, 60),
    }))
    .filter((m) => m.label && m.value);

  const findings: ProjectFinding[] = (item.findings || [])
    .slice(0, 12)
    .map((f, idx) => ({
      id: sanitizeId(f.id, 'fnd', idx),
      title: sanitizeText(f.title, 120),
      image: sanitizeUrl(f.image),
      caption: sanitizeText(f.caption, 400),
    }))
    .filter((f) => Boolean(f.image));

  const parsedLinkedIn = parseLinkedInPost(item.linkedinPostUrl);
  const linkedinPostUrl = parsedLinkedIn
    ? parsedLinkedIn.canonicalUrl
    : sanitizeUrl(item.linkedinPostUrl);

  return {
    order,
    slug: sanitizeSlug(item.slug || title, `project-${order + 1}`),
    index: sanitizeText(item.index, 6) || String(order + 1).padStart(2, '0'),
    title,
    subtitle: sanitizeText(item.subtitle, 180),
    year: sanitizeText(item.year, 20),
    category: sanitizeText(item.category, 60) || 'General',
    role: sanitizeText(item.role, 100),
    location: sanitizeText(item.location, 100),
    stack: sanitizeText(item.stack, 240),
    coAuthors: sanitizeText(item.coAuthors, 240),
    supervisor: sanitizeText(item.supervisor, 160),
    image: sanitizeUrl(item.image),
    imageAlt: sanitizeText(item.imageAlt, 220),
    summary: sanitizeText(item.summary, 600),
    problem: sanitizeText(item.problem, 2000),
    approach: sanitizeText(item.approach, 2000),
    architecture: sanitizeText(item.architecture, 2000),
    outcome: sanitizeText(item.outcome, 2000),
    metrics,
    findings,
    liveUrl: sanitizeUrl(item.liveUrl),
    repoUrl: sanitizeUrl(item.repoUrl),
    publicationUrl: sanitizeUrl(item.publicationUrl),
    linkedinPostUrl,
    updatedAt: serverTimestamp(),
  };
}

const VALID_BLOCK_TYPES = new Set<BlogBlock['type']>(['paragraph', 'heading', 'quote', 'code', 'image']);
function serializePost(item: BlogPost, idx: number) {
  const title = sanitizeText(item.title, 180) || 'Untitled Post';
  const status: PostStatus = item.status === 'draft' ? 'draft' : 'published';
  const blocks: BlogBlock[] = (item.blocks || []).slice(0, 80).map((b, bIdx) => {
    const type = VALID_BLOCK_TYPES.has(b.type) ? b.type : 'paragraph';
    const clean: BlogBlock = {
      id: sanitizeId(b.id, 'blk', bIdx),
      type,
      content:
        type === 'image'
          ? sanitizeUrl(b.content)
          : sanitizeText(b.content, type === 'code' ? 6000 : 4000),
    };
    if (b.caption && b.caption.trim().length > 0) {
      clean.caption = sanitizeText(b.caption, 300);
    }
    if (b.language && b.language.trim().length > 0) {
      clean.language = sanitizeText(b.language, 40);
    }
    return clean;
  });

  return {
    slug: sanitizeSlug(item.slug || title, `post-${idx + 1}`),
    title,
    excerpt: sanitizeText(item.excerpt, 400),
    date: sanitizeText(item.date, 30) || new Date().toISOString().slice(0, 10),
    readTime: sanitizeText(item.readTime, 40) || '4 min read',
    category: sanitizeText(item.category, 60) || 'Notes',
    status,
    blocks,
    updatedAt: serverTimestamp(),
  };
}

function serializeGallery(item: GalleryItem, order: number) {
  return {
    order,
    title: sanitizeText(item.title, 120),
    album: sanitizeText(item.album, 80),
    albumDescription: sanitizeText(item.albumDescription, 600),
    location: sanitizeText(item.location, 100),
    year: sanitizeText(item.year, 20),
    medium: sanitizeText(item.medium, 80),
    camera: sanitizeText(item.camera, 100),
    caption: sanitizeText(item.caption, 500),
    image: sanitizeUrl(item.image),
    imageAlt: sanitizeText(item.imageAlt, 220),
    aspect: item.aspect === 'portrait' ? 'portrait' : 'landscape',
    updatedAt: serverTimestamp(),
  };
}

function serializeExtracurricular(item: ExtracurricularItem, order: number) {
  return {
    order,
    category: sanitizeText(item.category, 60),
    title: sanitizeText(item.title, 140) || 'Untitled Activity',
    period: sanitizeText(item.period, 60),
    organization: sanitizeText(item.organization, 140),
    description: sanitizeText(item.description, 600),
    linkLabel: sanitizeText(item.linkLabel, 60),
    linkUrl: sanitizeUrl(item.linkUrl),
    updatedAt: serverTimestamp(),
  };
}

function stripUpdatedAt<T extends Record<string, unknown>>(raw: T): Omit<T, 'updatedAt'> {
  const copy = { ...raw };
  delete copy.updatedAt;
  return copy;
}

function mapOrderedDocs<T>(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>
): T[] {
  return docs
    .map((d) => {
      const data = stripUpdatedAt(d.data());
      return {
        ...data,
        id: d.id,
        __order: typeof data.order === 'number' ? data.order : 9999,
      };
    })
    .sort((a, b) => a.__order - b.__order)
    .map(({ __order: _ignored, ...rest }) => rest as unknown as T);
}

async function readSiteContent(includeDrafts: boolean): Promise<{ content: SiteContent; isEmpty: boolean }> {
  let profileData: ProfileData | null = null;
  let contactData: ContactData | null = null;

  try {
    const profileSnap = await getDoc(doc(db, 'siteConfig', 'profile'));
    if (profileSnap.exists()) {
      profileData = stripUpdatedAt(profileSnap.data()) as unknown as ProfileData;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteConfig/profile');
  }

  try {
    const contactSnap = await getDoc(doc(db, 'siteConfig', 'contact'));
    if (contactSnap.exists()) {
      contactData = stripUpdatedAt(contactSnap.data()) as unknown as ContactData;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteConfig/contact');
  }

  const isEmpty = profileData === null && contactData === null;
  if (isEmpty) {
    const fallbackPosts = includeDrafts
      ? DEFAULT_SITE_CONTENT.posts
      : DEFAULT_SITE_CONTENT.posts.filter((p) => p.status === 'published');
    return {
      isEmpty: true,
      content: {
        ...DEFAULT_SITE_CONTENT,
        posts: fallbackPosts,
      },
    };
  }

  let experience: ExperienceItem[] = [];
  let projects: ProjectItem[] = [];
  let posts: BlogPost[] = [];
  let gallery: GalleryItem[] = [];
  let extracurriculars: ExtracurricularItem[] = [];

  try {
    const snap = await getDocs(query(collection(db, 'experience'), limit(50)));
    experience = mapOrderedDocs<ExperienceItem>(snap.docs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'experience');
  }

  try {
    const snap = await getDocs(query(collection(db, 'projects'), limit(50)));
    projects = mapOrderedDocs<ProjectItem>(snap.docs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }

  try {
    const postsQuery = includeDrafts
      ? query(collection(db, 'posts'), limit(100))
      : query(collection(db, 'posts'), where('status', '==', 'published'), limit(100));
    const snap = await getDocs(postsQuery);
    posts = snap.docs
      .map((d) => ({
        ...(stripUpdatedAt(d.data()) as unknown as Omit<BlogPost, 'id'>),
        id: d.id,
      }))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }

  try {
    const snap = await getDocs(query(collection(db, 'gallery'), limit(60)));
    gallery = mapOrderedDocs<GalleryItem>(snap.docs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery');
  }

  try {
    const snap = await getDocs(query(collection(db, 'extracurriculars'), limit(40)));
    extracurriculars = mapOrderedDocs<ExtracurricularItem>(snap.docs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'extracurriculars');
  }

  return {
    isEmpty: false,
    content: {
      profile: profileData ?? DEFAULT_SITE_CONTENT.profile,
      contact: contactData ?? DEFAULT_SITE_CONTENT.contact,
      experience,
      projects,
      posts,
      gallery,
      extracurriculars,
    },
  };
}

export async function fetchPublicContentFromFirestore(): Promise<SiteContent> {
  const { content } = await readSiteContent(false);
  return content;
}

export async function fetchAdminContentFromFirestore(): Promise<{
  content: SiteContent;
  isEmpty: boolean;
}> {
  return readSiteContent(true);
}

export async function seedInitialContentToFirestore(seed: SiteContent): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'siteConfig', 'profile'), serializeProfile(seed.profile));
  batch.set(doc(db, 'siteConfig', 'contact'), serializeContact(seed.contact));

  seed.experience.slice(0, 30).forEach((item, idx) => {
    const id = sanitizeId(item.id, 'exp', idx);
    batch.set(doc(db, 'experience', id), serializeExperience(item, idx));
  });
  seed.projects.slice(0, 30).forEach((item, idx) => {
    const id = sanitizeId(item.id, 'proj', idx);
    batch.set(doc(db, 'projects', id), serializeProject(item, idx));
  });
  seed.posts.slice(0, 100).forEach((item, idx) => {
    const id = sanitizeId(item.id, 'post', idx);
    batch.set(doc(db, 'posts', id), serializePost(item, idx));
  });
  seed.gallery.slice(0, 60).forEach((item, idx) => {
    const id = sanitizeId(item.id, 'gal', idx);
    batch.set(doc(db, 'gallery', id), serializeGallery(item, idx));
  });
  seed.extracurriculars.slice(0, 40).forEach((item, idx) => {
    const id = sanitizeId(item.id, 'ext', idx);
    batch.set(doc(db, 'extracurriculars', id), serializeExtracurricular(item, idx));
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteConfig');
  }
}

export async function saveAdminContentToFirestore(
  next: SiteContent,
  previous: SiteContent | null,
  forceAll = false
): Promise<SiteContent> {
  const batch = writeBatch(db);
  let writeCount = 0;

  const cleanNext: SiteContent = {
    profile: {
      ...next.profile,
      name: sanitizeText(next.profile.name, 100) || 'Portfolio',
      monogram: sanitizeText(next.profile.monogram, 6) || 'SI',
      ...(next.profile.music !== undefined
        ? {
            music: next.profile.music
              .slice(0, 6)
              .map((track, idx) => {
                const parsed = parseSpotifyLink(track.spotifyUrl);
                return {
                  id: sanitizeId(track.id, 'mus', idx),
                  spotifyUrl: parsed ? parsed.canonicalUrl : sanitizeUrl(track.spotifyUrl),
                  note: sanitizeText(track.note, 200),
                };
              })
              .filter((t) => Boolean(t.spotifyUrl)),
          }
        : {}),
    },
    contact: next.contact,
    experience: next.experience.slice(0, 30).map((item, idx) => ({
      ...item,
      id: sanitizeId(item.id, 'exp', idx),
    })),
    projects: next.projects.slice(0, 30).map((item, idx) => {
      const parsedLinkedIn = parseLinkedInPost(item.linkedinPostUrl);
      const findings: ProjectFinding[] = (item.findings || [])
        .slice(0, 12)
        .map((f, fIdx) => ({
          id: sanitizeId(f.id, 'fnd', fIdx),
          title: sanitizeText(f.title, 120),
          image: sanitizeUrl(f.image),
          caption: sanitizeText(f.caption, 400),
        }))
        .filter((f) => Boolean(f.image));
      return {
        ...item,
        id: sanitizeId(item.id, 'proj', idx),
        slug: sanitizeSlug(item.slug || item.title, `project-${idx + 1}`),
        title: sanitizeText(item.title, 120) || 'Untitled Project',
        coAuthors: sanitizeText(item.coAuthors, 240),
        supervisor: sanitizeText(item.supervisor, 160),
        findings,
        publicationUrl: sanitizeUrl(item.publicationUrl),
        linkedinPostUrl: parsedLinkedIn
          ? parsedLinkedIn.canonicalUrl
          : sanitizeUrl(item.linkedinPostUrl),
      };
    }),
    posts: next.posts.slice(0, 100).map((item, idx) => ({
      ...item,
      id: sanitizeId(item.id, 'post', idx),
      slug: sanitizeSlug(item.slug || item.title, `post-${idx + 1}`),
      title: sanitizeText(item.title, 180) || 'Untitled Post',
    })),
    gallery: next.gallery.slice(0, 60).map((item, idx) => ({
      ...item,
      id: sanitizeId(item.id, 'gal', idx),
      title: sanitizeText(item.title, 120),
      album: sanitizeText(item.album, 80),
      albumDescription: sanitizeText(item.albumDescription, 600),
    })),
    extracurriculars: next.extracurriculars.slice(0, 40).map((item, idx) => ({
      ...item,
      id: sanitizeId(item.id, 'ext', idx),
      title: sanitizeText(item.title, 140) || 'Untitled Activity',
    })),
  };

  if (forceAll || !previous || JSON.stringify(cleanNext.profile) !== JSON.stringify(previous.profile)) {
    batch.set(doc(db, 'siteConfig', 'profile'), serializeProfile(cleanNext.profile));
    writeCount++;
  }

  if (forceAll || !previous || JSON.stringify(cleanNext.contact) !== JSON.stringify(previous.contact)) {
    batch.set(doc(db, 'siteConfig', 'contact'), serializeContact(cleanNext.contact));
    writeCount++;
  }

  const syncOrderedCollection = <T extends { id: string }>(
    colName: string,
    nextItems: T[],
    prevItems: T[],
    serialize: (item: T, idx: number) => Record<string, unknown>
  ) => {
    const prevMap = new Map(prevItems.map((item, idx) => [item.id, { item, idx }]));
    const nextIds = new Set(nextItems.map((item) => item.id));

    nextItems.forEach((item, idx) => {
      const prev = prevMap.get(item.id);
      if (forceAll || !prev || prev.idx !== idx || JSON.stringify(item) !== JSON.stringify(prev.item)) {
        batch.set(doc(db, colName, item.id), serialize(item, idx));
        writeCount++;
      }
    });

    prevItems.forEach((item) => {
      if (!nextIds.has(item.id)) {
        batch.delete(doc(db, colName, item.id));
        writeCount++;
      }
    });
  };

  syncOrderedCollection('experience', cleanNext.experience, previous?.experience ?? [], serializeExperience);
  syncOrderedCollection('projects', cleanNext.projects, previous?.projects ?? [], serializeProject);
  syncOrderedCollection('gallery', cleanNext.gallery, previous?.gallery ?? [], serializeGallery);
  syncOrderedCollection(
    'extracurriculars',
    cleanNext.extracurriculars,
    previous?.extracurriculars ?? [],
    serializeExtracurricular
  );

  // Sync posts (no order field)
  const prevPostMap = new Map((previous?.posts ?? []).map((p) => [p.id, p]));
  const nextPostIds = new Set(cleanNext.posts.map((p) => p.id));
  cleanNext.posts.forEach((post, idx) => {
    const prev = prevPostMap.get(post.id);
    if (forceAll || !prev || JSON.stringify(post) !== JSON.stringify(prev)) {
      batch.set(doc(db, 'posts', post.id), serializePost(post, idx));
      writeCount++;
    }
  });
  (previous?.posts ?? []).forEach((post) => {
    if (!nextPostIds.has(post.id)) {
      batch.delete(doc(db, 'posts', post.id));
      writeCount++;
    }
  });

  if (writeCount > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteContent');
    }
  }

  return cleanNext;
}

export async function submitInquiryToFirestore(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; id: string }> {
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const docData = {
    name: sanitizeText(payload.name, 120),
    email: sanitizeText(payload.email, 160),
    subject: sanitizeText(payload.subject, 160) || 'General Inquiry',
    message: sanitizeText(payload.message, 3000),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', id), docData);
    return { ok: true, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function fetchAdminInquiriesFromFirestore(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'inquiries'), limit(200)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: sanitizeText(data.name, 120),
          email: sanitizeText(data.email, 160),
          subject: sanitizeText(data.subject, 160),
          message: sanitizeText(data.message, 3000),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function deleteInquiryFromFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inquiries/${id}`);
  }
}

export async function fetchPostCommentsFromFirestore(postSlug: string): Promise<BlogComment[]> {
  const safeSlug = sanitizeSlug(postSlug, '');
  if (!safeSlug) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'comments'), where('postSlug', '==', safeSlug), limit(200))
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          postSlug: sanitizeSlug(data.postSlug, safeSlug),
          name: sanitizeText(data.name, 80),
          content: sanitizeText(data.content, 1500),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'comments');
  }
}

export async function submitPostCommentToFirestore(
  postId: string,
  postSlug: string,
  payload: { name: string; content: string }
): Promise<BlogComment> {
  const safePostId = sanitizeId(postId, 'post');
  const safeSlug = sanitizeSlug(postSlug, '');
  const id = `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const name = sanitizeText(payload.name, 80);
  const content = sanitizeText(payload.content, 1500);

  try {
    await setDoc(doc(db, 'comments', id), {
      postId: safePostId,
      postSlug: safeSlug,
      name,
      content,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      postSlug: safeSlug,
      name,
      content,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `comments/${id}`);
  }
}

export async function fetchAdminCommentsFromFirestore(): Promise<BlogComment[]> {
  try {
    const snap = await getDocs(query(collection(db, 'comments'), limit(200)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          postSlug: sanitizeText(data.postSlug, 80),
          name: sanitizeText(data.name, 80),
          content: sanitizeText(data.content, 1500),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'comments');
  }
}

export async function deleteCommentFromFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'comments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `comments/${id}`);
  }
}

export interface AdminPasswordLock {
  algo: 'scrypt-v1';
  salt: string;
  hash: string;
}

export async function fetchAdminPasswordLock(): Promise<AdminPasswordLock | null> {
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'lock'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (
      data.algo !== 'scrypt-v1' ||
      typeof data.salt !== 'string' ||
      typeof data.hash !== 'string' ||
      data.salt.length < 32 ||
      data.hash.length !== 128
    ) {
      return null;
    }
    return {
      algo: 'scrypt-v1',
      salt: data.salt,
      hash: data.hash,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'adminConfig/lock');
  }
}

export async function saveAdminPasswordLock(lock: AdminPasswordLock): Promise<void> {
  try {
    await setDoc(doc(db, 'adminConfig', 'lock'), {
      algo: 'scrypt-v1',
      salt: lock.salt,
      hash: lock.hash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'adminConfig/lock');
  }
}
