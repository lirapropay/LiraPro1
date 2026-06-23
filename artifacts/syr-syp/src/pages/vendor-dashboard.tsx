import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'wouter';
import {
  ChevronLeft, Plus, Edit3, Trash2, Eye, TrendingUp, Star, BarChart2,
  MapPin, Loader2, CheckCircle, Check, X, AlertCircle, XCircle, RefreshCw, ExternalLink,
  Building2, Shield, ShieldOff, ChevronDown, ChevronUp, DollarSign, Camera, MessageCircle, Timer,
  Users, Megaphone, ArrowLeft, UserCheck, BadgeCheck, Clock, Share2, Download, Copy, Palette
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/auth-context';
import { useApp } from '@/context/app-context';
import { toast } from 'sonner';
import { GoldenBadge } from '@/components/golden-badge';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';

const QR_GRADIENTS: [string, string][] = [
  ['#003C32', '#1a5c3a'],
  ['#003C32', '#c9972b'],
  ['#1f2937', '#374151'],
  ['#0f172a', '#1e3a5f'],
  ['#ec4899', '#7c3aed'],
  ['#f97316', '#ef4444'],
  ['#0ea5e9', '#6366f1'],
  ['#22c55e', '#0ea5e9'],
  ['#7c3aed', '#a855f7'],
  ['#0f766e', '#0ea5e9'],
];

function LpLogoQr({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="30" cy="30" r="30" fill="white" />
      <path d="M 30 3 A 27 27 0 0 0 3 30 A 27 27 0 0 0 30 57 A 27 27 0 0 0 52 47" stroke="#1a5c3a" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M 52 47 A 27 27 0 0 0 57 30 A 27 27 0 0 0 30 3" stroke="#c9972b" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M 9 12 L 9 36 L 21 36" stroke="#1a5c3a" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 24 12 L 24 36" stroke="#c9972b" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M 24 12 Q 44 12 44 22 Q 44 32 24 32" stroke="#c9972b" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="25" y="41" width="4" height="10" rx="1.5" fill="#c9972b" />
      <rect x="31" y="37" width="4" height="14" rx="1.5" fill="#c9972b" />
      <rect x="37" y="33" width="4" height="18" rx="1.5" fill="#c9972b" />
    </svg>
  );
}

function EmptyRobotIcon() {
  const [gazeX, setGazeX] = useState(0);
  const [gazeY, setGazeY] = useState(0);
  const [eyeH, setEyeH] = useState(14);
  const cancelRef = useRef(false);

  useEffect(() => {
    cancelRef.current = false;
    const delay = (ms: number) => new Promise<void>(res => setTimeout(res, ms));
    const run = async () => {
      while (!cancelRef.current) {
        setGazeX(0); setGazeY(0);
        await delay(1000);
        if (cancelRef.current) break;
        setGazeX(0); setGazeY(3);
        await delay(1500);
        if (cancelRef.current) break;
        setGazeX(3); setGazeY(0);
        await delay(2000);
        if (cancelRef.current) break;
        setGazeX(-3); setGazeY(0);
        await delay(2000);
        if (cancelRef.current) break;
        setGazeX(0); setGazeY(0);
        await delay(400);
        if (cancelRef.current) break;
        setEyeH(2);
        await delay(130);
        if (cancelRef.current) break;
        setEyeH(14);
        await delay(130);
        if (cancelRef.current) break;
        await delay(5000);
      }
    };
    void run();
    return () => { cancelRef.current = true; };
  }, []);

  const eyeY = 29 + (14 - eyeH) / 2;

  return (
    <svg width="48" height="48" viewBox="0 0 72 72" style={{ filter: 'drop-shadow(0 4px 16px rgba(0,180,90,0.45))' }} aria-hidden="true">
      <defs>
        <linearGradient id="erBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%">
            <animate attributeName="stop-color"
              values="hsl(162,100%,10%);hsl(162,85%,28%);hsl(162,75%,44%);hsl(162,85%,28%);hsl(162,100%,10%)"
              dur="4s" repeatCount="indefinite" />
          </stop>
          <stop offset="55%" stopColor="rgba(0,200,120,0.96)" />
          <stop offset="100%">
            <animate attributeName="stop-color"
              values="hsl(162,75%,46%);hsl(162,90%,58%);hsl(162,100%,12%);hsl(162,90%,58%);hsl(162,75%,46%)"
              dur="4s" repeatCount="indefinite" />
          </stop>
        </linearGradient>
        <filter id="erEyeGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <rect x="8" y="8" width="56" height="56" rx="12" fill="url(#erBodyGrad)" stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" />
      <rect x="8" y="8" width="56" height="14" rx="12" fill="rgba(255,255,255,0.15)" />
      <rect x="16" y="22" width="40" height="28" rx="7" fill="rgba(2,14,8,0.94)" />
      <rect x="16" y="22" width="40" height="28" rx="7" fill="none" stroke="rgba(0,220,110,0.50)" strokeWidth="0.8" />
      <g transform={`translate(${gazeX}, ${gazeY})`} style={{ transition: 'transform 0.55s ease-in-out' }}>
        <rect x="22" y={eyeY} width="10" height={eyeH} rx="3" fill="white" opacity="0.96" filter="url(#erEyeGlow)" />
        <rect x="40" y={eyeY} width="10" height={eyeH} rx="3" fill="white" opacity="0.96" filter="url(#erEyeGlow)" />
      </g>
    </svg>
  );
}

const POLICY_SECTIONS = [
  {
    title: 'إذا تم تحديد خِيار السعر متغير بفترات متفاوتة يومياً تقريباً',
    bullets: [
      'يتم عرض ومشاركة مصدر الأسعار لكل سعر تضيفه من الفئات المحددة لمدة يومين.',
      'إذا لم تحدث سعرك بعد 24 ساعة من نشره يكتب على بطاقة المصدر الخاصة بك: "قد يكون السعر غير محدث".',
      'إذا لم تحدث سعرك بعد 48 ساعة من نشره يتم تعطيل عرض مصدرك ويتم إزالة سعرك واسم النشاط تلقائياً من قائمة المصدر مؤقتاً حتى تقوم بتحديث السعر.',
      'عند تحديثك للسعر يتم تفعيل عرض مصدرك بشكل تلقائي.',
    ],
  },
  {
    title: 'إذا تم تحديد خِيار السعر متغير بفترات متفاوتة أسبوعياً تقريباً',
    bullets: [
      'يتم عرض ومشاركة مصدر الأسعار لكل سعر تضيفه من الفئات المحددة لمدة 7 أيام.',
      'إذا لم تحدث سعرك بعد 5 أيام من نشره يكتب على بطاقة المصدر: "قد يكون السعر غير محدث".',
      'إذا لم تحدث سعرك بعد 7 أيام من نشره يتم تعطيل عرض مصدرك وإزالة سعرك واسم النشاط تلقائياً مؤقتاً.',
      'عند تحديثك للسعر يتم تفعيل عرض مصدرك بشكل تلقائي.',
    ],
  },
  {
    title: 'إذا تم تحديد خِيار السعر متغير بفترات متفاوتة شهرياً تقريباً',
    bullets: [
      'يتم عرض ومشاركة مصدر الأسعار لكل سعر تضيفه من الفئات المحددة لمدة 30 يوم.',
      'إذا لم تحدث سعرك بعد 15 يوم من نشره يكتب على بطاقة المصدر: "قد يكون السعر غير محدث".',
      'إذا لم تحدث سعرك بعد 30 يوم يتم تعطيل عرض مصدرك وإزالة سعرك واسم النشاط تلقائياً مؤقتاً.',
      'عند تحديثك للسعر يتم تفعيل عرض مصدرك بشكل تلقائي.',
    ],
  },
  {
    title: 'لماذا نقوم بإضافة هذه السياسات',
    bullets: [
      'نحن نريد ضمان عرض الأسعار بشكل دقيق ومحدث بانتظام لكي يطلع عليها المواطن السوري بشكل موثوق.',
      'هدفنا تسهيل اطلاع المواطن على جميع الأسعار بشكل سريع وسهل وموثوق حسب موقعه أو المحافظة المحددة من خلال مساهمتكم في نشر وتحديث الأسعار.',
      'عندما تقوم بالمساهمة في نشر الأسعار بشكل دقيق ومحدث دورياً، اعلم أن مساهمتك تعم بالفائدة إلى المجتمع السوري ولك أيضاً. وفقاً لدراساتنا هناك نسبة كبيرة جداً في الحصول على عملاء محتملين.',
    ],
  },
  {
    title: 'ميزة قيد الدراسة',
    bullets: [
      'نحن نقوم بدراسة جدوى ميزة جديدة لمزودي الأسعار قد تحقق لهم دخلاً إضافياً من خلال مساهمتهم.',
      'ملاحظة: الميزة قيد الدراسة وقد تكون غير مضمونة.',
      'لمزيد من المعلومات حول السياسات يرجى قراءة سياسة الخصوصية لمزودي الأسعار.',
    ],
  },
];

function PriceCountdownRow({ price }: { price: { expiresAt?: string; isExpired?: boolean; isStale?: boolean; updateFrequency?: string } }) {
  const [ms, setMs] = useState<number>(() => {
    if (!price.expiresAt) return 0;
    return Math.max(0, new Date(price.expiresAt).getTime() - Date.now());
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!price.expiresAt) return;
    const tick = () => setMs(Math.max(0, new Date(price.expiresAt!).getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [price.expiresAt]);

  const days  = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  const mins  = Math.floor((ms % 3600000) / 60000);
  const secs  = Math.floor((ms % 60000) / 1000);

  const isExpired  = !!price.isExpired || ms === 0;
  const isWithin3h = ms > 0 && ms <= 10800000;
  const isStale    = !isExpired && !!price.isStale;
  const numColor   = isExpired ? '#ef4444' : isWithin3h ? '#ef4444' : isStale ? '#f97316' : '#22c55e';

  return (
    <div className="flex flex-col items-start gap-0.5 px-0.5 mt-0.5">
      <div className="flex items-center gap-1.5">
        <Clock className="w-3 h-3 text-red-500 flex-shrink-0" />
        <span className="text-[9px] text-orange-500 font-bold">فترة عرض مصدر السعر المتبقية</span>
        <span className="text-[10px] font-black tabular-nums" style={{ color: numColor }} dir="ltr">
          {`${String(days).padStart(2,'0')}:${String(hours).padStart(2,'0')}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`}
        </span>
        <button type="button" onClick={() => setOpen(v => !v)} className="p-0.5 text-muted-foreground hover:text-foreground transition-colors">
          {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>
      {open && (
        <p className="text-[9px] text-muted-foreground pr-1">عند تحديث السعر يعاد ضبط الفترة الزمنية</p>
      )}
    </div>
  );
}

function PolicyModal({ onAccept, onAccept7Days, onClose }: {
  onAccept: () => void;
  onAccept7Days: () => void;
  onClose: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  return (
    <motion.div
      className="fixed inset-0 z-[120] flex items-end justify-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-md bg-card rounded-t-3xl shadow-2xl flex flex-col max-h-[92vh]"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 24, stiffness: 360, mass: 0.9 }}
      >
        {/* Header */}
        <div className="sticky top-0 bg-card px-4 pt-4 pb-3 border-b border-border rounded-t-3xl flex-shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: '#f59e0b18' }}>
              <AlertCircle className="w-5 h-5" style={{ color: '#f59e0b' }} />
            </div>
            <div className="flex-1">
              <h3 className="font-black text-sm leading-tight">يرجى قراءة هذه الصفحة بعناية قبل إضافة الأسعار</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">لضمان بقاء عرض أسعارك نشطة وموثوقة، يجب تحديثها بانتظام وفقاً للجدول الزمني التالي</p>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 hover:bg-secondary rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1 px-4 py-3 flex flex-col gap-4">
          {POLICY_SECTIONS.map((sec, i) => (
            <div key={i} className="rounded-2xl border border-border/60 p-3 flex flex-col gap-2">
              <h4 className="text-xs font-black text-foreground flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white flex-shrink-0" style={{ background: '#D20073' }}>{i + 1}</span>
                {sec.title}
              </h4>
              <ul className="flex flex-col gap-2 pr-2">
                {sec.bullets.map((b, bi) => {
                  const isNote = b.startsWith('ملاحظة');
                  return (
                    <li key={bi} className="flex items-start gap-1.5">
                      <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ background: isNote ? '#ef4444' : '#f97316' }} />
                      <span className={`text-sm font-bold leading-relaxed ${isNote ? 'text-red-500 dark:text-red-400' : 'text-foreground/85'}`}>{b}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {/* Privacy notice */}
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl p-4 text-sm font-medium text-amber-800 dark:text-amber-200 leading-relaxed border border-amber-200 dark:border-amber-800/40">
            بصفتك عضواً لدينا في تزويد الأسعار يجب عليك الموافقة والإقرار بسياسة الخصوصية لدينا والالتزام بها قبل المساهمة في إضافة الأسعار.
          </div>

          {/* Privacy policy link + checkbox */}
          <div className="flex flex-col gap-3">
            <a
              href="/app/privacy?vendor=1"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm font-bold text-primary underline underline-offset-2"
              onClick={e => e.stopPropagation()}
            >
              <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
              سياسة الخصوصية لمزودي الأسعار
            </a>

            <button
              type="button"
              onClick={() => setAgreed(v => !v)}
              className="flex items-start gap-2.5 text-right w-full"
            >
              <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${agreed ? 'bg-primary border-primary' : 'border-muted-foreground/60'}`}>
                {agreed && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
              </div>
              <p className="text-xs leading-relaxed text-foreground">
                أقر بأنني قرأت وفهمت سياسة الخصوصية لمزودي الأسعار وأوافق على الالتزام بها
              </p>
            </button>
          </div>
        </div>

        {/* Footer buttons */}
        <div className="flex-shrink-0 px-4 pb-4 pt-3 border-t border-border flex flex-col gap-2">
          <Button
            onClick={onAccept}
            disabled={!agreed}
            className="w-full h-11 font-black rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Check className="w-4 h-4 ml-2" strokeWidth={3} />
            القبول والمتابعة
          </Button>
          <button
            type="button"
            onClick={onAccept7Days}
            disabled={!agreed}
            className="w-full h-10 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
          >
            عدم العرض لمدة 7 أيام
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

const CATEGORIES: Record<string, string> = {
  currency: 'العملات والصرافة', gold: 'الذهب والمجوهرات', fuel: 'المحروقات',
  construction: 'مواد البناء', agriculture: 'المحاصيل الزراعية', vegetables: 'الخضار والفواكه',
  food: 'المواد الغذائية', feed: 'الأعلاف والثروة الحيوانية', meat: 'اللحوم',
  metals: 'المعادن', transport: 'النقل والشحن', electronics: 'الأجهزة والإلكترونيات',
  local_market: 'الأسواق المحلية', crypto: 'الكريبتو والعملات الرقمية',
};

const CURRENCY_LIST = [
  { code: 'USD', nameAr: 'دولار أمريكي',    flag: '🇺🇸' },
  { code: 'EUR', nameAr: 'يورو',             flag: '🇪🇺' },
  { code: 'TRY', nameAr: 'ليرة تركية',      flag: '🇹🇷' },
  { code: 'SAR', nameAr: 'ريال سعودي',      flag: '🇸🇦' },
  { code: 'AED', nameAr: 'درهم إماراتي',    flag: '🇦🇪' },
  { code: 'GBP', nameAr: 'جنيه إسترليني',  flag: '🇬🇧' },
  { code: 'CAD', nameAr: 'دولار كندي',      flag: '🇨🇦' },
  { code: 'CHF', nameAr: 'فرنك سويسري',    flag: '🇨🇭' },
  { code: 'JPY', nameAr: 'ين ياباني',       flag: '🇯🇵' },
  { code: 'JOD', nameAr: 'دينار أردني',     flag: '🇯🇴' },
  { code: 'EGP', nameAr: 'جنيه مصري',       flag: '🇪🇬' },
  { code: 'IQD', nameAr: 'دينار عراقي',     flag: '🇮🇶' },
  { code: 'KWD', nameAr: 'دينار كويتي',     flag: '🇰🇼' },
  { code: 'QAR', nameAr: 'ريال قطري',       flag: '🇶🇦' },
  { code: 'LBP', nameAr: 'ليرة لبنانية',    flag: '🇱🇧' },
  { code: 'SYP', nameAr: 'ليرة سورية',      flag: '🇸🇾' },
];
const FUEL_TYPES = ['بنزين أوكتان 95', 'بنزين أوكتان 90', 'ديزل', 'مازوت منزلي', 'غاز منزلي (LPG)'];
const GOLD_KARATS = ['14 قيراط', '16 قيراط', '18 قيراط', '21 قيراط', '24 قيراط'];
const CRYPTO_COINS = ['Bitcoin (BTC)', 'Ethereum (ETH)', 'Tether (USDT)', 'BNB', 'Ripple (XRP)', 'Solana (SOL)'];
const WEIGHT_UNITS = ['كغ', 'غرام', 'طن', 'قنطار', 'صندوق', 'كيس', 'قطعة', 'دزينة', 'رأس'];
const BUILD_UNITS = ['طن', 'م3', 'م2', 'متر', 'قطعة', 'حبة', 'كغ'];

interface VendorProfile {
  id: number;
  supabaseId?: string;
  businessName: string;
  category: string;
  governorate: string;
  city: string;
  trustScore: number;
  isActive: boolean;
  isGolden?: boolean;
  logoUrl?: string;
  isRestricted?: boolean;
  restrictedUntil?: string | null;
  restrictReason?: string;
}

interface VendorPrice {
  id: string;
  productNameAr: string;
  price: number;
  priceBuy: number | null;
  priceSell: number | null;
  unit: string;
  currency: string;
  governorate: string | null;
  notes: string | null;
  quantity: string | null;
  isActive: boolean;
  updatedAt: string;
  views: number;
  updateFrequency?: string;
  isStale?: boolean;
  isExpired?: boolean;
  expiresAt?: string;
}

interface VendorStats {
  trustScore: number;
  totalPrices: number;
  activePrices: number;
  needsUpdatePrices: number;
  disabledPrices: number;
  totalViews: number;
  businessName: string;
  category: string;
  governorate: string;
}

interface FollowerItem {
  id: string;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  isVerified: boolean;
  followedAt: string;
}


function TrustMeter({ score }: { score: number }) {
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">نسبة الموثوقية</span>
        <span className="font-black" style={{ color }}>{score}%</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <motion.div className="h-full rounded-full" style={{ background: color }}
          initial={{ width: 0 }} animate={{ width: `${score}%` }} transition={{ duration: 1, ease: 'easeOut' }} />
      </div>
    </div>
  );
}

function SimpleSelect({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(v => !v)}
        className="w-full border border-border rounded-xl px-3 py-2.5 text-sm bg-background focus:outline-none flex items-center justify-between gap-2 text-right">
        <span className={value ? 'text-foreground' : 'text-muted-foreground'}>{value || placeholder}</span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute z-[200] top-full mt-1 w-full bg-card border border-border rounded-xl shadow-xl overflow-hidden max-h-48 overflow-y-auto">
            {options.map(opt => (
              <button key={opt} type="button" onClick={() => { onChange(opt); setOpen(false); }}
                className={`w-full text-right px-3 py-2 text-sm transition-colors hover:bg-secondary ${value === opt ? 'bg-primary/10 font-bold text-primary' : ''}`}>
                {opt}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CurrencySelectWithFlag({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = CURRENCY_LIST.find(c => `${c.nameAr} (${c.code})` === value);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(v => !v)}
        className="w-full border border-border rounded-xl px-3 py-2.5 text-sm bg-background focus:outline-none flex items-center justify-between gap-2 text-right">
        {selected
          ? <span className="flex items-center gap-2"><span className="text-lg leading-none">{selected.flag}</span><span>{selected.nameAr} ({selected.code})</span></span>
          : <span className="text-muted-foreground">{placeholder}</span>}
        <ChevronDown className={`w-4 h-4 text-muted-foreground flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute z-[200] top-full mt-1 w-full bg-card border border-border rounded-xl shadow-xl overflow-hidden max-h-52 overflow-y-auto">
            {CURRENCY_LIST.map(c => {
              const opt = `${c.nameAr} (${c.code})`;
              return (
                <button key={c.code} type="button" onClick={() => { onChange(opt); setOpen(false); }}
                  className={`w-full text-right px-3 py-2 text-sm transition-colors hover:bg-secondary flex items-center gap-2 ${value === opt ? 'bg-primary/10 font-bold text-primary' : ''}`}>
                  <span className="text-lg leading-none">{c.flag}</span>
                  <span>{c.nameAr}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{c.code}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MetalCategorySelect({ value, onChange }: { value: 'gold' | 'silver'; onChange: (v: 'gold' | 'silver') => void }) {
  const [open, setOpen] = useState(false);
  const options: { val: 'gold' | 'silver'; label: string; emoji: string }[] = [
    { val: 'gold', label: 'الذهب', emoji: '🥇' },
    { val: 'silver', label: 'الفضة', emoji: '🥈' },
  ];
  const current = options.find(o => o.val === value)!;
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(v => !v)}
        className="w-full border-2 border-primary/30 rounded-xl px-3 py-2.5 text-sm bg-primary/5 focus:outline-none flex items-center justify-between gap-2 text-right font-bold">
        <span className="flex items-center gap-2"><span>{current.emoji}</span><span>{current.label}</span></span>
        <ChevronDown className={`w-4 h-4 text-primary flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.1 }}
            className="absolute z-[200] top-full mt-1 w-full bg-card border-2 border-primary/20 rounded-xl shadow-xl overflow-hidden">
            {options.map(opt => (
              <button key={opt.val} type="button" onClick={() => { onChange(opt.val); setOpen(false); }}
                className={`w-full text-right px-3 py-3 text-sm transition-colors hover:bg-primary/10 flex items-center gap-2 font-bold ${value === opt.val ? 'bg-primary/10 text-primary' : ''}`}>
                <span>{opt.emoji}</span><span>{opt.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PriceFormModal({
  onClose, onSave, editData, category,
}: {
  onClose: () => void;
  onSave: (data: Record<string, string>) => Promise<void>;
  editData?: VendorPrice | null;
  category: string;
}) {
  const isCurrency = category === 'currency';
  const isGold = category === 'gold';
  const isFuel = category === 'fuel';
  const isCrypto = category === 'crypto';
  const isConstruction = category === 'construction' || category === 'metals';
  const isGenericGoods = ['agriculture', 'vegetables', 'food', 'feed', 'meat', 'local_market'].includes(category);
  const isTransport = category === 'transport';
  const isElectronics = category === 'electronics';

  const [fromCurrency, setFromCurrency] = useState(editData?.productNameAr?.split(' / ')?.[0] ?? '');
  const [toCurrency, setToCurrency] = useState(editData?.productNameAr?.split(' / ')?.[1] ?? 'ليرة سورية (SYP)');
  const [goldKarat, setGoldKarat] = useState(editData?.productNameAr?.replace('ذهب عيار ', '').replace('فضة عيار ', '') ?? '');
  const [silverKarat, setSilverKarat] = useState('');
  const [metalCategory, setMetalCategory] = useState<'gold' | 'silver'>(() => {
    if (editData?.productNameAr?.startsWith('فضة')) return 'silver';
    return 'gold';
  });
  const [fuelType, setFuelType] = useState(isFuel ? (editData?.productNameAr ?? '') : '');
  const [cryptoCoin, setCryptoCoin] = useState(isCrypto ? (editData?.productNameAr ?? '') : '');

  const [form, setForm] = useState({
    productNameAr: editData?.productNameAr ?? '',
    price: editData?.price.toString() ?? '',
    priceBuy: editData?.priceBuy?.toString() ?? '',
    priceSell: editData?.priceSell?.toString() ?? '',
    unit: editData?.unit ?? '',
    notes: editData?.notes ?? '',
    quantity: editData?.quantity ?? '',
  });
  const [updateFrequency, setUpdateFrequency] = useState<'daily' | 'weekly' | 'monthly'>(
    (editData as (VendorPrice & { updateFrequency?: string }) | null | undefined)?.updateFrequency as 'daily' | 'weekly' | 'monthly' ?? 'daily'
  );
  const [saving, setSaving] = useState(false);

  // Auto-compute متوسط السعر for currency when buy+sell are set
  useEffect(() => {
    if (!isCurrency) return;
    const buy = parseFloat(form.priceBuy);
    const sell = parseFloat(form.priceSell);
    if (!isNaN(buy) && !isNaN(sell) && buy > 0 && sell > 0) {
      setForm(f => ({ ...f, price: ((buy + sell) / 2).toFixed(0) }));
    }
  }, [form.priceBuy, form.priceSell, isCurrency]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalName = form.productNameAr;
    let finalUnit = form.unit;

    if (isCurrency) {
      if (!fromCurrency) { toast.error('اختر العملة المصدر'); return; }
      finalName = `${fromCurrency} / ${toCurrency}`;
      finalUnit = toCurrency.includes('(') ? toCurrency.split('(')[0].trim() : toCurrency;
    } else if (isGold) {
      if (metalCategory === 'silver') {
        const karat = silverKarat.trim();
        if (!karat) { toast.error('أدخل عيار الفضة'); return; }
        finalName = `فضة عيار ${karat}`;
      } else {
        if (!goldKarat) { toast.error('اختر العيار'); return; }
        finalName = `ذهب عيار ${goldKarat}`;
      }
      finalUnit = 'غرام';
      if (!form.priceBuy) { toast.error('سعر الغرام بالدولار مطلوب'); return; }
    } else if (isFuel) {
      if (!fuelType) { toast.error('اختر نوع الوقود'); return; }
      finalName = fuelType;
      if (!finalUnit) finalUnit = fuelType.includes('غاز') ? 'أسطوانة' : 'لتر';
    } else if (isCrypto) {
      if (!cryptoCoin) { toast.error('اختر العملة الرقمية'); return; }
      finalName = cryptoCoin;
      finalUnit = finalUnit || 'دولار';
    }

    if (!finalName || !form.price) { toast.error('يرجى تعبئة الحقول المطلوبة'); return; }
    setSaving(true);
    await onSave({ ...form, productNameAr: finalName, unit: finalUnit, updateFrequency });
    setSaving(false);
  };

  const inp = (label: string, key: keyof typeof form, placeholder: string, type = 'text', required = false) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-black text-foreground/80">{label}{required && ' *'}</label>
      <input type={type} value={form[key]} onChange={set(key)} placeholder={placeholder}
        className="border border-border rounded-xl px-3 py-3 text-base bg-background focus:outline-none focus:ring-2 focus:ring-primary/30" />
    </div>
  );

  return (
    <motion.div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div className="w-full max-w-md bg-card rounded-t-3xl shadow-2xl max-h-[88vh] flex flex-col"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 22, stiffness: 380, mass: 0.8 }}>
        <div className="sticky top-0 bg-card px-4 py-3 border-b border-border flex items-center justify-between flex-shrink-0">
          <h3 className="font-black text-sm">{editData ? 'تعديل السعر' : 'إضافة سعر جديد'}</h3>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-secondary rounded-lg"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSave} className="flex flex-col overflow-y-auto">
          <div className="p-4 flex flex-col gap-3" dir="rtl">

            {/* Frequency selector — always at top */}
            {!editData && (
              <div className="flex flex-col gap-2">
                <label className="text-xs font-black text-foreground/70">تكرار التحديث *</label>
                <p className="text-[10px] font-bold" style={{ color: '#f97316' }}>⚠ اختر الخيار الذي يتوافق مع تكرار تغيُّر السعر الفعلي لديك</p>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { val: 'daily',   label: 'يومياً',   sub: '48 ساعة' },
                    { val: 'weekly',  label: 'أسبوعياً', sub: '7 أيام' },
                    { val: 'monthly', label: 'شهرياً',   sub: '30 يوماً' },
                  ] as const).map(opt => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setUpdateFrequency(opt.val)}
                      className={`flex flex-col items-center py-2 px-1 rounded-xl border-2 text-center transition-all ${
                        updateFrequency === opt.val
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-background text-muted-foreground hover:border-primary/50'
                      }`}
                    >
                      <span className="text-xs font-black">{opt.label}</span>
                      <span className="text-[9px] opacity-70">{opt.sub}</span>
                    </button>
                  ))}
                </div>
                {/* Description below selected option */}
                <p className="text-sm text-muted-foreground bg-secondary/50 rounded-xl px-3 py-2.5 leading-relaxed font-medium">
                  {updateFrequency === 'daily'
                    ? 'السعر متغير بفترات متفاوتة يومياً تقريباً'
                    : updateFrequency === 'weekly'
                    ? 'السعر متغير بفترات متفاوتة أسبوعياً تقريباً'
                    : 'السعر متغير بفترات متفاوتة شهرياً تقريباً'}
                </p>
              </div>
            )}

            {/* CURRENCY EXCHANGE */}
            {isCurrency && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">من عملة *</label>
                  <CurrencySelectWithFlag value={fromCurrency} onChange={setFromCurrency} placeholder="اختر العملة المصدر" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">إلى عملة</label>
                  <CurrencySelectWithFlag value={toCurrency} onChange={setToCurrency} placeholder="اختر العملة الهدف" />
                </div>
                {inp('سعر الشراء', 'priceBuy', '0', 'number')}
                {inp('سعر البيع', 'priceSell', '0', 'number')}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-black text-foreground/80">متوسط السعر <span className="text-[10px] font-normal text-muted-foreground">(يُحسب تلقائياً)</span></label>
                  <input type="number" value={form.price} readOnly placeholder="يُحسب من شراء + بيع"
                    className="border border-border rounded-xl px-3 py-3 text-base bg-secondary/40 text-primary font-black focus:outline-none cursor-default" />
                </div>
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            {/* GOLD / SILVER */}
            {isGold && (
              <>
                {/* Category selector */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">اختيار الفئة *</label>
                  <MetalCategorySelect value={metalCategory} onChange={setMetalCategory} />
                </div>

                {metalCategory === 'gold' ? (
                  <>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-foreground/70">العيار *</label>
                      <SimpleSelect value={goldKarat} onChange={setGoldKarat} options={GOLD_KARATS} placeholder="اختر العيار" />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-foreground/70">العيار *</label>
                      <input
                        type="text"
                        value={silverKarat}
                        onChange={e => setSilverKarat(e.target.value)}
                        placeholder="مثال: 925"
                        className="border border-border rounded-xl px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </>
                )}

                {/* SYP price */}
                {inp('سعر الغرام ليرة سورية *', 'price', '0', 'number', true)}
                {/* USD price — required */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">سعر الغرام بدولار *</label>
                  <input
                    type="number"
                    value={form.priceBuy}
                    onChange={set('priceBuy')}
                    placeholder="0.00"
                    step="0.001"
                    className="border border-border rounded-xl px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            {/* FUEL */}
            {isFuel && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">نوع الوقود *</label>
                  <SimpleSelect value={fuelType} onChange={setFuelType} options={FUEL_TYPES} placeholder="اختر نوع الوقود" />
                </div>
                {inp('السعر *', 'price', '0', 'number', true)}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">الوحدة</label>
                  <SimpleSelect value={form.unit} onChange={v => setForm(f => ({ ...f, unit: v }))} options={['لتر', 'أسطوانة', 'طن']} placeholder="لتر" />
                </div>
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            {/* CRYPTO */}
            {isCrypto && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">العملة الرقمية *</label>
                  <SimpleSelect value={cryptoCoin} onChange={setCryptoCoin} options={CRYPTO_COINS} placeholder="اختر العملة" />
                </div>
                {inp('السعر (دولار) *', 'price', '0', 'number', true)}
                {inp('سعر الشراء', 'priceBuy', '0', 'number')}
                {inp('سعر البيع', 'priceSell', '0', 'number')}
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            {/* CONSTRUCTION / METALS */}
            {isConstruction && (
              <>
                {inp('نوع المادة *', 'productNameAr', 'مثال: حديد تسليح 12', 'text', true)}
                {inp('السعر *', 'price', '0', 'number', true)}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">الوحدة</label>
                  <SimpleSelect value={form.unit} onChange={v => setForm(f => ({ ...f, unit: v }))} options={BUILD_UNITS} placeholder="اختر الوحدة" />
                </div>
                {inp('الكمية المتاحة', 'quantity', 'مثال: 10 طن')}
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            {/* GENERIC GOODS */}
            {isGenericGoods && (
              <>
                {inp('اسم المنتج *', 'productNameAr', 'مثال: طماطم، برتقال...', 'text', true)}
                {inp('السعر *', 'price', '0', 'number', true)}
                {inp('سعر الجملة (اختياري)', 'priceBuy', '0', 'number')}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-foreground/70">الوحدة</label>
                  <SimpleSelect value={form.unit} onChange={v => setForm(f => ({ ...f, unit: v }))} options={WEIGHT_UNITS} placeholder="اختر الوحدة" />
                </div>
                {inp('الكمية المتاحة', 'quantity', 'مثال: 500 كغ')}
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            {/* TRANSPORT */}
            {isTransport && (
              <>
                {inp('الوجهة / الخدمة *', 'productNameAr', 'مثال: دمشق ← حلب', 'text', true)}
                {inp('السعر *', 'price', '0', 'number', true)}
                {inp('الوحدة', 'unit', 'مثال: رحلة، طن/كم')}
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            {/* ELECTRONICS */}
            {isElectronics && (
              <>
                {inp('اسم المنتج *', 'productNameAr', 'مثال: شاشة Samsung 55"', 'text', true)}
                {inp('السعر *', 'price', '0', 'number', true)}
                {inp('ملاحظات', 'notes', 'الحالة، الضمان، الإمكانيات...')}
              </>
            )}

            {/* FALLBACK */}
            {!isCurrency && !isGold && !isFuel && !isCrypto && !isConstruction && !isGenericGoods && !isTransport && !isElectronics && (
              <>
                {inp('اسم المنتج / الخدمة *', 'productNameAr', 'مثال: منتج أو خدمة', 'text', true)}
                {inp('متوسط السعر *', 'price', '0', 'number', true)}
                {inp('سعر الشراء (اختياري)', 'priceBuy', '0', 'number')}
                {inp('سعر البيع (اختياري)', 'priceSell', '0', 'number')}
                {inp('الوحدة', 'unit', 'مثال: قطعة، كغ')}
                {inp('الكمية المتاحة', 'quantity', 'مثال: 100 قطعة')}
                {inp('ملاحظات', 'notes', 'معلومات إضافية...')}
              </>
            )}

            <Button type="submit" disabled={saving}
              className="w-full h-12 font-black gap-2 rounded-2xl mt-2 mb-2 bg-primary text-primary-foreground hover:bg-primary/90">
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> جاري الحفظ...</> : <><CheckCircle className="w-4 h-4" /> حفظ السعر</>}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export default function VendorDashboard() {
  const { getToken, user } = useAuth();
  const userId = user?.id;
  const { formatNum } = useApp();
  const [, navigate] = useLocation();
  const [showForm, setShowForm] = useState(false);
  const [editPrice, setEditPrice] = useState<VendorPrice | null>(null);
  const [activeTab, setActiveTab] = useState<'prices' | 'stats'>('prices');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [logoViewOpen, setLogoViewOpen] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoImgLoaded, setLogoImgLoaded] = useState(false);
  const [localLogoUrl, setLocalLogoUrl] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<'dashboard' | 'followers' | 'ads'>('dashboard');
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [qrGradientIdx, setQrGradientIdx] = useState(0);
  const qrCanvasRef = useRef<HTMLDivElement>(null);

  const authFetch = useCallback(async (url: string, opts?: RequestInit) => {
    const token = await getToken();
    return fetch(url, { ...opts, headers: { ...(opts?.headers as Record<string, string>), Authorization: `Bearer ${token}` } });
  }, [getToken]);

  const { data: dashData, isLoading: loading, refetch: loadAll } = useQuery({
    queryKey: ['vendor-dashboard', userId],
    queryFn: async () => {
      const profileRes = await authFetch('/api/vendor/profile');
      if (profileRes.status === 403) return { notVendor: true as const, profile: null as VendorProfile | null, stats: null as VendorStats | null, prices: [] as VendorPrice[], followers: [] as FollowerItem[] };
      const profile = profileRes.ok ? await profileRes.json() as VendorProfile : null;
      if (profile) { try { localStorage.setItem('syp-is-vendor', '1'); } catch { /**/ } }

      const [statsRes, pricesRes, followersRes] = await Promise.all([
        authFetch('/api/vendor/stats').catch(() => null),
        authFetch('/api/vendor/prices').catch(() => null),
        authFetch('/api/vendor/my-followers').catch(() => null),
      ]);
      const stats     = statsRes?.ok     ? await statsRes.json().catch(() => null) as VendorStats | null  : null;
      const prices    = pricesRes?.ok    ? await pricesRes.json().catch(() => [])  as VendorPrice[]       : [];
      const followers = followersRes?.ok ? await followersRes.json().catch(() => []) as FollowerItem[]    : [];
      return { notVendor: false as const, profile, stats, prices, followers };
    },
    enabled: !!userId,
    staleTime: 0,
    retry: false,
  });

  const profile   = dashData?.profile   ?? null;
  const stats     = dashData?.stats     ?? null;
  const prices    = dashData?.prices    ?? [];
  const followers = dashData?.followers ?? [];
  const followersLoading = loading;
  const notVendor = dashData?.notVendor ?? false;

  // Manage suspension flag:
  // - When suspended and first time → mark as seen, show notice
  // - When suspended and already seen → redirect to home
  // - When re-activated → clear the flag so the notice shows again if banned in future
  useEffect(() => {
    if (!profile) return;
    const key = `syp-vendor-suspended-${profile.id}`;
    const restrictKey = `syp-vendor-restricted-${profile.id}`;
    if (!profile.isActive) {
      try {
        if (localStorage.getItem(key)) {
          // Navigate to /app/home (not /) to avoid triggering VendorAwareRedirect
          // which would loop them back to /app/vendor again.
          navigate('/app/home');
        } else {
          localStorage.setItem(key, '1');
        }
      } catch { /**/ }
    } else {
      // Account is active — clear any stale suspension flag
      try { localStorage.removeItem(key); } catch { /**/ }
    }
    // Clear restriction flag when vendor is no longer restricted
    if (!profile.isRestricted) {
      try { localStorage.removeItem(restrictKey); } catch { /**/ }
    }
  }, [profile?.isActive, profile?.isRestricted, profile?.id, navigate]);

  const handleLogoUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) { toast.error('يرجى اختيار ملف صورة'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('الصورة كبيرة جداً (الحد 5MB)'); return; }
    setUploadingLogo(true);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await fetch('/api/profile/avatar', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.ok) {
        const { url } = await res.json() as { url: string };
        setLocalLogoUrl(url);
        setLogoImgLoaded(false);
        await authFetch('/api/vendor/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ logoUrl: url }),
        });
        toast.success('تم تحديث صورة النشاط');
        void loadAll();
      } else {
        toast.error('فشل رفع الصورة');
      }
    } catch { toast.error('خطأ في الاتصال'); }
    setUploadingLogo(false);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadAll();
    await new Promise(r => setTimeout(r, 300));
    setIsRefreshing(false);
  };

  const handleSavePrice = async (data: Record<string, string>) => {
    if (!editPrice) {
      const isDuplicate = prices.some(
        p => p.productNameAr.trim().toLowerCase() === data.productNameAr.trim().toLowerCase()
      );
      if (isDuplicate) {
        toast.error('هذا السعر مضاف مسبقاً');
        return;
      }
    }
    try {
      const body = {
        productNameAr: data.productNameAr,
        productName: data.productNameAr,
        price: Number(data.price),
        priceBuy: data.priceBuy ? Number(data.priceBuy) : null,
        priceSell: data.priceSell ? Number(data.priceSell) : null,
        unit: data.unit || 'وحدة',
        notes: data.notes || null,
        quantity: data.quantity || null,
        updateFrequency: data.updateFrequency || 'daily',
      };
      const res = await authFetch(
        editPrice ? `/api/vendor/prices/${editPrice.id}` : '/api/vendor/prices',
        { method: editPrice ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      );
      if (res.ok) {
        toast.success(editPrice ? 'تم تحديث السعر' : 'تمت إضافة السعر');
        setShowForm(false);
        setEditPrice(null);
        await loadAll();
      } else {
        const err = await res.json().catch(() => ({})) as { error?: string };
        toast.error(err.error ?? 'فشل الحفظ');
      }
    } catch { toast.error('خطأ في الاتصال'); }
  };

  const handleDelete = (id: string) => { setDeleteConfirmId(id); };
  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    const res = await authFetch(`/api/vendor/prices/${deleteConfirmId}`, { method: 'DELETE' });
    if (res.ok) { toast.success('تم الحذف بنجاح'); void loadAll(); }
    else toast.error('فشل الحذف');
    setDeleteConfirmId(null);
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">جاري التحميل...</p>
    </div>
  );

  if (notVendor) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-6 text-center" dir="rtl">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-amber-50 dark:bg-amber-900/20">
        <Shield className="w-8 h-8 text-amber-500" />
      </div>
      <h2 className="font-black text-lg">غير مصرح لك بالوصول</h2>
      <p className="text-muted-foreground text-sm leading-relaxed">
        هذه الصفحة مخصصة للتجار ومدخلي الأسعار المعتمدين فقط.<br />
        يمكنك التقدم للانضمام من خلال صفحة طلب العضوية.
      </p>
      <Link href="/app/membership">
        <Button className="font-bold gap-2 rounded-2xl" style={{ background: 'linear-gradient(135deg, #D20073, #a8005a)' }}>
          <Star className="w-4 h-4" /> اطلب العضوية
        </Button>
      </Link>
    </div>
  );

  if (profile && profile.isActive && profile.isRestricted) {
    const restrictKey = `syp-vendor-restricted-${profile.id}`;
    let alreadySeenRestrict = false;
    try { alreadySeenRestrict = !!localStorage.getItem(restrictKey); } catch { /**/ }

    if (alreadySeenRestrict) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-background">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      );
    }

    const handleSupportContactRestricted = () => {
      try {
        localStorage.setItem('syp-support-prefill', 'فتح تذكرة دعم');
        localStorage.setItem('syp-support-disable-ai', '1');
      } catch { /**/ }
      navigate('/app/support');
    };
    const untilDate = profile.restrictedUntil ? (() => { const d = new Date(profile.restrictedUntil!); return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`; })() : null;

    try { localStorage.setItem(restrictKey, '1'); } catch { /**/ }

    return (
      <div className="flex flex-col min-h-screen bg-background" dir="rtl">
        <div className="flex flex-col items-center justify-center flex-1 gap-4 px-6 text-center">
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-16 h-16 rounded-2xl flex items-center justify-center bg-amber-50 dark:bg-amber-900/20"
          >
            <Timer className="w-8 h-8 text-amber-500" />
          </motion.div>
          <h2 className="font-black text-lg text-amber-600 dark:text-amber-400">حسابك التجاري مقيّد مؤقتاً</h2>
          <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
            {profile.restrictReason
              ? <>السبب: <span className="font-bold text-foreground">{profile.restrictReason}</span><br /></>
              : null}
            {untilDate
              ? <>تم تقييد حسابك حتى تاريخ <span className="font-bold text-amber-600">{untilDate}</span>.<br /></>
              : 'تم تقييد حسابك التجاري مؤقتاً من قِبَل الإدارة.'}
            <span className="block mt-1">للاستفسار أو تقديم طلب استئناف، تواصل مع الدعم الفني.</span>
          </p>
          <div className="flex flex-col gap-2 w-full max-w-xs">
            <Button
              variant="outline"
              onClick={handleSupportContactRestricted}
              className="w-full font-bold gap-2 rounded-2xl border-amber-200 text-amber-600 hover:bg-amber-50"
            >
              <MessageCircle className="w-4 h-4" /> تواصل مع الدعم
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (profile && !profile.isActive) {
    const suspendKey = `syp-vendor-suspended-${profile.id}`;
    let alreadySeen = false;
    try { alreadySeen = !!localStorage.getItem(suspendKey); } catch { /**/ }

    if (alreadySeen) {
      // useEffect will redirect — show a brief redirecting state rather than blank
      return (
        <div className="flex items-center justify-center min-h-screen bg-background">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      );
    }

    const handleSupportContact = () => {
      try {
        localStorage.setItem('syp-support-prefill', 'فتح تذكرة دعم');
        localStorage.setItem('syp-support-disable-ai', '1');
      } catch { /**/ }
      navigate('/app/support');
    };

    // First time — show the notice (useEffect will record this visit)
    return (
      <div className="flex flex-col min-h-screen bg-background" dir="rtl">
        <div className="flex flex-col items-center justify-center flex-1 gap-4 px-6 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-red-50 dark:bg-red-900/20">
            <ShieldOff className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="font-black text-lg text-red-600 dark:text-red-400">حسابك التجاري معطّل</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            تم إيقاف حسابك التجاري مؤقتاً من قِبَل الإدارة.<br />
            للاستفسار أو تقديم طلب استئناف، تواصل مع الدعم الفني.
          </p>
          <div className="flex flex-col gap-2 w-full max-w-xs">
            <Button
              variant="outline"
              onClick={handleSupportContact}
              className="w-full font-bold gap-2 rounded-2xl border-red-200 text-red-600 hover:bg-red-50"
            >
              <MessageCircle className="w-4 h-4" /> تواصل مع الدعم
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col pb-28 min-h-screen bg-background" dir="rtl">
      {/* Header */}
      <div className="sticky top-14 z-40 bg-background/95 backdrop-blur-xl border-b border-border/60 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {activePage !== 'dashboard' ? (
            <button type="button" onClick={() => setActivePage('dashboard')} className="p-1.5 hover:bg-secondary rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <Link href="/app/home">
              <button type="button" className="p-1.5 hover:bg-secondary rounded-lg transition-colors">
                <ChevronLeft className="w-5 h-5 rotate-180" />
              </button>
            </Link>
          )}
          <span className="font-black text-sm">
            {activePage === 'followers' ? 'المتابعون' : activePage === 'ads' ? 'الإعلانات' : 'لوحة التحكم'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button type="button"
            onClick={() => setShowShareModal(true)}
            className="flex items-center gap-1 px-2.5 py-2 hover:bg-pink-50 dark:hover:bg-pink-900/20 rounded-xl transition-colors"
          >
            <Share2 className="w-4 h-4 text-pink-500" />
            <span className="text-[11px] font-bold text-pink-500">مشاركة</span>
          </button>
          <button type="button"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className="p-2 hover:bg-secondary rounded-xl transition-colors disabled:opacity-60"
            title="تحديث البيانات"
          >
            <RefreshCw className={`w-4 h-4 text-muted-foreground transition-transform ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Full skeleton overlay during refresh */}
      {isRefreshing && (
        <div className="px-4 pt-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            {[1,2].map(i => (
              <Card key={i} className="border-none shadow-sm">
                <CardContent className="p-3 flex items-center gap-2">
                  <Skeleton className="w-9 h-9 rounded-xl flex-shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <Skeleton className="h-6 w-12 rounded" />
                    <Skeleton className="h-2.5 w-20 rounded" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[1,2,3].map(i => (
              <Card key={i} className="border-none shadow-sm">
                <CardContent className="p-3 flex flex-col gap-2 items-center">
                  <Skeleton className="w-9 h-9 rounded-xl" />
                  <Skeleton className="h-5 w-10 rounded" />
                  <Skeleton className="h-2.5 w-14 rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card className="border-none shadow-sm">
            <CardContent className="p-4 flex gap-3 items-center">
              <Skeleton className="w-14 h-14 rounded-2xl flex-shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <Skeleton className="h-4 w-40 rounded" />
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>
            </CardContent>
          </Card>
          {[1,2,3,4].map(i => (
            <Card key={i} className="border-none shadow-sm">
              <CardContent className="p-4 flex gap-3 items-start">
                <Skeleton className="w-9 h-9 rounded-xl flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3 w-44 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className={`px-4 pt-4 flex flex-col gap-4 ${isRefreshing ? 'hidden' : ''}`}>
        {/* Stats row */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'أسعار نشطة', value: stats?.activePrices ?? 0, icon: DollarSign, color: '#22c55e', clickable: true },
            { label: 'تحتاج تحديث', value: stats?.needsUpdatePrices ?? 0, icon: AlertCircle, color: '#f97316', clickable: true },
            { label: 'معطلة', value: stats?.disabledPrices ?? 0, icon: XCircle, color: '#ef4444', clickable: true },
            { label: 'إجمالي المشاهدات', value: stats?.totalViews ?? 0, icon: Eye, color: '#0284c7', clickable: false },
          ].map(s => (
            <Card key={s.label}
              className={`border-none shadow-sm transition-all ${s.clickable ? 'cursor-pointer active:scale-[0.97]' : ''}`}
              style={s.clickable && s.value > 0 ? { boxShadow: `0 0 0 1.5px ${s.color}35, 0 2px 8px ${s.color}15` } : {}}
              onClick={s.clickable ? () => { setActiveTab('prices'); setTimeout(() => { document.getElementById('prices-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); } : undefined}
            >
              <CardContent className="p-3 flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: s.color + '18' }}>
                  <s.icon className="w-4 h-4" style={{ color: s.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  {isRefreshing ? (
                    <div className="w-10 h-6 bg-secondary rounded animate-pulse mb-0.5" />
                  ) : (
                    <p className="text-xl font-black" style={{ color: s.color }}>{formatNum(s.value, { decimals: 0 })}</p>
                  )}
                  <div className="flex items-center gap-1">
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                    {s.clickable && s.value > 0 && <ChevronLeft className="w-2.5 h-2.5 text-muted-foreground/60 flex-shrink-0" />}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {/* Second row: Followers + Ads */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-none shadow-sm cursor-pointer active:scale-[0.98] transition-transform ring-1 ring-violet-200/60 dark:ring-violet-800/30"
            onClick={() => setActivePage('followers')}>
            <CardContent className="p-3 flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#7c3aed18' }}>
                <Users className="w-4 h-4" style={{ color: '#7c3aed' }} />
              </div>
              <div className="flex-1 min-w-0">
                {followersLoading ? (
                  <div className="w-8 h-6 bg-violet-100 dark:bg-violet-900/30 rounded animate-pulse mb-0.5" />
                ) : (
                  <p className="text-xl font-black" style={{ color: '#7c3aed' }}>{formatNum(followers.length, { decimals: 0 })}</p>
                )}
                <p className="text-[10px] text-muted-foreground">المتابعون</p>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm cursor-pointer active:scale-[0.98] transition-transform ring-1 ring-red-200/60 dark:ring-red-800/30"
            onClick={() => setActivePage('ads')}>
            <CardContent className="p-3 flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#ef444418' }}>
                <Megaphone className="w-4 h-4" style={{ color: '#ef4444' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xl font-black" style={{ color: '#ef4444' }}>—</p>
                <p className="text-[10px] text-muted-foreground">الإعلانات</p>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
            </CardContent>
          </Card>
        </div>

        {/* ── Followers page ──────────────────────────────────────────── */}
        {activePage === 'followers' && (
          <div className="flex flex-col gap-3">
            {followersLoading ? (
              <div className="flex items-center justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : followers.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-violet-50 dark:bg-violet-900/20">
                  <Users className="w-8 h-8 text-violet-400" />
                </div>
                <p className="font-bold text-sm text-foreground">لا يوجد متابعون بعد</p>
                <p className="text-xs text-muted-foreground">سيظهر المتابعون هنا بمجرد بدء الناس بمتابعتك</p>
              </div>
            ) : (
              <Card className="border-none shadow-sm">
                <CardContent className="p-0">
                  {followers.map((f, i) => (
                    <div key={f.id} className={`flex items-center gap-3 px-4 py-3 ${i < followers.length - 1 ? 'border-b border-border/40' : ''}`}>
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {f.avatarUrl ? <img src={f.avatarUrl} className="w-full h-full object-cover" alt="" /> : <Users className="w-5 h-5 text-primary/60" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm truncate">{f.displayName}</span>
                          {f.isVerified && <BadgeCheck className="w-4 h-4 text-blue-500 flex-shrink-0" />}
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {(() => { const d = new Date(f.followedAt); return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`; })()}
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* ── Ads page ────────────────────────────────────────────────── */}
        {activePage === 'ads' && (
          <div className="flex flex-col items-center gap-4 py-12 text-center px-4">
            <motion.div animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: '#ef444418' }}>
              <Megaphone className="w-8 h-8" style={{ color: '#ef4444' }} />
            </motion.div>
            <p className="font-black text-base">الإعلانات</p>
            <p className="text-sm text-muted-foreground leading-relaxed">هذه الخاصية قيد التطوير<br />ستتمكن قريباً من نشر إعلاناتك هنا</p>
            <span className="text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-3 py-1.5 rounded-full font-bold">قريباً</span>
          </div>
        )}

        {/* ── Dashboard content ────────────────────────────────────────── */}
        {activePage === 'dashboard' && (<>

        {/* Business profile card */}
        <Card className="border-none shadow-sm cursor-pointer active:scale-[0.99] transition-transform" onClick={() => navigate('/app/vendor/profile')}>
          <CardContent className="p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-sm flex items-center gap-2 text-primary">
                <Building2 className="w-4 h-4" />
                الملف الشخصي للنشاط / الشركة
              </h3>
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex items-center gap-3">
              {/* Logo avatar */}
              <div className="relative flex-shrink-0" onClick={e => e.stopPropagation()}>
                <div
                  className={`w-14 h-14 rounded-2xl border-2 border-border bg-secondary flex items-center justify-center overflow-hidden ${(localLogoUrl || profile?.logoUrl) ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
                  onClick={() => (localLogoUrl || profile?.logoUrl) && setLogoViewOpen(true)}
                  title={(localLogoUrl || profile?.logoUrl) ? 'انقر لعرض الشعار' : undefined}
                >
                  {(localLogoUrl || profile?.logoUrl) ? (
                    <>
                      {!logoImgLoaded && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
                        </div>
                      )}
                      <img
                        src={localLogoUrl ?? profile?.logoUrl}
                        alt="شعار النشاط"
                        className={`w-full h-full object-cover transition-opacity duration-200 ${logoImgLoaded ? 'opacity-100' : 'opacity-0'}`}
                        onLoad={() => setLogoImgLoaded(true)}
                        onError={() => setLogoImgLoaded(true)}
                      />
                    </>
                  ) : (
                    <Building2 className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); logoInputRef.current?.click(); }}
                  disabled={uploadingLogo}
                  className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center shadow-sm hover:bg-secondary transition-colors disabled:opacity-60"
                  title="تغيير الشعار"
                >
                  {uploadingLogo ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Camera className="w-2.5 h-2.5 text-foreground/70" />}
                </button>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) void handleLogoUpload(f); e.target.value = ''; }}
                />
              </div>
              {/* Business info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-sm text-blue-600 dark:text-blue-400 truncate">{profile?.businessName}</span>
                  {profile?.isGolden && <GoldenBadge size={18} />}
                </div>
                <span className="text-[10px] text-muted-foreground">{CATEGORIES[profile?.category ?? ''] ?? profile?.category}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); navigate(`/app/vendor-profile/${profile?.supabaseId ?? ''}`); }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors w-full justify-center mt-0.5"
              style={{ background: '#D2007318', color: '#D20073' }}
            >
              <Eye className="w-3.5 h-3.5" />
              عرض كما يظهر للمستخدمين
            </button>
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <MapPin className="w-3 h-3" />
              <span>{profile?.governorate} — {profile?.city}</span>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <div className="flex gap-2 bg-secondary/60 rounded-2xl p-1">
          {[
            { id: 'prices', label: 'أسعاري', icon: DollarSign },
            { id: 'stats', label: 'الإحصائيات', icon: BarChart2 },
          ].map(tab => (
            <button type="button" key={tab.id} onClick={() => setActiveTab(tab.id as 'prices' | 'stats')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id ? 'bg-card shadow text-foreground' : 'text-muted-foreground'}`}>
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'prices' && (
          <>
            <Button onClick={() => {
              const policyTs = (() => { try { return localStorage.getItem('syp-price-policy-ts'); } catch { return null; } })();
              const sevenDays = 7 * 24 * 60 * 60 * 1000;
              const needsPolicy = !policyTs || (Date.now() - parseInt(policyTs)) > sevenDays;
              if (needsPolicy) { setShowPolicyModal(true); }
              else { setEditPrice(null); setShowForm(true); }
            }}
              className="w-full h-12 font-black gap-2 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="w-5 h-5" /> إضافة سعر جديد
            </Button>

            {prices.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <EmptyRobotIcon />
                <p className="text-muted-foreground text-sm">لا توجد أسعار مُضافة بعد</p>
                <p className="text-xs text-muted-foreground/60">اضغط على "إضافة سعر جديد" للبدء</p>
              </div>
            ) : (
              <div id="prices-list" className="flex flex-col gap-2">
                {prices.map(p => {
                  const isExpired = !!p.isExpired;
                  const isStale   = !isExpired && !!p.isStale;
                  const statusColor = isExpired ? '#ef4444' : isStale ? '#f97316' : '#22c55e';
                  const statusLabel = isExpired ? 'معطل' : isStale ? 'يجب تحديثه' : 'نشط';
                  return (
                    <motion.div key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col">
                      {/* Countdown timer above card (outside) */}
                      {p.expiresAt && <PriceCountdownRow price={p} />}
                      {/* Card with colored border by status */}
                      <Card className="shadow-sm overflow-hidden" style={{ border: `1.5px solid ${statusColor}55` }}>
                        <CardContent className="p-0">
                          <div className="p-3 flex flex-col gap-2">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm">{p.productNameAr}</span>
                                {!p.isActive && <span className="text-[9px] bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 px-1.5 py-0.5 rounded-full font-bold">غير نشط</span>}
                              </div>
                              <div className="flex items-center gap-1">
                                <button type="button" onClick={() => { setEditPrice(p); setShowForm(true); }}
                                  className="flex items-center gap-1 px-2 py-1 hover:bg-primary/10 rounded-lg transition-colors">
                                  <Edit3 className="w-3.5 h-3.5 text-primary" />
                                  <span className="text-[10px] font-bold text-primary">تحديث</span>
                                </button>
                                <button type="button" onClick={() => handleDelete(p.id)}
                                  className="p-1.5 hover:bg-destructive/10 rounded-lg transition-colors">
                                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                                </button>
                              </div>
                            </div>
                            {/* Price display */}
                            {p.priceBuy && (p.productNameAr.includes('ذهب') || p.productNameAr.includes('فضة')) ? (
                              <div className="flex flex-wrap gap-1.5 items-center">
                                <span className="text-base font-black bg-primary/10 text-primary px-2.5 py-1 rounded-lg">
                                  {formatNum(p.price, { decimals: 0 })} {p.unit}
                                </span>
                                <span className="text-sm font-bold bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 px-2.5 py-1 rounded-lg">
                                  ${formatNum(p.priceBuy, { decimals: 3 })} / غ
                                </span>
                              </div>
                            ) : (p.priceBuy || p.priceSell) ? (
                              <div className="grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden">
                                <div className="flex flex-col items-center bg-secondary/60 rounded-xl py-1.5 px-1">
                                  <span className="text-[9px] text-muted-foreground font-bold">متوسط</span>
                                  <span className="text-sm font-black text-primary tabular-nums">{formatNum(p.price, { decimals: 0 })}</span>
                                </div>
                                <div className="flex flex-col items-center bg-green-50 dark:bg-green-900/20 rounded-xl py-1.5 px-1">
                                  <span className="text-[9px] text-green-600 dark:text-green-400 font-bold">شراء</span>
                                  <span className="text-sm font-black text-green-700 dark:text-green-300 tabular-nums">{p.priceBuy ? formatNum(p.priceBuy, { decimals: 0 }) : '—'}</span>
                                </div>
                                <div className="flex flex-col items-center bg-red-50 dark:bg-red-900/20 rounded-xl py-1.5 px-1">
                                  <span className="text-[9px] text-red-600 dark:text-red-400 font-bold">بيع</span>
                                  <span className="text-sm font-black text-red-700 dark:text-red-300 tabular-nums">{p.priceSell ? formatNum(p.priceSell, { decimals: 0 }) : '—'}</span>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-1.5 items-center">
                                <span className="text-base font-black bg-primary/10 text-primary px-2.5 py-1 rounded-lg">
                                  {formatNum(p.price, { decimals: 0 })} {p.unit}
                                </span>
                              </div>
                            )}
                            {/* Views/quantity/notes row + status badge */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                                <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{p.views}</span>
                                {p.quantity && <span>الكمية: {p.quantity}</span>}
                                {p.notes && <span className="truncate max-w-[100px]">{p.notes}</span>}
                              </div>
                              {/* Status badge — bottom-left (start in RTL) */}
                              {p.updateFrequency && (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full flex-shrink-0"
                                  style={{ color: statusColor, background: statusColor + '18', border: `1px solid ${statusColor}40` }}>
                                  {statusLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'stats' && (
          <div className="flex flex-col gap-3">
            <Card className="border-none shadow-sm">
              <CardContent className="p-4 flex flex-col gap-4">
                <h3 className="font-black text-sm">إحصائياتك</h3>
                {[
                  { label: 'الأسعار النشطة', value: stats?.activePrices ?? 0, color: '#22c55e' },
                  { label: 'تحتاج تحديث', value: stats?.needsUpdatePrices ?? 0, color: '#f97316' },
                  { label: 'المعطلة', value: stats?.disabledPrices ?? 0, color: '#ef4444' },
                  { label: 'إجمالي الأسعار', value: stats?.totalPrices ?? 0, color: '#003C32' },
                  { label: 'إجمالي المشاهدات', value: stats?.totalViews ?? 0, color: '#0284c7' },
                  { label: 'عدد المتابعين', value: followers.length, color: '#7c3aed' },
                  { label: 'نسبة الموثوقية', value: `${stats?.trustScore ?? 50}%`, color: '#f59e0b' },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                    <span className="text-sm text-muted-foreground">{s.label}</span>
                    <span className="font-black text-lg" style={{ color: s.color }}>{typeof s.value === 'number' ? formatNum(s.value, { decimals: 0 }) : s.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
        </> )}
        {/* End activePage === dashboard */}
      </div>

      {/* Policy Modal */}
      <AnimatePresence>
        {showPolicyModal && (
          <PolicyModal
            onAccept={() => { setShowPolicyModal(false); setEditPrice(null); setShowForm(true); }}
            onAccept7Days={() => {
              try { localStorage.setItem('syp-price-policy-ts', String(Date.now())); } catch { /**/ }
              setShowPolicyModal(false);
              setEditPrice(null);
              setShowForm(true);
            }}
            onClose={() => setShowPolicyModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirm Modal */}
      <AnimatePresence>
        {deleteConfirmId && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
            <motion.div
              className="relative w-full max-w-sm bg-card rounded-t-3xl p-6 flex flex-col gap-4 shadow-2xl mx-auto"
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 380 }}
            >
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-red-50 dark:bg-red-900/20">
                  <Trash2 className="w-7 h-7 text-red-500" />
                </div>
                <h3 className="font-black text-base">حذف السعر</h3>
                <p className="text-sm text-muted-foreground">هل أنت متأكد من حذف هذا السعر؟ لا يمكن التراجع عن هذه العملية.</p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 py-3 rounded-2xl bg-secondary text-foreground font-bold text-sm active:scale-95 transition-transform"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDelete()}
                  className="flex-1 py-3 rounded-2xl bg-red-500 text-white font-black text-sm active:scale-95 transition-transform"
                >
                  حذف
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Price Form Modal */}
      <AnimatePresence>
        {showForm && (
          <PriceFormModal
            onClose={() => { setShowForm(false); setEditPrice(null); }}
            onSave={handleSavePrice}
            editData={editPrice}
            category={profile?.category ?? ''}
          />
        )}
      </AnimatePresence>

      {/* Hidden to keep imports */}
      <span className="hidden"><TrendingUp className="w-0 h-0" /></span>

      {/* QR Share Modal */}
      <AnimatePresence>
        {showShareModal && profile && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowShareModal(false)}
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div
              className="relative w-full max-w-sm bg-card rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
              dir="rtl"
              style={{ maxHeight: '90vh' }}
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 380 }}
              onClick={e => e.stopPropagation()}
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border flex-shrink-0">
                <div>
                  <p className="font-black text-sm">مشاركة الملف الشخصي</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">رمز QR خاص بنشاطك التجاري</p>
                </div>
                <button type="button" onClick={() => setShowShareModal(false)} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-secondary">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <div className="overflow-y-auto">
                {/* QR Card Preview */}
                <div className="p-5 flex flex-col items-center gap-4">
                  <div
                    ref={qrCanvasRef}
                    className="w-full rounded-3xl p-5 flex flex-col items-center gap-3 shadow-xl"
                    style={{ background: `linear-gradient(135deg, ${QR_GRADIENTS[qrGradientIdx][0]}, ${QR_GRADIENTS[qrGradientIdx][1]})` }}
                  >
                    {/* Header text */}
                    <span className="font-black text-white/90 text-xs tracking-widest uppercase">LiraPro</span>
                    {/* White card: QR + names */}
                    <div className="bg-white rounded-2xl px-5 pt-4 pb-4 flex flex-col items-center gap-3 shadow-2xl w-full">
                      <div className="relative">
                        <QRCodeSVG
                          value={`${typeof window !== 'undefined' ? window.location.origin : ''}/app/vendor-profile/${profile.id}`}
                          size={150}
                          level="H"
                          fgColor="#003C32"
                          bgColor="white"
                        />
                        {/* LP logo overlay */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="rounded-xl bg-white shadow-md p-0.5">
                            <LpLogoQr size={32} />
                          </div>
                        </div>
                      </div>
                      <div className="w-full border-t border-[#003C32]/10 pt-2.5 flex flex-col items-center gap-0.5">
                        <span className="font-black text-[#003C32] text-sm tracking-wide">LiraPro</span>
                        <span className="font-bold text-[#003C32]/70 text-xs">{profile.businessName}</span>
                      </div>
                    </div>
                  </div>

                  {/* Color gradient presets */}
                  <div className="w-full flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Palette className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground font-bold">لون البطاقة</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {QR_GRADIENTS.map(([from, to], idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setQrGradientIdx(idx)}
                          className={`w-8 h-8 rounded-xl flex-shrink-0 shadow-sm transition-all ${qrGradientIdx === idx ? 'ring-2 ring-offset-2 ring-primary scale-110' : 'hover:scale-105'}`}
                          style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="w-full grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!qrCanvasRef.current) return;
                        try {
                          const png = await toPng(qrCanvasRef.current, { quality: 1, pixelRatio: 3 });
                          const a = document.createElement('a');
                          a.href = png;
                          a.download = `${profile.businessName}-qr.png`;
                          a.click();
                          toast.success('تم تنزيل بطاقة QR');
                        } catch { toast.error('فشل التنزيل'); }
                      }}
                      className="flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-secondary hover:bg-secondary/80 transition-colors"
                    >
                      <Download className="w-4.5 h-4.5 text-primary" />
                      <span className="text-[10px] font-bold">تنزيل PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const url = `${window.location.origin}/app/vendor-profile/${profile.id}`;
                        await navigator.clipboard.writeText(url);
                        toast.success('تم نسخ الرابط');
                      }}
                      className="flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-secondary hover:bg-secondary/80 transition-colors"
                    >
                      <Copy className="w-4.5 h-4.5 text-primary" />
                      <span className="text-[10px] font-bold">نسخ الرابط</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const url = `${window.location.origin}/app/vendor-profile/${profile.id}`;
                        if (navigator.share) {
                          await navigator.share({ title: profile.businessName, text: `تابع ${profile.businessName} على LiraPro`, url }).catch(() => {});
                        } else {
                          await navigator.clipboard.writeText(url);
                          toast.success('تم نسخ الرابط');
                        }
                      }}
                      className="flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-pink-50 dark:bg-pink-900/20 hover:bg-pink-100 dark:hover:bg-pink-900/30 transition-colors"
                    >
                      <Share2 className="w-4.5 h-4.5 text-pink-500" />
                      <span className="text-[10px] font-bold text-pink-600 dark:text-pink-400">مشاركة</span>
                    </button>
                  </div>
                  <div className="pb-4" />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logo lightbox */}
      <AnimatePresence>
        {logoViewOpen && (localLogoUrl || profile?.logoUrl) && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLogoViewOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', damping: 22, stiffness: 380 }}
              className="relative"
              onClick={e => e.stopPropagation()}
            >
              <img
                src={localLogoUrl ?? profile?.logoUrl}
                alt="شعار النشاط"
                className="max-w-[85vw] max-h-[80vh] rounded-3xl shadow-2xl object-contain"
              />
              <button
                type="button"
                onClick={() => setLogoViewOpen(false)}
                className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-lg"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
