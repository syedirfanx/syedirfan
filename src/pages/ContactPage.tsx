import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import contactVisual from '../assets/images/section_contact_visual_1798531814409.jpg';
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
            <p className="text-[13px] font-medium text-[#A8B0BE] mb-2.5">
              <span>Direct Email</span>
            </p>
            <h1 className="font-editorial text-[clamp(1.15rem,1.8vw,1.45rem)] leading-[1.3] font-semibold break-words">
              <a
                href={`mailto:${contact.email}`}
                className="text-[#8EB2DC] hover:text-[#F2F4F7] transition-colors"
              >
                {contact.email}
              </a>
            </h1>

            <div className="mt-5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#222833] text-sm font-medium text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#8EB2DC]" />
                    <span className="text-[#8EB2DC]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <p className="mt-9 pt-7 border-t border-[#222833] text-[15px] leading-[1.7] text-[#A8B0BE] max-w-[44ch]">
              {contact.lead}
            </p>
            <p className="mt-4 text-sm font-medium text-[#F2F4F7]">{contact.responseNote}</p>
            {contact.locationNote && (
              <p className="mt-1 text-[13px] text-[#A8B0BE]">{contact.locationNote}</p>
            )}

            <div className="mt-8 overflow-hidden rounded-xl border border-[#1E2633] shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
              <img
                src={contactVisual}
                alt="Twilight glass architectural hallway with cool steel-blue reflections"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full aspect-[16/9] object-cover object-center"
              />
            </div>
          </div>

          {contact.socials.length > 0 && (
            <div className="pt-8 border-t border-[#222833]">
              <p className="text-sm font-medium text-[#A8B0BE] mb-4">Elsewhere</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
                {contact.socials.filter((s) => isSafeHref(s.href)).map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between py-2 border-b border-[#1D222C] text-[15px] font-medium text-[#F2F4F7] hover:text-[#8EB2DC] hover:border-[#8EB2DC]/55 transition-colors"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#A8B0BE]" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Inquiry Form Column */}
        <div className="lg:col-span-7">
          {sent ? (
            <div className="luxury-surface rounded-xl p-6 sm:p-10 md:p-12">
              <p className="text-sm font-medium text-[#8EB2DC] mb-4">Message Received</p>
              <h2 className="font-editorial text-2xl font-semibold text-[#F2F4F7] mb-3">
                Thank you for reaching out.
              </h2>
              <p className="text-sm leading-[1.68] text-[#A8B0BE] max-w-[46ch]">
                Your note has been saved directly. {contact.responseNote}
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-7 editorial-link text-sm font-medium text-[#F2F4F7] hover:text-[#8EB2DC] cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="luxury-surface rounded-xl space-y-6 sm:space-y-7 backdrop-blur-md p-5 sm:p-8 md:p-10"
              noValidate
            >
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#F2F4F7]">
                  Send a Note
                </h2>
                <p className="mt-1.5 text-[13px] text-[#A8B0BE]">
                  All fields marked required are verified before saving.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#A8B0BE] mb-2">
                    Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-transparent border-b border-[#2C3442] focus:border-[#8EB2DC] py-3 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#A8B0BE] mb-2">
                    Email *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full bg-transparent border-b border-[#2C3442] focus:border-[#8EB2DC] py-3 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-sm font-medium text-[#A8B0BE] mb-2">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Advisory, collaboration, or note"
                  className="w-full bg-transparent border-b border-[#2C3442] focus:border-[#8EB2DC] py-3 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-[#A8B0BE] mb-2">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me a bit about what you're working on..."
                  className="w-full bg-transparent border-b border-[#2C3442] focus:border-[#8EB2DC] py-3 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors resize-y"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-[#D97878]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="neon-cta rounded-md w-full sm:w-auto px-6 py-2.5 text-sm font-medium disabled:opacity-60 cursor-pointer"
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
