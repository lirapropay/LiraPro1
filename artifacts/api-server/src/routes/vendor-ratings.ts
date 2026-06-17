import { Router, type IRouter } from "express";
import { requireSupabaseAuth } from "../middlewares/requireSupabaseAuth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { emitNotification } from "../services/notificationService.js";

const router: IRouter = Router();

// ── POST /vendor/ratings/:vendorId ────────────────────────────────────────────
// Submit or update a rating for a vendor (upsert by vendor_id+user_id)
router.post("/vendor/ratings/:vendorId", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const { vendorId } = req.params;
    const { rating, message } = req.body as { rating: number; message?: string };

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({ error: "Rating must be between 1 and 5" });
      return;
    }

    const { data: vendor, error: vendorErr } = await supabaseAdmin!
      .from("vendors")
      .select("id, user_id, business_name")
      .eq("id", vendorId)
      .single();
    if (vendorErr || !vendor) {
      res.status(404).json({ error: "Vendor not found" });
      return;
    }

    const { data: profile } = await supabaseAdmin!
      .from("profiles")
      .select("full_name, username")
      .eq("id", userId)
      .single();
    const p = profile as Record<string, unknown> | null;
    const displayName = (p?.full_name as string) || (p?.username as string) || "مستخدم";

    const { data: ratingRow, error } = await supabaseAdmin!
      .from("vendor_ratings")
      .upsert(
        { vendor_id: vendorId, user_id: userId, rating, message: message || null },
        { onConflict: "vendor_id,user_id" }
      )
      .select("id")
      .single();

    if (error) {
      req.log.error({ error }, "Failed to save rating");
      res.status(500).json({ error: "Failed to save rating" });
      return;
    }

    const v = vendor as Record<string, unknown>;
    try {
      await emitNotification({
        recipientType: "user",
        targetUserId: v.user_id as string,
        type: "rating",
        title: "تقييم جديد",
        body: `قيّمك ${displayName} بـ ${rating} ${rating === 1 ? 'نجمة' : 'نجوم'}`,
        category: "vendors",
        skipDedup: true,
      });
    } catch (notifErr) {
      req.log.warn({ notifErr }, "Rating notification failed (non-fatal)");
    }

    res.json({ success: true, id: (ratingRow as Record<string, unknown>).id });
  } catch (err) {
    req.log.error({ err }, "Failed to submit rating");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /vendor/ratings/:vendorId ─────────────────────────────────────────────
// Get ratings for a vendor (public)
router.get("/vendor/ratings/:vendorId", async (req, res): Promise<void> => {
  try {
    const { vendorId } = req.params;
    const { data: ratings, error } = await supabaseAdmin!
      .from("vendor_ratings")
      .select("id, user_id, rating, message, created_at")
      .eq("vendor_id", vendorId)
      .order("created_at", { ascending: false });

    if (error) {
      res.status(500).json({ error: "Failed to fetch ratings" });
      return;
    }

    const userIds = (ratings ?? []).map((r: Record<string, unknown>) => r.user_id as string);
    const profileMap = new Map<string, Record<string, unknown>>();
    if (userIds.length > 0) {
      const { data: profiles } = await supabaseAdmin!
        .from("profiles")
        .select("id, full_name, username, avatar_url")
        .in("id", userIds);
      for (const p of (profiles ?? []) as Record<string, unknown>[]) {
        profileMap.set(p.id as string, p);
      }
    }

    const result = (ratings ?? []).map((r: Record<string, unknown>) => {
      const p = profileMap.get(r.user_id as string);
      return {
        id: r.id,
        rating: r.rating,
        message: r.message,
        createdAt: r.created_at,
        userId: r.user_id,
        displayName: (p?.full_name as string) || (p?.username as string) || "مستخدم",
        avatarUrl: (p?.avatar_url as string) || null,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
    void err;
  }
});

// ── GET /vendor/ratings/:vendorId/my-rating ───────────────────────────────────
// Get the authenticated user's rating for a vendor
router.get("/vendor/ratings/:vendorId/my-rating", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const { vendorId } = req.params;
    const { data } = await supabaseAdmin!
      .from("vendor_ratings")
      .select("id, rating, message")
      .eq("vendor_id", vendorId)
      .eq("user_id", userId)
      .maybeSingle();
    res.json(data ?? null);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
    void err;
  }
});

// ── POST /vendor/ratings/:ratingId/report ────────────────────────────────────
// Report a rating
router.post("/vendor/ratings/:ratingId/report", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const reporterId = req.supabaseUserId!;
    const { ratingId } = req.params;
    const { reason } = req.body as { reason: string };

    if (!reason) {
      res.status(400).json({ error: "Reason required" });
      return;
    }

    const { error } = await supabaseAdmin!
      .from("vendor_reports")
      .insert({ rating_id: ratingId, reporter_user_id: reporterId, reason });

    if (error) {
      res.status(500).json({ error: "Failed to submit report" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
    void err;
  }
});

// ── GET /admin/vendors/:vendorId/ratings ──────────────────────────────────────
// Admin: view all ratings for a vendor
router.get("/admin/vendors/:vendorId/ratings", async (req, res): Promise<void> => {
  try {
    const adminToken = req.headers["x-admin-token"] as string;
    if (adminToken !== process.env.ADMIN_TOKEN) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { vendorId } = req.params;
    const { data: ratings } = await supabaseAdmin!
      .from("vendor_ratings")
      .select("id, user_id, rating, message, created_at")
      .eq("vendor_id", vendorId)
      .order("created_at", { ascending: false });

    const userIds = (ratings ?? []).map((r: Record<string, unknown>) => r.user_id as string);
    const profileMap = new Map<string, Record<string, unknown>>();
    if (userIds.length > 0) {
      const { data: profiles } = await supabaseAdmin!
        .from("profiles")
        .select("id, full_name, username, avatar_url")
        .in("id", userIds);
      for (const p of (profiles ?? []) as Record<string, unknown>[]) {
        profileMap.set(p.id as string, p);
      }
    }

    const result = (ratings ?? []).map((r: Record<string, unknown>) => {
      const p = profileMap.get(r.user_id as string);
      return {
        id: r.id,
        rating: r.rating,
        message: r.message,
        createdAt: r.created_at,
        userId: r.user_id,
        displayName: (p?.full_name as string) || (p?.username as string) || "مستخدم",
        avatarUrl: (p?.avatar_url as string) || null,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
    void err;
  }
});

// ── GET /admin/vendors/:vendorId/reports ──────────────────────────────────────
// Admin: view all reports on ratings for a vendor
router.get("/admin/vendors/:vendorId/reports", async (req, res): Promise<void> => {
  try {
    const adminToken = req.headers["x-admin-token"] as string;
    if (adminToken !== process.env.ADMIN_TOKEN) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { vendorId } = req.params;
    const { data: ratings } = await supabaseAdmin!
      .from("vendor_ratings")
      .select("id")
      .eq("vendor_id", vendorId);
    const ratingIds = (ratings ?? []).map((r: Record<string, unknown>) => r.id as string);

    if (ratingIds.length === 0) {
      res.json([]);
      return;
    }

    const { data: reports } = await supabaseAdmin!
      .from("vendor_reports")
      .select("id, rating_id, reporter_user_id, reason, created_at")
      .in("rating_id", ratingIds)
      .order("created_at", { ascending: false });

    res.json(reports ?? []);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
    void err;
  }
});

// ── GET /admin/vendors/:vendorId/followers-count ──────────────────────────────
// Admin: get followers count for a vendor
router.get("/admin/vendors/:vendorId/followers-count", async (req, res): Promise<void> => {
  try {
    const adminToken = req.headers["x-admin-token"] as string;
    if (adminToken !== process.env.ADMIN_TOKEN) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { vendorId } = req.params;
    const { count, error } = await supabaseAdmin!
      .from("vendor_followers")
      .select("id", { count: "exact", head: true })
      .eq("vendor_id", vendorId);
    if (error) { res.status(500).json({ error: "Internal server error" }); return; }
    res.json({ count: count ?? 0 });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
    void err;
  }
});

export default router;
