import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  ExternalLink,
  GripVertical,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import {
  ADMIN_EMAIL,
  auth,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
  signInWithGoogle,
  signOutAdmin,
} from '../../lib/firebase.ts';
import {
  getAdminPasswordStatus,
  hashAdminPassword,
  verifyAdminPassword,
} from '../../lib/api.ts';
import {
  deleteCommentFromFirestore,
  deleteInquiryFromFirestore,
  fetchAdminCommentsFromFirestore,
  fetchAdminContentFromFirestore,
  fetchAdminInquiriesFromFirestore,
  fetchAdminPasswordLock,
  saveAdminContentToFirestore,
  saveAdminPasswordLock,
  seedInitialContentToFirestore,
  type AdminPasswordLock,
} from '../../lib/firestoreStore.ts';
import { slugify } from '../../lib/router.ts';
import { parseLinkedInPost } from '../../lib/linkedin.ts';
import { parseSpotifyLink } from '../../lib/spotify.ts';
import type {
  BlogComment,
  ContactMessage,
  SiteContent,
} from '../../types/site.ts';
import { EditorSection, FieldInput, FieldSelect, FieldTextarea, ImageUploadField } from './AdminFields.tsx';
import { BlogAdminTab } from './BlogAdminTab.tsx';

type AdminTab =
  | 'overview'
  | 'profile'
  | 'works'
  | 'blog'
  | 'archive'
  | 'contact'
  | 'security';

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'profile', label: 'Home & Background' },
  { id: 'works', label: 'Portfolio' },
  { id: 'blog', label: 'Blog' },
  { id: 'archive', label: 'Archive' },
  { id: 'contact', label: 'Contact & Inbox' },
  { id: 'security', label: 'Security & Backup' },
];

interface AdminPageProps {
  onContentSaved: () => Promise<void>;
  onNavigate: (path: string) => void;
}

