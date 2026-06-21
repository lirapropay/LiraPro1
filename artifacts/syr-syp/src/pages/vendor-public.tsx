import React, { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Phone, Building2, Star, Users, ChevronLeft, Share2,
  UserPlus, UserCheck, Loader2, ArrowRight, Calendar, X,
  Flag, AlertTriangle, Clock, Navigation, Download, Eye, TrendingUp, ChevronRight
} from 'lucide-react';
import { useUser, useAuth } from '@/context/auth-context';
import { GoldenBadge } from '@/components/golden-badge';
import { useApp } from '@/context/app-context';
import { useVendorFollowCache } from '@/context/vendor-follow-context';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface VendorPublicData {
  id: string;
  userId: string;
  businessName: string;
  logoUrl: string | null;
  governorate: string | null;
  city: string | null;
  phone: string | null;
  address: string | null;
  isGolden: boolean;
  trustScore: number;
  createdAt: string;
  avgRating: number | null;
  ratingCount: number;
  followerCount: number;
  prices: Array<{
    id: string;
    itemName: string;
    category: string;
    priceBuy: number | null;
    priceSell: number | null;
    unit: string | null;
    notes: string | null;
    updatedAt: string;
  }>;
}

const CAT_LABELS: Record<string, string> = {
  currency: 'صرافة', gold: 'ذهب', fuel: 'وقود', food: 'غذاء',
  vegetables: 'خضار', meat: 'لحوم', dairy: 'ألبان', bread: 'مخابز',
  medicine: 'أدوية', electronics: 'إلكترونيات', clothing: 'ملابس',
  cars: 'سيارات', construction: 'بناء', oils: 'زيت', other: 'أخرى',
  agriculture: 'زراعة', metals: 'معادن', transport: 'نقل', crypto: 'كريبتو',
  local_market: 'السوق المحلي', feed: 'أعلاف',
};

const CAT_COLORS: Record<string, string> = {
  currency: '#0284c7', gold: '#f59e0b', fuel: '#ef4444', food: '#22c55e',
  vegetables: '#16a34a', meat: '#dc2626', electronics: '#7c3aed', construction: '#92400e',
  other: '#6b7280',
};

