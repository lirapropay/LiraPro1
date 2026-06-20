import { Router } from "express";
import { requireSupabaseAuth } from "../middlewares/requireSupabaseAuth.js";
import { supabaseAdmin, syncProfile } from "../lib/supabase-admin.js";
import { getAllVerifyRequests } from "../services/verifyService.js";

const router = Router();

// GET /api/profile  (matches OpenAPI spec + generated hooks)
router.get("/profile", requireSupabaseAuth, async (req, res): Promise<void> => {
  const userId = req.supabaseUserId!;
  const email = req.supabaseUserEmail!;

  // Sync profile on first access
  await syncProfile(userId, email);

  const { data, error } = await supabaseAdmin!
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) {
    res.status(500).json({ error: "Failed to load profile" });
    return;
  }

  // Verify vendor record actually exists in vendors table (prevents stale profiles.account_type
  // showing vendor badge after vendor deletion).
  const { data: vendorRecord } = await supabaseAdmin!
    .from("vendors")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  const isActiveVendor = !!vendorRecord;

  // Golden badge = vendor record EXISTS + admin has verified (account_type = 'provider').
  // This lets admin toggle badge independently without deleting the vendor.
  const hasGoldenBadge = isActiveVendor && data.account_type === "provider";

  // Blue badge = user submitted a verification request that was approved (stored in verifyService JSON).
  // We include the status so the profile page can update its verifyStatus from the backend.
  const allVerifyReqs = getAllVerifyRequests();
  const latestVerifyReq = allVerifyReqs.find((r) => r.supabaseId === userId);
  const verifyRequestStatus: "none" | "pending" | "approved" | "rejected" =
    (latestVerifyReq?.status as "pending" | "approved" | "rejected" | undefined) ?? "none";

  // Disable HTTP caching so badge changes (golden/blue) always reflect the latest DB state.
  // Without this, the browser returns 304 and the old profile (with stale badge) persists.
  res.setHeader("Cache-Control", "no-store");

  // Map snake_case DB columns → camelCase (matches OpenAPI UserProfile schema)
  res.json({
    id: data.id,
    email: data.email,
    firstName: data.first_name ?? null,
    lastName: data.last_name ?? null,
    fatherName: data.father_name ?? null,
    phone: data.phone ?? null,
    birthDate: data.birth_date ?? null,
    gender: data.gender ?? null,
    governorate: data.governorate ?? null,
    city: data.city ?? null,
    address: data.address ?? null,
    profilePhoto: data.avatar_url ?? null,
    role: hasGoldenBadge ? "vendor" : (data.role === "admin" ? "admin" : "user"),
    accountType: hasGoldenBadge ? "provider" : "private",
    profileCompleted: data.profile_completed ?? false,
    createdAt: data.created_at ?? null,
    updatedAt: data.updated_at ?? null,
    verifyRequestStatus,
  });
});

// PUT /api/profile  (matches OpenAPI spec + generated hooks)
router.put("/profile", requireSupabaseAuth, async (req, res): Promise<void> => {
  const userId = req.supabaseUserId!;
  const email = req.supabaseUserEmail!;

  // Body uses camelCase (per OpenAPI UpdateProfileBody schema)
  const {
    firstName, lastName, fatherName, phone, birthDate,
    gender, governorate, city, address, profilePhoto,
  } = req.body as Record<string, string | undefined>;

  // First load the existing profile so we don't lose fields we didn't touch
  const { data: existing } = await supabaseAdmin!
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  // Merge: only override fields that were provided in this request
  const merged = {
    first_name:   firstName  !== undefined ? firstName  : (existing?.first_name  ?? null),
    last_name:    lastName   !== undefined ? lastName   : (existing?.last_name   ?? null),
    father_name:  fatherName !== undefined ? fatherName : (existing?.father_name ?? null),
    phone:        phone      !== undefined ? phone      : (existing?.phone       ?? null),
    birth_date:   birthDate  !== undefined ? birthDate  : (existing?.birth_date  ?? null),
    gender:       gender     !== undefined ? gender     : (existing?.gender      ?? null),
    governorate:  governorate!== undefined ? governorate: (existing?.governorate ?? null),
    city:         city       !== undefined ? city       : (existing?.city        ?? null),
    address:      address    !== undefined ? address    : (existing?.address     ?? null),
    avatar_url:   profilePhoto !== undefined ? profilePhoto : (existing?.avatar_url ?? null),
  };

  // profile_completed = all 9 required fields present
  const profile_completed = !!(
    merged.first_name && merged.last_name && merged.father_name &&
    merged.phone && merged.birth_date && merged.gender &&
    merged.governorate && merged.city && merged.address
  );

  const { data, error } = await supabaseAdmin!
    .from("profiles")
    .upsert({
      id: userId,
      email,
      ...merged,
      profile_completed,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: "Failed to update profile" });
    return;
  }

  res.json({
    id: data.id,
    email: data.email,
    firstName: data.first_name ?? null,
    lastName: data.last_name ?? null,
    fatherName: data.father_name ?? null,
    phone: data.phone ?? null,
    birthDate: data.birth_date ?? null,
    gender: data.gender ?? null,
    governorate: data.governorate ?? null,
    city: data.city ?? null,
    address: data.address ?? null,
    profilePhoto: data.avatar_url ?? null,
    role: data.role ?? null,
    accountType: data.account_type ?? null,
    profileCompleted: data.profile_completed ?? false,
    createdAt: data.created_at ?? null,
    updatedAt: data.updated_at ?? null,
  });
});

// Keep v2 aliases for any legacy calls still using /v2/profile
router.get("/v2/profile", requireSupabaseAuth, async (req, res): Promise<void> => {
  res.redirect(307, "/api/profile");
});
router.put("/v2/profile", requireSupabaseAuth, async (req, res): Promise<void> => {
  res.redirect(307, "/api/profile");
});


// POST /api/auth/check-email — lightweight check if an email is registered
router.post('/auth/check-email', async (req, res): Promise<void> => {
  const { email } = req.body as { email?: string };
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({ exists: false }); return;
  }
  try {
    const trimmed = email.trim().toLowerCase();
    const { data } = await supabaseAdmin!.from('profiles').select('id').ilike('email', trimmed).limit(1);
    res.json({ exists: Array.isArray(data) && data.length > 0 }); return;
  } catch {
    res.json({ exists: false });
  }
});

export default router;
