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
      <label className="block text-sm font-medium text-[#B4ADD1] mb-2">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        list={list}
        className="w-full bg-[#07060F] border border-[#262040] focus:border-[#00E5FF] px-3.5 py-2.5 text-[15px] text-[#F4F2FF] placeholder:text-[#8A82A8] outline-none transition-colors"
      />
      {hint && <p className="mt-1.5 text-[13px] text-[#9F97BD]">{hint}</p>}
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
      <label className="block text-sm font-medium text-[#B4ADD1] mb-2">{label}</label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-[#07060F] border border-[#262040] focus:border-[#00E5FF] px-3.5 py-2.5 text-[15px] text-[#F4F2FF] placeholder:text-[#8A82A8] outline-none transition-colors resize-y ${
          mono ? 'font-mono text-sm leading-relaxed' : 'leading-relaxed'
        }`}
      />
      {hint && <p className="mt-1.5 text-[13px] text-[#9F97BD]">{hint}</p>}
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
      <label className="block text-sm font-medium text-[#B4ADD1] mb-2">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#07060F] border border-[#262040] focus:border-[#00E5FF] px-3.5 py-2.5 text-[15px] text-[#F4F2FF] outline-none transition-colors"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#07060F] text-[#F4F2FF]">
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
      <label className="block text-sm font-medium text-[#B4ADD1] mb-2">{label}</label>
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
            ? 'border-[#00E5FF] bg-[#00E5FF]/5'
            : 'border-[#262040] bg-[#07060F]'
        }`}
      >
        <div
          className={`relative shrink-0 overflow-hidden border border-[#262040] bg-[#0E0C1C] flex items-center justify-center ${previewClassName}`}
        >
          {hasPreview ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImagePlus className="w-5 h-5 text-[#8A82A8]" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#00E5FF]/55 text-sm font-medium text-[#00E5FF] hover:bg-[#00E5FF]/10 hover:border-[#00E5FF] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : hasPreview ? 'Replace Image' : 'Upload Image'}
            </button>

            {hasPreview && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#4D2339] text-sm font-medium text-[#FF6B9E] hover:bg-[#2B1221] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </button>
            )}
          </div>

          <p className="text-[13px] text-[#9F97BD] truncate">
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
            className="w-full bg-[#0E0C1C] border border-[#262040] focus:border-[#00E5FF] px-3 py-1.5 text-[13px] text-[#F4F2FF] placeholder:text-[#8A82A8] outline-none transition-colors"
          />

          {error && (
            <p role="alert" className="text-[13px] font-medium text-[#FF6B9E]">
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
    <section className="border border-[#262040] bg-[#0E0C1C] p-4 sm:p-6 md:p-8 space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#1E1936]">
        <div>
          <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#F4F2FF]">
            {title}
          </h2>
          {description && <p className="mt-1.5 text-sm text-[#B4ADD1]">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
