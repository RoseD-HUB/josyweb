import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { JosyLogo } from './JosyLogo';

export function AdminLoginPage() {
  const {
    user,
    isAdmin,
    authReady,
    signInWithGoogle,
    signInWithEmail,
    signOutUser,
    navigateToPath,
  } = useStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authReady && isAdmin) {
      navigateToPath('/admin', { replace: true });
    }
  }, [authReady, isAdmin, navigateToPath]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await signInWithEmail(email.trim(), password);
      if (res.error) {
        setErrorMsg(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111113] flex flex-col justify-between">
      <div className="h-1 bg-[#1B365D]" />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-[#E4E4E0] shadow-lg p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <JosyLogo variant="light" size="sm" />
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#1B365D] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Restricted Operations</span>
              </p>
              <h1 className="font-editorial text-3xl font-medium text-[#111113]">
                Studio Administrator Sign In
              </h1>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Dedicated portal for authorized Josy Textile administrators to manage inventory, orders, and tailoring production.
              </p>
            </div>
          </div>

          {user && !isAdmin && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] space-y-3 text-xs text-[#991B1B]">
              <p className="font-semibold">Administrator Privileges Required</p>
              <p className="leading-relaxed">
                The account <strong className="font-mono">{user.email}</strong> is registered as a standard customer account and does not have Studio Administrator permissions.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-3.5 py-2 bg-[#991B1B] text-white text-xs font-medium hover:bg-[#7F1D1D] transition-colors cursor-pointer"
                >
                  Sign Out &amp; Switch Account
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPath('/')}
                  className="px-3.5 py-2 border border-[#991B1B] text-[#991B1B] text-xs font-medium hover:bg-white transition-colors cursor-pointer"
                >
                  Return to Storefront
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleGoogleSignIn()}
            className="w-full py-3 bg-[#1B365D] text-white text-xs font-medium tracking-wider uppercase flex items-center justify-center gap-2 hover:bg-[#111113] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'Authenticating...' : 'Continue with Authorized Google Account'}</span>
          </button>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-[#E4E4E0]" />
            <span className="px-3 text-[11px] text-[#71717A]">or administrator email</span>
            <div className="flex-1 border-t border-[#E4E4E0]" />
          </div>

          <form onSubmit={handleEmailSignIn} className="space-y-3.5">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#111113] mb-1">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={180}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@josytextile.com"
                  className="w-full border border-[#D4D4D8] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#111113] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  maxLength={128}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full border border-[#D4D4D8] pl-9 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#111113] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Verifying...' : 'Sign In to Admin Portal'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#E4E4E0] text-center">
            <button
              type="button"
              onClick={() => navigateToPath('/')}
              className="inline-flex items-center gap-1.5 text-xs text-[#52525B] hover:text-[#111113] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Josy Textile Storefront</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-[11px] text-[#71717A] border-t border-[#E4E4E0] bg-white">
        Josy Textile Operations · Isoko Road, Ughelli, Delta State, Nigeria
      </footer>
    </div>
  );
}
