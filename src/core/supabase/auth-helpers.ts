import { cache } from "react";
import { createClient } from "@/core/supabase/server";
import type { ClientSession } from "@/app/_types/auth.types";
import type { Profile, UserRole } from "@/app/_types/database.types";

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

/**
 * The signed-in user's id, verified from the session JWT. Tokens are ES256, so getClaims()
 * checks the signature locally against the cached JWKS instead of calling the Auth server
 * (getUser), which cost one Supabase round trip per check. Cached for the request, so
 * requireAuth/requireAdmin/getCurrentProfile share one verification.
 */
const verifiedUserId = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error) return null;
  return data?.claims?.sub ?? null;
});

const profileById = cache(async (id: string): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  return profile as Profile | null;
});

export async function getCurrentProfile() {
  const id = await verifiedUserId();
  return id ? profileById(id) : null;
}

export function mapProfileToSession(
  userId: string,
  profile: Profile | null,
  phone?: string | null,
  email?: string | null,
): ClientSession {
  return {
    id: userId,
    phone: profile?.phone ?? phone ?? undefined,
    email: email ?? undefined,
    fullName: profile?.full_name ?? undefined,
    role: profile?.role,
    avatarUrl: profile?.avatar_url ?? undefined,
    avatarBlurHash: profile?.avatar_blur_hash ?? undefined,
  };
}

/** Callers only use user.id; the full user record is getCurrentUser(). */
export async function requireAuth() {
  const supabase = await createClient();
  const id = await verifiedUserId();
  if (!id) throw new Error("Unauthorized");
  const profile = await profileById(id);
  return { supabase, user: { id }, profile };
}

export async function requireAdmin() {
  const ctx = await requireAuth();
  if (ctx.profile?.role !== "admin") throw new Error("Forbidden");
  return ctx;
}

export async function requireRole(role: UserRole) {
  const ctx = await requireAuth();
  if (ctx.profile?.role !== role) throw new Error("Forbidden");
  return ctx;
}

/** Oman mobile numbers: 8 local digits, country code +968 (no trunk 0 prefix). */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("968") && digits.length === 11) return `+${digits}`;
  if (digits.length === 8) return `+968${digits}`;
  return phone.startsWith("+") ? phone : `+${digits}`;
}
