import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Phone, Building2, Star, Users, ChevronLeft, Share2, UserPlus, UserCheck, Loader2, ArrowRight, Calendar, X } from 'lucide-react';
import { useUser, useAuth } from '@/context/auth-context';
import { GoldenBadge } from '@/components/golden-badge';
import { useApp } from '@/context/app-context';

interface VendorPublicData {
  id: string;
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
};

function StarRow({ avg, count }: { avg: number; count: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map(s => (
          <Star
            key={s}
            className={`w-4 h-4 ${s <= Math.round(avg) ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/30 fill-muted-foreground/10'}`}
          />
        ))}
      </div>
      <span className="text-sm font-black text-amber-600">{avg.toFixed(1)}</span>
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

  const [following, setFollowing] = useState<boolean | null>(null);
  const [followLoading, setFollowLoading] = useState(false);
  const [unfollowConfirm, setUnfollowConfirm] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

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
    if (!vendorId || !isSignedIn) return;
    getToken().then(t =>
      fetch(`/api/vendor/follow/${vendorId}/status`, { headers: { Authorization: `Bearer ${t}` } })
        .then(r => r.ok ? r.json() : null)
        .then((d: { following?: boolean } | null) => { if (d) setFollowing(!!d.following); })
        .catch(() => {})
    );
  }, [vendorId, isSignedIn, getToken]);

  const handleFollow = async () => {
    if (!user) { navigate('/app/sign-in'); return; }
    if (following) { setUnfollowConfirm(true); return; }
    setFollowLoading(true);
    try {
      const t = await getToken();
      const res = await fetch(`/api/vendor/follow/${vendorId}`, { method: 'POST', headers: { Authorization: `Bearer ${t}` } });
      if (res.ok) setFollowing(true);
    } catch { /**/ }
    setFollowLoading(false);
  };

  const handleUnfollow = async () => {
    setFollowLoading(true);
    try {
      const t = await getToken();
      const res = await fetch(`/api/vendor/follow/${vendorId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${t}` } });
      if (res.ok) { setFollowing(false); setUnfollowConfirm(false); }
    } catch { /**/ }
    setFollowLoading(false);
  };

  const [logoLightbox, setLogoLightbox] = useState(false);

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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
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

  return (
    <div className="min-h-screen bg-background pb-10" dir="rtl">
      {/* Header bar */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b border-border flex items-center justify-between px-4 py-3">
        <button type="button" onClick={() => window.history.back()} className="p-1.5 hover:bg-secondary rounded-xl">
          <ChevronLeft className="w-5 h-5 rotate-180" />
        </button>
        <span className="font-black text-sm truncate max-w-[200px]">{vendor.businessName}</span>
        <button type="button" onClick={handleShare} className="p-1.5 hover:bg-secondary rounded-xl text-muted-foreground hover:text-primary transition-colors relative">
          <Share2 className="w-5 h-5" />
        </button>
      </div>

      {/* Copied toast */}
      <AnimatePresence>
        {shareCopied && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg"
          >
            ✓ تم نسخ الرابط
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {/* Profile card */}
        <div className="bg-card rounded-3xl p-5 border border-border shadow-sm">
          <div className="flex gap-4 items-start">
            {vendor.logoUrl ? (
              <button type="button" onClick={() => setLogoLightbox(true)} className="flex-shrink-0 focus:outline-none active:scale-95 transition-transform">
                <img src={vendor.logoUrl} className="w-20 h-20 rounded-2xl object-cover border border-border" alt="" />
              </button>
            ) : (
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center border border-amber-200/60 flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #fef3c720, #fbbf2420)' }}>
                <Building2 className="w-10 h-10 text-amber-600" />
              </div>
            )}
            <div className="flex flex-col gap-1.5 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-black text-lg leading-tight">{vendor.businessName}</h1>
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

          {/* Follow button */}
          <button
            type="button"
            disabled={followLoading}
            onClick={handleFollow}
            className={`w-full mt-4 py-2.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60 ${
              following
                ? 'bg-secondary text-muted-foreground border border-border'
                : 'bg-primary text-primary-foreground'
            }`}
          >
            {followLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : following ? (
              <><UserCheck className="w-4 h-4" /> متابَع</>
            ) : (
              <><UserPlus className="w-4 h-4" /> متابعة</>
            )}
          </button>
        </div>

        {/* Prices */}
        {vendor.prices.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-black text-base">الأسعار الحالية</h2>
            {Object.entries(byCategory).map(([cat, items]) => (
              <div key={cat} className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
                <div className="px-4 py-2.5 bg-secondary/50 border-b border-border">
                  <span className="font-black text-sm text-muted-foreground">{CAT_LABELS[cat] ?? cat}</span>
                </div>
                <div className="divide-y divide-border">
                  {items.map(p => (
                    <div key={p.id} className="flex items-center justify-between px-4 py-3 gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{p.itemName}</p>
                        {p.unit && <p className="text-xs text-muted-foreground">{p.unit}</p>}
                        {p.notes && <p className="text-xs text-muted-foreground/70 italic mt-0.5">{p.notes}</p>}
                      </div>
                      <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                        {p.priceSell != null && (
                          <span className="text-sm font-black text-primary">
                            {formatNum(p.priceSell)} <span className="text-xs font-bold text-muted-foreground">ل.س</span>
                          </span>
                        )}
                        {p.priceBuy != null && p.priceSell != null && (
                          <span className="text-xs text-muted-foreground">شراء: {formatNum(p.priceBuy)}</span>
                        )}
                        {p.priceBuy != null && p.priceSell == null && (
                          <span className="text-sm font-black text-primary">
                            {formatNum(p.priceBuy)} <span className="text-xs font-bold text-muted-foreground">ل.س</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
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

      {/* Logo Lightbox */}
      <AnimatePresence>
        {logoLightbox && vendor.logoUrl && (
          <motion.div
            className="fixed inset-0 z-[400] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLogoLightbox(false)}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              className="relative max-w-sm w-full"
              onClick={e => e.stopPropagation()}
            >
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

      {/* Unfollow confirmation */}
      <AnimatePresence>
        {unfollowConfirm && (
          <motion.div
            className="fixed inset-0 z-[300] flex items-center justify-center p-6"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setUnfollowConfirm(false)}
          >
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div
              className="relative z-10 bg-card rounded-3xl p-6 shadow-2xl w-full max-w-sm"
              dir="rtl"
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-black text-base mb-2">إلغاء المتابعة؟</h3>
              <p className="text-sm text-muted-foreground mb-5">هل تريد إلغاء متابعة <span className="font-bold text-foreground">{vendor.businessName}</span>؟</p>
              <div className="flex gap-3">
                <button type="button" onClick={() => setUnfollowConfirm(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-border font-bold text-sm hover:bg-secondary transition-colors">
                  إلغاء
                </button>
                <button type="button" onClick={handleUnfollow} disabled={followLoading}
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
