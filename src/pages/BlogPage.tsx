import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, MessageSquare, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import blogVisual from '../assets/images/section_blog_visual_1798531812585.jpg';
import { MediaPlate } from '../components/MediaPlate.tsx';
import {
  fetchPostCommentsFromFirestore,
  submitPostCommentToFirestore,
} from '../lib/firestoreStore.ts';
import { formatReadableDate } from '../lib/router.ts';
import type { BlogBlock, BlogComment, SiteContent } from '../types/site.ts';

const DEFAULT_BLOG_CATEGORIES = ['Engineering', 'Systems', 'Notes'];

interface BlogPageProps {
  content: SiteContent;
  onNavigate: (path: string) => void;
}

export function BlogPage({ content, onNavigate }: BlogPageProps) {
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const published = content.posts.filter((p) => p.status === 'published');

  const filters = useMemo(() => {
    const base =
      content.profile.blogCategories && content.profile.blogCategories.length > 0
        ? content.profile.blogCategories
        : DEFAULT_BLOG_CATEGORIES;
    const seen = new Set<string>();
    const list: string[] = [];

    for (const raw of base) {
      const name = raw.trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }
    for (const post of published) {
      const name = (post.category || '').trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    }

    return ['All', ...list];
  }, [content.profile.blogCategories, published]);

  const effectiveFilter = filters.includes(activeFilter) ? activeFilter : 'All';
  const filtered =
    effectiveFilter === 'All'
      ? published
      : published.filter((p) => p.category === effectiveFilter);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-16">
      <div className="relative mb-8 sm:mb-10 overflow-hidden rounded-xl border border-[#1E2633] shadow-[0_22px_56px_rgba(0,0,0,0.52)]">
        <img
          src={blogVisual}
          alt="Open charcoal hardcover notebook and pen on dark slate"
          referrerPolicy="no-referrer"
          className="w-full h-[160px] sm:h-[210px] object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#06080B]/88 via-[#06080B]/30 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex items-end">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F2F4F7] tracking-[-0.028em]">
            Blog
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-[#222833] neon-rule-bottom pb-4 mb-2">
        <div
          role="tablist"
          aria-label="Filter articles"
          className="flex flex-wrap items-center gap-x-5 gap-y-3"
        >
          {filters.map((cat) => {
            const active = effectiveFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active ? 'true' : 'false'}
                onClick={() => setActiveFilter(cat)}
                className={`editorial-link text-[13px] font-medium tracking-[0.02em] transition-colors cursor-pointer whitespace-nowrap shrink-0 pb-1 ${
                  active ? 'text-[#8EB2DC]' : 'text-[#A8B0BE] hover:text-[#F2F4F7]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 border-b border-[#222833] text-center">
          <p className="font-editorial text-xl text-[#A8B0BE]">
            No published notes in this topic yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#222833] border-b border-[#222833]">
          {filtered.map((post) => (
            <article key={post.id} className="py-8 md:py-10">
              <button
                type="button"
                onClick={() => onNavigate(`/blog/${post.slug}`)}
                className="row-shade w-full px-3 -mx-3 py-2 rounded-md grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 text-left group cursor-pointer"
              >
                <div className="md:col-span-3 pt-0.5">
                  <p className="font-tabular text-[13px] font-medium text-[#A8B0BE]">
                    {formatReadableDate(post.date)}
                  </p>
                  <p className="mt-1 text-[13px] font-medium text-[#8EB2DC]">
                    <span>{post.category}</span>
                    <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
                    <span className="text-[#8EB2DC] font-tabular">{post.readTime}</span>
                  </p>
                </div>

                <div className="md:col-span-8">
                  <h2 className="font-editorial text-xl sm:text-[22px] md:text-2xl leading-[1.24] font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors text-balance">
                    {post.title}
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-[1.68] text-[#A8B0BE] max-w-[60ch]">
                    {post.excerpt}
                  </p>
                </div>

                <div className="hidden md:flex md:col-span-1 justify-end items-start pt-2">
                  <ArrowUpRight className="w-4 h-4 text-[#A8B0BE] group-hover:text-[#8EB2DC] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ArticleBlockRenderer({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case 'heading':
      return (
        <h2 className="font-editorial text-xl md:text-[24px] font-semibold text-[#F2F4F7] pt-5">
          {block.content}
        </h2>
      );
    case 'quote':
      return (
        <blockquote className="py-6 my-4 border-y border-[#222833] neon-rule-top neon-rule-bottom">
          <p className="font-editorial text-xl md:text-[22px] leading-[1.4] text-[#F2F4F7] font-semibold text-balance">
            “{block.content}”
          </p>
          {block.caption && (
            <footer className="mt-2.5 text-[13px] font-medium text-[#A8B0BE]">— {block.caption}</footer>
          )}
        </blockquote>
      );
    case 'code':
      return (
        <figure className="my-4 rounded-xl bg-[#13171E] border border-[#222833] overflow-hidden">
          {block.language && (
            <div className="px-4 sm:px-5 py-2 border-b border-[#222833] text-[13px] font-medium font-tabular text-[#8EB2DC]">
              {block.language}
            </div>
          )}
          <pre className="p-4 sm:p-5 overflow-x-auto text-[13px] leading-[1.65] font-mono text-[#F2F4F7]">
            <code>{block.content}</code>
          </pre>
        </figure>
      );
    case 'image':
      return (
        <figure className="my-6">
          <MediaPlate
            src={block.content}
            alt={block.caption || 'Article visual plate'}
            fallbackTitle={block.caption || 'Editorial Plate'}
            className="aspect-[16/10] rounded-xl"
          />
          {block.caption && (
            <figcaption className="mt-2.5 text-[13px] text-[#A8B0BE]">{block.caption}</figcaption>
          )}
        </figure>
      );
    case 'paragraph':
    default:
      return (
        <p className="text-[15px] sm:text-base leading-[1.78] text-[#F2F4F7]/94">{block.content}</p>
      );
  }
}

interface BlogDetailPageProps {
  content: SiteContent;
  slug: string;
  onNavigate: (path: string) => void;
}

export function BlogDetailPage({ content, slug, onNavigate }: BlogDetailPageProps) {
  const published = content.posts.filter((p) => p.status === 'published');
  const idx = published.findIndex((p) => p.slug === slug);
  const post = idx >= 0 ? published[idx] : null;

  const [copied, setCopied] = useState(false);
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState(false);

  useEffect(() => {
    if (!post) return;
    let active = true;
    setCommentsLoading(true);
    setCommentsError(null);
    setSubmitOk(false);
    setSubmitError(null);
    fetchPostCommentsFromFirestore(post.slug)
      .then((list) => {
        if (active) setComments(list);
      })
      .catch(() => {
        if (active) setCommentsError('Unable to load comments right now.');
      })
      .finally(() => {
        if (active) setCommentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [post?.slug]);

  if (!post) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-20 sm:py-28 text-center">
        <p className="text-[13px] font-medium text-[#8EB2DC] mb-3">Note Not Found</p>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F2F4F7] mb-7">
          This article could not be located.
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/blog')}
          className="editorial-link text-[15px] font-medium text-[#F2F4F7] hover:text-[#8EB2DC] cursor-pointer"
        >
          Back to Blog
        </button>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/blog/${post.slug}`;
  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInShareHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitOk(false);
    if (commentName.trim().length < 2) {
      setSubmitError('Please enter your name (at least 2 characters).');
      return;
    }
    if (commentText.trim().length < 3) {
      setSubmitError('Please write a comment (at least 3 characters).');
      return;
    }
    setPosting(true);
    try {
      const created = await submitPostCommentToFirestore(post.id, post.slug, {
        name: commentName.trim(),
        content: commentText.trim(),
      });
      setComments((prev) => [...prev, created]);
      setCommentName('');
      setCommentText('');
      setSubmitOk(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setPosting(false);
    }
  };

  const prevPost = idx > 0 ? published[idx - 1] : null;
  const nextPost = idx < published.length - 1 ? published[idx + 1] : null;

  return (
    <article className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-12 md:py-20">
      <div className="max-w-[72ch] mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('/blog')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#A8B0BE] hover:text-[#8EB2DC] transition-colors mb-8 sm:mb-12 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Articles</span>
        </button>

        <header>
          <p className="text-[13px] font-medium text-[#A8B0BE] font-tabular mb-4">
            <span className="text-[#8EB2DC]">{post.category}</span>
            <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
            <span>{formatReadableDate(post.date)}</span>
            <span className="mx-2 text-[#4B5466]" aria-hidden="true">·</span>
            <span className="text-[#8EB2DC]">{post.readTime}</span>
          </p>

          <h1 className="font-editorial text-[clamp(1.7rem,3.2vw,2.65rem)] leading-[1.14] font-semibold text-[#F2F4F7] text-balance">
            {post.title}
          </h1>

          <p className="mt-4 sm:mt-5 text-[15px] sm:text-base leading-[1.68] text-[#A8B0BE]">{post.excerpt}</p>
        </header>

        <div className="my-12 border-t border-[#222833] neon-rule-top" />

        <div className="space-y-6">
          {post.blocks.map((block) => (
            <ArticleBlockRenderer key={block.id} block={block} />
          ))}
        </div>

        {/* Share Options */}
        <div className="mt-16 pt-8 border-t border-[#222833] flex flex-wrap items-center justify-between gap-4">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-[#A8B0BE]">
          <Share2 className="w-4 h-4 text-[#8EB2DC]" />
          Share this article
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md border border-[#222833] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#8EB2DC]" />
                <span className="text-[#8EB2DC]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Link</span>
              </>
            )}
          </button>
          <a
            href={xShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md border border-[#222833] text-sm font-medium text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7] transition-colors whitespace-nowrap"
          >
            <span>X</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
          <a
            href={linkedInShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md border border-[#222833] text-sm font-medium text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7] transition-colors whitespace-nowrap"
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
          <a
            href={facebookShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md border border-[#222833] text-sm font-medium text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7] transition-colors whitespace-nowrap"
          >
            <span>Facebook</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Comments Section */}
      <section aria-labelledby="comments-heading" className="mt-16 pt-12 border-t border-[#222833]">
        <div className="mb-7">
          <h2 id="comments-heading" className="font-editorial text-2xl font-semibold text-[#F2F4F7] inline-flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-[#8EB2DC]" />
            Comments
          </h2>
        </div>

        <form onSubmit={handleCommentSubmit} className="luxury-surface rounded-xl space-y-5 p-5 sm:p-6 md:p-8 mb-10" noValidate>
          <div>
            <label htmlFor="comment-name" className="block text-sm font-medium text-[#A8B0BE] mb-2">
              Name *
            </label>
            <input
              id="comment-name"
              type="text"
              required
              maxLength={80}
              value={commentName}
              onChange={(e) => setCommentName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-md bg-[#0C0F14] border border-[#222833] focus:border-[#8EB2DC] px-3.5 py-2.5 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
            />
          </div>
          <div>
            <label htmlFor="comment-body" className="block text-sm font-medium text-[#A8B0BE] mb-2">
              Comment *
            </label>
            <textarea
              id="comment-body"
              rows={3}
              required
              maxLength={1500}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Share a thought, question, or observation..."
              className="w-full rounded-md bg-[#0C0F14] border border-[#222833] focus:border-[#8EB2DC] px-3.5 py-2.5 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors resize-y"
            />
          </div>
          {submitError && (
            <p role="alert" className="text-sm font-medium text-[#D97878]">
              {submitError}
            </p>
          )}
          {submitOk && (
            <p role="status" className="text-sm font-medium text-[#8EB2DC]">
              Comment posted.
            </p>
          )}
          <button
            type="submit"
            disabled={posting}
            className="neon-cta rounded-md w-full sm:w-auto px-5 py-2.5 text-sm font-medium disabled:opacity-60 cursor-pointer"
          >
            {posting ? 'Posting...' : 'Post Comment'}
          </button>
        </form>

        {commentsLoading ? (
          <p className="text-sm text-[#A8B0BE] font-tabular">Loading comments...</p>
        ) : commentsError ? (
          <p className="text-sm font-medium text-[#D97878]">{commentsError}</p>
        ) : comments.length === 0 ? (
          <p className="text-[15px] text-[#A8B0BE] py-4 border-t border-[#1D222C]">
            No comments yet. Be the first to share a thought.
          </p>
        ) : (
          <div className="divide-y divide-[#222833] border-y border-[#222833]">
            {comments.map((comment) => (
              <div key={comment.id} className="py-6 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[15px] font-semibold text-[#F2F4F7]">{comment.name}</p>
                  <time
                    dateTime={comment.createdAt}
                    className="font-tabular text-sm font-medium text-[#A8B0BE]"
                  >
                    {new Date(comment.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </time>
                </div>
                <p className="text-[15px] leading-[1.7] text-[#F2F4F7]/95 whitespace-pre-wrap">
                  {comment.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
      </div>

      {(prevPost || nextPost) && (
        <nav
          aria-label="Article navigation"
          className="mt-20 pt-10 border-t border-[#222833] grid grid-cols-1 sm:grid-cols-2 gap-8"
        >
          <div>
            {prevPost && (
              <button
                type="button"
                onClick={() => onNavigate(`/blog/${prevPost.slug}`)}
                className="text-left group cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#A8B0BE]">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Newer Note
                </span>
                <p className="mt-1 font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors">
                  {prevPost.title}
                </p>
              </button>
            )}
          </div>
          <div className="sm:text-right">
            {nextPost && (
              <button
                type="button"
                onClick={() => onNavigate(`/blog/${nextPost.slug}`)}
                className="sm:text-right group cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#A8B0BE]">
                  Older Note
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
                <p className="mt-1 font-editorial text-lg md:text-xl font-semibold text-[#F2F4F7] group-hover:text-[#8EB2DC] transition-colors">
                  {nextPost.title}
                </p>
              </button>
            )}
          </div>
        </nav>
      )}
    </article>
  );
}
