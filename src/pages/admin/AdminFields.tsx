import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { uploadAdminImage } from '../../lib/api.ts';
import { isSafeHref } from '../../lib/router.ts';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  type?: 'text' | 'url' | 'email' | 'password' | 'date';
  list?: string;
}

export function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = 'text',
  list,
}: FieldProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-[#A8B0BE] mb-2">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        list={list}
        className="w-full bg-[#0C0F14] border border-[#222833] focus:border-[#8EB2DC] px-3.5 py-2.5 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
      />
      {hint && <p className="mt-1.5 text-[13px] text-[#8890A0]">{hint}</p>}
    </div>
  );
}

interface TextareaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  hint?: string;
  mono?: boolean;
}

export function FieldTextarea({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  hint,
  mono = false,
}: TextareaProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-[#A8B0BE] mb-2">{label}</label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-[#0C0F14] border border-[#222833] focus:border-[#8EB2DC] px-3.5 py-2.5 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors resize-y ${
          mono ? 'font-mono text-sm leading-relaxed' : 'leading-relaxed'
        }`}
      />
      {hint && <p className="mt-1.5 text-[13px] text-[#8890A0]">{hint}</p>}
    </div>
  );
}

interface SelectOption {
  label: string;
  value: string;
}

export function FieldSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-[#A8B0BE] mb-2">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#0C0F14] border border-[#222833] focus:border-[#8EB2DC] px-3.5 py-2.5 text-[15px] text-[#F2F4F7] outline-none transition-colors"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#0C0F14] text-[#F2F4F7]">
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ImageUploadField({
  label,
  value,
  onChange,
  hint = 'PNG, JPEG, WebP, or GIF up to 8 MB.',
  previewClassName = 'w-24 h-24',
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
  previewClassName?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const result = await uploadAdminImage(file);
      onChange(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const hasPreview = Boolean(value && isSafeHref(value));

  return (
    <div>
      <label className="block text-sm font-medium text-[#A8B0BE] mb-2">{label}</label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 border transition-colors ${
          dragging
            ? 'border-[#8EB2DC] bg-[#8EB2DC]/5'
            : 'border-[#222833] bg-[#0C0F14]'
        }`}
      >
        <div
          className={`relative shrink-0 overflow-hidden border border-[#222833] bg-[#13171E] flex items-center justify-center ${previewClassName}`}
        >
          {hasPreview ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImagePlus className="w-5 h-5 text-[#757E8F]" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#8EB2DC]/55 text-sm font-medium text-[#8EB2DC] hover:bg-[#8EB2DC]/10 hover:border-[#8EB2DC] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : hasPreview ? 'Replace Image' : 'Upload Image'}
            </button>

            {hasPreview && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#4D2339] text-sm font-medium text-[#D97878] hover:bg-[#2B1221] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </button>
            )}
          </div>

          <p className="text-[13px] text-[#8890A0] truncate">
            {hasPreview ? 'Image ready — drag a new file here, replace, or paste a URL.' : `Drop an image here, browse, or paste a URL. ${hint}`}
          </p>

          <input
            type="url"
            value={value}
            onChange={(e) => {
              setError(null);
              onChange(e.target.value);
            }}
            placeholder="https://... or /uploads/..."
            aria-label={`${label} URL`}
            className="w-full bg-[#13171E] border border-[#222833] focus:border-[#8EB2DC] px-3 py-1.5 text-[13px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
          />

          {error && (
            <p role="alert" className="text-[13px] font-medium text-[#D97878]">
              {error}
            </p>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="hidden"
        />
      </div>
    </div>
  );
}

export function EditorSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border border-[#222833] bg-[#13171E] p-4 sm:p-6 md:p-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#1D222C]">
        <div>
          <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F2F4F7]">
            {title}
          </h2>
          {description && <p className="mt-1.5 text-sm text-[#A8B0BE]">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
