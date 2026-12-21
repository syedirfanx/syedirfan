import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { submitInquiryToFirestore } from '../lib/firestoreStore.ts';
import { isSafeHref } from '../lib/router.ts';
import type { SiteContent } from '../types/site.ts';

interface ContactPageProps {
  content: SiteContent;
}

export function ContactPage({ content }: ContactPageProps) {
  const { contact } = content;
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please write a brief message (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiryToFirestore({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
        {/* Left Details Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-12">
          <div>
            <p className="text-sm font-medium text-[#B4ADD1] mb-3">Direct Email</p>
            <h1 className="font-editorial text-[clamp(1.5rem,3.2vw,2.65rem)] leading-[1.12] font-semibold break-words">
              <a
                href={`mailto:${contact.email}`}
                className="text-[#00E5FF] hover:text-[#FF2E88] transition-colors"
              >
                {contact.email}
              </a>
            </h1>

            <div className="mt-5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#262040] text-sm font-medium text-[#B4ADD1] hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#00E5FF]" />
                    <span className="text-[#00E5FF]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <p className="mt-10 pt-8 border-t border-[#262040] text-base leading-[1.75] text-[#B4ADD1] max-w-[44ch]">
              {contact.lead}
            </p>
            <p className="mt-5 text-sm font-medium text-[#F4F2FF]">{contact.responseNote}</p>
            {contact.locationNote && (
              <p className="mt-1.5 text-sm text-[#B4ADD1]">{contact.locationNote}</p>
            )}
          </div>

          {contact.socials.length > 0 && (
            <div className="pt-8 border-t border-[#262040]">
              <p className="text-sm font-medium text-[#B4ADD1] mb-4">Elsewhere</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
                {contact.socials.filter((s) => isSafeHref(s.href)).map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between py-2 border-b border-[#1D1833] text-[15px] font-medium text-[#F4F2FF] hover:text-[#00E5FF] hover:border-[#00E5FF]/55 transition-colors"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#B4ADD1]" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Inquiry Form Column */}
        <div className="lg:col-span-7">
          {sent ? (
            <div className="p-6 sm:p-10 md:p-12 border border-[#262040] bg-[#0E0C1C] shadow-[0_0_48px_rgba(0,229,255,0.08)]">
              <p className="text-sm font-medium text-[#00E5FF] mb-4">Message Received</p>
              <h2 className="font-editorial text-3xl font-semibold text-[#F4F2FF] mb-4">
                Thank you for reaching out.
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#B4ADD1] max-w-[46ch]">
                Your note has been saved directly. {contact.responseNote}
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-8 editorial-link text-[15px] font-medium text-[#F4F2FF] hover:text-[#FF2E88] cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-6 sm:space-y-8 border border-[#262040] bg-[#0E0C1C]/90 backdrop-blur-sm p-5 sm:p-8 md:p-12 shadow-[0_24px_64px_rgba(4,3,10,0.75)] neon-rule-top"
              noValidate
            >
              <div>
                <h2 className="font-editorial text-3xl font-semibold text-[#F4F2FF]">
                  Send a Note
                </h2>
                <p className="mt-2 text-sm text-[#B4ADD1]">
                  All fields marked required are verified before saving.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#B4ADD1] mb-2">
                    Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-transparent border-b border-[#2F2752] focus:border-[#00E5FF] py-3 text-[15px] text-[#F4F2FF] placeholder:text-[#8A82A8] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#B4ADD1] mb-2">
                    Email *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full bg-transparent border-b border-[#2F2752] focus:border-[#00E5FF] py-3 text-[15px] text-[#F4F2FF] placeholder:text-[#8A82A8] outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-sm font-medium text-[#B4ADD1] mb-2">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Advisory, collaboration, or note"
                  className="w-full bg-transparent border-b border-[#2F2752] focus:border-[#00E5FF] py-3 text-[15px] text-[#F4F2FF] placeholder:text-[#8A82A8] outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-[#B4ADD1] mb-2">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me a bit about what you're working on..."
                  className="w-full bg-transparent border-b border-[#2F2752] focus:border-[#00E5FF] py-3 text-[15px] text-[#F4F2FF] placeholder:text-[#8A82A8] outline-none transition-colors resize-y"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-[#FF6B9E]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="neon-cta w-full sm:w-auto px-7 py-3 text-[15px] font-medium disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
