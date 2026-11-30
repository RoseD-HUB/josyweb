import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { describeRedirectDestination } from '../lib/routes';
import { JosyLogo } from './JosyLogo';

interface CustomerAuthPageProps {
  initialMode: 'signin' | 'signup';
}

export function CustomerAuthPage({ initialMode }: CustomerAuthPageProps) {
  const {
    user,
    postLoginRedirect,
    navigateToPath,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    requestPasswordReset,
  } = useStore();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetSentMsg, setResetSentMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg(null);
    setResetSentMsg(null);
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      navigateToPath(postLoginRedirect || '/profile', { replace: true });
    }
  }, [user, postLoginRedirect, navigateToPath]);

  const destinationLabel = describeRedirectDestination(postLoginRedirect);

  const switchMode = (nextMode: 'signin' | 'signup' | 'reset') => {
    setMode(nextMode);
    setErrorMsg(null);
    setResetSentMsg(null);
    if (nextMode === 'signin') {
      navigateToPath('/login', { replace: true });
    } else if (nextMode === 'signup') {
      navigateToPath('/signup', { replace: true });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResetSentMsg(null);

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        const res = await requestPasswordReset(email.trim());
        if (!res.ok) {
          setErrorMsg(res.error || 'Could not send reset email. Please check the address.');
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
      const res =
        mode === 'signup'
          ? await signUpWithEmail(fullName.trim(), email.trim(), password)
          : await signInWithEmail(email.trim(), password);

      if (res.error) {
        setErrorMsg(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="bg-white border border-[#E4E4E0] shadow-sm p-7 sm:p-10 space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <JosyLogo variant="light" size="sm" />
          </div>
          <div className="space-y-1">
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#111113]">
              {mode === 'signup'
                ? 'Create Your Account'
                : mode === 'reset'
                  ? 'Reset Your Password'
                  : 'Sign In to Josy Textile'}
            </h1>
            <p className="text-xs text-[#52525B] leading-relaxed">
              {mode === 'signup'
                ? 'Register freely to complete checkout, submit custom measurements, and track your orders.'
                : mode === 'reset'
                  ? 'Enter your registered email address and we will send you a password reset link.'
                  : 'Sign in with your email and password to access checkout, saved measurements, and order tracking.'}
            </p>
          </div>
        </div>

        {destinationLabel && mode !== 'reset' && (
          <div className="p-3.5 bg-[#F8FAFC] border border-[#1B365D]/30 text-xs text-[#1B365D] leading-relaxed">
            Sign in or create an account to continue to <strong>{destinationLabel}</strong>. You will be returned there automatically.
          </div>
        )}

        {mode !== 'reset' && (
          <div className="grid grid-cols-2 border border-[#E4E4E0] p-1 bg-[#FAFAFA]">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-[#111113] text-white'
                  : 'text-[#52525B] hover:text-[#111113]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#111113] text-white'
                  : 'text-[#52525B] hover:text-[#111113]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        {resetSentMsg && (
          <div
            role="status"
            className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] flex items-start gap-2 leading-relaxed"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{resetSentMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-medium text-[#111113] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Adaeze Okafor"
                  className="w-full border border-[#D4D4D8] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#111113] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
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
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#111113]">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs text-[#1B365D] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  maxLength={128}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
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
              <label htmlFor="auth-confirm" className="block text-xs font-medium text-[#111113] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full border border-[#D4D4D8] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#111113]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#111113] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#1B365D] transition-colors disabled:opacity-60 cursor-pointer"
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
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => switchMode('signin')}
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
              onClick={() => void handleGoogle()}
              className="w-full py-2.5 border border-[#D4D4D8] text-xs font-medium text-[#27272A] hover:border-[#111113] hover:text-[#111113] transition-colors disabled:opacity-60 cursor-pointer"
            >
              Continue with Google
            </button>

            <p className="text-center text-xs text-[#71717A] pt-1">
              {mode === 'signin' ? (
                <>
                  New to Josy Textile?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="text-[#111113] font-medium underline underline-offset-4 cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-[#111113] font-medium underline underline-offset-4 cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