export function AdminPage({ onContentSaved, onNavigate }: AdminPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [baseline, setBaseline] = useState<SiteContent | null>(null);
  const [snapshot, setSnapshot] = useState<string>('');
  const [isEmptyDb, setIsEmptyDb] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Secondary Password Lock State (stored as salted scrypt hash in Firestore)
  const [pwLock, setPwLock] = useState<AdminPasswordLock | null>(null);
  const [envPwConfigured, setEnvPwConfigured] = useState(false);
  const [pwReady, setPwReady] = useState(false);
  const [pwUnlocked, setPwUnlocked] = useState(false);
  const [pwInput, setPwInput] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Change Password Form State (Security & Backup tab)
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPwConfirm, setNewPwConfirm] = useState('');
  const [changePwBusy, setChangePwBusy] = useState(false);
  const [changePwStatus, setChangePwStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragSourceRef = useRef<{ list: string; index: number } | null>(null);
  const [dragOver, setDragOver] = useState<{ list: string; index: number } | null>(null);
  const [showNewAlbum, setShowNewAlbum] = useState(false);
  const [newAlbumAnchor, setNewAlbumAnchor] = useState<'top' | 'bottom'>('top');
  const [newAlbumName, setNewAlbumName] = useState('');
  const [newAlbumDescription, setNewAlbumDescription] = useState('');
  const [newProjectCategory, setNewProjectCategory] = useState('');
  const [editingCat, setEditingCat] = useState<{ index: number; value: string } | null>(null);
  const [newBlogCategory, setNewBlogCategory] = useState('');
  const [editingBlogCat, setEditingBlogCat] = useState<{ index: number; value: string } | null>(null);
  const [openEditIds, setOpenEditIds] = useState<Record<string, string | null>>({});
  const isEditingItem = (section: string, id: string) => openEditIds[section] === id;
  const toggleEditItem = (section: string, id: string) =>
    setOpenEditIds((prev) => ({ ...prev, [section]: prev[section] === id ? null : id }));
  const openEditItem = (section: string, id: string) =>
    setOpenEditIds((prev) => ({ ...prev, [section]: id }));

  const unlockStorageKey = (uid: string) => `syedirfanx_admin_unlocked_${uid}`;

  const isAuthorizedAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Add noindex meta tag dynamically whenever /admin is open
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Admin';
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    let created = false;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
      created = true;
    }
    const prevContent = meta.content;
    meta.content = 'noindex, nofollow';

    return () => {
      document.title = prevTitle;
      if (created && meta) {
        meta.remove();
      } else if (meta) {
        meta.content = prevContent;
      }
    };
  }, []);

  const loadWorkspace = async () => {
    const [{ content: contentData, isEmpty }, msgData, commentData] = await Promise.all([
      fetchAdminContentFromFirestore(),
      fetchAdminInquiriesFromFirestore(),
      fetchAdminCommentsFromFirestore(),
    ]);
    setIsEmptyDb(isEmpty);
    setDraft(contentData);
    setBaseline(contentData);
    setSnapshot(JSON.stringify(contentData));
    setMessages(msgData);
    setComments(commentData);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      setPwError(null);
      if (nextUser && nextUser.emailVerified && nextUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        setPwReady(false);
        try {
          const [lockData, statusData] = await Promise.all([
            fetchAdminPasswordLock(),
            getAdminPasswordStatus(),
          ]);
          setPwLock(lockData);
          setEnvPwConfigured(statusData.envPasswordConfigured);
          const alreadyUnlocked =
            sessionStorage.getItem(unlockStorageKey(nextUser.uid)) === '1' &&
            Boolean(lockData || statusData.envPasswordConfigured);
          setPwUnlocked(alreadyUnlocked);
          if (alreadyUnlocked) {
            await loadWorkspace();
          }
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Unable to load database.');
        } finally {
          setPwReady(true);
        }
      } else {
        setPwLock(null);
        setEnvPwConfigured(false);
        setPwUnlocked(false);
        setPwReady(true);
        setDraft(null);
        setBaseline(null);
        setMessages([]);
        setComments([]);
        setSnapshot('');
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const isDirty = draft !== null && JSON.stringify(draft) !== snapshot;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string } | null)?.code || '';
      const rawMessage = err instanceof Error ? err.message : String(err || '');
      if (code === 'auth/unauthorized-domain' || rawMessage.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Domain "${host}" is not authorized for Google Sign-In yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains (project: ${FIREBASE_PROJECT_ID}).`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups for this site and try again.');
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else {
        setAuthError(rawMessage || 'Google sign-in failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUnlockWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPwError(null);
    if (!pwInput) {
      setPwError('Please enter your admin password.');
      return;
    }
    setPwBusy(true);
    try {
      await verifyAdminPassword(pwInput, pwLock);
      sessionStorage.setItem(unlockStorageKey(user.uid), '1');
      setPwInput('');
      setPwUnlocked(true);
      await loadWorkspace();
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Incorrect password.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleSetInitialPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPwError(null);
    if (pwInput.length < 8) {
      setPwError('Password must be at least 8 characters.');
      return;
    }
    if (pwInput !== pwConfirm) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const hashed = await hashAdminPassword(pwInput);
      await saveAdminPasswordLock(hashed);
      setPwLock(hashed);
      sessionStorage.setItem(unlockStorageKey(user.uid), '1');
      setPwInput('');
      setPwConfirm('');
      setPwUnlocked(true);
      await loadWorkspace();
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Could not save password.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleLockConsole = () => {
    if (user) {
      sessionStorage.removeItem(unlockStorageKey(user.uid));
    }
    setPwUnlocked(false);
    setPwInput('');
    setPwError(null);
    setSaveState('idle');
    setSaveMessage(null);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePwStatus(null);
    if (!curPw) {
      setChangePwStatus({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (newPw.length < 8) {
      setChangePwStatus({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPw !== newPwConfirm) {
      setChangePwStatus({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setChangePwBusy(true);
    try {
      await verifyAdminPassword(curPw, pwLock);
      const hashed = await hashAdminPassword(newPw);
      await saveAdminPasswordLock(hashed);
      setPwLock(hashed);
      setCurPw('');
      setNewPw('');
      setNewPwConfirm('');
      setChangePwStatus({ type: 'ok', text: `Admin password updated and saved to ${FIRESTORE_DATABASE_ID}.` });
    } catch (err) {
      setChangePwStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update password.',
      });
    } finally {
      setChangePwBusy(false);
    }
  };

  const handleLogout = async () => {
    if (user) {
      sessionStorage.removeItem(unlockStorageKey(user.uid));
    }
    await signOutAdmin().catch(() => {});
    setPwLock(null);
    setEnvPwConfigured(false);
    setPwUnlocked(false);
    setPwInput('');
    setPwConfirm('');
    setPwError(null);
    setDraft(null);
    setBaseline(null);
    setMessages([]);
    setComments([]);
    setSnapshot('');
    setSaveState('idle');
    setSaveMessage(null);
  };

  const handleSeedDatabase = async () => {
    if (!draft) return;
    setSeeding(true);
    setSaveMessage(null);
    try {
      await seedInitialContentToFirestore(draft);
      setIsEmptyDb(false);
      await loadWorkspace();
      await onContentSaved();
      setSaveState('saved');
      setSaveMessage(`Starter content initialized in Firestore (${FIRESTORE_DATABASE_ID}).`);
    } catch (err) {
      setSaveState('error');
      setSaveMessage(err instanceof Error ? err.message : 'Failed to initialize database.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async () => {
    if (!isAuthorizedAdmin || !draft) return;
    setSaveState('saving');
    setSaveMessage(null);
    try {
      const saved = await saveAdminContentToFirestore(draft, baseline, isEmptyDb);
      setIsEmptyDb(false);
      setDraft(saved);
      setBaseline(saved);
      setSnapshot(JSON.stringify(saved));
      setSaveState('saved');
      setSaveMessage(`All changes saved permanently to ${FIRESTORE_DATABASE_ID}.`);
      await onContentSaved();
      window.setTimeout(() => {
        setSaveState((prev) => (prev === 'saved' ? 'idle' : prev));
      }, 3000);
    } catch (err) {
      setSaveState('error');
      setSaveMessage(err instanceof Error ? err.message : 'Failed to save changes.');
    }
  };

  const handleDiscard = () => {
    if (!snapshot) return;
    setDraft(JSON.parse(snapshot) as SiteContent);
    setSaveState('idle');
    setSaveMessage('Reverted unsaved changes.');
  };

  const handleDeleteMsg = async (id: string) => {
    if (!isAuthorizedAdmin) return;
    try {
      await deleteInquiryFromFirestore(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Could not delete message.');
    }
  };

  const handleDeleteComment = async (id: string) => {
    if (!isAuthorizedAdmin) return;
    try {
      await deleteCommentFromFirestore(id);
      setComments((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Could not delete comment.');
    }
  };

  const handleExportJson = () => {
    if (!draft) return;
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `site-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SiteContent;
      if (!parsed.profile || !parsed.contact || !Array.isArray(parsed.projects)) {
        throw new Error('Selected JSON does not match the site content structure.');
      }
      setDraft(parsed);
      setSaveMessage('Backup loaded into editor. Click Save Changes to apply it.');
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };


  const moveItem = <T,>(list: T[], idx: number, delta: number): T[] => {
    const target = idx + delta;
    if (target < 0 || target >= list.length) return list;
    const copy = [...list];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    return copy;
  };

  const reorderItem = <T,>(list: T[], fromIdx: number, toIdx: number): T[] => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) {
      return list;
    }
    const copy = [...list];
    const [item] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, item);
    return copy;
  };

  const getDragTargetProps = <T,>(
    listKey: string,
    index: number,
    list: T[],
    applyList: (next: T[]) => void
  ) => ({
    onDragOver: (e: React.DragEvent) => {
      if (dragSourceRef.current?.list !== listKey) return;
      e.preventDefault();
      if (dragOver?.list !== listKey || dragOver?.index !== index) {
        setDragOver({ list: listKey, index });
      }
    },
    onDragLeave: () => {
      if (dragOver?.list === listKey && dragOver?.index === index) {
        setDragOver(null);
      }
    },
    onDrop: (e: React.DragEvent) => {
      const src = dragSourceRef.current;
      if (!src || src.list !== listKey) return;
      e.preventDefault();
      if (src.index !== index) {
        applyList(reorderItem(list, src.index, index));
      }
      dragSourceRef.current = null;
      setDragOver(null);
    },
  });

  const isDragHighlighted = (listKey: string, index: number) =>
    dragOver?.list === listKey && dragOver?.index === index && dragSourceRef.current?.index !== index;

  const renderDragHandle = (listKey: string, index: number, label: string) => (
    <span
      draggable
      role="button"
      tabIndex={0}
      aria-label={`Drag to reorder ${label}`}
      title="Drag to reorder"
      onDragStart={(e) => {
        dragSourceRef.current = { list: listKey, index };
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', `${listKey}:${index}`);
      }}
      onDragEnd={() => {
        dragSourceRef.current = null;
        setDragOver(null);
      }}
      className="p-1.5 text-[#8890A0] hover:text-[#8EB2DC] cursor-grab active:cursor-grabbing touch-none"
    >
      <GripVertical className="w-4 h-4" />
    </span>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0C0F14] text-[#A8B0BE] flex items-center justify-center p-6">
        <p className="font-tabular text-sm font-medium tracking-[0.04em]">Checking session...</p>
      </div>
    );
  }

  // Google Sign-In Gate (restricted to authorized verified admin email via Firestore rules)
  if (!user || !isAuthorizedAdmin) {
    const wrongAccount = Boolean(user && !isAuthorizedAdmin);
    return (
      <div className="min-h-screen bg-[#0C0F14] text-[#F2F4F7] flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <div className="w-full max-w-md border border-[#222833] bg-[#13171E] p-6 sm:p-8 md:p-10">
          <div className="flex items-center gap-2.5 text-[#8EB2DC] text-sm font-medium mb-6">
            <Lock className="w-4 h-4" />
            <span>Private Console</span>
          </div>

          <h1 className="font-editorial text-4xl font-semibold text-[#F2F4F7]">
            {wrongAccount ? 'Access denied' : 'Sign in'}
          </h1>

          <p className="mt-3 text-sm leading-[1.65] text-[#A8B0BE]">
            {wrongAccount
              ? `Signed in as ${user?.email || 'another account'}. Only the verified owner account (${ADMIN_EMAIL}) can edit the ${FIRESTORE_DATABASE_ID} database.`
              : `Sign in with Google using your verified owner account to manage pages, blog posts, comments, and inquiries stored in ${FIRESTORE_DATABASE_ID}.`}
          </p>

          {authError && (
            <p role="alert" className="mt-5 text-sm font-medium text-[#D97878]">
              {authError}
            </p>
          )}

          <div className="mt-8 space-y-3">
            {wrongAccount ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-3 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] transition-colors cursor-pointer"
              >
                Sign out &amp; switch account
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authBusy}
                className="w-full py-3 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authBusy ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-[#1D222C]">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-sm font-medium text-[#A8B0BE] hover:text-[#F2F4F7] transition-colors cursor-pointer"
            >
              Return to public site
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Loading password lock metadata after Google sign-in
  if (!pwReady) {
    return (
      <div className="min-h-screen bg-[#0C0F14] text-[#A8B0BE] flex items-center justify-center p-6">
        <p className="font-tabular text-sm font-medium tracking-[0.04em]">Verifying security lock...</p>
      </div>
    );
  }

  // Step 2: Secondary Password Protection Gate (persisted scrypt hash or ADMIN_PASSWORD env)
  if (!pwUnlocked) {
    const needsSetup = !pwLock && !envPwConfigured;
    return (
      <div className="min-h-screen bg-[#0C0F14] text-[#F2F4F7] flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <div className="w-full max-w-md border border-[#222833] bg-[#13171E] p-6 sm:p-8 md:p-10">
          <div className="flex items-center gap-2.5 text-[#8EB2DC] text-sm font-medium mb-6">
            <Lock className="w-4 h-4" />
            <span>{needsSetup ? 'Password Setup' : 'Password Protected'}</span>
          </div>

          <h1 className="font-editorial text-4xl font-semibold text-[#F2F4F7]">
            {needsSetup ? 'Set admin password' : 'Enter password'}
          </h1>

          <p className="mt-3 text-sm leading-[1.65] text-[#A8B0BE]">
            {needsSetup
              ? `Verified as ${user.email}. Create an admin password (at least 8 characters) to lock this console. It is stored securely as a salted hash in ${FIRESTORE_DATABASE_ID}.`
              : `Verified as ${user.email}. Enter your admin password to unlock the editing console.`}
          </p>

          <form
            onSubmit={needsSetup ? handleSetInitialPassword : handleUnlockWithPassword}
            className="mt-8 space-y-5"
          >
            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#A8B0BE] mb-2">
                {needsSetup ? 'New Password' : 'Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                autoFocus
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
                placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter admin password'}
                className="w-full bg-[#0C0F14] border border-[#222833] focus:border-[#8EB2DC] px-3.5 py-2.5 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
              />
            </div>

            {needsSetup && (
              <div>
                <label htmlFor="admin-password-confirm" className="block text-sm font-medium text-[#A8B0BE] mb-2">
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={pwConfirm}
                  onChange={(e) => setPwConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-[#0C0F14] border border-[#222833] focus:border-[#8EB2DC] px-3.5 py-2.5 text-[15px] text-[#F2F4F7] placeholder:text-[#757E8F] outline-none transition-colors"
                />
              </div>
            )}

            {pwError && (
              <p role="alert" className="text-sm font-medium text-[#D97878]">
                {pwError}
              </p>
            )}

            <button
              type="submit"
              disabled={pwBusy}
              className="w-full py-3 bg-[#8EB2DC] text-[#0C0F14] text-[15px] font-medium hover:bg-[#B4CCE9] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {pwBusy
                ? needsSetup
                  ? 'Saving password...'
                  : 'Verifying...'
                : needsSetup
                  ? 'Save & Unlock Admin'
                  : 'Unlock Admin'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#1D222C] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleLogout}
              className="text-sm font-medium text-[#A8B0BE] hover:text-[#D97878] transition-colors cursor-pointer"
            >
              Sign out &amp; switch account
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-sm font-medium text-[#A8B0BE] hover:text-[#F2F4F7] transition-colors cursor-pointer"
            >
              Return to public site
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="min-h-screen bg-[#0C0F14] text-[#A8B0BE] flex items-center justify-center p-6">
        <p className="text-sm font-medium">Loading content...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0C0F14] text-[#F2F4F7]">
      {/* Private Admin Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0C0F14]/95 backdrop-blur-md border-b border-[#222833]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 md:px-10 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <span className="font-editorial text-lg sm:text-xl font-semibold text-[#8EB2DC] whitespace-nowrap truncate">
              Editorial Admin
            </span>
            <span className="hidden md:inline text-sm font-medium text-[#A8B0BE] font-tabular">
              {isDirty ? 'Unsaved edits' : 'Saved'}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label="View site"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 border border-[#222833] text-xs sm:text-sm font-medium text-[#A8B0BE] hover:text-[#F2F4F7] hover:border-[#3E3469] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || saveState === 'saving'}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-[#8EB2DC] text-[#0C0F14] text-xs sm:text-sm font-medium hover:bg-[#B4CCE9] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              {saveState === 'saving' ? (
                'Saving...'
              ) : (
                <>
                  <span className="sm:hidden">Save</span>
                  <span className="hidden sm:inline">Save Changes</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 border border-[#222833] text-xs sm:text-sm font-medium text-[#A8B0BE] hover:text-[#D97878] hover:border-[#4D2339] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 md:px-10 py-6 sm:py-8 md:py-10">
        {/* First-Run Database Seed Banner */}
        {isEmptyDb && (
          <div className="mb-6 px-5 py-4 border border-[#8EB2DC]/50 bg-[#13171E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm leading-relaxed text-[#F2F4F7]">
              Your Firestore database <span className="font-tabular text-[#8EB2DC]">{FIRESTORE_DATABASE_ID}</span> is connected and empty. Initialize it once with the starter content below, or make edits and click <span className="text-[#8EB2DC]">Save Changes</span>.
            </p>
            <button
              type="button"
              onClick={handleSeedDatabase}
              disabled={seeding}
              className="shrink-0 px-4 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {seeding ? 'Initializing...' : 'Initialize Database'}
            </button>
          </div>
        )}

        {/* Status Banner */}
        {saveMessage && (
          <div
            role="status"
            className={`mb-6 px-4 py-3 border text-sm font-medium flex items-center justify-between gap-4 ${
              saveState === 'error'
                ? 'border-[#5E2540] bg-[#1F0E19] text-[#D97878]'
                : 'border-[#8EB2DC] bg-[#141029] text-[#8EB2DC]'
            }`}
          >
            <span>{saveMessage}</span>
            {isDirty && (
              <button
                type="button"
                onClick={handleDiscard}
                className="underline text-[#A8B0BE] hover:text-[#F2F4F7] cursor-pointer"
              >
                Discard edits
              </button>
            )}
          </div>
        )}

        {/* Section Tabs */}
        <nav
          aria-label="Admin sections"
          className="flex items-center gap-5 sm:gap-6 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-[#222833] mb-8 sm:mb-10 pb-2"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const label =
              tab.id === 'contact' && messages.length > 0
                ? `${tab.label} (${messages.length})`
                : tab.label;
            return (
              <button
                key={tab.id}
                type="button"
                data-active={active ? 'true' : 'false'}
                onClick={() => setActiveTab(tab.id)}
                className={`editorial-link text-sm font-medium tracking-[0.02em] pb-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'text-[#8EB2DC]' : 'text-[#A8B0BE] hover:text-[#F2F4F7]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {[
                { label: 'Portfolio', value: draft.projects.length, tab: 'works' as AdminTab },
                {
                  label: 'Published Articles',
                  value: draft.posts.filter((p) => p.status === 'published').length,
                  tab: 'blog' as AdminTab,
                },
                { label: 'Archive Plates', value: draft.gallery.length, tab: 'archive' as AdminTab },
                { label: 'Inbox Inquiries', value: messages.length, tab: 'contact' as AdminTab },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => setActiveTab(stat.tab)}
                  className="text-left p-4 sm:p-6 border border-[#222833] bg-[#13171E] hover:border-[#8EB2DC]/60 transition-colors cursor-pointer"
                >
                  <p className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F2F4F7] tabular-nums">{stat.value}</p>
                  <p className="mt-2 text-sm font-medium text-[#A8B0BE]">{stat.label}</p>
                </button>
              ))}
            </div>

            <EditorSection
              title="Quick Navigation"
              description="Every public page on the site is editable from the tabs above. Click Save Changes in the header whenever you finish editing."
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: 'Edit Home & Background', tab: 'profile' as AdminTab },
                  { label: 'Edit Portfolio', tab: 'works' as AdminTab },
                  { label: 'Write & Manage Blog', tab: 'blog' as AdminTab },
                  { label: 'Edit Archive', tab: 'archive' as AdminTab },
                  { label: 'Read Contact Messages', tab: 'contact' as AdminTab },
                  { label: 'Security & Backup', tab: 'security' as AdminTab },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setActiveTab(item.tab)}
                    className="p-4 border border-[#222833] text-left text-sm text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </EditorSection>
          </div>
        )}

        {/* HOME & BACKGROUND */}
        {activeTab === 'profile' && (() => {
          const isIdentityOpen = isEditingItem('profile-sections', 'identity');
          const isNarrativeOpen = isEditingItem('profile-sections', 'narrative');

          return (
          <div className="space-y-8">
            <EditorSection
              title="Identity & Hero"
              description="Displayed on / and in the persistent site header."
              action={
                <button
                  type="button"
                  onClick={() => toggleEditItem('profile-sections', 'identity')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isIdentityOpen
                      ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                      : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                  }`}
                >
                  {isIdentityOpen ? (
                    <>
                      <Check className="w-4 h-4" /> Done
                    </>
                  ) : (
                    <>
                      <Pencil className="w-4 h-4" /> Edit
                    </>
                  )}
                </button>
              }
            >
              {isIdentityOpen ? (
                <div className="space-y-5 sm:space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <FieldInput
                      label="Full Name"
                      value={draft.profile.name}
                      onChange={(val) =>
                        setDraft({ ...draft, profile: { ...draft.profile, name: val } })
                      }
                    />
                    <FieldInput
                      label="Role / Title"
                      value={draft.profile.role}
                      onChange={(val) =>
                        setDraft({ ...draft, profile: { ...draft.profile, role: val } })
                      }
                    />
                    <FieldInput
                      label="Location"
                      value={draft.profile.location}
                      onChange={(val) =>
                        setDraft({ ...draft, profile: { ...draft.profile, location: val } })
                      }
                    />
                  </div>

                  <FieldInput
                    label="Hero Headline"
                    value={draft.profile.heroHeadline}
                    onChange={(val) =>
                      setDraft({ ...draft, profile: { ...draft.profile, heroHeadline: val } })
                    }
                  />

                  <FieldTextarea
                    label="Hero Subheadline"
                    rows={2}
                    value={draft.profile.heroSubheadline}
                    onChange={(val) =>
                      setDraft({ ...draft, profile: { ...draft.profile, heroSubheadline: val } })
                    }
                  />

                  <ImageUploadField
                    label="Portrait Image"
                    value={draft.profile.heroImage}
                    previewClassName="w-24 h-32"
                    onChange={(val) =>
                      setDraft({ ...draft, profile: { ...draft.profile, heroImage: val } })
                    }
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FieldInput
                      label="Portrait Alt Text"
                      value={draft.profile.heroImageAlt}
                      onChange={(val) =>
                        setDraft({ ...draft, profile: { ...draft.profile, heroImageAlt: val } })
                      }
                    />
                    <FieldInput
                      label="Portrait Caption"
                      value={draft.profile.heroCaption}
                      onChange={(val) =>
                        setDraft({ ...draft, profile: { ...draft.profile, heroCaption: val } })
                      }
                    />
                  </div>

                  <FieldInput
                    label="Availability Note"
                    value={draft.profile.availability}
                    onChange={(val) =>
                      setDraft({ ...draft, profile: { ...draft.profile, availability: val } })
                    }
                  />
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => toggleEditItem('profile-sections', 'identity')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#8EB2DC] bg-[#8EB2DC]/12 text-sm font-medium text-[#8EB2DC] hover:bg-[#8EB2DC]/20 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" /> Done
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4 min-w-0">
                  {draft.profile.heroImage && (
                    <img
                      src={draft.profile.heroImage}
                      alt=""
                      className="w-12 h-16 object-cover border border-[#222833] bg-[#0C0F14] shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="text-[15px] font-medium text-[#F2F4F7] truncate">
                      {[draft.profile.name, draft.profile.role, draft.profile.location]
                        .filter(Boolean)
                        .join(' · ') || 'Not set yet'}
                    </p>
                    {draft.profile.heroHeadline && (
                      <p className="text-sm text-[#A8B0BE] truncate">
                        {draft.profile.heroHeadline}
                      </p>
                    )}
                    {draft.profile.availability && (
                      <p className="text-xs text-[#8890A0] truncate">
                        {draft.profile.availability}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </EditorSection>

            <EditorSection
              title="Background Narrative"
              description="Displayed on /background."
              action={
                <button
                  type="button"
                  onClick={() => toggleEditItem('profile-sections', 'narrative')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isNarrativeOpen
                      ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                      : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                  }`}
                >
                  {isNarrativeOpen ? (
                    <>
                      <Check className="w-4 h-4" /> Done
                    </>
                  ) : (
                    <>
                      <Pencil className="w-4 h-4" /> Edit
                    </>
                  )}
                </button>
              }
            >
              {isNarrativeOpen ? (
                <div className="space-y-5 sm:space-y-6">
                  <FieldTextarea
                    label="Opening Statement"
                    rows={2}
                    value={draft.profile.bioIntro}
                    onChange={(val) =>
                      setDraft({ ...draft, profile: { ...draft.profile, bioIntro: val } })
                    }
                  />
                  <FieldTextarea
                    label="Bio Paragraphs (separate paragraphs with a blank line)"
                    rows={8}
                    value={draft.profile.bioParagraphs.join('\n\n')}
                    onChange={(val) =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          bioParagraphs: val
                            .split(/\n{2,}/)
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      })
                    }
                  />
                  <FieldTextarea
                    label="Philosophy Quote"
                    rows={2}
                    value={draft.profile.philosophyQuote}
                    onChange={(val) =>
                      setDraft({ ...draft, profile: { ...draft.profile, philosophyQuote: val } })
                    }
                  />
                  <FieldTextarea
                    label="A Few Highlights (one line per item)"
                    rows={4}
                    value={draft.profile.recognition.join('\n')}
                    onChange={(val) =>
                      setDraft({
                        ...draft,
                        profile: {
                          ...draft.profile,
                          recognition: val
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      })
                    }
                  />
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => toggleEditItem('profile-sections', 'narrative')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#8EB2DC] bg-[#8EB2DC]/12 text-sm font-medium text-[#8EB2DC] hover:bg-[#8EB2DC]/20 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" /> Done
                    </button>
                  </div>
                </div>
              ) : (
                <div className="min-w-0 space-y-1">
                  <p className="text-sm text-[#A8B0BE] truncate">
                    {draft.profile.bioIntro || 'No opening statement yet.'}
                  </p>
                  <p className="text-xs text-[#8890A0] font-tabular">
                    {draft.profile.bioParagraphs.length}{' '}
                    {draft.profile.bioParagraphs.length === 1 ? 'paragraph' : 'paragraphs'}
                    <span className="mx-1.5 text-[#4B5466]">·</span>
                    {draft.profile.recognition.length}{' '}
                    {draft.profile.recognition.length === 1 ? 'highlight' : 'highlights'}
                  </p>
                </div>
              )}
            </EditorSection>

            {(() => {
              const handleAddCapability = () => {
                const newId = `cap-${Date.now()}`;
                setDraft({
                  ...draft,
                  profile: {
                    ...draft.profile,
                    capabilities: [
                      ...draft.profile.capabilities,
                      { id: newId, title: 'New Focus', items: '' },
                    ],
                  },
                });
                openEditItem('capabilities', newId);
              };

              return (
                <EditorSection
                  title="Capabilities"
                  action={
                    <button
                      type="button"
                      onClick={handleAddCapability}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Group
                    </button>
                  }
                >
                  <div className="space-y-3">
                    {draft.profile.capabilities.map((cap, idx) => {
                      const isOpen = isEditingItem('capabilities', cap.id);
                      return (
                        <div
                          key={cap.id}
                          {...getDragTargetProps('capabilities', idx, draft.profile.capabilities, (next) =>
                            setDraft({ ...draft, profile: { ...draft.profile, capabilities: next } })
                          )}
                          className={`p-3.5 sm:p-4 border bg-[#151921] space-y-3 transition-colors ${
                            isDragHighlighted('capabilities', idx) ? 'border-[#8EB2DC]' : 'border-[#222833]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-[#F2F4F7] truncate">
                                {cap.title || 'Focus Group'}
                              </p>
                              {!isOpen && cap.items && (
                                <p className="mt-0.5 text-xs text-[#8890A0] truncate">{cap.items}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleEditItem('capabilities', cap.id)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                                  isOpen
                                    ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                    : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                                }`}
                              >
                                {isOpen ? <><Check className="w-3.5 h-3.5" /> Done</> : <><Pencil className="w-3.5 h-3.5" /> Edit</>}
                              </button>
                              {renderDragHandle('capabilities', idx, cap.title || 'capability')}
                              <button
                                type="button"
                                aria-label="Move capability up"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    profile: {
                                      ...draft.profile,
                                      capabilities: moveItem(draft.profile.capabilities, idx, -1),
                                    },
                                  })
                                }
                                disabled={idx === 0}
                                className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Move capability down"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    profile: {
                                      ...draft.profile,
                                      capabilities: moveItem(draft.profile.capabilities, idx, 1),
                                    },
                                  })
                                }
                                disabled={idx === draft.profile.capabilities.length - 1}
                                className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Remove capability"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    profile: {
                                      ...draft.profile,
                                      capabilities: draft.profile.capabilities.filter((c) => c.id !== cap.id),
                                    },
                                  })
                                }
                                className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          {isOpen && (
                            <div className="pt-3 border-t border-[#1D222C] grid grid-cols-1 md:grid-cols-12 gap-4">
                              <div className="md:col-span-4">
                                <FieldInput
                                  label="Title"
                                  value={cap.title}
                                  onChange={(val) => {
                                    const next = [...draft.profile.capabilities];
                                    next[idx] = { ...cap, title: val };
                                    setDraft({ ...draft, profile: { ...draft.profile, capabilities: next } });
                                  }}
                                />
                              </div>
                              <div className="md:col-span-8">
                                <FieldInput
                                  label="Items (use · separators)"
                                  value={cap.items}
                                  onChange={(val) => {
                                    const next = [...draft.profile.capabilities];
                                    next[idx] = { ...cap, items: val };
                                    setDraft({ ...draft, profile: { ...draft.profile, capabilities: next } });
                                  }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleAddCapability}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Group
                    </button>
                  </div>
                </EditorSection>
              );
            })()}

            {(() => {
              const handleAddRole = (position: 'start' | 'end' = 'start') => {
                const newId = `exp-${Date.now()}`;
                const newRole = {
                  id: newId,
                  period: '2026 – Present',
                  role: 'New Role',
                  organization: 'Organization',
                  location: '',
                  discipline: '',
                  summary: '',
                  highlights: [],
                };
                setDraft({
                  ...draft,
                  experience:
                    position === 'start'
                      ? [newRole, ...draft.experience]
                      : [...draft.experience, newRole],
                });
                openEditItem('experience', newId);
              };

              return (
                <EditorSection
                  title="Experience Ledger"
                  description="Edit career roles displayed on /background. Drag the grip handle or use the arrows to reorder."
                  action={
                    <button
                      type="button"
                      onClick={() => handleAddRole('start')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" /> Add Role
                    </button>
                  }
                >
                  <div className="space-y-3">
                    {draft.experience.map((exp, idx) => {
                      const isOpen = isEditingItem('experience', exp.id);
                      return (
                        <div
                          key={exp.id}
                          {...getDragTargetProps('experience', idx, draft.experience, (next) =>
                            setDraft({ ...draft, experience: next })
                          )}
                          className={`p-4 sm:p-5 border bg-[#151921] space-y-4 transition-colors ${
                            isDragHighlighted('experience', idx)
                              ? 'border-[#8EB2DC]'
                              : 'border-[#222833]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-editorial text-lg sm:text-xl font-medium text-[#F2F4F7] truncate">
                                {exp.role || 'Untitled Role'}
                              </p>
                              {!isOpen && (exp.organization || exp.period) && (
                                <p className="mt-0.5 text-xs text-[#8890A0] truncate">
                                  {[exp.organization, exp.period].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleEditItem('experience', exp.id)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                                  isOpen
                                    ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                    : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                                }`}
                              >
                                {isOpen ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" /> Done
                                  </>
                                ) : (
                                  <>
                                    <Pencil className="w-3.5 h-3.5" /> Edit
                                  </>
                                )}
                              </button>
                              {renderDragHandle('experience', idx, exp.role || 'role')}
                              <button
                                type="button"
                                aria-label="Move role up"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    experience: moveItem(draft.experience, idx, -1),
                                  })
                                }
                                disabled={idx === 0}
                                className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Move role down"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    experience: moveItem(draft.experience, idx, 1),
                                  })
                                }
                                disabled={idx === draft.experience.length - 1}
                                className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete role"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    experience: draft.experience.filter((e) => e.id !== exp.id),
                                  })
                                }
                                className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          {isOpen && (
                            <div className="pt-4 border-t border-[#1D222C] space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FieldInput
                                  label="Role"
                                  value={exp.role}
                                  onChange={(val) => {
                                    const next = [...draft.experience];
                                    next[idx] = { ...exp, role: val };
                                    setDraft({ ...draft, experience: next });
                                  }}
                                />
                                <FieldInput
                                  label="Organization"
                                  value={exp.organization}
                                  onChange={(val) => {
                                    const next = [...draft.experience];
                                    next[idx] = { ...exp, organization: val };
                                    setDraft({ ...draft, experience: next });
                                  }}
                                />
                                <FieldInput
                                  label="Period"
                                  value={exp.period}
                                  onChange={(val) => {
                                    const next = [...draft.experience];
                                    next[idx] = { ...exp, period: val };
                                    setDraft({ ...draft, experience: next });
                                  }}
                                />
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FieldInput
                                  label="Location"
                                  value={exp.location}
                                  onChange={(val) => {
                                    const next = [...draft.experience];
                                    next[idx] = { ...exp, location: val };
                                    setDraft({ ...draft, experience: next });
                                  }}
                                />
                                <FieldInput
                                  label="Discipline"
                                  value={exp.discipline}
                                  onChange={(val) => {
                                    const next = [...draft.experience];
                                    next[idx] = { ...exp, discipline: val };
                                    setDraft({ ...draft, experience: next });
                                  }}
                                />
                              </div>
                              <FieldTextarea
                                label="Summary"
                                rows={2}
                                value={exp.summary}
                                onChange={(val) => {
                                  const next = [...draft.experience];
                                  next[idx] = { ...exp, summary: val };
                                  setDraft({ ...draft, experience: next });
                                }}
                              />
                              <FieldTextarea
                                label="Impact Highlights (one bullet per line)"
                                rows={3}
                                value={exp.highlights.join('\n')}
                                onChange={(val) => {
                                  const next = [...draft.experience];
                                  next[idx] = {
                                    ...exp,
                                    highlights: val
                                      .split('\n')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  };
                                  setDraft({ ...draft, experience: next });
                                }}
                              />
                              <div className="pt-1 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => toggleEditItem('experience', exp.id)}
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
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleAddRole('end')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" /> Add Role
                    </button>
                  </div>
                </EditorSection>
              );
            })()}

            {(() => {
              const handleAddEducation = () => {
                const newId = `edu-${Date.now()}`;
                setDraft({
                  ...draft,
                  profile: {
                    ...draft.profile,
                    education: [
                      ...draft.profile.education,
                      {
                        id: newId,
                        period: '2020 – 2024',
                        degree: 'Degree',
                        institution: 'Institution',
                        location: '',
                        note: '',
                      },
                    ],
                  },
                });
                openEditItem('education', newId);
              };

              return (
                <EditorSection
                  title="Education"
                  action={
                    <button
                      type="button"
                      onClick={handleAddEducation}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Education
                    </button>
                  }
                >
                  <div className="space-y-3">
                    {draft.profile.education.map((edu, idx) => {
                      const isOpen = isEditingItem('education', edu.id);
                      return (
                        <div
                          key={edu.id}
                          {...getDragTargetProps('education', idx, draft.profile.education, (next) =>
                            setDraft({ ...draft, profile: { ...draft.profile, education: next } })
                          )}
                          className={`p-3.5 sm:p-4 border bg-[#151921] space-y-4 transition-colors ${
                            isDragHighlighted('education', idx) ? 'border-[#8EB2DC]' : 'border-[#222833]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm text-[#F2F4F7] font-medium truncate">
                                {edu.degree || 'Education Entry'}
                              </p>
                              {!isOpen && (edu.institution || edu.period) && (
                                <p className="mt-0.5 text-xs text-[#8890A0] truncate">
                                  {[edu.institution, edu.period].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleEditItem('education', edu.id)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                                  isOpen
                                    ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                    : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                                }`}
                              >
                                {isOpen ? <><Check className="w-3.5 h-3.5" /> Done</> : <><Pencil className="w-3.5 h-3.5" /> Edit</>}
                              </button>
                              {renderDragHandle('education', idx, edu.degree || 'education')}
                              <button
                                type="button"
                                aria-label="Move education up"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    profile: {
                                      ...draft.profile,
                                      education: moveItem(draft.profile.education, idx, -1),
                                    },
                                  })
                                }
                                disabled={idx === 0}
                                className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Move education down"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    profile: {
                                      ...draft.profile,
                                      education: moveItem(draft.profile.education, idx, 1),
                                    },
                                  })
                                }
                                disabled={idx === draft.profile.education.length - 1}
                                className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Remove education"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    profile: {
                                      ...draft.profile,
                                      education: draft.profile.education.filter((e) => e.id !== edu.id),
                                    },
                                  })
                                }
                                className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          {isOpen && (
                            <div className="pt-3 border-t border-[#1D222C] space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <FieldInput
                                  label="Period"
                                  value={edu.period}
                                  onChange={(val) => {
                                    const next = [...draft.profile.education];
                                    next[idx] = { ...edu, period: val };
                                    setDraft({ ...draft, profile: { ...draft.profile, education: next } });
                                  }}
                                />
                                <FieldInput
                                  label="Degree"
                                  value={edu.degree}
                                  onChange={(val) => {
                                    const next = [...draft.profile.education];
                                    next[idx] = { ...edu, degree: val };
                                    setDraft({ ...draft, profile: { ...draft.profile, education: next } });
                                  }}
                                />
                                <FieldInput
                                  label="Institution"
                                  value={edu.institution}
                                  onChange={(val) => {
                                    const next = [...draft.profile.education];
                                    next[idx] = { ...edu, institution: val };
                                    setDraft({ ...draft, profile: { ...draft.profile, education: next } });
                                  }}
                                />
                                <FieldInput
                                  label="Location"
                                  value={edu.location}
                                  onChange={(val) => {
                                    const next = [...draft.profile.education];
                                    next[idx] = { ...edu, location: val };
                                    setDraft({ ...draft, profile: { ...draft.profile, education: next } });
                                  }}
                                />
                              </div>
                              <FieldInput
                                label="Note"
                                value={edu.note}
                                onChange={(val) => {
                                  const next = [...draft.profile.education];
                                  next[idx] = { ...edu, note: val };
                                  setDraft({ ...draft, profile: { ...draft.profile, education: next } });
                                }}
                              />
                              <div className="pt-1 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => toggleEditItem('education', edu.id)}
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
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleAddEducation}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Education
                    </button>
                  </div>
                </EditorSection>
              );
            })()}

            <EditorSection
              title="Beyond Code (Extracurriculars)"
              description="Displayed on /background."
              action={
                <button
                  type="button"
                  onClick={() => {
                    const newId = `ext-${Date.now()}`;
                    setDraft({
                      ...draft,
                      extracurriculars: [
                        ...draft.extracurriculars,
                        {
                          id: newId,
                          category: 'Community',
                          title: 'New Initiative',
                          period: '2026',
                          organization: '',
                          description: '',
                          linkLabel: '',
                          linkUrl: '',
                        },
                      ],
                    });
                    openEditItem('extracurriculars', newId);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Activity
                </button>
              }
            >
              <div className="space-y-4">
                {draft.extracurriculars.map((ext, idx) => {
                  const isOpen = isEditingItem('extracurriculars', ext.id);
                  return (
                    <div
                      key={ext.id}
                      {...getDragTargetProps('extracurriculars', idx, draft.extracurriculars, (next) =>
                        setDraft({ ...draft, extracurriculars: next })
                      )}
                      className={`p-4 sm:p-5 border bg-[#151921] space-y-4 transition-colors ${
                        isDragHighlighted('extracurriculars', idx) ? 'border-[#8EB2DC]' : 'border-[#222833]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-editorial text-lg sm:text-xl font-medium text-[#F2F4F7] truncate">
                            {ext.title || 'Untitled'}
                          </p>
                          {!isOpen && (ext.category || ext.organization || ext.period) && (
                            <p className="mt-0.5 text-xs text-[#8890A0] truncate">
                              {[ext.category, ext.organization, ext.period].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleEditItem('extracurriculars', ext.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                              isOpen
                                ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                            }`}
                          >
                            {isOpen ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Done
                              </>
                            ) : (
                              <>
                                <Pencil className="w-3.5 h-3.5" /> Edit
                              </>
                            )}
                          </button>
                          {renderDragHandle('extracurriculars', idx, ext.title || 'activity')}
                          <button
                            type="button"
                            aria-label="Move activity up"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                extracurriculars: moveItem(draft.extracurriculars, idx, -1),
                              })
                            }
                            disabled={idx === 0}
                            className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Move activity down"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                extracurriculars: moveItem(draft.extracurriculars, idx, 1),
                              })
                            }
                            disabled={idx === draft.extracurriculars.length - 1}
                            className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete activity"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                extracurriculars: draft.extracurriculars.filter((x) => x.id !== ext.id),
                              })
                            }
                            className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="pt-4 border-t border-[#1D222C] space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <FieldInput
                              label="Title"
                              value={ext.title}
                              onChange={(val) => {
                                const next = [...draft.extracurriculars];
                                next[idx] = { ...ext, title: val };
                                setDraft({ ...draft, extracurriculars: next });
                              }}
                            />
                            <FieldInput
                              label="Category"
                              value={ext.category}
                              onChange={(val) => {
                                const next = [...draft.extracurriculars];
                                next[idx] = { ...ext, category: val };
                                setDraft({ ...draft, extracurriculars: next });
                              }}
                            />
                            <FieldInput
                              label="Period"
                              value={ext.period}
                              onChange={(val) => {
                                const next = [...draft.extracurriculars];
                                next[idx] = { ...ext, period: val };
                                setDraft({ ...draft, extracurriculars: next });
                              }}
                            />
                            <FieldInput
                              label="Organization"
                              value={ext.organization}
                              onChange={(val) => {
                                const next = [...draft.extracurriculars];
                                next[idx] = { ...ext, organization: val };
                                setDraft({ ...draft, extracurriculars: next });
                              }}
                            />
                          </div>
                          <FieldTextarea
                            label="Description"
                            rows={2}
                            value={ext.description}
                            onChange={(val) => {
                              const next = [...draft.extracurriculars];
                              next[idx] = { ...ext, description: val };
                              setDraft({ ...draft, extracurriculars: next });
                            }}
                          />
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FieldInput
                              label="Link Label"
                              value={ext.linkLabel}
                              onChange={(val) => {
                                const next = [...draft.extracurriculars];
                                next[idx] = { ...ext, linkLabel: val };
                                setDraft({ ...draft, extracurriculars: next });
                              }}
                            />
                            <FieldInput
                              label="Link URL"
                              value={ext.linkUrl}
                              onChange={(val) => {
                                const next = [...draft.extracurriculars];
                                next[idx] = { ...ext, linkUrl: val };
                                setDraft({ ...draft, extracurriculars: next });
                              }}
                            />
                          </div>
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => toggleEditItem('extracurriculars', ext.id)}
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
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const newId = `ext-${Date.now()}`;
                    setDraft({
                      ...draft,
                      extracurriculars: [
                        ...draft.extracurriculars,
                        {
                          id: newId,
                          category: 'Community',
                          title: 'New Initiative',
                          period: '2026',
                          organization: '',
                          description: '',
                          linkLabel: '',
                          linkUrl: '',
                        },
                      ],
                    });
                    openEditItem('extracurriculars', newId);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Activity
                </button>
              </div>
            </EditorSection>
          </div>
          );
        })()}

        {/* WORKS */}
        {activeTab === 'works' && (() => {
          const fallbackCats = ['Systems', 'Product', 'Open Source'];
          const baseCats =
            draft.profile.projectCategories && draft.profile.projectCategories.length > 0
              ? draft.profile.projectCategories
              : draft.profile.projectCategories === undefined
                ? fallbackCats
                : [];
          const categoryList = Array.from(
            new Set([
              ...baseCats.map((c) => c.trim()).filter(Boolean),
              ...draft.projects.map((p) => (p.category || '').trim()).filter(Boolean),
            ])
          );

          const addCategory = () => {
            const trimmed = newProjectCategory.trim().slice(0, 60);
            if (!trimmed || categoryList.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
              return;
            }
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                projectCategories: [...categoryList, trimmed],
              },
            });
            setNewProjectCategory('');
          };

          const renameCategory = (catIdx: number, nextRaw: string) => {
            const oldName = categoryList[catIdx];
            const nextName = nextRaw.trim().slice(0, 60);
            if (!nextName) {
              setEditingCat(null);
              return;
            }
            if (
              categoryList.some(
                (c, i) => i !== catIdx && c.toLowerCase() === nextName.toLowerCase()
              )
            ) {
              return;
            }
            const nextCats = categoryList.map((c, i) => (i === catIdx ? nextName : c));
            const nextProjects = draft.projects.map((p) =>
              p.category === oldName ? { ...p, category: nextName } : p
            );
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                projectCategories: nextCats,
              },
              projects: nextProjects,
            });
            setEditingCat(null);
          };

          const removeCategory = (catIdx: number) => {
            const removed = categoryList[catIdx];
            const nextCats = categoryList.filter((_, i) => i !== catIdx);
            const fallback = nextCats[0] || 'General';
            const nextProjects = draft.projects.map((p) =>
              p.category === removed ? { ...p, category: fallback } : p
            );
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                projectCategories: nextCats,
              },
              projects: nextProjects,
            });
            if (editingCat?.index === catIdx) setEditingCat(null);
          };

          const moveCategory = (catIdx: number, dir: -1 | 1) => {
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                projectCategories: moveItem(categoryList, catIdx, dir),
              },
            });
          };

          return (
          <div className="space-y-8">
            <EditorSection
              title="Project Categories"
              description="Add, rename, reorder, or remove the filter tabs shown on /portfolio (e.g. Systems, Product, Open Source)."
            >
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 pb-4 border-b border-[#1D222C]">
                <div className="flex-1">
                  <FieldInput
                    label="Add New Category"
                    value={newProjectCategory}
                    onChange={setNewProjectCategory}
                    placeholder="e.g. Research, AI / ML, Hardware"
                  />
                </div>
                <button
                  type="button"
                  onClick={addCategory}
                  disabled={!newProjectCategory.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#8EB2DC] text-[#0C0F14] text-sm font-semibold hover:bg-[#B4CCE9] disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" /> Add Category
                </button>
              </div>

              {categoryList.length === 0 ? (
                <p className="text-sm text-[#8890A0] py-2">No categories yet.</p>
              ) : (
                <div className="divide-y divide-[#222833] border-y border-[#222833]">
                  {categoryList.map((cat, catIdx) => {
                    const usageCount = draft.projects.filter((p) => p.category === cat).length;
                    const isEditing = editingCat?.index === catIdx;
                    return (
                      <div
                        key={cat}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        {isEditing ? (
                          <div className="flex-1 flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editingCat.value}
                              onChange={(e) =>
                                setEditingCat({ index: catIdx, value: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  renameCategory(catIdx, editingCat.value);
                                } else if (e.key === 'Escape') {
                                  setEditingCat(null);
                                }
                              }}
                              aria-label="Category name"
                              className="flex-1 min-w-[160px] bg-[#0C0F14] border border-[#8EB2DC] px-3 py-1.5 text-[15px] text-[#F2F4F7] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => renameCategory(catIdx, editingCat.value)}
                              className="px-3 py-1.5 bg-[#8EB2DC] text-[#0C0F14] text-sm font-semibold hover:bg-[#B4CCE9] cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCat(null)}
                              className="px-3 py-1.5 border border-[#222833] text-sm font-medium text-[#A8B0BE] hover:text-[#F2F4F7] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-baseline gap-3 min-w-0">
                            <span className="text-[15px] font-medium text-[#F2F4F7] truncate">
                              {cat}
                            </span>
                            <span className="font-tabular text-xs text-[#8890A0] shrink-0">
                              {usageCount} {usageCount === 1 ? 'project' : 'projects'}
                            </span>
                          </div>
                        )}

                        {!isEditing && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingCat({ index: catIdx, value: cat })}
                              className="px-2.5 py-1 border border-[#222833] text-xs font-medium text-[#8EB2DC] hover:border-[#8EB2DC] hover:bg-[#8EB2DC]/10 cursor-pointer mr-1"
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${cat} up`}
                              onClick={() => moveCategory(catIdx, -1)}
                              disabled={catIdx === 0}
                              className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${cat} down`}
                              onClick={() => moveCategory(catIdx, 1)}
                              disabled={catIdx === categoryList.length - 1}
                              className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${cat} category`}
                              onClick={() => removeCategory(catIdx)}
                              className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </EditorSection>

          <EditorSection
            title="Portfolio"
            description="Edit portfolio items shown on /portfolio and their full pages at /portfolio/:slug."
            action={
              <button
                type="button"
                onClick={() => {
                  const newId = `proj-${Date.now()}`;
                  setDraft({
                    ...draft,
                    projects: [
                      ...draft.projects,
                      {
                        id: newId,
                        slug: `project-${draft.projects.length + 1}`,
                        index: String(draft.projects.length + 1).padStart(2, '0'),
                        title: 'New Project',
                        subtitle: 'Concise subtitle',
                        year: String(new Date().getFullYear()),
                        category: categoryList[0] || 'General',
                        role: 'Engineer',
                        location: '',
                        stack: '',
                        coAuthors: '',
                        supervisor: '',
                        image: '',
                        imageAlt: '',
                        summary: '',
                        problem: '',
                        approach: '',
                        architecture: '',
                        outcome: '',
                        metrics: [],
                        findings: [],
                        liveUrl: '',
                        repoUrl: '',
                        publicationUrl: '',
                        linkedinPostUrl: '',
                      },
                    ],
                  });
                  openEditItem('projects', newId);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Project
              </button>
            }
          >
            <div className="space-y-3">
              {draft.projects.map((proj, idx) => {
                const isOpen = isEditingItem('projects', proj.id);
                return (
                <div
                  key={proj.id}
                  {...getDragTargetProps('projects', idx, draft.projects, (next) =>
                    setDraft({ ...draft, projects: next })
                  )}
                  className={`p-4 sm:p-5 border bg-[#151921] space-y-4 transition-colors ${
                    isDragHighlighted('projects', idx) ? 'border-[#8EB2DC]' : 'border-[#222833]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-editorial text-lg sm:text-xl font-medium text-[#F2F4F7] truncate">
                        {proj.title || 'Untitled Project'}
                      </p>
                      {!isOpen && (proj.category || proj.year || proj.subtitle) && (
                        <p className="mt-0.5 text-xs text-[#8890A0] truncate">
                          {[proj.category, proj.year, proj.subtitle].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleEditItem('projects', proj.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                          isOpen
                            ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                            : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                        }`}
                      >
                        {isOpen ? <><Check className="w-3.5 h-3.5" /> Done</> : <><Pencil className="w-3.5 h-3.5" /> Edit</>}
                      </button>
                      {renderDragHandle('projects', idx, proj.title || 'project')}
                      <button
                        type="button"
                        aria-label="Move project up"
                        onClick={() =>
                          setDraft({ ...draft, projects: moveItem(draft.projects, idx, -1) })
                        }
                        disabled={idx === 0}
                        className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move project down"
                        onClick={() =>
                          setDraft({ ...draft, projects: moveItem(draft.projects, idx, 1) })
                        }
                        disabled={idx === draft.projects.length - 1}
                        className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete project"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            projects: draft.projects.filter((p) => p.id !== proj.id),
                          })
                        }
                        className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                  <div className="pt-4 border-t border-[#1D222C] space-y-4">

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FieldInput
                      label="Title"
                      value={proj.title}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, title: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="URL Slug"
                      value={proj.slug}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, slug: slugify(val) };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldSelect
                      label="Category"
                      value={proj.category}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, category: val };
                        setDraft({ ...draft, projects: next });
                      }}
                      options={(categoryList.length > 0 ? categoryList : ['General']).map((c) => ({
                        label: c,
                        value: c,
                      }))}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <FieldInput
                      label="Year"
                      value={proj.year}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, year: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="Role"
                      value={proj.role}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, role: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="Location"
                      value={proj.location}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, location: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="Stack"
                      value={proj.stack}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, stack: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FieldInput
                      label="Co-authors (Optional)"
                      value={proj.coAuthors || ''}
                      placeholder="e.g. A. Rahman, M. Karim"
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, coAuthors: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="Supervisor (Optional)"
                      value={proj.supervisor || ''}
                      placeholder="e.g. Dr. Jane Doe"
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, supervisor: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                  </div>

                  <FieldInput
                    label="Subtitle"
                    value={proj.subtitle}
                    onChange={(val) => {
                      const next = [...draft.projects];
                      next[idx] = { ...proj, subtitle: val };
                      setDraft({ ...draft, projects: next });
                    }}
                  />

                  <ImageUploadField
                    label="Project Visual Plate"
                    value={proj.image}
                    previewClassName="w-36 h-20"
                    onChange={(val) => {
                      const next = [...draft.projects];
                      next[idx] = { ...proj, image: val };
                      setDraft({ ...draft, projects: next });
                    }}
                  />

                  <FieldTextarea
                    label="Summary"
                    rows={2}
                    value={proj.summary}
                    onChange={(val) => {
                      const next = [...draft.projects];
                      next[idx] = { ...proj, summary: val };
                      setDraft({ ...draft, projects: next });
                    }}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldTextarea
                      label="Problem"
                      rows={3}
                      value={proj.problem}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, problem: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldTextarea
                      label="Approach"
                      rows={3}
                      value={proj.approach}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, approach: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldTextarea
                      label="Architecture"
                      rows={3}
                      value={proj.architecture}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, architecture: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldTextarea
                      label="Outcome"
                      rows={3}
                      value={proj.outcome}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, outcome: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                  </div>
                  <p className="-mt-2 text-[13px] text-[#8890A0]">
                    Formatting: start a line with <code className="text-[#8EB2DC]">- </code>, <code className="text-[#8EB2DC]">* </code>, or <code className="text-[#8EB2DC]">• </code> to create bullet points. Press Enter for a new paragraph.
                  </p>

                  <div className="pt-2 border-t border-[#1D222C] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#A8B0BE]">
                          Findings &amp; Charts (Optional)
                        </p>
                        <p className="mt-0.5 text-[13px] text-[#8890A0]">
                          Add result figures, benchmark plots, or diagrams shown on the project page. Up to 12 images.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={(proj.findings || []).length >= 12}
                        onClick={() => {
                          const current = proj.findings || [];
                          if (current.length >= 12) return;
                          const next = [...draft.projects];
                          next[idx] = {
                            ...proj,
                            findings: [
                              ...current,
                              {
                                id: `fnd-${Date.now()}-${current.length + 1}`,
                                title: '',
                                image: '',
                                caption: '',
                              },
                            ],
                          };
                          setDraft({ ...draft, projects: next });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#8EB2DC]/55 text-xs font-medium text-[#8EB2DC] hover:bg-[#8EB2DC]/10 hover:border-[#8EB2DC] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Finding / Chart
                      </button>
                    </div>

                    {(proj.findings || []).length > 0 && (
                      <div className="space-y-3">
                        {(proj.findings || []).map((finding, fIdx) => {
                          const list = proj.findings || [];
                          const updateFindings = (nextFindings: typeof list) => {
                            const next = [...draft.projects];
                            next[idx] = { ...proj, findings: nextFindings };
                            setDraft({ ...draft, projects: next });
                          };
                          return (
                            <div
                              key={finding.id}
                              className="p-3.5 sm:p-4 border border-[#222833] bg-[#0C0F14] space-y-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-tabular text-xs font-medium text-[#8EB2DC]">
                                  Figure {String(fIdx + 1).padStart(2, '0')}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    aria-label="Move figure up"
                                    disabled={fIdx === 0}
                                    onClick={() => updateFindings(moveItem(list, fIdx, -1))}
                                    className="p-1 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Move figure down"
                                    disabled={fIdx === list.length - 1}
                                    onClick={() => updateFindings(moveItem(list, fIdx, 1))}
                                    className="p-1 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Delete figure"
                                    onClick={() =>
                                      updateFindings(list.filter((_, itemIdx) => itemIdx !== fIdx))
                                    }
                                    className="p-1 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <ImageUploadField
                                label="Chart / Finding Image"
                                value={finding.image}
                                previewClassName="w-32 h-20"
                                onChange={(val) => {
                                  const nextFindings = [...list];
                                  nextFindings[fIdx] = { ...finding, image: val };
                                  updateFindings(nextFindings);
                                }}
                              />

                              <FieldInput
                                label="Title / Label"
                                value={finding.title}
                                placeholder="e.g. Validation Accuracy Curve"
                                onChange={(val) => {
                                  const nextFindings = [...list];
                                  nextFindings[fIdx] = { ...finding, title: val };
                                  updateFindings(nextFindings);
                                }}
                              />

                              <FieldTextarea
                                label="Caption (Optional)"
                                rows={2}
                                value={finding.caption || ''}
                                placeholder="Key takeaway or methodology note for this figure"
                                onChange={(val) => {
                                  const nextFindings = [...list];
                                  nextFindings[fIdx] = { ...finding, caption: val };
                                  updateFindings(nextFindings);
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldInput
                      label="Live URL"
                      value={proj.liveUrl}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, liveUrl: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="Repository URL"
                      value={proj.repoUrl}
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, repoUrl: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="Publication URL (Optional)"
                      value={proj.publicationUrl || ''}
                      placeholder="https://doi.org/..."
                      onChange={(val) => {
                        const next = [...draft.projects];
                        next[idx] = { ...proj, publicationUrl: val };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                    <FieldInput
                      label="LinkedIn Post (Optional)"
                      value={proj.linkedinPostUrl || ''}
                      placeholder="https://www.linkedin.com/posts/... or embed <iframe>"
                      hint={(() => {
                        const raw = (proj.linkedinPostUrl || '').trim();
                        if (!raw) {
                          return 'Paste a LinkedIn post URL or its embed snippet to display on the project page.';
                        }
                        const parsed = parseLinkedInPost(raw);
                        if (parsed?.embedUrl) {
                          return 'LinkedIn post recognized — will embed directly and link to LinkedIn.';
                        }
                        if (parsed) {
                          return 'Valid LinkedIn link — will display as a link on the project page.';
                        }
                        return 'Enter a valid LinkedIn post URL or paste the LinkedIn embed <iframe> code.';
                      })()}
                      onChange={(val) => {
                        const parsed = parseLinkedInPost(val);
                        const next = [...draft.projects];
                        next[idx] = {
                          ...proj,
                          linkedinPostUrl: parsed?.canonicalUrl || val,
                        };
                        setDraft({ ...draft, projects: next });
                      }}
                    />
                  </div>
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => toggleEditItem('projects', proj.id)}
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
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  const newId = `proj-${Date.now()}`;
                  setDraft({
                    ...draft,
                    projects: [
                      ...draft.projects,
                      {
                        id: newId,
                        slug: `project-${draft.projects.length + 1}`,
                        index: String(draft.projects.length + 1).padStart(2, '0'),
                        title: 'New Project',
                        subtitle: 'Concise subtitle',
                        year: String(new Date().getFullYear()),
                        category: categoryList[0] || 'General',
                        role: 'Engineer',
                        location: '',
                        stack: '',
                        coAuthors: '',
                        supervisor: '',
                        image: '',
                        imageAlt: '',
                        summary: '',
                        problem: '',
                        approach: '',
                        architecture: '',
                        outcome: '',
                        metrics: [],
                        findings: [],
                        liveUrl: '',
                        repoUrl: '',
                        publicationUrl: '',
                        linkedinPostUrl: '',
                      },
                    ],
                  });
                  openEditItem('projects', newId);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Project
              </button>
            </div>
          </EditorSection>
          </div>
          );
        })()}

        {/* BLOG */}
        {activeTab === 'blog' && (() => {
          const fallbackBlogCats = ['Engineering', 'Systems', 'Notes'];
          const baseBlogCats =
            draft.profile.blogCategories && draft.profile.blogCategories.length > 0
              ? draft.profile.blogCategories
              : draft.profile.blogCategories === undefined
                ? fallbackBlogCats
                : [];
          const blogCategoryList = Array.from(
            new Set([
              ...baseBlogCats.map((c) => c.trim()).filter(Boolean),
              ...draft.posts.map((p) => (p.category || '').trim()).filter(Boolean),
            ])
          );

          const addBlogCategory = () => {
            const trimmed = newBlogCategory.trim().slice(0, 60);
            if (!trimmed || blogCategoryList.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
              return;
            }
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                blogCategories: [...blogCategoryList, trimmed],
              },
            });
            setNewBlogCategory('');
          };

          const renameBlogCategory = (catIdx: number, nextRaw: string) => {
            const oldName = blogCategoryList[catIdx];
            const nextName = nextRaw.trim().slice(0, 60);
            if (!nextName) {
              setEditingBlogCat(null);
              return;
            }
            if (
              blogCategoryList.some(
                (c, i) => i !== catIdx && c.toLowerCase() === nextName.toLowerCase()
              )
            ) {
              return;
            }
            const nextCats = blogCategoryList.map((c, i) => (i === catIdx ? nextName : c));
            const nextPosts = draft.posts.map((p) =>
              p.category === oldName ? { ...p, category: nextName } : p
            );
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                blogCategories: nextCats,
              },
              posts: nextPosts,
            });
            setEditingBlogCat(null);
          };

          const removeBlogCategory = (catIdx: number) => {
            const removed = blogCategoryList[catIdx];
            const nextCats = blogCategoryList.filter((_, i) => i !== catIdx);
            const fallback = nextCats[0] || 'Notes';
            const nextPosts = draft.posts.map((p) =>
              p.category === removed ? { ...p, category: fallback } : p
            );
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                blogCategories: nextCats,
              },
              posts: nextPosts,
            });
            if (editingBlogCat?.index === catIdx) setEditingBlogCat(null);
          };

          const moveBlogCategory = (catIdx: number, dir: -1 | 1) => {
            setDraft({
              ...draft,
              profile: {
                ...draft.profile,
                blogCategories: moveItem(blogCategoryList, catIdx, dir),
              },
            });
          };

          return (
          <div className="space-y-8">
            <EditorSection
              title="Blog Categories"
              description="Add, rename, reorder, or remove the topic tabs shown on /blog (e.g. Engineering, Systems, Notes)."
            >
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 pb-4 border-b border-[#1D222C]">
                <div className="flex-1">
                  <FieldInput
                    label="Add New Category"
                    value={newBlogCategory}
                    onChange={setNewBlogCategory}
                    placeholder="e.g. Essays, Tutorials, Research"
                  />
                </div>
                <button
                  type="button"
                  onClick={addBlogCategory}
                  disabled={!newBlogCategory.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#8EB2DC] text-[#0C0F14] text-sm font-semibold hover:bg-[#B4CCE9] disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" /> Add Category
                </button>
              </div>

              {blogCategoryList.length === 0 ? (
                <p className="text-sm text-[#8890A0] py-2">No categories yet.</p>
              ) : (
                <div className="divide-y divide-[#222833] border-y border-[#222833]">
                  {blogCategoryList.map((cat, catIdx) => {
                    const usageCount = draft.posts.filter((p) => p.category === cat).length;
                    const isEditing = editingBlogCat?.index === catIdx;
                    return (
                      <div
                        key={cat}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        {isEditing ? (
                          <div className="flex-1 flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editingBlogCat.value}
                              onChange={(e) =>
                                setEditingBlogCat({ index: catIdx, value: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  renameBlogCategory(catIdx, editingBlogCat.value);
                                } else if (e.key === 'Escape') {
                                  setEditingBlogCat(null);
                                }
                              }}
                              aria-label="Blog category name"
                              className="flex-1 min-w-[160px] bg-[#0C0F14] border border-[#8EB2DC] px-3 py-1.5 text-[15px] text-[#F2F4F7] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => renameBlogCategory(catIdx, editingBlogCat.value)}
                              className="px-3 py-1.5 bg-[#8EB2DC] text-[#0C0F14] text-sm font-semibold hover:bg-[#B4CCE9] cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingBlogCat(null)}
                              className="px-3 py-1.5 border border-[#222833] text-sm font-medium text-[#A8B0BE] hover:text-[#F2F4F7] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-baseline gap-3 min-w-0">
                            <span className="text-[15px] font-medium text-[#F2F4F7] truncate">
                              {cat}
                            </span>
                            <span className="font-tabular text-xs text-[#8890A0] shrink-0">
                              {usageCount} {usageCount === 1 ? 'article' : 'articles'}
                            </span>
                          </div>
                        )}

                        {!isEditing && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingBlogCat({ index: catIdx, value: cat })}
                              className="px-2.5 py-1 border border-[#222833] text-xs font-medium text-[#8EB2DC] hover:border-[#8EB2DC] hover:bg-[#8EB2DC]/10 cursor-pointer mr-1"
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${cat} up`}
                              onClick={() => moveBlogCategory(catIdx, -1)}
                              disabled={catIdx === 0}
                              className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${cat} down`}
                              onClick={() => moveBlogCategory(catIdx, 1)}
                              disabled={catIdx === blogCategoryList.length - 1}
                              className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${cat} category`}
                              onClick={() => removeBlogCategory(catIdx)}
                              className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </EditorSection>

            <BlogAdminTab
              posts={draft.posts}
              categories={blogCategoryList}
              onChange={(posts) => setDraft({ ...draft, posts })}
            />
            <EditorSection
              title="Reader Comments"
              description="Moderate comments posted on published blog articles."
            >
              {comments.length === 0 ? (
                <p className="text-sm text-[#8890A0] py-2">No reader comments yet.</p>
              ) : (
                <div className="divide-y divide-[#222833] border-y border-[#222833]">
                  {comments.map((cmt) => (
                    <div key={cmt.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-[15px] text-[#F2F4F7] font-semibold">
                          {cmt.name}
                          <span className="mx-2 text-[#4B5466]">·</span>
                          <span className="font-tabular text-sm font-medium text-[#8EB2DC]">
                            /blog/{cmt.postSlug}
                          </span>
                        </p>
                        <p className="text-sm text-[#A8B0BE] font-tabular">
                          {new Date(cmt.createdAt).toLocaleString()}
                        </p>
                        <p className="pt-1.5 text-[15px] text-[#F2F4F7]/95 whitespace-pre-wrap max-w-[68ch]">
                          {cmt.content}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(cmt.id)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#4D2339] text-sm font-medium text-[#D97878] hover:bg-[#2B1221] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </EditorSection>
          </div>
          );
        })()}

        {/* ARCHIVE */}
        {activeTab === 'archive' && (() => {
          type AlbumEntry = {
            key: string;
            name: string;
            description: string;
            itemIndices: number[];
            anchorId: string;
          };

          const albumMap = new Map<string, AlbumEntry>();
          draft.gallery.forEach((item, flatIdx) => {
            const name = (item.album || '').trim();
            const key = name || '__general__';
            const existing = albumMap.get(key);
            if (existing) {
              existing.itemIndices.push(flatIdx);
              if (!existing.description && (item.albumDescription || '').trim()) {
                existing.description = (item.albumDescription || '').trim();
              }
            } else {
              albumMap.set(key, {
                key,
                name,
                description: item.albumDescription || '',
                itemIndices: [flatIdx],
                anchorId: item.id,
              });
            }
          });
          const albumGroups = Array.from(albumMap.values());

          const createAlbumEntry = () => {
            const trimmedName = newAlbumName.trim().slice(0, 80);
            const trimmedDesc = newAlbumDescription.trim().slice(0, 600);
            if (!trimmedName) return;
            const newId = `gal-${Date.now()}`;
            setDraft({
              ...draft,
              gallery: [
                ...draft.gallery,
                {
                  id: newId,
                  title: '',
                  album: trimmedName,
                  albumDescription: trimmedDesc,
                  location: '',
                  year: String(new Date().getFullYear()),
                  medium: '',
                  camera: '',
                  caption: '',
                  image: '',
                  imageAlt: '',
                  aspect: 'landscape',
                },
              ],
            });
            setNewAlbumName('');
            setNewAlbumDescription('');
            setShowNewAlbum(false);
            openEditItem('albums', newId);
            openEditItem('gallery', newId);
          };

          const updateAlbumMeta = (
            indices: number[],
            patch: { album?: string; albumDescription?: string }
          ) => {
            const indexSet = new Set(indices);
            setDraft({
              ...draft,
              gallery: draft.gallery.map((g, i) => (indexSet.has(i) ? { ...g, ...patch } : g)),
            });
          };

          const swapGalleryIndices = (a: number, b: number) => {
            const next = [...draft.gallery];
            const temp = next[a];
            next[a] = next[b];
            next[b] = temp;
            setDraft({ ...draft, gallery: next });
          };

          const reorderAlbums = (nextGroups: AlbumEntry[]) => {
            const nextGallery = nextGroups.flatMap((g) =>
              g.itemIndices.map((i) => draft.gallery[i])
            );
            setDraft({ ...draft, gallery: nextGallery });
          };

          const newAlbumForm = (
            <div className="p-4 sm:p-5 border border-[#8EB2DC]/40 bg-[#0C0F14] space-y-4">
              <FieldInput
                label="New Album Name"
                value={newAlbumName}
                onChange={setNewAlbumName}
                placeholder="e.g. Coastal & Twilight"
              />
              <FieldTextarea
                label="Album Description"
                rows={2}
                value={newAlbumDescription}
                onChange={setNewAlbumDescription}
                placeholder="Brief description shown under the album thumbnail and header."
              />
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={createAlbumEntry}
                  disabled={!newAlbumName.trim()}
                  className="px-4 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-semibold hover:bg-[#B4CCE9] disabled:opacity-40 cursor-pointer"
                >
                  Create Album
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewAlbum(false);
                    setNewAlbumName('');
                    setNewAlbumDescription('');
                  }}
                  className="px-3.5 py-2 border border-[#222833] text-sm font-medium text-[#A8B0BE] hover:text-[#F2F4F7] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          );

          return (
          <div className="space-y-8">
            <EditorSection
              title="Gallery (Albums)"
              description="Each album shows as a single thumbnail on /archive. Add photos and captions inside each album."
              action={
                <button
                  type="button"
                  onClick={() => {
                    if (showNewAlbum && newAlbumAnchor === 'top') {
                      setShowNewAlbum(false);
                    } else {
                      setNewAlbumAnchor('top');
                      setShowNewAlbum(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Album
                </button>
              }
            >
              {showNewAlbum && newAlbumAnchor === 'top' && newAlbumForm}

              {albumGroups.length === 0 ? (
                <p className="text-sm text-[#8890A0] py-2">No albums yet. Click Add Album to create one.</p>
              ) : (
                <div className="space-y-4">
                  {albumGroups.map((group, groupIdx) => {
                    const isAlbumOpen = isEditingItem('albums', group.anchorId);
                    const coverImage =
                      group.itemIndices.map((i) => draft.gallery[i].image).find(Boolean) || '';
                    const handleAddImage = () => {
                      const newId = `gal-${Date.now()}`;
                      setDraft({
                        ...draft,
                        gallery: [
                          ...draft.gallery,
                          {
                            id: newId,
                            title: '',
                            album: group.name,
                            albumDescription: group.description,
                            location: '',
                            year: String(new Date().getFullYear()),
                            medium: '',
                            camera: '',
                            caption: '',
                            image: '',
                            imageAlt: '',
                            aspect: 'landscape',
                          },
                        ],
                      });
                      openEditItem('albums', group.anchorId);
                      openEditItem('gallery', newId);
                    };

                    return (
                    <div
                      key={group.anchorId}
                      {...getDragTargetProps('albums', groupIdx, albumGroups, reorderAlbums)}
                      className={`p-4 sm:p-5 border bg-[#151921] space-y-4 transition-colors ${
                        isDragHighlighted('albums', groupIdx)
                          ? 'border-[#8EB2DC]'
                          : 'border-[#222833]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {!isAlbumOpen && coverImage && (
                            <img
                              src={coverImage}
                              alt=""
                              className="w-12 h-9 object-cover border border-[#222833] bg-[#0C0F14] shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2.5 min-w-0">
                              <h3 className="font-editorial text-lg sm:text-xl font-medium text-[#F2F4F7] truncate">
                                {group.name || 'General'}
                              </h3>
                              <span className="font-tabular text-xs font-medium text-[#8EB2DC] shrink-0">
                                {group.itemIndices.length}{' '}
                                {group.itemIndices.length === 1 ? 'photo' : 'photos'}
                              </span>
                            </div>
                            {!isAlbumOpen && group.description && (
                              <p className="mt-0.5 text-xs text-[#8890A0] truncate">
                                {group.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleEditItem('albums', group.anchorId)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                              isAlbumOpen
                                ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                            }`}
                          >
                            {isAlbumOpen ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Done
                              </>
                            ) : (
                              <>
                                <Pencil className="w-3.5 h-3.5" /> Edit
                              </>
                            )}
                          </button>
                          {renderDragHandle('albums', groupIdx, group.name || 'album')}
                          <button
                            type="button"
                            aria-label="Move album up"
                            onClick={() => reorderAlbums(moveItem(albumGroups, groupIdx, -1))}
                            disabled={groupIdx === 0}
                            className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Move album down"
                            onClick={() => reorderAlbums(moveItem(albumGroups, groupIdx, 1))}
                            disabled={groupIdx === albumGroups.length - 1}
                            className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          {isAlbumOpen && (
                            <button
                              type="button"
                              onClick={handleAddImage}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 ml-1 border border-[#8EB2DC]/60 text-[#8EB2DC] text-xs sm:text-sm font-medium hover:bg-[#8EB2DC]/10 hover:border-[#8EB2DC] cursor-pointer"
                            >
                              <Plus className="w-4 h-4" /> Add Image
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label="Delete album"
                            onClick={() => {
                              const idsToRemove = new Set(
                                group.itemIndices.map((i) => draft.gallery[i].id)
                              );
                              setDraft({
                                ...draft,
                                gallery: draft.gallery.filter((g) => !idsToRemove.has(g.id)),
                              });
                            }}
                            className={
                              isAlbumOpen
                                ? 'inline-flex items-center gap-1.5 px-3 py-1.5 ml-1 border border-[#4D2339] text-xs sm:text-sm font-medium text-[#D97878] hover:bg-[#2B1221] cursor-pointer'
                                : 'p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer'
                            }
                          >
                            <Trash2 className="w-4 h-4" />
                            {isAlbumOpen && 'Delete Album'}
                          </button>
                        </div>
                      </div>

                      {isAlbumOpen && (
                        <div className="pt-4 border-t border-[#1D222C] space-y-5">
                          <div className="grid grid-cols-1 gap-4">
                            <FieldInput
                              label="Album Name"
                              value={group.name}
                              placeholder="e.g. Coastal & Twilight"
                              onChange={(val) => updateAlbumMeta(group.itemIndices, { album: val })}
                            />
                            <FieldTextarea
                              label="Album Description"
                              rows={2}
                              value={group.description}
                              placeholder="Shown beneath the album thumbnail and inside the album header."
                              onChange={(val) =>
                                updateAlbumMeta(group.itemIndices, { albumDescription: val })
                              }
                            />
                          </div>

                          <div className="space-y-3 pt-1">
                            {group.itemIndices.map((flatIdx, idxInAlbum) => {
                              const item = draft.gallery[flatIdx];
                              const isPhotoOpen = isEditingItem('gallery', item.id);
                              return (
                                <div
                                  key={item.id}
                                  {...getDragTargetProps('gallery', flatIdx, draft.gallery, (next) =>
                                    setDraft({ ...draft, gallery: next })
                                  )}
                                  className={`p-4 border bg-[#0C0F14] space-y-4 transition-colors ${
                                    isDragHighlighted('gallery', flatIdx)
                                      ? 'border-[#8EB2DC]'
                                      : 'border-[#222833]'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                      {!isPhotoOpen && item.image && (
                                        <img
                                          src={item.image}
                                          alt=""
                                          className="w-10 h-10 object-cover border border-[#222833] bg-[#151921] shrink-0"
                                        />
                                      )}
                                      <div className="min-w-0 flex-1">
                                        <span className="font-tabular text-sm font-medium text-[#A8B0BE]">
                                          Image {String(idxInAlbum + 1).padStart(2, '0')}
                                        </span>
                                        {!isPhotoOpen && (
                                          <p className="mt-0.5 text-xs text-[#8890A0] truncate">
                                            {item.caption ||
                                              (item.image
                                                ? item.aspect === 'portrait'
                                                  ? 'Portrait (4:5)'
                                                  : 'Landscape (4:3)'
                                                : 'No photo uploaded yet')}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => toggleEditItem('gallery', item.id)}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                                          isPhotoOpen
                                            ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                            : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                                        }`}
                                      >
                                        {isPhotoOpen ? (
                                          <>
                                            <Check className="w-3.5 h-3.5" /> Done
                                          </>
                                        ) : (
                                          <>
                                            <Pencil className="w-3.5 h-3.5" /> Edit
                                          </>
                                        )}
                                      </button>
                                      {renderDragHandle(
                                        'gallery',
                                        flatIdx,
                                        `${group.name || 'album'} image ${idxInAlbum + 1}`
                                      )}
                                      <button
                                        type="button"
                                        aria-label="Move image up"
                                        onClick={() =>
                                          swapGalleryIndices(
                                            flatIdx,
                                            group.itemIndices[idxInAlbum - 1]
                                          )
                                        }
                                        disabled={idxInAlbum === 0}
                                        className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowUp className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label="Move image down"
                                        onClick={() =>
                                          swapGalleryIndices(
                                            flatIdx,
                                            group.itemIndices[idxInAlbum + 1]
                                          )
                                        }
                                        disabled={idxInAlbum === group.itemIndices.length - 1}
                                        className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowDown className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label="Delete image"
                                        onClick={() =>
                                          setDraft({
                                            ...draft,
                                            gallery: draft.gallery.filter((g) => g.id !== item.id),
                                          })
                                        }
                                        className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>

                                  {isPhotoOpen && (
                                    <div className="pt-4 border-t border-[#1D222C] space-y-4">
                                      <ImageUploadField
                                        label="Photo"
                                        value={item.image}
                                        previewClassName={
                                          item.aspect === 'portrait' ? 'w-20 h-28' : 'w-32 h-24'
                                        }
                                        onChange={(val) => {
                                          const next = [...draft.gallery];
                                          next[flatIdx] = { ...item, image: val };
                                          setDraft({ ...draft, gallery: next });
                                        }}
                                      />

                                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                                        <FieldSelect
                                          label="Aspect"
                                          value={item.aspect}
                                          onChange={(val) => {
                                            const next = [...draft.gallery];
                                            next[flatIdx] = {
                                              ...item,
                                              aspect: val as 'landscape' | 'portrait',
                                            };
                                            setDraft({ ...draft, gallery: next });
                                          }}
                                          options={[
                                            { label: 'Landscape (4:3)', value: 'landscape' },
                                            { label: 'Portrait (4:5)', value: 'portrait' },
                                          ]}
                                        />
                                        <div className="md:col-span-3">
                                          <FieldTextarea
                                            label="Caption"
                                            rows={2}
                                            value={item.caption}
                                            placeholder="Optional note shown beneath the image and in the fullscreen viewer."
                                            onChange={(val) => {
                                              const next = [...draft.gallery];
                                              next[flatIdx] = { ...item, caption: val };
                                              setDraft({ ...draft, gallery: next });
                                            }}
                                          />
                                        </div>
                                      </div>
                                      <div className="pt-1 flex justify-end">
                                        <button
                                          type="button"
                                          onClick={() => toggleEditItem('gallery', item.id)}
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

                          <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={handleAddImage}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#8EB2DC]/60 text-[#8EB2DC] text-sm font-medium hover:bg-[#8EB2DC]/10 hover:border-[#8EB2DC] cursor-pointer"
                            >
                              <Plus className="w-4 h-4" /> Add Image
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleEditItem('albums', group.anchorId)}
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
              )}

              {showNewAlbum && newAlbumAnchor === 'bottom' && newAlbumForm}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (showNewAlbum && newAlbumAnchor === 'bottom') {
                      setShowNewAlbum(false);
                    } else {
                      setNewAlbumAnchor('bottom');
                      setShowNewAlbum(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Album
                </button>
              </div>
            </EditorSection>

            {(() => {
              const musicList = draft.profile.music || [];
              const updateMusicList = (nextMusic: typeof musicList) =>
                setDraft({
                  ...draft,
                  profile: {
                    ...draft.profile,
                    music: nextMusic.slice(0, 6),
                  },
                });

              const handleAddTrack = () => {
                const newId = `mus-${Date.now()}`;
                updateMusicList([
                  ...musicList,
                  {
                    id: newId,
                    spotifyUrl: '',
                    note: '',
                  },
                ]);
                openEditItem('music', newId);
              };

              return (
                <EditorSection
                  title="Recently Playing (Music)"
                  description="Add up to 6 Spotify tracks, albums, or playlists to play on-site previews in /archive."
                  action={
                    <button
                      type="button"
                      disabled={musicList.length >= 6}
                      onClick={handleAddTrack}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Track ({musicList.length}/6)
                    </button>
                  }
                >
                  {musicList.length === 0 ? (
                    <p className="text-sm text-[#8890A0]">
                      No music tracks yet. Click &ldquo;Add Track&rdquo; and paste any open.spotify.com share link.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {musicList.map((track, idx) => {
                        const parsed = parseSpotifyLink(track.spotifyUrl);
                        const isOpen = isEditingItem('music', track.id);
                        return (
                          <div
                            key={track.id}
                            {...getDragTargetProps('music', idx, musicList, updateMusicList)}
                            className={`p-4 sm:p-5 border bg-[#151921] space-y-4 transition-colors ${
                              isDragHighlighted('music', idx) ? 'border-[#8EB2DC]' : 'border-[#222833]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <span className="font-tabular text-sm font-medium text-[#8EB2DC] shrink-0">
                                  Track {String(idx + 1).padStart(2, '0')}
                                </span>
                                <span className="text-xs font-medium text-[#8890A0] truncate">
                                  {parsed
                                    ? `Spotify ${parsed.type} ready for preview${!isOpen && track.note ? ` · ${track.note}` : ''}`
                                    : track.spotifyUrl.trim()
                                      ? 'Invalid Spotify URL — use open.spotify.com/track/...'
                                      : 'Paste a Spotify share link'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleEditItem('music', track.id)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                                    isOpen
                                      ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                                      : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                                  }`}
                                >
                                  {isOpen ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" /> Done
                                    </>
                                  ) : (
                                    <>
                                      <Pencil className="w-3.5 h-3.5" /> Edit
                                    </>
                                  )}
                                </button>
                                {renderDragHandle('music', idx, `track ${idx + 1}`)}
                                <button
                                  type="button"
                                  aria-label="Move track up"
                                  onClick={() => updateMusicList(moveItem(musicList, idx, -1))}
                                  disabled={idx === 0}
                                  className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Move track down"
                                  onClick={() => updateMusicList(moveItem(musicList, idx, 1))}
                                  disabled={idx === musicList.length - 1}
                                  className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete track"
                                  onClick={() => updateMusicList(musicList.filter((m) => m.id !== track.id))}
                                  className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div className="pt-4 border-t border-[#1D222C] grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FieldInput
                                  label="Spotify Share Link"
                                  type="url"
                                  value={track.spotifyUrl}
                                  placeholder="https://open.spotify.com/track/..."
                                  onChange={(val) => {
                                    const next = [...musicList];
                                    next[idx] = { ...track, spotifyUrl: val };
                                    updateMusicList(next);
                                  }}
                                />
                                <FieldInput
                                  label="Note (Optional)"
                                  value={track.note || ''}
                                  placeholder="e.g. On repeat while building"
                                  onChange={(val) => {
                                    const next = [...musicList];
                                    next[idx] = { ...track, note: val };
                                    updateMusicList(next);
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={musicList.length >= 6}
                      onClick={handleAddTrack}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Track ({musicList.length}/6)
                    </button>
                  </div>
                </EditorSection>
              );
            })()}
          </div>
          );
        })()}

        {/* CONTACT & INBOX */}
        {activeTab === 'contact' && (
          <div className="space-y-8">
            <EditorSection
              title="Visitor Inquiries"
              description="Messages submitted through the /contact form."
            >
              {messages.length === 0 ? (
                <p className="text-sm text-[#8890A0] py-4">No inquiries received yet.</p>
              ) : (
                <div className="divide-y divide-[#222833] border-y border-[#222833]">
                  {messages.map((msg) => (
                    <div key={msg.id} className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <p className="text-[15px] text-[#F2F4F7] font-semibold">
                          {msg.subject}
                          <span className="mx-2 text-[#4B5466]">·</span>
                          <span className="text-[#8EB2DC] font-medium">{msg.name}</span>
                        </p>
                        <p className="text-sm text-[#A8B0BE] font-tabular">
                          {msg.email} · {new Date(msg.createdAt).toLocaleString()}
                        </p>
                        <p className="pt-2 text-[15px] leading-[1.65] text-[#F2F4F7]/95 max-w-[68ch] whitespace-pre-wrap">
                          {msg.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMsg(msg.id)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#4D2339] text-sm font-medium text-[#D97878] hover:bg-[#2B1221] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </EditorSection>

            <EditorSection title="Contact Page Details">
              <FieldInput
                label="Headline"
                value={draft.contact.headline}
                onChange={(val) =>
                  setDraft({ ...draft, contact: { ...draft.contact, headline: val } })
                }
              />
              <FieldTextarea
                label="Lead Paragraph"
                rows={2}
                value={draft.contact.lead}
                onChange={(val) =>
                  setDraft({ ...draft, contact: { ...draft.contact, lead: val } })
                }
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldInput
                  label="Email Address"
                  type="email"
                  value={draft.contact.email}
                  onChange={(val) =>
                    setDraft({ ...draft, contact: { ...draft.contact, email: val } })
                  }
                />
                <FieldInput
                  label="Response Note"
                  value={draft.contact.responseNote}
                  onChange={(val) =>
                    setDraft({ ...draft, contact: { ...draft.contact, responseNote: val } })
                  }
                />
                <FieldInput
                  label="Location / Timezone Note"
                  value={draft.contact.locationNote}
                  onChange={(val) =>
                    setDraft({ ...draft, contact: { ...draft.contact, locationNote: val } })
                  }
                />
              </div>
              <div className="pt-4 border-t border-[#1D222C] space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#A8B0BE]">Social Links</p>
                  <button
                    type="button"
                    onClick={() => {
                      const newId = `soc-${Date.now()}`;
                      setDraft({
                        ...draft,
                        contact: {
                          ...draft.contact,
                          socials: [
                            ...draft.contact.socials,
                            { id: newId, label: 'Link', href: 'https://' },
                          ],
                        },
                      });
                      openEditItem('socials', newId);
                    }}
                    className="text-sm font-medium text-[#8EB2DC] hover:text-[#F2F4F7] cursor-pointer"
                  >
                    + Add Link
                  </button>
                </div>
                {draft.contact.socials.map((soc, idx) => {
                  const isOpen = isEditingItem('socials', soc.id);
                  return (
                  <div
                    key={soc.id}
                    {...getDragTargetProps('socials', idx, draft.contact.socials, (next) =>
                      setDraft({ ...draft, contact: { ...draft.contact, socials: next } })
                    )}
                    className={`p-3 border bg-[#151921] space-y-3 transition-colors ${
                      isDragHighlighted('socials', idx) ? 'border-[#8EB2DC]' : 'border-[#222833]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#F2F4F7] truncate">
                          {soc.label || 'Untitled Link'}
                        </p>
                        {!isOpen && soc.href && (
                          <p className="mt-0.5 text-xs text-[#8890A0] truncate">{soc.href}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleEditItem('socials', soc.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap mr-1 ${
                            isOpen
                              ? 'border-[#8EB2DC] bg-[#8EB2DC]/12 text-[#8EB2DC]'
                              : 'border-[#222833] text-[#A8B0BE] hover:border-[#8EB2DC] hover:text-[#F2F4F7]'
                          }`}
                        >
                          {isOpen ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Done
                            </>
                          ) : (
                            <>
                              <Pencil className="w-3.5 h-3.5" /> Edit
                            </>
                          )}
                        </button>
                        {renderDragHandle('socials', idx, soc.label || 'social link')}
                        <button
                          type="button"
                          aria-label="Move link up"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              contact: {
                                ...draft.contact,
                                socials: moveItem(draft.contact.socials, idx, -1),
                              },
                            })
                          }
                          disabled={idx === 0}
                          className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move link down"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              contact: {
                                ...draft.contact,
                                socials: moveItem(draft.contact.socials, idx, 1),
                              },
                            })
                          }
                          disabled={idx === draft.contact.socials.length - 1}
                          className="p-1.5 text-[#8890A0] hover:text-[#F2F4F7] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete link"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              contact: {
                                ...draft.contact,
                                socials: draft.contact.socials.filter((s) => s.id !== soc.id),
                              },
                            })
                          }
                          className="p-1.5 text-[#8890A0] hover:text-[#D97878] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="pt-3 border-t border-[#1D222C] grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FieldInput
                          label="Label"
                          value={soc.label}
                          onChange={(val) => {
                            const next = [...draft.contact.socials];
                            next[idx] = { ...soc, label: val };
                            setDraft({ ...draft, contact: { ...draft.contact, socials: next } });
                          }}
                        />
                        <FieldInput
                          label="URL"
                          value={soc.href}
                          onChange={(val) => {
                            const next = [...draft.contact.socials];
                            next[idx] = { ...soc, href: val };
                            setDraft({ ...draft, contact: { ...draft.contact, socials: next } });
                          }}
                        />
                      </div>
                    )}
                  </div>
                  );
                })}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const newId = `soc-${Date.now()}`;
                      setDraft({
                        ...draft,
                        contact: {
                          ...draft.contact,
                          socials: [
                            ...draft.contact.socials,
                            { id: newId, label: 'Link', href: 'https://' },
                          ],
                        },
                      });
                      openEditItem('socials', newId);
                    }}
                    className="text-sm font-medium text-[#8EB2DC] hover:text-[#F2F4F7] cursor-pointer"
                  >
                    + Add Link
                  </button>
                </div>
              </div>
            </EditorSection>
          </div>
        )}

        {/* SECURITY & BACKUP */}
        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <EditorSection
              title="Password & Access"
              description="Protected by verified Google account ownership plus a salted scrypt admin password stored in Firestore."
              action={
                <button
                  type="button"
                  onClick={handleLockConsole}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#302854] text-sm font-medium text-[#A8B0BE] hover:text-[#8EB2DC] hover:border-[#8EB2DC] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-4 h-4" />
                  Lock Console
                </button>
              }
            >
              <dl className="space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-[#1D222C]">
                  <dt className="text-[#A8B0BE] font-medium">Database</dt>
                  <dd className="font-tabular text-[#8EB2DC] break-all">{FIRESTORE_DATABASE_ID}</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-[#1D222C]">
                  <dt className="text-[#A8B0BE] font-medium">Authorized Owner</dt>
                  <dd className="font-tabular text-[#F2F4F7] break-all">{user?.email || ADMIN_EMAIL}</dd>
                </div>
              </dl>

              <form onSubmit={handleChangePassword} className="pt-4 border-t border-[#1D222C] space-y-4">
                <p className="text-sm text-[#F2F4F7] font-semibold">Change Admin Password</p>
                <FieldInput
                  label="Current Password"
                  type="password"
                  value={curPw}
                  onChange={setCurPw}
                  placeholder="Enter current password"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FieldInput
                    label="New Password"
                    type="password"
                    value={newPw}
                    onChange={setNewPw}
                    placeholder="Minimum 8 characters"
                  />
                  <FieldInput
                    label="Confirm New Password"
                    type="password"
                    value={newPwConfirm}
                    onChange={setNewPwConfirm}
                    placeholder="Re-enter new password"
                  />
                </div>
                {changePwStatus && (
                  <p
                    role="status"
                    className={`text-sm font-medium ${
                      changePwStatus.type === 'error' ? 'text-[#D97878]' : 'text-[#8EB2DC]'
                    }`}
                  >
                    {changePwStatus.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={changePwBusy}
                  className="px-4 py-2.5 bg-[#8EB2DC] text-[#0C0F14] text-sm font-medium hover:bg-[#B4CCE9] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {changePwBusy ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </EditorSection>

            <EditorSection
              title="JSON Backup & Restore"
              description="Download a full copy of every page or load a previous snapshot."
            >
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#302854] text-sm font-medium text-[#F2F4F7] hover:border-[#8EB2DC] hover:text-[#8EB2DC] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </div>
              <p className="text-sm text-[#A8B0BE] leading-[1.65]">
                Importing loads the snapshot into the editor for review. Nothing changes on the public site until you click Save Changes.
              </p>
            </EditorSection>
          </div>
        )}
      </div>
    </div>
  );
}
