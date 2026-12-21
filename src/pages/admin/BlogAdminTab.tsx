import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { slugify } from '../../lib/router.ts';
import type { BlogBlock, BlogBlockType, BlogPost, PostStatus } from '../../types/site.ts';
import { EditorSection, FieldInput, FieldSelect, FieldTextarea, ImageUploadField } from './AdminFields.tsx';

interface BlogAdminTabProps {
  posts: BlogPost[];
  categories: string[];
  onChange: (posts: BlogPost[]) => void;
}

const BLOCK_TYPES: Array<{ label: string; value: BlogBlockType }> = [
  { label: 'Paragraph', value: 'paragraph' },
  { label: 'Section Heading', value: 'heading' },
  { label: 'Quote', value: 'quote' },
  { label: 'Code Block', value: 'code' },
  { label: 'Image Plate', value: 'image' },
];

export function BlogAdminTab({ posts, categories, onChange }: BlogAdminTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(posts[0]?.id ?? null);
  const activePost = posts.find((p) => p.id === selectedId) ?? posts[0] ?? null;
  const availableCategories = categories.length > 0 ? categories : ['Notes'];

  const updatePost = (id: string, patch: Partial<BlogPost>) => {
    onChange(posts.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleAddPost = () => {
    const id = `post-${Date.now()}`;
    const newPost: BlogPost = {
      id,
      slug: `new-note-${posts.length + 1}`,
      title: 'Untitled Note',
      excerpt: 'Write a concise one-sentence summary for the blog index.',
      date: new Date().toISOString().slice(0, 10),
      readTime: '4 min read',
      category: availableCategories[0] || 'Notes',
      status: 'draft',
      blocks: [
        {
          id: `blk-${Date.now()}`,
          type: 'paragraph',
          content: 'Start drafting your essay here.',
        },
      ],
    };
    onChange([newPost, ...posts]);
    setSelectedId(id);
  };

  const handleDeletePost = (id: string) => {
    const next = posts.filter((p) => p.id !== id);
    onChange(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
    }
  };

  const updateBlock = (post: BlogPost, blockId: string, patch: Partial<BlogBlock>) => {
    updatePost(post.id, {
      blocks: post.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    });
  };

  const addBlock = (post: BlogPost, type: BlogBlockType) => {
    const newBlock: BlogBlock = {
      id: `blk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      content: '',
      language: type === 'code' ? 'typescript' : undefined,
      caption: type === 'image' ? '' : undefined,
    };
    updatePost(post.id, { blocks: [...post.blocks, newBlock] });
  };

  const moveBlock = (post: BlogPost, index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= post.blocks.length) return;
    const copy = [...post.blocks];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    updatePost(post.id, { blocks: copy });
  };

  const removeBlock = (post: BlogPost, blockId: string) => {
    updatePost(post.id, { blocks: post.blocks.filter((b) => b.id !== blockId) });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Posts List */}
      <div className="lg:col-span-4 border border-[#262040] bg-[#0E0C1C]">
        <div className="p-5 border-b border-[#1E1936] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#F4F2FF]">Articles</h2>
            <p className="text-sm font-medium text-[#B4ADD1] font-tabular">{posts.length} total</p>
          </div>
          <button
            type="button"
            onClick={handleAddPost}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FF2E88] text-[#F4F2FF] text-sm font-medium hover:bg-[#FF54A0] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Post
          </button>
        </div>

        <div className="divide-y divide-[#1E1936]">
          {posts.map((post) => {
            const active = activePost?.id === post.id;
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => setSelectedId(post.id)}
                className={`w-full p-4 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#181430]' : 'hover:bg-[#141128]'
                }`}
              >
                <p
                  className={`font-editorial text-xl font-medium leading-snug ${
                    active ? 'text-[#FF2E88]' : 'text-[#F4F2FF]'
                  }`}
                >
                  {post.title || 'Untitled Note'}
                </p>
                <p className="mt-1.5 text-[13px] font-medium text-[#B4ADD1] font-tabular">
                  <span>{post.status === 'published' ? 'Published' : 'Draft'}</span>
                  <span className="mx-1.5 text-[#4D4378]">·</span>
                  <span>{post.category}</span>
                  <span className="mx-1.5 text-[#4D4378]">·</span>
                  <span>{post.date}</span>
                </p>
              </button>
            );
          })}
          {posts.length === 0 && (
            <p className="p-6 text-sm text-[#B4ADD1]">No posts yet. Create your first article.</p>
          )}
        </div>
      </div>

      {/* Active Post Editor */}
      <div className="lg:col-span-8">
        {activePost ? (
          <EditorSection
            title={activePost.title || 'Untitled Note'}
            description="Only published posts appear on the public /blog page. Changes apply once you click Save Changes."
            action={
              <button
                type="button"
                onClick={() => handleDeletePost(activePost.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#4D2339] text-sm font-medium text-[#FF6B9E] hover:bg-[#2B1221] transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <FieldInput
                label="Title"
                value={activePost.title}
                onChange={(val) => updatePost(activePost.id, { title: val })}
              />
              <FieldInput
                label="URL Slug"
                value={activePost.slug}
                onChange={(val) => updatePost(activePost.id, { slug: slugify(val) })}
                hint={`Public URL: /blog/${activePost.slug || 'post'}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <FieldSelect
                label="Visibility"
                value={activePost.status}
                onChange={(val) => updatePost(activePost.id, { status: val as PostStatus })}
                options={[
                  { label: 'Published', value: 'published' },
                  { label: 'Draft (hidden)', value: 'draft' },
                ]}
              />
              <FieldSelect
                label="Category"
                value={activePost.category}
                onChange={(val) => updatePost(activePost.id, { category: val })}
                options={availableCategories.map((c) => ({ label: c, value: c }))}
              />
              <FieldInput
                label="Publish Date"
                type="date"
                value={activePost.date}
                onChange={(val) => updatePost(activePost.id, { date: val })}
              />
              <FieldInput
                label="Read Time"
                value={activePost.readTime}
                onChange={(val) => updatePost(activePost.id, { readTime: val })}
                placeholder="5 min read"
              />
            </div>

            <FieldTextarea
              label="Excerpt"
              rows={2}
              value={activePost.excerpt}
              onChange={(val) => updatePost(activePost.id, { excerpt: val })}
            />

            {/* Content Blocks */}
            <div className="pt-4 border-t border-[#1E1936] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[15px] text-[#F4F2FF] font-semibold">Article Blocks</h3>
                <div className="flex flex-wrap gap-2">
                  {BLOCK_TYPES.map((bt) => (
                    <button
                      key={bt.value}
                      type="button"
                      onClick={() => addBlock(activePost, bt.value)}
                      className="px-3 py-1.5 border border-[#302854] text-[13px] font-medium text-[#B4ADD1] hover:border-[#FF2E88] hover:text-[#FF2E88] transition-colors cursor-pointer"
                    >
                      + {bt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {activePost.blocks.map((block, idx) => (
                  <div
                    key={block.id}
                    className="p-4 border border-[#221D3D] bg-[#090814] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] font-medium text-[#FF2E88] font-tabular">
                        {String(idx + 1).padStart(2, '0')} · {block.type}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveBlock(activePost, idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move block up"
                          className="p-1.5 text-[#9F97BD] hover:text-[#F4F2FF] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(activePost, idx, 1)}
                          disabled={idx === activePost.blocks.length - 1}
                          aria-label="Move block down"
                          className="p-1.5 text-[#9F97BD] hover:text-[#F4F2FF] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBlock(activePost, block.id)}
                          aria-label="Remove block"
                          className="p-1.5 text-[#9F97BD] hover:text-[#FF6B9E] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {block.type === 'code' && (
                      <FieldInput
                        label="Language"
                        value={block.language || ''}
                        onChange={(val) => updateBlock(activePost, block.id, { language: val })}
                        placeholder="rust, typescript, sql..."
                      />
                    )}

                    {block.type === 'image' ? (
                      <ImageUploadField
                        label="Article Image"
                        value={block.content}
                        previewClassName="w-32 h-20"
                        onChange={(val) => updateBlock(activePost, block.id, { content: val })}
                      />
                    ) : (
                      <FieldTextarea
                        label="Content"
                        rows={block.type === 'heading' ? 1 : block.type === 'code' ? 5 : 4}
                        mono={block.type === 'code'}
                        value={block.content}
                        onChange={(val) => updateBlock(activePost, block.id, { content: val })}
                        placeholder="Enter content..."
                      />
                    )}

                    {(block.type === 'image' || block.type === 'quote') && (
                      <FieldInput
                        label={block.type === 'image' ? 'Caption' : 'Attribution (optional)'}
                        value={block.caption || ''}
                        onChange={(val) => updateBlock(activePost, block.id, { caption: val })}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </EditorSection>
        ) : (
          <div className="p-8 sm:p-12 border border-[#262040] bg-[#0E0C1C] text-center">
            <p className="font-editorial text-2xl text-[#9F97BD]">
              Select an article or click New Post to begin writing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
