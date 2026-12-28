import { createClient } from "./client";

export async function signUp(
  email: string,
  password: string,
  metadata: {
    first_name: string;
    last_name: string;
    phone?: string;
    city?: string;
    country?: string;
    user_type?: string;
  }
) {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: metadata,
      emailRedirectTo: `${window.location.origin}/api/auth/callback`,
    },
  });
  return { data, error };
}

export async function signIn(email: string, password: string) {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
}

export async function signInWithGoogle() {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/api/auth/callback`,
    },
  });
  return { data, error };
}

export async function signInWithFacebook() {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "facebook",
    options: {
      redirectTo: `${window.location.origin}/api/auth/callback`,
    },
  });
  return { data, error };
}

export async function signOut() {
  const supabase = createClient();
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getUser() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getProfile(userId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  return { data, error };
}

export async function updateProfile(
  userId: string,
  updates: Record<string, unknown>
) {
  const supabase = createClient();
  const editable = ["first_name", "last_name", "phone", "city", "country", "avatar_url", "bio", "locale"] as const;
  const safeUpdates = Object.fromEntries(editable.filter((key) => Object.prototype.hasOwnProperty.call(updates, key)).map((key) => [key, updates[key]]));
  const { data, error } = await supabase
    .from("profiles")
    .update(safeUpdates)
    .eq("id", userId)
    .select()
    .single();
  return { data, error };
}
