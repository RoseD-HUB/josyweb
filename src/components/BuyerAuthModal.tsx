import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { JosyLogo } from './JosyLogo';

export function BuyerAuthModal() {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    authModalMode,
    signUpWithEmail,
    signInWithEmail,
    requestPasswordReset,
    signInWithGoogle,
  } = useStore();

  const [mode, setMode] = useState<'signup' | 'signin' | 'reset'>(authModalMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetSentMsg, setResetSentMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthModalOpen) {
      setMode(authModalMode);
      setErrorMsg(null);
      setResetSentMsg(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    }
  }, [isAuthModalOpen, authModalMode]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResetSentMsg(null);

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        const res = await requestPasswordReset(email.trim());
        if (!res.ok) {
          setErrorMsg(res.error || 'Unable to send reset link. Please check your email.');
        } else {
          setResetSentMsg(
            'If an account exists for that email address, a password reset link has been sent to your inbox.'
          );
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result =
        mode === 'signup'
          ? await signUpWithEmail(fullName.trim(), email.trim(), password)
          : await signInWithEmail(email.trim(), password);

      if (result.error) {
        setErrorMsg(result.error);
      } else {
        setIsAuthModalOpen(false);
        setFullName('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const u = await signInWithGoogle();
      if (u) {
        setIsAuthModalOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setIsAuthModalOpen(false)}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E4E4E0] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-5 border-b border-[#E4E4E0] flex items-center justify-between bg-[#FAFAFA]">
          <JosyLogo size="sm" />
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            aria-label="Close account dialog"
            className="p-1.5 text-[#52525B] hover:text-[#111113] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode Switch Tabs */}
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 border border-[#E4E4E0] p-1 bg-[#FAFAFA]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                }}
                className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#111113] text-white'
                    : 'text-[#52525B] hover:text-[#111113]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                }}
                className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#111113] text-white'
                    : 'text-[#52525B] hover:text-[#111113]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <div className="space-y-1">
            <h2 className="font-editorial text-2xl font-medium text-[#111113]">
              {mode === 'signup'
                ? 'Create Your Customer Account'
                : mode === 'reset'
                  ? 'Reset Your Password'
                  : 'Sign In to Josy Textile'}
            </h2>
            <p className="text-xs text-[#52525B] leading-relaxed">
              {mode === 'signup'
                ? 'Register with your email and password to complete checkout, submit custom measurements, and track your orders.'
                : mode === 'reset'
                  ? 'Enter your email address and we will send a password reset link.'
                  : 'Sign in with your email and password to place orders, submit studio requests, or track your order status.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed">
              {errorMsg}
            </div>
          )}

          {resetSentMsg && (
            <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{resetSentMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full border border-[#D4D4D8] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  maxLength={180}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-[#D4D4D8] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-medium text-[#52525B]">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMsg(null);
                        setResetSentMsg(null);
                      }}
                      className="text-[11px] text-[#1B365D] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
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
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-medium text-[#52525B] mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full border border-[#D4D4D8] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? mode === 'signup'
                  ? 'Creating Account...'
                  : mode === 'reset'
                    ? 'Sending Reset Link...'
                    : 'Signing In...'
                : mode === 'signup'
                  ? 'Create Account'
                  : mode === 'reset'
                    ? 'Send Password Reset Link'
                    : 'Sign In'}
            </button>
          </form>

          {mode === 'reset' ? (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setResetSentMsg(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B365D] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            </div>
          ) : (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-[#E4E4E0]" />
                <span className="px-3 text-[11px] text-[#71717A]">or</span>
                <div className="flex-1 border-t border-[#E4E4E0]" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-2.5 border border-[#D4D4D8] text-xs font-medium text-[#27272A] hover:border-[#111113] hover:text-[#111113] transition-colors cursor-pointer"
              >
                Continue with Google
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