function formatRelativeAr(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} ساعة`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return new Date(dateStr).toLocaleDateString('ar-SY');
}

function isStale(dateStr: string): boolean {
  return Date.now() - new Date(dateStr).getTime() > 24 * 60 * 60 * 1000;
}

const LOCAL_KEY = (name: string, userId?: string) => userId ? `syp-vendor-report-${name.replace(/\s/g, '-')}-${userId}` : `syp-vendor-report-${name.replace(/\s/g, '-')}`;
const hasReported = (name: string, userId?: string) => !!localStorage.getItem(LOCAL_KEY(name, userId));
const RATING_KEY = (vendorId: string) => `syp-vendor-rating-${vendorId}`;
const getSavedRating = (vendorId: string): number => parseInt(localStorage.getItem(RATING_KEY(vendorId)) ?? '0') || 0;

function StarRow({ avg, count }: { avg: number; count: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map(s => (
          <Star key={s}
            className={`w-4 h-4 ${s <= Math.round(avg) ? 'text-primary fill-primary' : 'text-muted-foreground/30 fill-muted-foreground/10'}`}
          />
        ))}
      </div>
      <span className="text-sm font-black text-primary">{avg.toFixed(1)}</span>
      <span className="text-xs text-muted-foreground">({count} تقييم)</span>
    </div>
  );
}

export default function VendorPublicPage() {
  const [, params] = useRoute('/app/vendor-profile/:vendorId');
  const [, navigate] = useLocation();
  const vendorId = params?.vendorId ?? '';
  const { formatNum } = useApp();
  const { user, getToken } = useAuth();
  const { isSignedIn } = useUser();

  const { getCachedFollow, setCachedFollow } = useVendorFollowCache();
  const cached = vendorId ? getCachedFollow(vendorId) : undefined;
  const [following, setFollowing] = useState<boolean | null>(cached ?? null);
  const [followStatusLoaded, setFollowStatusLoaded] = useState(cached !== undefined);
  const [followLoading, setFollowLoading] = useState(false);
  const [unfollowConfirm, setUnfollowConfirm] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [logoLightbox, setLogoLightbox] = useState(false);

  // Rating + Report state
  const [savedRating, setSavedRating] = useState(() => getSavedRating(vendorId));
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [pendingRating, setPendingRating] = useState<number>(0);
  const [ratingComment, setRatingComment] = useState('');
  const [reported, setReported] = useState(() => hasReported(vendorId, user?.id));
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSending, setReportSending] = useState(false);

  // Price detail modal
  const [selectedPrice, setSelectedPrice] = useState<VendorPublicData['prices'][number] | null>(null);

  const { data: vendor, isLoading, isError } = useQuery<VendorPublicData | null>({
    queryKey: ['vendor-public', vendorId],
    queryFn: async () => {
      const res = await fetch(`/api/vendor/public/${vendorId}`);
      if (!res.ok) return null;
      return res.json() as Promise<VendorPublicData>;
    },
    enabled: !!vendorId,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!vendorId || !isSignedIn) { setFollowStatusLoaded(true); return; }
    // Always fetch from server (in background if cached, blocking if not)
    getToken().then(t =>
      fetch(`/api/vendor/follow/${vendorId}/status`, { headers: { Authorization: `Bearer ${t}` } })
        .then(r => r.ok ? r.json() : null)
        .then((d: { following?: boolean } | null) => {
          if (d) {
            setFollowing(!!d.following);
            setCachedFollow(vendorId, !!d.following);
          }
          setFollowStatusLoaded(true);
        })
        .catch(() => setFollowStatusLoaded(true))
    );
  }, [vendorId, isSignedIn, getToken, setCachedFollow]);

  useEffect(() => {
    setSavedRating(getSavedRating(vendorId));
    setReported(hasReported(vendorId, user?.id));
  }, [vendorId]);

  const handleFollow = async () => {
    if (!user) { navigate('/app/sign-in'); return; }
    if (vendor && user.id === vendor.userId) {
      toast('لا يمكنك متابعة نفسك 😅', { duration: 2500 });
      return;
    }
    if (following) { setUnfollowConfirm(true); return; }
    setFollowLoading(true);
    try {
      const t = await getToken();
      const res = await fetch(`/api/vendor/follow/${vendorId}`, { method: 'POST', headers: { Authorization: `Bearer ${t}` } });
      if (res.ok) { setFollowing(true); setCachedFollow(vendorId, true); }
      else if (res.status === 403) { toast.error('تم حظرك من متابعة هذا التاجر', { duration: 3500 }); }
    } catch { /**/ }
    setFollowLoading(false);
  };

  const handleUnfollow = async () => {
    setFollowLoading(true);
    try {
      const t = await getToken();
      const res = await fetch(`/api/vendor/follow/${vendorId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${t}` } });
      if (res.ok) { setFollowing(false); setUnfollowConfirm(false); setCachedFollow(vendorId, false); }
    } catch { /**/ }
    setFollowLoading(false);
  };

  const handleShare = () => {
    const url = `${window.location.origin}/app/vendor-profile/${vendorId}`;
    if (navigator.share) {
      navigator.share({ title: vendor?.businessName ?? 'تاجر', url }).catch(e => {
        if ((e as Error)?.name !== 'AbortError') console.error(e);
      });
    } else {
      void navigator.clipboard.writeText(url).then(() => {
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2500);
      });
    }
  };

  const submitRating = async () => {
    if (!pendingRating) return;
    localStorage.setItem(RATING_KEY(vendorId), String(pendingRating));
    setSavedRating(pendingRating);
    if (isSignedIn) {
      try {
        const tok = await getToken();
        await fetch(`/api/vendor/ratings/${vendorId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ rating: pendingRating, comment: ratingComment.trim() || undefined }),
        });
      } catch { /**/ }
    }
    toast.success('تم إرسال تقييمك');
    setShowRatingModal(false);
  };

  const submitReport = useCallback(async () => {
    if (!reportReason.trim()) return;
    setReportSending(true);
    localStorage.setItem(LOCAL_KEY(vendorId, user?.id), '1');
    setReported(true);
    try {
      await fetch(`/api/vendor/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendorId, reason: reportReason.trim() }),
      });
    } catch { /**/ }
    setReportSending(false);
    setShowReportModal(false);
    toast.success('تم الإبلاغ بنجاح');
  }, [vendorId, reportReason]);

  const exportCSV = () => {
    if (!vendor) return;
    const rows = [['المنتج', 'الفئة', 'سعر الشراء', 'سعر البيع', 'الوحدة', 'ملاحظات', 'آخر تحديث']];
    vendor.prices.forEach(p => rows.push([
      p.itemName,
      CAT_LABELS[p.category] ?? p.category,
      p.priceBuy != null ? String(p.priceBuy) : '',
      p.priceSell != null ? String(p.priceSell) : '',
      p.unit ?? '',
      p.notes ?? '',
      new Date(p.updatedAt).toLocaleDateString('ar-SY'),
    ]));
    const csv = '\uFEFF' + rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `prices-${vendor.businessName}.csv`;
    a.click();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-14" dir="rtl">
        {/* Header skeleton */}
        <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b border-border flex items-center justify-between px-4 py-3">
          <div className="p-1.5"><Skeleton className="w-5 h-5 rounded" /></div>
          <Skeleton className="h-4 w-32 rounded" />
          <div className="p-1.5"><Skeleton className="w-5 h-5 rounded" /></div>
        </div>
        <div className="px-4 pt-5 flex flex-col gap-4">
          {/* Logo + name */}
          <div className="flex flex-col items-center gap-3 py-4">
            <Skeleton className="w-24 h-24 rounded-2xl" />
            <Skeleton className="h-5 w-40 rounded" />
            <Skeleton className="h-3 w-24 rounded" />
          </div>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-2xl" />)}
          </div>
          {/* Follow button */}
          <Skeleton className="h-11 w-full rounded-2xl" />
          {/* Info cards */}
          {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
          {/* Price rows */}
          <div className="mt-2 flex flex-col gap-2">
            {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !vendor) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6" dir="rtl">
        <Building2 className="w-16 h-16 text-muted-foreground/40" />
        <p className="font-bold text-muted-foreground text-lg">التاجر غير موجود</p>
        <button type="button" onClick={() => navigate('/app/home')} className="text-primary font-bold text-sm flex items-center gap-1">
          <ArrowRight className="w-4 h-4" /> العودة للرئيسية
        </button>
      </div>
    );
  }

  const byCategory = vendor.prices.reduce<Record<string, typeof vendor.prices>>((acc, p) => {
    const cat = p.category ?? 'other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {});

  const mapUrl = vendor.address
    ? `https://maps.google.com/?q=${encodeURIComponent(vendor.address + (vendor.city ? `, ${vendor.city}` : '') + ', Syria')}`
    : vendor.governorate
    ? `https://maps.google.com/?q=${encodeURIComponent(vendor.governorate + ', Syria')}`
    : null;

  return (
    <div className="min-h-screen bg-background pb-14" dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b border-border flex items-center justify-between px-4 py-3">
        <button type="button" onClick={() => window.history.back()} className="p-1.5 hover:bg-secondary rounded-xl">
          <ChevronLeft className="w-5 h-5 rotate-180" />
        </button>
        <div />
        <button type="button" onClick={handleShare} className="p-1.5 hover:bg-secondary rounded-xl text-muted-foreground hover:text-primary transition-colors">
          <Share2 className="w-5 h-5" />
        </button>
      </div>

      <AnimatePresence>
        {shareCopied && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg">
            ✓ تم نسخ الرابط
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {/* ─── Profile card ─── */}
        <div className="bg-card rounded-3xl p-5 border border-border shadow-sm">
          <div className="flex gap-4 items-start">
            {vendor.logoUrl ? (
              <button type="button" onClick={() => setLogoLightbox(true)}
                className="flex-shrink-0 focus:outline-none active:scale-95 transition-transform">
                <img src={vendor.logoUrl} className="w-20 h-20 rounded-2xl object-cover border border-border" alt="" />
              </button>
            ) : (
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center border border-amber-200/60 flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #fef3c720, #fbbf2420)' }}>
                <Building2 className="w-10 h-10 text-amber-600" />
              </div>
            )}
            <div className="flex flex-col gap-1.5 flex-1 min-w-0">
              <div className="flex items-center gap-1 flex-wrap">
                <h1 className="font-black text-lg leading-tight text-blue-600 dark:text-blue-400">{vendor.businessName}</h1>
                {vendor.isGolden && <GoldenBadge size={20} />}
              </div>
              {vendor.avgRating !== null && vendor.ratingCount > 0 && (
                <StarRow avg={vendor.avgRating} count={vendor.ratingCount} />
              )}
              <div className="flex items-center gap-3 flex-wrap text-xs text-muted-foreground font-bold mt-0.5">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {formatNum(vendor.followerCount, { decimals: 0 })} متابع
                </span>
                {vendor.governorate && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {vendor.governorate}{vendor.city ? ` / ${vendor.city}` : ''}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {(() => { const d = new Date(vendor.createdAt); return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`; })()}
                </span>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="mt-4 space-y-1.5">
            {vendor.phone && (
              <a href={`tel:${vendor.phone}`} className="flex items-center gap-2 text-primary font-bold text-sm">
                <Phone className="w-4 h-4 flex-shrink-0" />
                <span dir="ltr">{vendor.phone}</span>
              </a>
            )}
            {vendor.address && (
              <div className="flex items-start gap-2 text-muted-foreground text-sm">
                <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{vendor.address}</span>
              </div>
            )}
          </div>

          {/* Map button */}
          {mapUrl && (
            <a href={mapUrl} target="_blank" rel="noopener noreferrer"
              className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs font-bold hover:bg-blue-100 transition-colors w-fit">
              <Navigation className="w-3.5 h-3.5" />
              عرض على الخريطة
            </a>
          )}

          {/* Follow button */}
          {!followStatusLoaded ? (
            <div className="w-full mt-4 py-2.5 rounded-2xl bg-secondary flex items-center justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <button type="button" disabled={followLoading} onClick={handleFollow}
              className={`w-full mt-4 py-2.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60 ${
                following ? 'bg-secondary text-muted-foreground border border-border' : 'bg-primary text-primary-foreground'
              }`}>
              {followLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : following ? (
                <><UserCheck className="w-4 h-4" /> أتابع</>
              ) : (
                <><UserPlus className="w-4 h-4" /> متابعة</>
              )}
            </button>
          )}

          {/* Rating + Report row */}
          <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between">
            <button type="button"
              onClick={() => { setPendingRating(savedRating || 3); setRatingComment(''); setShowRatingModal(true); }}
              className="flex items-center gap-2 group">
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map(s => (
                  <Star key={s}
                    className={`w-4 h-4 transition-colors ${savedRating >= s ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/30 group-hover:text-amber-300'}`} />
                ))}
              </div>
              <span className="text-xs text-muted-foreground font-bold">
                {savedRating ? `تقييمك: ${savedRating}/5` : 'قيّم التاجر'}
              </span>
            </button>
            <button type="button"
              onClick={() => !reported && setShowReportModal(true)}
              disabled={reported}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                reported
                  ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-500 cursor-not-allowed'
                  : 'bg-secondary text-muted-foreground hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20'
              }`}>
              <Flag className="w-3.5 h-3.5" />
              {reported ? 'تم الإبلاغ' : 'إبلاغ'}
            </button>
          </div>
        </div>

        {/* ─── Prices section ─── */}
        {vendor.prices.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-base">الأسعار الحالية</h2>
              <button type="button" onClick={exportCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 transition-colors">
                <Download className="w-3.5 h-3.5" />
                تصدير CSV
              </button>
            </div>

            {Object.entries(byCategory).map(([cat, items]) => (
              <div key={cat} className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
                <div className="px-4 py-2.5 flex items-center gap-2"
                  style={{ background: `${CAT_COLORS[cat] ?? '#6b7280'}12` }}>
                  <span className="font-black text-sm" style={{ color: CAT_COLORS[cat] ?? '#6b7280' }}>
                    {CAT_LABELS[cat] ?? cat}
                  </span>
                  <span className="text-[10px] text-muted-foreground bg-background/60 px-1.5 py-0.5 rounded-full">{items.length}</span>
                </div>
                <div className="divide-y divide-border">
                  {items.map(p => {
                    const stale = isStale(p.updatedAt);
                    return (
                      <button key={p.id} type="button"
                        onClick={() => setSelectedPrice(p)}
                        className="w-full flex items-start justify-between px-4 py-3.5 gap-3 text-right hover:bg-secondary/30 active:bg-secondary/50 transition-colors">
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm">{p.itemName}</p>
                          {p.unit && <p className="text-xs text-muted-foreground">{p.unit}</p>}
                          {p.notes && <p className="text-xs text-muted-foreground/70 italic mt-0.5 line-clamp-1">{p.notes}</p>}
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {formatRelativeAr(p.updatedAt)}
                            </span>
                            {stale && (
                              <span className="flex items-center gap-0.5 text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded-full">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                قد يكون غير محدّث
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          {p.priceSell != null && (
                            <span className="text-sm font-black text-primary">
                              {formatNum(p.priceSell, { decimals: 0 })} <span className="text-[10px] font-bold text-muted-foreground">ل.س</span>
                            </span>
                          )}
                          {p.priceBuy != null && p.priceSell == null && (
                            <span className="text-sm font-black text-primary">
                              {formatNum(p.priceBuy, { decimals: 0 })} <span className="text-[10px] font-bold text-muted-foreground">ل.س</span>
                            </span>
                          )}
                          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 mt-0.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {vendor.prices.length === 0 && (
          <div className="text-center py-10 text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="font-bold text-sm">لا توجد أسعار منشورة حالياً</p>
          </div>
        )}
      </div>

      {/* ─── Logo Lightbox ─── */}
      <AnimatePresence>
        {logoLightbox && vendor.logoUrl && (
          <motion.div
            className="fixed inset-0 z-[400] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setLogoLightbox(false)}>
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.85, opacity: 0 }}
              className="relative max-w-sm w-full" onClick={e => e.stopPropagation()}>
              <img src={vendor.logoUrl} alt={vendor.businessName}
                className="w-full rounded-3xl object-contain shadow-2xl" />
              <button type="button" onClick={() => setLogoLightbox(false)}
                className="absolute -top-3 -right-3 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center text-white">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Price Detail Modal ─── */}
      <AnimatePresence>
        {selectedPrice && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-end justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedPrice(null)} />
            <motion.div
              className="relative w-full max-w-sm bg-card rounded-t-3xl shadow-2xl mx-auto overflow-hidden"
              dir="rtl"
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 380 }}
              onClick={e => e.stopPropagation()}>
              {/* Handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>
              <div className="px-5 pb-6 flex flex-col gap-4">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-black text-base">{selectedPrice.itemName}</h3>
                    <span className="text-xs text-muted-foreground">{CAT_LABELS[selectedPrice.category] ?? selectedPrice.category}</span>
                  </div>
                  <button type="button" onClick={() => setSelectedPrice(null)}
                    className="p-1.5 hover:bg-secondary rounded-xl"><X className="w-4 h-4" /></button>
                </div>

                {/* Vendor source card */}
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200/60 dark:border-blue-800/40">
                  {vendor.logoUrl ? (
                    <img src={vendor.logoUrl} className="w-10 h-10 rounded-xl object-cover flex-shrink-0" alt="" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-5 h-5 text-amber-600" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-black text-sm text-blue-600 dark:text-blue-400 truncate">{vendor.businessName}</span>
                      {vendor.isGolden && <GoldenBadge size={16} />}
                    </div>
                    {vendor.governorate && (
                      <span className="text-[10px] text-muted-foreground">{vendor.governorate}</span>
                    )}
                  </div>
                  {vendor.avgRating != null && vendor.ratingCount > 0 && (
                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      <Star className="w-3 h-3 text-primary fill-primary" />
                      <span className="text-xs font-bold text-primary">{vendor.avgRating.toFixed(1)}</span>
                    </div>
                  )}
                </div>

                {/* Prices */}
                <div className="flex flex-col gap-2">
                  {selectedPrice.priceSell != null && (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-red-50 dark:bg-red-900/15 border border-red-200/50">
                      <span className="text-sm font-bold text-red-700 dark:text-red-300">سعر البيع</span>
                      <span className="font-black text-lg text-red-600 dark:text-red-400">
                        {formatNum(selectedPrice.priceSell, { decimals: 0 })} <span className="text-xs text-red-500/70">ل.س</span>
                      </span>
                    </div>
                  )}
                  {selectedPrice.priceBuy != null && (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-green-50 dark:bg-green-900/15 border border-green-200/50">
                      <span className="text-sm font-bold text-green-700 dark:text-green-300">سعر الشراء</span>
                      <span className="font-black text-lg text-green-600 dark:text-green-400">
                        {formatNum(selectedPrice.priceBuy, { decimals: 0 })} <span className="text-xs text-green-500/70">ل.س</span>
                      </span>
                    </div>
                  )}
                  {selectedPrice.priceBuy == null && selectedPrice.priceSell == null && (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-primary/5 border border-primary/20">
                      <span className="text-sm font-bold">السعر</span>
                      <span className="font-black text-lg text-primary">— <span className="text-xs text-muted-foreground">ل.س</span></span>
                    </div>
                  )}
                  {selectedPrice.unit && (
                    <p className="text-xs text-muted-foreground text-center">الوحدة: {selectedPrice.unit}</p>
                  )}
                  {selectedPrice.notes && (
                    <p className="text-xs text-muted-foreground bg-secondary/60 rounded-xl p-3 leading-relaxed">{selectedPrice.notes}</p>
                  )}
                </div>

                {/* Update time + stale warning */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    {formatRelativeAr(selectedPrice.updatedAt)}
                  </span>
                  {isStale(selectedPrice.updatedAt) && (
                    <span className="flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3 h-3" />
                      قد يكون هذا السعر غير محدَّث
                    </span>
                  )}
                </div>

                {/* Compare button */}
                <button type="button"
                  onClick={() => { setSelectedPrice(null); navigate(`/app/market/${selectedPrice.category}`); }}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-2xl border border-primary/40 bg-primary/5 text-primary font-black text-sm hover:bg-primary/10 transition-colors">
                  <TrendingUp className="w-4 h-4" />
                  مقارنة مع تجار آخرين في نفس الفئة
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Rating Modal ─── */}
      <AnimatePresence>
        {showRatingModal && (
          <motion.div className="fixed inset-0 z-[300] flex items-end justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowRatingModal(false)} />
            <motion.div
              className="relative w-full max-w-sm bg-card rounded-t-3xl p-6 flex flex-col gap-4 shadow-2xl mx-auto"
              dir="rtl"
              initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 380 }}
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="font-black text-base">تقييم <span className="text-blue-600 dark:text-blue-400">{vendor.businessName}</span></h3>
                <button type="button" onClick={() => setShowRatingModal(false)}
                  className="p-1.5 hover:bg-secondary rounded-xl"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex justify-center gap-3">
                {[1,2,3,4,5].map(star => (
                  <button key={star} type="button"
                    onClick={() => setPendingRating(star === pendingRating ? 0 : star)}
                    className={`p-1 rounded-xl transition-all active:scale-90 ${pendingRating >= star ? 'text-pink-500 scale-110' : 'text-muted-foreground/30 hover:text-pink-300'}`}>
                    <Star className={`w-8 h-8 ${pendingRating >= star ? 'fill-pink-500' : ''}`} />
                  </button>
                ))}
              </div>
              {pendingRating > 0 && (
                <p className="text-center text-sm font-black text-amber-500">
                  {pendingRating === 5 ? 'ممتاز ⭐' : pendingRating === 4 ? 'جيد جداً' : pendingRating === 3 ? 'جيد' : pendingRating === 2 ? 'مقبول' : 'ضعيف'}
                </p>
              )}
              <textarea
                value={ratingComment} onChange={e => setRatingComment(e.target.value)}
                placeholder="أضف تعليقاً (اختياري)..." rows={3}
                className="w-full resize-none rounded-2xl bg-secondary/60 border border-border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowRatingModal(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-border font-bold text-sm hover:bg-secondary transition-colors">
                  إلغاء
                </button>
                <button type="button" onClick={() => void submitRating()} disabled={!pendingRating}
                  className="flex-1 py-2.5 rounded-2xl bg-primary text-primary-foreground font-black text-sm disabled:opacity-50 active:scale-95 transition-all">
                  إرسال التقييم
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Report Modal ─── */}
      <AnimatePresence>
        {showReportModal && (
          <motion.div className="fixed inset-0 z-[300] flex items-end justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowReportModal(false)} />
            <motion.div
              className="relative w-full max-w-sm bg-card rounded-t-3xl p-6 flex flex-col gap-4 shadow-2xl mx-auto"
              dir="rtl"
              initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 380 }}
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="font-black text-base">الإبلاغ عن <span className="text-blue-600 dark:text-blue-400">{vendor.businessName}</span></h3>
                <button type="button" onClick={() => setShowReportModal(false)}
                  className="p-1.5 hover:bg-secondary rounded-xl"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex flex-col gap-2">
                {['أسعار مضللة أو مزيفة', 'محتوى مسيء', 'تاجر مزيف', 'سلوك مشبوه', 'سبب آخر'].map(reason => (
                  <button key={reason} type="button"
                    onClick={() => setReportReason(reason)}
                    className={`text-right px-3 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                      reportReason === reason
                        ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-800/40 text-red-700 dark:text-red-300'
                        : 'border-border hover:bg-secondary'
                    }`}>
                    {reason}
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowReportModal(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-border font-bold text-sm hover:bg-secondary transition-colors">
                  إلغاء
                </button>
                <button type="button" onClick={() => void submitReport()}
                  disabled={!reportReason || reportSending}
                  className="flex-1 py-2.5 rounded-2xl bg-red-500 text-white font-black text-sm disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2">
                  {reportSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flag className="w-4 h-4" />}
                  إرسال البلاغ
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Unfollow confirmation ─── */}
      <AnimatePresence>
        {unfollowConfirm && (
          <motion.div className="fixed inset-0 z-[300] flex items-center justify-center p-6"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setUnfollowConfirm(false)}>
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div
              className="relative z-10 bg-card rounded-3xl p-6 shadow-2xl w-full max-w-sm" dir="rtl"
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              onClick={e => e.stopPropagation()}>
              <h3 className="font-black text-base mb-2">إلغاء المتابعة؟</h3>
              <p className="text-sm text-muted-foreground mb-5">هل تريد إلغاء متابعة <span className="font-bold text-blue-600 dark:text-blue-400">{vendor.businessName}</span>؟</p>
              <div className="flex gap-3">
                <button type="button" onClick={() => setUnfollowConfirm(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-border font-bold text-sm hover:bg-secondary transition-colors">
                  إلغاء
                </button>
                <button type="button" onClick={() => void handleUnfollow()} disabled={followLoading}
                  className="flex-1 py-2.5 rounded-2xl bg-destructive text-destructive-foreground font-black text-sm flex items-center justify-center gap-2 disabled:opacity-60">
                  {followLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'إلغاء المتابعة'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
