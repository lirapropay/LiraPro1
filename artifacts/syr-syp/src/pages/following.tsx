import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'wouter';
import { ChevronLeft, UserMinus, Loader2, Building2, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { GoldenBadge } from '@/components/golden-badge';
import { toast } from 'sonner';

interface FollowedVendor {
  vendorId: string;
  businessName: string;
  category: string;
  logoUrl: string | null;
  governorate: string | null;
  isGolden: boolean;
  followedAt: string;
}

function formatDateYMD(dateStr: string): string {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}

const CAT_LABELS: Record<string, string> = {
  currency: 'صرافة وعملات',
  gold: 'ذهب ومجوهرات',
  fuel: 'محروقات',
  food: 'مواد غذائية',
  vegetables: 'خضار وفواكه',
  meat: 'لحوم',
  construction: 'مواد بناء',
  agriculture: 'زراعة',
  metals: 'معادن',
  transport: 'نقل وشحن',
  electronics: 'إلكترونيات',
  crypto: 'كريبتو',
  local_market: 'أسواق محلية',
  feed: 'أعلاف',
};

export default function FollowingPage() {
  const [, navigate] = useLocation();
  const { getToken, user } = useAuth();
  const [vendors, setVendors] = useState<FollowedVendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [unfollowConfirm, setUnfollowConfirm] = useState<FollowedVendor | null>(null);
  const [unfollowing, setUnfollowing] = useState(false);

  const authFetch = useCallback(async (url: string, opts?: RequestInit) => {
    const token = await getToken();
    return fetch(url, {
      ...opts,
      headers: { ...(opts?.headers as Record<string, string>), Authorization: `Bearer ${token}` },
    });
  }, [getToken]);

  const loadFollowings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/vendor/my-followings');
      if (res.ok) setVendors(await res.json() as FollowedVendor[]);
    } catch { /**/ }
    setLoading(false);
  }, [authFetch]);

  useEffect(() => {
    if (user) void loadFollowings();
    else setLoading(false);
  }, [user, loadFollowings]);

  const handleUnfollow = async (v: FollowedVendor) => {
    setUnfollowing(true);
    try {
      const res = await authFetch(`/api/vendor/follow/${v.vendorId}`, { method: 'DELETE' });
      if (res.ok) {
        setVendors(prev => prev.filter(x => x.vendorId !== v.vendorId));
        toast.success(`تم إلغاء متابعة ${v.businessName}`);
      }
    } catch { /**/ }
    setUnfollowing(false);
    setUnfollowConfirm(null);
  };

  if (!user && !loading) {
    navigate('/app/sign-in');
    return null;
  }

  return (
    <div className="flex flex-col pb-28 min-h-screen bg-background" dir="rtl">
      {/* Header */}
      <div className="sticky top-14 z-40 bg-background/95 backdrop-blur-xl border-b border-border/60 px-4 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/app/home')}
          className="p-1.5 hover:bg-secondary rounded-lg transition-colors"
        >
          <ChevronLeft className="w-5 h-5 rotate-180" />
        </button>
        <div className="flex-1 min-w-0">
          <span className="font-black text-sm">المتابعات</span>
          {!loading && vendors.length > 0 && (
            <span className="mr-2 text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              {vendors.length}
            </span>
          )}
        </div>
      </div>

      <div className="px-4 pt-4 flex flex-col gap-3">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        ) : vendors.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4 py-20 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Users className="w-8 h-8 text-primary/40" />
            </div>
            <div>
              <p className="font-black text-base mb-1">لا تتابع أي تاجر بعد</p>
              <p className="text-sm text-muted-foreground">
                ابحث عن التجار في الأسعار المحلية وتابعهم لتظهر هنا
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/app/home')}
              className="px-5 py-2.5 rounded-2xl bg-primary text-primary-foreground font-black text-sm active:scale-95 transition-all"
            >
              استعرض أسعار التجار
            </button>
          </motion.div>
        ) : (
          <Card className="border-none shadow-sm overflow-hidden">
            <CardContent className="p-0">
              {vendors.map((v, i) => (
                <motion.div
                  key={v.vendorId}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer hover:bg-secondary/40 transition-colors ${i < vendors.length - 1 ? 'border-b border-border/40' : ''}`}
                  onClick={() => navigate(`/app/vendor-profile/${v.vendorId}`)}
                >
                  {/* Logo */}
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/30 flex items-center justify-center flex-shrink-0">
                    {v.logoUrl
                      ? <img src={v.logoUrl} className="w-full h-full object-cover" alt="" />
                      : <Building2 className="w-6 h-6 text-amber-500" />}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="font-black text-sm text-blue-600 dark:text-blue-400 truncate">
                        {v.businessName}
                      </span>
                      {v.isGolden && <GoldenBadge size={16} />}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {v.category && (
                        <span className="text-[10px] text-muted-foreground">
                          {CAT_LABELS[v.category] ?? v.category}
                        </span>
                      )}
                      {v.governorate && (
                        <span className="text-[10px] text-muted-foreground">· {v.governorate}</span>
                      )}
                      <span className="text-[10px] text-muted-foreground/60 mr-auto" dir="ltr">
                        {formatDateYMD(v.followedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Unfollow button */}
                  <button
                    type="button"
                    onClick={() => setUnfollowConfirm(v)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-secondary text-muted-foreground text-[11px] font-bold active:scale-95 transition-all hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 flex-shrink-0"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                    إلغاء
                  </button>
                </motion.div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Unfollow confirmation modal */}
      <AnimatePresence>
        {unfollowConfirm && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => !unfollowing && setUnfollowConfirm(null)}
            />
            <motion.div
              className="relative w-full max-w-sm bg-card rounded-t-3xl p-6 flex flex-col gap-5 shadow-2xl mx-auto"
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 380 }}
            >
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <UserMinus className="w-7 h-7 text-red-500" />
                </div>
                <div>
                  <h3 className="font-black text-base mb-1">إلغاء المتابعة</h3>
                  <p className="text-sm text-muted-foreground">
                    هل تريد إلغاء متابعة{' '}
                    <strong className="text-foreground">{unfollowConfirm.businessName}</strong>؟
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={unfollowing}
                  onClick={() => setUnfollowConfirm(null)}
                  className="flex-1 py-3 rounded-2xl bg-secondary text-foreground font-bold text-sm disabled:opacity-60"
                >
                  تراجع
                </button>
                <button
                  type="button"
                  disabled={unfollowing}
                  onClick={() => void handleUnfollow(unfollowConfirm)}
                  className="flex-1 py-3 rounded-2xl bg-red-500 text-white font-black text-sm disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {unfollowing
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <UserMinus className="w-4 h-4" />}
                  إلغاء المتابعة
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
