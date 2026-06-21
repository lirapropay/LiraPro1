import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AnimatedLogo } from '@/components/animated-logo';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import HCaptcha from '@hcaptcha/react-hcaptcha';

const HCAPTCHA_SITE_KEY = import.meta.env.VITE_HCAPTCHA_SITE_KEY as string | undefined
  ?? '10000000-ffff-ffff-ffff-000000000001';

export default function SignInPage() {
  const { signIn } = useAuth();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const [emailExists, setEmailExists] = useState<boolean | null>(null);
  const [emailChecking, setEmailChecking] = useState(false);
  const captchaRef = useRef<HCaptcha>(null);
  const emailCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [emailShimmer, setEmailShimmer] = useState(false);

  const checkEmail = useCallback(async (val: string) => {
    const trimmed = val.trim();
    if (!trimmed || !trimmed.includes('@') || !trimmed.includes('.')) {
      setEmailExists(null);
      return;
    }
    setEmailChecking(true);
    try {
      const res = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      if (res.ok) {
        const { exists } = await res.json() as { exists: boolean };
        setEmailExists(exists);
      }
    } catch { /* ignore */ }
    setEmailChecking(false);
  }, []);

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setEmailExists(null);
    if (emailCheckTimer.current) clearTimeout(emailCheckTimer.current);
    emailCheckTimer.current = setTimeout(() => {
      void checkEmail(e.target.value);
    }, 700);
  };

  useEffect(() => {
    return () => { if (emailCheckTimer.current) clearTimeout(emailCheckTimer.current); };
  }, []);

  useEffect(() => {
    setEmailShimmer(emailExists === true);
  }, [emailExists]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!captchaToken) {
      setError('يرجى إتمام التحقق من أنك لست روبوتاً');
      return;
    }
    setLoading(true);
    const { error: err } = await signIn(email.trim(), password, captchaToken);
    setLoading(false);
    if (err) {
      setError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      captchaRef.current?.resetCaptcha();
      setCaptchaToken('');
      return;
    }
    navigate('/app/home');
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background px-5 py-8" dir="rtl">
      <style>{`
        @keyframes email-slide-in {
          from { opacity: 0; transform: translateX(-10px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes shimmer-email {
          0%   { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        .email-tw-shimmer {
          background: linear-gradient(90deg, #16a34a 20%, #4ade80 45%, #bbf7d0 55%, #4ade80 65%, #16a34a 80%);
          background-size: 400% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent !important;
          animation: email-slide-in 0.3s ease-out, shimmer-email 3.5s linear 0.3s infinite;
          font-size: 0.875rem;
          line-height: 1.25rem;
          letter-spacing: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: block;
          max-width: 100%;
        }
        @keyframes dot-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-5px); opacity: 1; }
        }
        .captcha-dot { animation: dot-bounce 1.2s ease-in-out infinite; display: inline-block; }
        .captcha-dot:nth-child(2) { animation-delay: 0.2s; }
        .captcha-dot:nth-child(3) { animation-delay: 0.4s; }
      `}</style>

      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm"
      >
        <div className="flex justify-center mb-8">
          <div className="rounded-2xl px-5 py-3 border border-border shadow-sm bg-card">
            <AnimatedLogo fontSize="clamp(1.1rem, 4vw, 1.4rem)" />
          </div>
        </div>

        <div className="bg-card rounded-3xl p-6 shadow-sm border border-border">
          <h1 className="text-xl font-black text-foreground mb-1 text-center">تسجيل الدخول</h1>
          <p className="text-sm text-muted-foreground text-center mb-6">مرحباً بعودتك إلى LiraPro</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-sm font-semibold">البريد الإلكتروني</Label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  placeholder="example@email.com"
                  dir="ltr"
                  required
                  autoComplete="off"
                  className={`h-11 rounded-xl transition-all pr-9 ${
                    emailExists === true ? 'border-green-500 focus-visible:ring-green-400' : ''
                  }`}
                  style={
                    emailShimmer
                      ? { color: 'transparent', caretColor: '#22c55e', borderColor: '#16a34a', WebkitTextFillColor: 'transparent' }
                      : emailExists === true ? { borderColor: '#16a34a' } : {}
                  }
                />
                {/* Shimmer overlay — appears when email is recognised */}
                {emailShimmer && (
                  <div className="absolute inset-y-0 left-0 right-9 flex items-center pointer-events-none overflow-hidden"
                    style={{ paddingLeft: '12px' }}>
                    <span dir="ltr" className="email-tw-shimmer">{email}</span>
                  </div>
                )}
                {emailChecking && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
                  </div>
                )}
                {emailExists === true && !emailChecking && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="8" fill="#16a34a" opacity="0.2"/>
                      <path d="M4.5 8.5L6.5 10.5L11.5 5.5" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-sm font-semibold">كلمة المرور</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  required
                  className="h-11 rounded-xl pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* hCaptcha */}
            <div className="flex flex-col items-center gap-2">
              {!captchaLoaded && (
                <div className="flex flex-col items-center gap-2 py-2">
                  <p className="text-sm text-muted-foreground font-medium">جارِ التحقق</p>
                  <div className="flex gap-1.5">
                    <span className="captcha-dot w-2 h-2 rounded-full bg-primary/60" />
                    <span className="captcha-dot w-2 h-2 rounded-full bg-primary/60" />
                    <span className="captcha-dot w-2 h-2 rounded-full bg-primary/60" />
                  </div>
                </div>
              )}
              <div style={{ opacity: captchaLoaded ? 1 : 0, height: captchaLoaded ? 'auto' : 0, overflow: 'hidden' }}>
                <HCaptcha
                  ref={captchaRef}
                  sitekey={HCAPTCHA_SITE_KEY}
                  onVerify={token => setCaptchaToken(token)}
                  onExpire={() => setCaptchaToken('')}
                  onLoad={() => setCaptchaLoaded(true)}
                  languageOverride="ar"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-xl px-3 py-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || !captchaToken}
              className="h-12 rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'دخول'}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Link href="/forgot-password" className="text-sm text-muted-foreground hover:underline">
              نسيت كلمة المرور؟
            </Link>
          </div>
        </div>

        <div className="mt-4 text-center">
          <span className="text-sm text-muted-foreground">ليس لديك حساب؟ </span>
          <Link href="/sign-up" className="text-sm font-bold" style={{ color: '#D20073' }}>
            إنشاء حساب
          </Link>
        </div>

        <div className="mt-3 text-center">
          <Link href="/app/home" className="text-sm text-muted-foreground hover:underline">
            المتابعة كضيف
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
