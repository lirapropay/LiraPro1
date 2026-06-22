import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, vendorApplicationsTable, vendorPricesTable } from "@workspace/db";
import { emitNotification } from "../services/notificationService.js";

const router: IRouter = Router();
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "SYRSYP2026ADMIN";

function checkAdmin(req: import("express").Request, res: import("express").Response): boolean {
  const token = req.headers["x-admin-token"] as string;
  if (!token || token !== ADMIN_TOKEN) { res.status(403).json({ error: "Unauthorized" }); return false; }
  return true;
}

// ── Get vendor prices (admin view) ───────────────────────────────────────────
router.get("/admin/vendors/:vendorId/prices", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const { supabaseAdmin } = await import("../lib/supabase-admin.js");
    const raw = req.params.vendorId;

    let resolvedId = raw;
    const { data: byId } = await supabaseAdmin!
      .from("vendors").select("id").eq("id", raw).maybeSingle();
    if (!byId) {
      const { data: byUserId } = await supabaseAdmin!
        .from("vendors").select("id").eq("user_id", raw).maybeSingle();
      if (byUserId) resolvedId = (byUserId as Record<string, unknown>).id as string;
    }

    const prices = await db.select().from(vendorPricesTable)
      .where(eq(vendorPricesTable.vendorId, resolvedId))
      .orderBy(desc(vendorPricesTable.updatedAt));
    res.json(prices);
  } catch (err) {
    req.log.error({ err }, "Failed to get vendor prices");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /admin/prices/:id — toggle isActive ────────────────────────────────
router.patch("/admin/prices/:id", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    const { isActive } = req.body as { isActive?: boolean };
    const [updated] = await db.update(vendorPricesTable)
      .set({ isActive: isActive ?? true, updatedAt: new Date() })
      .where(eq(vendorPricesTable.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update price");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /admin/prices/:id ─────────────────────────────────────────────────
router.delete("/admin/prices/:id", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    await db.delete(vendorPricesTable).where(eq(vendorPricesTable.id, id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Failed to delete price");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Get vendor followers (admin view) ─────────────────────────────────────────
router.get("/admin/vendors/:vendorId/followers", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const { supabaseAdmin } = await import("../lib/supabase-admin.js");
    const { vendorId } = req.params;

    // Resolve vendor_id
    let resolvedId = vendorId;
    const { data: byId } = await supabaseAdmin!.from("vendors").select("id").eq("id", vendorId).maybeSingle();
    if (!byId) {
      const { data: byUserId } = await supabaseAdmin!.from("vendors").select("id").eq("user_id", vendorId).maybeSingle();
      if (byUserId) resolvedId = (byUserId as Record<string, unknown>).id as string;
    }

    const { data: followers } = await supabaseAdmin!
      .from("vendor_followers")
      .select("vendor_id, follower_user_id, follower_display_name, created_at")
      .eq("vendor_id", resolvedId)
      .order("created_at", { ascending: false });

    // Get actions (removed/blocked) for this vendor
    const { data: actions } = await supabaseAdmin!
      .from("vendor_follower_actions")
      .select("follower_user_id, action, created_at, updated_at")
      .eq("vendor_id", resolvedId);

    const actionMap = new Map<string, { action: string; updatedAt: string }>();
    for (const a of (actions ?? [])) {
      const row = a as Record<string, unknown>;
      actionMap.set(row.follower_user_id as string, {
        action: row.action as string,
        updatedAt: (row.updated_at ?? row.created_at) as string,
      });
    }

    // Build result from vendor_followers
    const followerUserIds = new Set<string>();
    const result: { id: string; userId: string; displayName: string; followedAt: string; status: string }[] = [];

    for (const f of (followers ?? [])) {
      const row = f as Record<string, unknown>;
      const userId = row.follower_user_id as string;
      followerUserIds.add(userId);
      const act = actionMap.get(userId);
      result.push({
        id: userId,
        userId,
        displayName: (row.follower_display_name as string) || "مستخدم",
        followedAt: row.created_at as string,
        status: act?.action ?? "active",
      });
    }

    // Include blocked users who were removed from vendor_followers
    const onlyInActions = (actions ?? []).filter(a => {
      const row = a as Record<string, unknown>;
      return !followerUserIds.has(row.follower_user_id as string);
    });
    if (onlyInActions.length > 0) {
      const userIds = onlyInActions.map(a => (a as Record<string, unknown>).follower_user_id as string);
      const { data: profiles } = await supabaseAdmin!
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);
      const profileMap = new Map<string, { full_name?: string; email?: string }>();
      for (const p of (profiles ?? [])) {
        const pr = p as Record<string, unknown>;
        profileMap.set(pr.id as string, { full_name: pr.full_name as string, email: pr.email as string });
      }
      for (const a of onlyInActions) {
        const row = a as Record<string, unknown>;
        const userId = row.follower_user_id as string;
        const prof = profileMap.get(userId);
        const displayName = prof?.full_name || (prof?.email ? (prof.email as string).split("@")[0] : "مستخدم");
        const act = actionMap.get(userId);
        result.push({
          id: userId,
          userId,
          displayName,
          followedAt: act?.updatedAt ?? (row.created_at as string),
          status: act?.action ?? "removed",
        });
      }
    }

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get vendor followers");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Get vendor followers count ─────────────────────────────────────────────────
router.get("/admin/vendors/:vendorId/followers-count", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const { supabaseAdmin } = await import("../lib/supabase-admin.js");
    const { vendorId } = req.params;

    let resolvedId = vendorId;
    const { data: byId } = await supabaseAdmin!.from("vendors").select("id").eq("id", vendorId).maybeSingle();
    if (!byId) {
      const { data: byUserId } = await supabaseAdmin!.from("vendors").select("id").eq("user_id", vendorId).maybeSingle();
      if (byUserId) resolvedId = (byUserId as Record<string, unknown>).id as string;
    }

    const { count } = await supabaseAdmin!
      .from("vendor_followers")
      .select("*", { count: "exact", head: true })
      .eq("vendor_id", resolvedId);

    res.json({ count: count ?? 0 });
  } catch (err) {
    req.log.error({ err }, "Failed to get followers count");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /admin/vendors/:vendorId/follower-actions — remove or block follower ─
router.post("/admin/vendors/:vendorId/follower-actions", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const { supabaseAdmin } = await import("../lib/supabase-admin.js");
    const { vendorId } = req.params;
    const { userId, action } = req.body as { userId: string; action: "removed" | "blocked" };

    if (!userId || !["removed", "blocked"].includes(action)) {
      res.status(400).json({ error: "Invalid parameters" }); return;
    }

    // Resolve vendor_id
    let resolvedId = vendorId;
    const { data: byId } = await supabaseAdmin!.from("vendors").select("id").eq("id", vendorId).maybeSingle();
    if (!byId) {
      const { data: byUserId } = await supabaseAdmin!.from("vendors").select("id").eq("user_id", vendorId).maybeSingle();
      if (byUserId) resolvedId = (byUserId as Record<string, unknown>).id as string;
    }

    // Upsert the action
    await supabaseAdmin!
      .from("vendor_follower_actions")
      .upsert(
        { vendor_id: resolvedId, follower_user_id: userId, action, updated_at: new Date().toISOString() },
        { onConflict: "vendor_id,follower_user_id" }
      );

    // If blocked, also remove from vendor_followers
    if (action === "blocked") {
      await supabaseAdmin!
        .from("vendor_followers")
        .delete()
        .eq("vendor_id", resolvedId)
        .eq("follower_user_id", userId);
    }

    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to apply follower action");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /admin/vendors/:vendorId/follower-actions/:userId — restore follower
router.delete("/admin/vendors/:vendorId/follower-actions/:userId", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const { supabaseAdmin } = await import("../lib/supabase-admin.js");
    const { vendorId, userId } = req.params;

    let resolvedId = vendorId;
    const { data: byId } = await supabaseAdmin!.from("vendors").select("id").eq("id", vendorId).maybeSingle();
    if (!byId) {
      const { data: byUserId } = await supabaseAdmin!.from("vendors").select("id").eq("user_id", vendorId).maybeSingle();
      if (byUserId) resolvedId = (byUserId as Record<string, unknown>).id as string;
    }

    await supabaseAdmin!
      .from("vendor_follower_actions")
      .delete()
      .eq("vendor_id", resolvedId)
      .eq("follower_user_id", userId);

    // Re-add to vendor_followers to restore the follow relationship
    await supabaseAdmin!
      .from("vendor_followers")
      .upsert(
        { vendor_id: resolvedId, follower_user_id: userId, followed_at: new Date().toISOString() },
        { onConflict: "vendor_id,follower_user_id" }
      );

    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to restore follower");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── List all applications ─────────────────────────────────────────────────────
router.get("/admin/vendor-applications", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const apps = await db.select().from(vendorApplicationsTable).orderBy(desc(vendorApplicationsTable.createdAt));
    res.json(apps);
  } catch (err) {
    req.log.error({ err }, "Failed to list applications");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Update application status ─────────────────────────────────────────────────
router.patch("/admin/vendor-applications/:id", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const { id } = req.params as { id: string };
    const body = req.body as {
      status: string; adminNotes?: string; reject_reason?: string;
      notifyWalletId?: string; notifyTitle?: string; notifyBody?: string; notifyType?: string; notifyCategory?: string;
    };
    const notes = body.adminNotes ?? body.reject_reason ?? null;
    const [updated] = await db.update(vendorApplicationsTable)
      .set({ status: body.status as "pending" | "approved" | "rejected", rejectReason: notes, reviewedAt: new Date() })
      .where(eq(vendorApplicationsTable.id, id))
      .returning();
    res.json(updated);
    if (body.notifyWalletId && body.notifyTitle && body.notifyBody) {
      void emitNotification({
        title: body.notifyTitle,
        body: body.notifyBody,
        type: (body.notifyType ?? "info") as "info" | "success" | "warning" | "error",
        icon: "bell",
        recipientType: "user",
        targetUserId: body.notifyWalletId,
        actionUrl: "/app/profile",
        category: body.notifyCategory ?? "vendors",
        skipDedup: true,
      });
    }
  } catch (err) {
    req.log.error({ err }, "Failed to update application");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Delete vendor application ──────────────────────────────────────────────────
router.delete("/admin/vendor-applications/:id", async (req, res): Promise<void> => {
  if (!checkAdmin(req, res)) return;
  try {
    const { id } = req.params as { id: string };
    await db.delete(vendorApplicationsTable).where(eq(vendorApplicationsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete application");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
