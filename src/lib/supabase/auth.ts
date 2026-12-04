import { redirect } from "next/navigation";
import { createClient } from "./server";
import type { Profile } from "@/types/database";

export async function getCurrentUserWithProfile(): Promise<{
  userId: string | null;
  email: string | null;
  profile: Profile | null;
}> {
  const supabase = await createClient();
  if (!supabase) {
    return { userId: null, email: null, profile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { userId: null, email: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: (profile as Profile) ?? null,
  };
}

export async function requireCustomer(nextPath = "/dashboard") {
  const session = await getCurrentUserWithProfile();
  if (!session.userId || !session.profile) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return session as { userId: string; email: string | null; profile: Profile };
}

export async function requireAdmin(nextPath = "/admin") {
  const session = await getCurrentUserWithProfile();
  if (!session.userId || !session.profile) {
    redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (session.profile.role !== "admin") {
    redirect("/dashboard?error=forbidden");
  }
  return session as { userId: string; email: string | null; profile: Profile };
}
