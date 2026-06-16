import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, vendorProfilesTable, vendorPricesTable, usersTable } from "@workspace/db";
import { requireSupabaseAuth } from "../middlewares/requireSupabaseAuth.js";
import { updateVendorPriceSchema } from "@workspace/db";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __vendorRouteDir = dirname(fileURLToPath(import.meta.url));
const VENDOR_RESTRICT_FILE_V = join(__vendorRouteDir, "../vendor-restrictions.json");

function getVendorRestriction(supabaseId: string): { isRestricted: boolean; restrictedUntil: string | null; reason: string } | null {
  try {
    if (!existsSync(VENDOR_RESTRICT_FILE_V)) return null;
    const all = JSON.parse(readFileSync(VENDOR_RESTRICT_FILE_V, "utf-8")) as Record<string, { isRestricted: boolean; restrictedUntil: string | null; reason: string }>;
    const r = all[supabaseId];
    if (!r) return null;
    const isActive = r.isRestricted && (!r.restrictedUntil || new Date(r.restrictedUntil) > new Date());
    return { ...r, isRestricted: isActive };
  } catch { return null; }
}

// Transform DB row → frontend-compatible shape (keeps legacy field names)
function toFrontendPrice(p: typeof vendorPricesTable.$inferSelect) {
  const price = p.sellPrice ?? p.buyPrice ?? 0;
  return {
    id: p.id,
    productNameAr: p.itemName,
    productName: p.itemNameEn ?? p.itemName,
    price,
    priceBuy: p.buyPrice ?? null,
    priceSell: p.sellPrice ?? null,
    unit: p.unit,
    currency: "SYP",
    governorate: p.governorate,
    city: p.city,
    notes: p.notes,
    quantity: null,
    views: 0,
    isActive: p.isActive,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

const router: IRouter = Router();

// ── Middleware: vendor-only ──────────────────────────────────────────────────
async function requireVendor(
  req: import("express").Request,
  res: import("express").Response,
  next: import("express").NextFunction
): Promise<void> {
  const userId = req.supabaseUserId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    const [user] = await db.select({ role: usersTable.role }).from(usersTable).where(eq(usersTable.supabaseId, userId));

    // Always verify against Supabase — usersTable.role can be stale after admin deletes the vendor.
    const { data: supaVendor } = await supabaseAdmin!
      .from("vendors")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (user?.role === "admin") { next(); return; }

    if (supaVendor) {
      // Vendor record confirmed in Supabase — ensure Drizzle role is in sync
      if (!user) {
        const { data: supaUser } = await supabaseAdmin!.auth.admin.getUserById(userId);
        await db.insert(usersTable).values({
          supabaseId: userId,
          email: supaUser?.user?.email ?? "",
          role: "vendor",
          profileCompleted: false,
        }).onConflictDoNothing();
      } else if (user.role !== "vendor") {
        await db.update(usersTable).set({ role: "vendor" }).where(eq(usersTable.supabaseId, userId));
      }
      next(); return;
    }

    // No Supabase vendor record — downgrade Drizzle role if stale
    if (user?.role === "vendor") {
      await db.update(usersTable).set({ role: "user" }).where(eq(usersTable.supabaseId, userId));
    }
    res.status(403).json({ error: "Forbidden: vendor access only" });
  } catch (err) {
    req.log.error({ err }, "requireVendor DB error");
    res.status(500).json({ error: "Internal server error" });
  }
}

// ── GET /vendor/profile ───────────────────────────────────────────────────────
router.get("/vendor/profile", requireSupabaseAuth, requireVendor, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;

    const [profile] = await db.select().from(vendorProfilesTable).where(eq(vendorProfilesTable.supabaseId, userId));
    if (profile) {
      // Always verify ban status from Supabase — it is the authoritative source.
      // Drizzle isActive can be stale if admin banned via panel without Drizzle syncing.
      const { data: supaVendor } = await supabaseAdmin!
        .from("vendors")
        .select("is_active")
        .eq("user_id", userId)
        .maybeSingle();
      const supaIsActive = supaVendor ? Boolean(supaVendor.is_active) : profile.isActive;
      if (supaIsActive !== profile.isActive) {
        // Sync Drizzle silently in the background
        db.update(vendorProfilesTable)
          .set({ isActive: supaIsActive })
          .where(eq(vendorProfilesTable.supabaseId, userId))
          .catch(() => {/* non-fatal */});
      }
      const restriction1 = getVendorRestriction(userId);
      res.json({
        ...profile,
        isActive: supaIsActive,
        isRestricted: restriction1?.isRestricted ?? false,
        restrictedUntil: restriction1?.restrictedUntil ?? null,
        restrictReason: restriction1?.reason ?? "",
      });
      return;
    }

    // Fallback: admin-created vendors stored in Supabase vendors table
    const { data: vendor } = await supabaseAdmin!
      .from("vendors")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (vendor) {
      const v = vendor as Record<string, unknown>;
      const restriction2 = getVendorRestriction(userId);
      res.json({
        id: v.id,
        supabaseId: userId,
        businessName: v.business_name ?? "",
        fullName: v.owner_name ?? "",
        email: v.email ?? "",
        phone: v.phone ?? "",
        governorate: v.governorate ?? "",
        city: v.city ?? "",
        address: v.address ?? "",
        description: v.description ?? "",
        category: Array.isArray(v.category_ids) && (v.category_ids as string[]).length > 0
          ? (v.category_ids as string[])[0]
          : "local_market",
        trustScore: typeof v.trust_score === "number" ? v.trust_score * 10 : 50,
        isActive: v.is_active ?? true,
        isGolden: (v.is_golden ?? false) as boolean,
        logoUrl: v.logo_url ?? null,
        isRestricted: restriction2?.isRestricted ?? false,
        restrictedUntil: restriction2?.restrictedUntil ?? null,
        restrictReason: restriction2?.reason ?? "",
      });
      return;
    }

    res.status(404).json({ error: "Vendor profile not found" });
  } catch (err) {
    req.log.error({ err }, "Failed to get vendor profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /vendor/link-by-email ────────────────────────────────────────────────
router.post("/vendor/link-by-email", requireSupabaseAuth, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const email = req.supabaseUserEmail?.toLowerCase().trim();
    if (!email) { res.status(400).json({ error: "No email in session" }); return; }

    // 1) Try Drizzle vendorProfilesTable first
    const [profile] = await db
      .select()
      .from(vendorProfilesTable)
      .where(sql`lower(${vendorProfilesTable.email}) = ${email}`);

    if (profile) {
      // Guard: verify the vendor still exists in Supabase (not deleted by admin).
      // If the vendorProfilesTable record is stale (Supabase record was deleted),
      // clean up and return 404 so the sidebar hides correctly.
      const { data: supaVendor } = await supabaseAdmin!
        .from("vendors")
        .select("id")
        .or(`user_id.eq.${userId},email.ilike.${email}`)
        .maybeSingle();

      if (!supaVendor) {
        // Stale record — clean up and reject
        await Promise.allSettled([
          db.delete(vendorProfilesTable).where(eq(vendorProfilesTable.id, profile.id)),
          db.update(usersTable).set({ role: "user" }).where(eq(usersTable.supabaseId, userId)),
        ]);
        res.status(404).json({ error: "Vendor account was deleted" });
        return;
      }

      const [updated] = await db
        .update(vendorProfilesTable)
        .set({ supabaseId: userId })
        .where(eq(vendorProfilesTable.id, profile.id))
        .returning();

      const [existingUser] = await db.select().from(usersTable).where(eq(usersTable.supabaseId, userId));
      if (existingUser) {
        await db.update(usersTable).set({ role: "vendor", updatedAt: new Date() }).where(eq(usersTable.supabaseId, userId));
      } else {
        await db.insert(usersTable).values({ supabaseId: userId, email, role: "vendor", profileCompleted: false });
      }
      res.json(updated);
      return;
    }

    // 2) Fallback: check Supabase vendors table by email (handles admin-created vendors without user_id)
    const { data: supaVendor } = await supabaseAdmin!
      .from("vendors")
      .select("*")
      .ilike("email", email)
      .maybeSingle();

    if (!supaVendor) {
      res.status(404).json({ error: "No vendor profile for this email" });
      return;
    }

    const v = supaVendor as Record<string, unknown>;

    // Link user_id in Supabase vendors
    await supabaseAdmin!.from("vendors").update({ user_id: userId }).eq("id", v.id as string);

    // Update Supabase profile role
    await supabaseAdmin!.from("profiles")
      .update({ role: "vendor", account_type: "provider", updated_at: new Date().toISOString() })
      .eq("id", userId);

    // Upsert into Drizzle vendorProfilesTable so future profile lookups work
    const category = (Array.isArray(v.category_ids) && (v.category_ids as string[]).length > 0
      ? (v.category_ids as string[])[0]
      : "local_market") as import("@workspace/db").VendorCategory;

    const [inserted] = await db.insert(vendorProfilesTable).values({
      supabaseId: userId,
      businessName: String(v.business_name ?? ""),
      fullName: String(v.owner_name ?? v.business_name ?? ""),
      email: String(v.email ?? email),
      phone: String(v.phone ?? ""),
      governorate: String(v.governorate ?? ""),
      city: String(v.city ?? ""),
      address: String(v.address ?? ""),
      category,
      trustScore: typeof v.trust_score === "number" ? (v.trust_score as number) * 10 : 50,
    }).onConflictDoUpdate({
      target: vendorProfilesTable.supabaseId,
      set: {
        businessName: String(v.business_name ?? ""),
        fullName: String(v.owner_name ?? v.business_name ?? ""),
        email: String(v.email ?? email),
        phone: String(v.phone ?? ""),
        updatedAt: new Date(),
      },
    }).returning();

    // Upsert role in Drizzle usersTable
    const [existingUser] = await db.select().from(usersTable).where(eq(usersTable.supabaseId, userId));
    if (existingUser) {
      await db.update(usersTable).set({ role: "vendor", updatedAt: new Date() }).where(eq(usersTable.supabaseId, userId));
    } else {
      await db.insert(usersTable).values({ supabaseId: userId, email, role: "vendor", profileCompleted: false }).onConflictDoNothing();
    }

    res.json(inserted);
  } catch (err) {
    req.log.error({ err }, "Failed to link vendor by email");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /vendor/prices ────────────────────────────────────────────────────────
router.get("/vendor/prices", requireSupabaseAuth, requireVendor, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const prices = await db
      .select()
      .from(vendorPricesTable)
      .where(eq(vendorPricesTable.vendorId, userId))
      .orderBy(desc(vendorPricesTable.updatedAt));
    res.json(prices.map(toFrontendPrice));
  } catch (err) {
    req.log.error({ err }, "Failed to get vendor prices");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /vendor/prices ───────────────────────────────────────────────────────
router.post("/vendor/prices", requireSupabaseAuth, requireVendor, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;

    // Try vendorProfilesTable first
    const [profile] = await db.select({ category: vendorProfilesTable.category, governorate: vendorProfilesTable.governorate, city: vendorProfilesTable.city })
      .from(vendorProfilesTable).where(eq(vendorProfilesTable.supabaseId, userId));

    let vendorCategory: string;
    let vendorGov: string | null;
    let vendorCity: string | null;

    if (profile) {
      vendorCategory = profile.category;
      vendorGov = profile.governorate || null;
      vendorCity = profile.city || null;
    } else {
      // Fallback: admin-created vendors in Supabase vendors table
      const { data: vendor } = await supabaseAdmin!
        .from("vendors")
        .select("*")
        .eq("user_id", userId)
        .single();
      if (!vendor) { res.status(404).json({ error: "Vendor profile not found" }); return; }
      const v = vendor as Record<string, unknown>;
      vendorCategory = Array.isArray(v.category_ids) && (v.category_ids as string[]).length > 0
        ? (v.category_ids as string[])[0] as string
        : "local_market";
      vendorGov = (v.governorate as string) || null;
      vendorCity = (v.city as string) || null;
      // Auto-create vendorProfilesTable row so market-prices inner join works
      try {
        const { data: supaUser } = await supabaseAdmin!.auth.admin.getUserById(userId);
        await db.insert(vendorProfilesTable).values({
          supabaseId: userId,
          businessName: (v.business_name as string) || "بدون اسم",
          fullName: (v.owner_name as string) || "",
          email: (v.email as string) || supaUser?.user?.email || "",
          phone: (v.phone as string) || "",
          governorate: vendorGov || "",
          city: vendorCity || "",
          address: (v.address as string) || "",
          category: vendorCategory as import("@workspace/db").VendorCategory,
          trustScore: typeof v.trust_score === "number" ? (v.trust_score as number) * 10 : 50,
          isActive: (v.is_active as boolean) ?? true,
          logoUrl: (v.logo_url as string) || null,
        }).onConflictDoNothing();
      } catch (profileErr) {
        req.log.warn({ profileErr }, "Auto-create vendorProfile failed (non-fatal)");
      }
    }

    const body = req.body as Record<string, unknown>;
    if (!body.productNameAr) {
      res.status(400).json({ error: "productNameAr is required" });
      return;
    }
    const sellPrice = body.priceSell ? Number(body.priceSell) : body.price ? Number(body.price) : null;
    const buyPrice  = body.priceBuy  ? Number(body.priceBuy)  : null;
    if (!sellPrice && !buyPrice) {
      res.status(400).json({ error: "at least one of price/priceBuy/priceSell is required" });
      return;
    }

    const [newPrice] = await db.insert(vendorPricesTable).values({
      vendorId: userId,
      categoryId: (body.category as string) || vendorCategory,
      itemName: body.productNameAr as string,
      itemNameEn: (body.productName as string) || null,
      buyPrice,
      sellPrice,
      unit: (body.unit as string) || "وحدة",
      governorate: (body.governorate as string) || vendorGov || null,
      city: (body.city as string) || vendorCity || null,
      notes: (body.notes as string) || null,
    }).returning();

    res.status(201).json(toFrontendPrice(newPrice));
  } catch (err) {
    req.log.error({ err }, "Failed to create vendor price");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PUT /vendor/prices/:id ────────────────────────────────────────────────────
router.put("/vendor/prices/:id", requireSupabaseAuth, requireVendor, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const id = Number(req.params.id);
    // Map legacy frontend field names → new schema field names
    const raw = req.body as Record<string, unknown>;
    const mapped: Record<string, unknown> = {};
    if (raw.productNameAr !== undefined) mapped.itemName = raw.productNameAr;
    if (raw.productName   !== undefined) mapped.itemNameEn = raw.productName;
    if (raw.price    !== undefined) mapped.sellPrice = Number(raw.price)    || undefined;
    if (raw.priceBuy !== undefined) mapped.buyPrice  = raw.priceBuy  === null || raw.priceBuy  === '' ? null : Number(raw.priceBuy)  || null;
    if (raw.priceSell!== undefined) mapped.sellPrice = raw.priceSell === null || raw.priceSell === '' ? null : Number(raw.priceSell) || null;
    if (raw.unit     !== undefined) mapped.unit      = raw.unit;
    if (raw.notes    !== undefined) mapped.notes     = raw.notes;
    if (raw.governorate !== undefined) mapped.governorate = raw.governorate;
    if (raw.city     !== undefined) mapped.city      = raw.city;
    if (raw.isActive !== undefined) mapped.isActive  = raw.isActive;
    const parsed = updateVendorPriceSchema.safeParse(mapped);
    if (!parsed.success) { res.status(400).json({ error: "Invalid data", details: parsed.error.issues }); return; }

    const [existing] = await db.select({ vendorId: vendorPricesTable.vendorId })
      .from(vendorPricesTable).where(eq(vendorPricesTable.id, id));
    if (!existing || existing.vendorId !== userId) {
      res.status(403).json({ error: "Not authorized to edit this price" });
      return;
    }

    const [updated] = await db
      .update(vendorPricesTable)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(vendorPricesTable.id, id))
      .returning();
    res.json(toFrontendPrice(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update vendor price");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /vendor/prices/:id ─────────────────────────────────────────────────
router.delete("/vendor/prices/:id", requireSupabaseAuth, requireVendor, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const id = Number(req.params.id);
    const [existing] = await db.select({ vendorId: vendorPricesTable.vendorId })
      .from(vendorPricesTable).where(eq(vendorPricesTable.id, id));
    if (!existing || existing.vendorId !== userId) {
      res.status(403).json({ error: "Not authorized" });
      return;
    }
    await db.delete(vendorPricesTable).where(eq(vendorPricesTable.id, id));
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete vendor price");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /vendor/prices/:id/view ──────────────────────────────────────────────
router.post("/vendor/prices/:id/view", async (req, res): Promise<void> => {
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to increment vendor price view");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PUT /vendor/profile ───────────────────────────────────────────────────────
router.put("/vendor/profile", requireSupabaseAuth, requireVendor, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const body = req.body as Partial<{
      businessName: string;
      phone: string;
      address: string;
      governorate: string;
      city: string;
      logoUrl: string;
      description: string;
    }>;
    type VPInsert = typeof vendorProfilesTable.$inferInsert;
    const patch: Partial<VPInsert> = { updatedAt: new Date() };
    if (body.businessName !== undefined) patch.businessName = body.businessName;
    if (body.phone !== undefined) patch.phone = body.phone;
    if (body.address !== undefined) patch.address = body.address;
    if (body.governorate !== undefined) patch.governorate = body.governorate;
    if (body.city !== undefined) patch.city = body.city;
    if (body.logoUrl !== undefined) patch.logoUrl = body.logoUrl;
    if (body.description !== undefined) patch.description = body.description;

    const [updated] = await db.update(vendorProfilesTable)
      .set(patch)
      .where(eq(vendorProfilesTable.supabaseId, userId))
      .returning();

    if (updated) {
      // Also sync to Supabase vendors table so admin panel sees updated data
      try {
        const supaUpdate: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (body.businessName !== undefined) supaUpdate.business_name = body.businessName;
        if (body.phone !== undefined) supaUpdate.phone = body.phone;
        if (body.address !== undefined) supaUpdate.address = body.address;
        if (body.governorate !== undefined) supaUpdate.governorate = body.governorate;
        if (body.city !== undefined) supaUpdate.city = body.city;
        if (body.logoUrl !== undefined) supaUpdate.logo_url = body.logoUrl;
        if (body.description !== undefined) supaUpdate.description = body.description;
        await supabaseAdmin!.from("vendors").update(supaUpdate).eq("user_id", userId);
      } catch { /* non-blocking — vendor profile in Drizzle is source of truth */ }
      res.json(updated); return;
    }

    // Fallback: admin-created vendors in Supabase vendors table
    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.businessName !== undefined) updateData.business_name = body.businessName;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.address !== undefined) updateData.address = body.address;
    if (body.governorate !== undefined) updateData.governorate = body.governorate;
    if (body.city !== undefined) updateData.city = body.city;
    if (body.logoUrl !== undefined) updateData.logo_url = body.logoUrl;
    if (body.description !== undefined) updateData.description = body.description;

    const { data: vendorUpdated, error } = await supabaseAdmin!
      .from("vendors")
      .update(updateData)
      .eq("user_id", userId)
      .select()
      .single();

    if (error || !vendorUpdated) {
      res.status(404).json({ error: "Vendor profile not found" });
      return;
    }

    const v = vendorUpdated as Record<string, unknown>;
    res.json({
      supabaseId: userId,
      businessName: v.business_name ?? "",
      phone: v.phone ?? "",
      address: v.address ?? "",
      governorate: v.governorate ?? "",
      city: v.city ?? "",
      logoUrl: v.logo_url ?? null,
      description: v.description ?? "",
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update vendor profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /vendor/stats ─────────────────────────────────────────────────────────
router.get("/vendor/stats", requireSupabaseAuth, requireVendor, async (req, res): Promise<void> => {
  try {
    const userId = req.supabaseUserId!;
    const [profile] = await db.select().from(vendorProfilesTable).where(eq(vendorProfilesTable.supabaseId, userId));
    const prices = await db.select({ isActive: vendorPricesTable.isActive })
      .from(vendorPricesTable).where(eq(vendorPricesTable.vendorId, userId));
    const activePrices = prices.filter(p => p.isActive).length;
    res.json({
      trustScore: profile?.trustScore ?? 50,
      totalPrices: prices.length,
      activePrices,
      totalViews: 0,
      businessName: profile?.businessName,
      category: profile?.category,
      governorate: profile?.governorate,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get vendor stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
