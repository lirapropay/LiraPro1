import { Router, type IRouter } from "express";
import { requireSupabaseAuth } from "../middlewares/requireSupabaseAuth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { emitNotification } from "../services/notificationService.js";

const router: IRouter = Router();

// ── POST /vendor/follow/:vendorId ─────────────────────────────────────────────
// Follow a vendor (auth required)
router.post("/vendor/follow/:vendorId", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const followerUserId = req.supabaseUserId!;
    const { vendorId } = req.params;

    // Get vendor from vendors table — try by vendors.id first, then by user_id
    let { data: vendor, error: vendorErr } = await supabaseAdmin!
      .from("vendors").select("id, user_id, business_name").eq("id", vendorId).maybeSingle();
    if (!vendor) {
      const fallback = await supabaseAdmin!
        .from("vendors").select("id, user_id, business_name").eq("user_id", vendorId).maybeSingle();
      vendor = fallback.data;
      vendorErr = fallback.error;
    }
    if (vendorErr || !vendor) { res.status(404).json({ error: "Vendor not found" }); return; }

    // Prevent following yourself
    if ((vendor as Record<string, unknown>).user_id === followerUserId) {
      res.status(400).json({ error: "Cannot follow yourself" }); return;
    }

    // Get follower's display name from profiles
    const { data: followerProfile } = await supabaseAdmin!
      .from("profiles")
      .select("full_name, username, email")
      .eq("id", followerUserId)
      .single();
    const fp = followerProfile as Record<string, unknown> | null;
    const rawUsername = (fp?.username as string) ?? "";
    const sanitizedUsername = rawUsername.includes("@") ? rawUsername.split("@")[0] : rawUsername;
    let followerName = (fp?.full_name as string) || sanitizedUsername || (fp?.email as string)?.split("@")[0] || "";
    // Fallback to auth API if profiles table has no useful data
    if (!followerName) {
      try {
        const { data: authUser } = await supabaseAdmin!.auth.admin.getUserById(followerUserId);
        const email = authUser?.user?.email ?? "";
        const meta = authUser?.user?.user_metadata as Record<string, unknown> | undefined;
        followerName = (meta?.full_name as string) || (meta?.name as string) || email.split("@")[0] || "مستخدم";
      } catch { followerName = "مستخدم"; }
    }

    // Use the resolved vendors.id (handles user_id-based URLs from vendor dashboard)
    const resolvedVendorId = (vendor as Record<string, unknown>).id as string;

    // Check if this user is blocked by the vendor admin
    const { data: blockAction } = await supabaseAdmin!
      .from("vendor_follower_actions")
      .select("action")
      .eq("vendor_id", resolvedVendorId)
      .eq("follower_user_id", followerUserId)
      .eq("action", "blocked")
      .maybeSingle();
    if (blockAction) {
      res.status(403).json({ error: "Blocked" }); return;
    }

    req.log.info({ followerUserId, resolvedVendorId, followerName }, "Attempting vendor follow upsert");

    // Insert/update follow — ignoreDuplicates:false so display name refreshes on re-follow
    const { error: insertErr } = await supabaseAdmin!
      .from("vendor_followers")
      .upsert(
        { vendor_id: resolvedVendorId, follower_user_id: followerUserId, follower_display_name: followerName },
        { onConflict: "vendor_id,follower_user_id", ignoreDuplicates: false }
      );

    if (insertErr) {
      req.log.error({ insertErr }, "Failed to insert vendor follow");
      res.status(500).json({ error: "Internal server error" }); return;
    }

    // DEBUG: verify the row was actually stored
    const { data: verifyRow, error: verifyErr } = await supabaseAdmin!
      .from("vendor_followers")
      .select("vendor_id, follower_user_id, follower_display_name")
      .eq("vendor_id", resolvedVendorId)
      .eq("follower_user_id", followerUserId)
      .maybeSingle();
    req.log.info({ verifyRow, verifyErr }, "DEBUG: verify follow row after upsert");

    // Send notification to the vendor (their auth user_id)
    const vendorAuthUserId = (vendor as Record<string, unknown>).user_id as string;
    try {
      await emitNotification({
        recipientType: "user",
        targetUserId: vendorAuthUserId,
        type: "follow",
        title: "متابع جديد",
        body: `تابعك ${followerName}`,
        category: "vendors",
        skipDedup: true,
      });
    } catch (notifErr) {
      req.log.warn({ notifErr }, "Follow notification failed (non-fatal)");
    }

    res.json({ following: true });
  } catch (err) {
    req.log.error({ err }, "Failed to follow vendor");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /vendor/follow/:vendorId ───────────────────────────────────────────
// Unfollow a vendor (auth required)
router.delete("/vendor/follow/:vendorId", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const followerUserId = req.supabaseUserId!;
    const { vendorId } = req.params;

    // Resolve to actual vendors.id (handles user_id-based URLs)
    let resolvedId = vendorId;
    const { data: byId } = await supabaseAdmin!.from("vendor_followers").select("vendor_id").eq("vendor_id", vendorId).eq("follower_user_id", followerUserId).maybeSingle();
    if (!byId) {
      const { data: v } = await supabaseAdmin!.from("vendors").select("id").eq("user_id", vendorId).maybeSingle();
      if (v) resolvedId = (v as Record<string, unknown>).id as string;
    }

    await supabaseAdmin!
      .from("vendor_followers")
      .delete()
      .eq("vendor_id", resolvedId)
      .eq("follower_user_id", followerUserId);

    res.json({ following: false });
  } catch (err) {
    req.log.error({ err }, "Failed to unfollow vendor");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /vendor/follow/:vendorId/status ───────────────────────────────────────
// Check if authenticated user follows a vendor
router.get("/vendor/follow/:vendorId/status", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const followerUserId = req.supabaseUserId!;
    const { vendorId } = req.params;

    // Try by vendors.id first, then user_id fallback
    let { data } = await supabaseAdmin!
      .from("vendor_followers")
      .select("id")
      .eq("vendor_id", vendorId)
      .eq("follower_user_id", followerUserId)
      .maybeSingle();
    if (!data) {
      const { data: v } = await supabaseAdmin!.from("vendors").select("id").eq("user_id", vendorId).maybeSingle();
      if (v) {
        const resolved = (v as Record<string, unknown>).id as string;
        ({ data } = await supabaseAdmin!.from("vendor_followers").select("id").eq("vendor_id", resolved).eq("follower_user_id", followerUserId).maybeSingle());
      }
    }

    res.json({ following: !!data });
  } catch (err) {
    req.log.error({ err }, "Failed to get follow status");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /vendor/my-followers ──────────────────────────────────────────────────
// Get followers list for the authenticated vendor
router.get("/vendor/my-followers", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;

    // Get vendor from vendors table
    const { data: vendor } = await supabaseAdmin!
      .from("vendors").select("id").eq("user_id", userId).single();
    if (!vendor) { res.status(403).json({ error: "Vendor not found" }); return; }
    const vendorDbId = (vendor as Record<string, unknown>).id as string;

    // Get followers with profile info
    const { data: followers, error } = await supabaseAdmin!
      .from("vendor_followers")
      .select("id, follower_user_id, follower_display_name, created_at")
      .eq("vendor_id", vendorDbId)
      .order("created_at", { ascending: false });

    if (error) { res.status(500).json({ error: "Internal server error" }); return; }

    // Enrich with profile data (verification badges etc.)
    const followerIds = (followers ?? []).map((f: Record<string, unknown>) => f.follower_user_id as string);
    let profileMap: Map<string, Record<string, unknown>> = new Map();
    if (followerIds.length > 0) {
      const { data: profiles } = await supabaseAdmin!
        .from("profiles")
        .select("id, full_name, username, avatar_url, is_verified")
        .in("id", followerIds);
      for (const p of (profiles ?? []) as Record<string, unknown>[]) {
        profileMap.set(p.id as string, p);
      }
    }

    // For profiles with no useful name, fetch from auth.users metadata
    const needsAuthLookup = (followers ?? [])
      .map((f: Record<string, unknown>) => f.follower_user_id as string)
      .filter(uid => {
        const p = profileMap.get(uid);
        return !p?.full_name && !p?.username;
      });
    const authMetaMap = new Map<string, { fullName: string; avatarUrl: string | null }>();
    for (const uid of needsAuthLookup) {
      try {
        const { data: authUser } = await supabaseAdmin!.auth.admin.getUserById(uid);
        const meta = authUser?.user?.user_metadata as Record<string, unknown> | undefined;
        const email = authUser?.user?.email ?? "";
        authMetaMap.set(uid, {
          fullName: (meta?.full_name as string) || (meta?.name as string) || email.split("@")[0] || "",
          avatarUrl: (meta?.avatar_url as string) || (meta?.picture as string) || null,
        });
      } catch { /**/ }
    }

    const result = (followers ?? []).map((f: Record<string, unknown>) => {
      const uid = f.follower_user_id as string;
      const p = profileMap.get(uid);
      const auth = authMetaMap.get(uid);
      return {
        id: f.id,
        userId: uid,
        displayName: (() => {
          const raw = (p?.full_name as string) || (() => {
            const u = (p?.username as string) ?? "";
            return u.includes("@") ? u.split("@")[0] : u;
          })() || auth?.fullName || (() => {
            const d = (f.follower_display_name as string) ?? "";
            return d.includes("@") ? d.split("@")[0] : d;
          })() || "مستخدم";
          return raw;
        })(),
        avatarUrl: (p?.avatar_url as string) || auth?.avatarUrl || null,
        isVerified: !!(p?.is_verified),
        followedAt: f.created_at,
      };
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get followers");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /vendor/my-followings ─────────────────────────────────────────────────
// List vendors that the authenticated user is following
router.get("/vendor/my-followings", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;

    // DEBUG: sample all rows to compare with userId
    const { data: sampleRows } = await supabaseAdmin!
      .from("vendor_followers")
      .select("vendor_id, follower_user_id")
      .limit(5);
    req.log.info({ userId, sampleRows }, "DEBUG my-followings: sample rows vs userId");

    const { data: followings, error } = await supabaseAdmin!
      .from("vendor_followers")
      .select("vendor_id, created_at")
      .eq("follower_user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      req.log.error({ error, userId }, "Failed to fetch my-followings from vendor_followers");
      res.status(500).json({ error: "Internal server error" }); return;
    }
    req.log.info({ userId, followingsCount: followings?.length ?? 0 }, "my-followings fetched");
    if (!followings || followings.length === 0) { res.json([]); return; }

    const vendorIds = (followings as Record<string, unknown>[]).map(f => f.vendor_id as string);

    // Try by vendors.id first
    const { data: vendorsById, error: vendorsByIdErr } = await supabaseAdmin!
      .from("vendors")
      .select("id, business_name, category_ids, logo_url, governorate, is_golden")
      .in("id", vendorIds);
    req.log.info({ vendorsByIdCount: vendorsById?.length ?? 0, vendorsByIdErr }, "DEBUG my-followings: vendors fetch by id");

    const vendorMap = new Map<string, Record<string, unknown>>();
    const missingIds: string[] = [];
    for (const v of (vendorsById ?? []) as Record<string, unknown>[]) {
      vendorMap.set(v.id as string, v);
    }
    // Collect IDs not found — they might be user_id references (legacy)
    for (const id of vendorIds) {
      if (!vendorMap.has(id)) missingIds.push(id);
    }
    // Fallback: try by user_id for legacy follow entries
    if (missingIds.length > 0) {
      const { data: vendorsByUserId } = await supabaseAdmin!
        .from("vendors")
        .select("id, user_id, business_name, category_ids, logo_url, governorate, is_golden")
        .in("user_id", missingIds);
      for (const v of (vendorsByUserId ?? []) as Record<string, unknown>[]) {
        // Key by user_id so legacy entries map correctly
        vendorMap.set(v.user_id as string, v);
      }
    }

    // For any vendor_ids not yet resolved, do one more attempt with both id and user_id
    const stillMissing = (followings as Record<string, unknown>[])
      .map(f => f.vendor_id as string)
      .filter(id => !vendorMap.has(id));
    if (stillMissing.length > 0) {
      const { data: extra1 } = await supabaseAdmin!.from("vendors")
        .select("id, business_name, category_ids, logo_url, governorate, is_golden")
        .in("id", stillMissing);
      for (const v of (extra1 ?? []) as Record<string, unknown>[]) {
        vendorMap.set(v.id as string, v);
      }
      const remaining = stillMissing.filter(id => !vendorMap.has(id));
      if (remaining.length > 0) {
        const { data: extra2 } = await supabaseAdmin!.from("vendors")
          .select("id, user_id, business_name, category_ids, logo_url, governorate, is_golden")
          .in("user_id", remaining);
        for (const v of (extra2 ?? []) as Record<string, unknown>[]) {
          vendorMap.set(v.user_id as string, v);
          vendorMap.set(v.id as string, v);
        }
      }
    }

    const result = (followings as Record<string, unknown>[]).map(f => {
      const v = vendorMap.get(f.vendor_id as string);
      return {
        vendorId: f.vendor_id,
        businessName: (v?.business_name as string) || null,
        category: (Array.isArray(v?.category_ids) && (v.category_ids as string[]).length > 0 ? (v.category_ids as string[])[0] : (v?.category as string)) ?? "",
        logoUrl: (v?.logo_url as string) ?? null,
        governorate: (v?.governorate as string) ?? null,
        isGolden: !!(v?.is_golden),
        followedAt: f.created_at,
      };
    }).filter(r => r.businessName !== null)
      .map(r => ({ ...r, businessName: r.businessName! }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get user followings");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
