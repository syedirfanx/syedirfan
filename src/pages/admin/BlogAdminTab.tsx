import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from 'lucide-react';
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openBlockId, setOpenBlockId] = useState<string | null>(null);
  const activePost = selectedId ? (posts.find((p) => p.id === selectedId) ?? null) : null;
  const availableCategories = categories.length > 0 ? categories : ['Notes'];

  const selectPost = (id: string | null) => {
    setSelectedId(id);
    setOpenBlockId(null);
  };

  const updatePost = (id: string, patch: Partial<BlogPost>) => {
    onChange(posts.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleAddPost = () => {
    const id = `post-${Date.now()}`;
    const firstBlockId = `blk-${Date.now()}`;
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
          id: firstBlockId,
          type: 'paragraph',
          content: 'Start drafting your essay here.',
        },
      ],
    };
    onChange([newPost, ...posts]);
    setSelectedId(id);
    setOpenBlockId(firstBlockId);
  };

  const handleDeletePost = (id: string) => {
    const next = posts.filter((p) => p.id !== id);
    onChange(next);
    if (selectedId === id) {
      selectPost(null);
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
    setOpenBlockId(newBlock.id);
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
    if (openBlockId === blockId) {
      setOpenBlockId(null);
    }
  };

  const renderBlockTypeButtons = (post: BlogPost) => (
    <div className="flex flex-wrap gap-2">
      {BLOCK_TYPES.map((bt) => (
        <button
          key={bt.value}
          type="button"
          onClick={() => addBlock(post, bt.value)}
          className="px-3 py-1.5 border border-[#302854] text-[13px] font-medium text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors cursor-pointer"
        >
          + {bt.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Posts List */}
      <div className="lg:col-span-4 border border-[#222833] bg-[#13171E]">
        <div className="p-5 border-b border-[#1D222C] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#F2F4F7]">Articles</h2>
            <p className="text-sm font-medium text-[#A8B0BE] font-tabular">{posts.length} total</p>
          </div>
          <button
            type="button"
            onClick={handleAddPost}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Post
          </button>
        </div>

        <div className="divide-y divide-[#1D222C]">
          {posts.map((post) => {
            const active = activePost?.id === post.id;
            return (
              <div
                key={post.id}
                className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                  active ? 'bg-[#181430]' : 'hover:bg-[#202530]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-editorial text-lg font-medium leading-snug truncate ${
                      active ? 'text-[#8EB2DC]' : 'text-[#F2F4F7]'
                    }`}
                  >
                    {post.title || 'Untitled Note'}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#A8B0BE] font-tabular truncate">
                    <span>{post.status === 'published' ? 'Published' : 'Draft'}</span>
                    <span className="mx-1.5 text-[#4B5466]">·</span>
                    <span>{post.category}</span>
                    <span className="mx-1.5 text-[#4B5466]">·</span>
                    <span>{post.date}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectPost(active ? null : post.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                      : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                  }`}
                >
                  {active ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Done
                    </>
                  ) : (
                    <>
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </>
                  )}
                </button>
              </div>
            );
          })}
          {posts.length === 0 && (
            <p className="p-6 text-sm text-[#A8B0BE]">No posts yet. Create your first article.</p>
          )}
        </div>

        <div className="p-4 border-t border-[#1D222C]">
          <button
            type="button"
            onClick={handleAddPost}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Post
          </button>
        </div>
      </div>

      {/* Active Post Editor */}
      <div className="lg:col-span-8">
        {activePost ? (
          <EditorSection
            title={activePost.title || 'Untitled Note'}
            description="Only published posts appear on the public /blog page. Changes apply once you click Save Changes."
            action={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => selectPost(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#8EB2DC] bg-[#8EB2DC]/12 text-sm font-medium text-[#8EB2DC] hover:bg-[#8EB2DC]/20 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePost(activePost.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#4D2339] text-sm font-medium text-[#D97878] hover:bg-[#2B1221] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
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
            <div className="pt-4 border-t border-[#1D222C] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[15px] text-[#F2F4F7] font-semibold">Article Blocks</h3>
                {renderBlockTypeButtons(activePost)}
              </div>

              <div className="space-y-3">
                {activePost.blocks.map((block, idx) => {
                  const isBlockOpen = openBlockId === block.id;
                  return (
                    <div
                      key={block.id}
                      className="p-4 border border-[#221D3D] bg-[#151921] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {!isBlockOpen && block.type === 'image' && block.content && (
                            <img
                              src={block.content}
                              alt=""
                              className="w-10 h-8 object-cover border border-[#222833] bg-[#0C0F14] shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <span className="text-[13px] font-medium text-[#8EB2DC] font-tabular">
                              {String(idx + 1).padStart(2, '0')} · {block.type}
                            </span>
                            {!isBlockOpen && (
                              <p className="mt-0.5 text-xs text-[#8890A0] truncate">
                                {block.type === 'image'
                                  ? block.caption || (block.content ? 'Image ready' : 'No image uploaded')
                                  : block.content || 'Empty block'}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setOpenBlockId(isBlockOpen ? null : block.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                              isBlockOpen
                                ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                            }`}
                          >
                            {isBlockOpen ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Done
                              </>
                            ) : (
                              <>
                                <Pencil className="w-3.5 h-3.5" /> Edit
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBlock(activePost, idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move block up"
                            className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBlock(activePost, idx, 1)}
                            disabled={idx === activePost.blocks.length - 1}
                            aria-label="Move block down"
                            className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(activePost, block.id)}
                            aria-label="Remove block"
                            className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isBlockOpen && (
                        <div className="pt-3 border-t border-[#1D222C] space-y-3">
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
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => setOpenBlockId(null)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#8EB2DC] bg-[#8EB2DC]/12 text-xs font-medium text-[#8EB2DC] hover:bg-[#8EB2DC]/20 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5" /> Done
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                {renderBlockTypeButtons(activePost)}
                <button
                  type="button"
                  onClick={() => selectPost(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#8EB2DC] bg-[#8EB2DC]/12 text-sm font-medium text-[#8EB2DC] hover:bg-[#8EB2DC]/20 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-4 h-4" /> Done
                </button>
              </div>
            </div>
          </EditorSection>
        ) : (
          <div className="p-8 sm:p-12 border border-[#222833] bg-[#13171E] text-center">
            <p className="font-editorial text-2xl text-[#8890A0]">
              Click Edit on an article, or click New Post to begin writing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
