"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getHomeUrlForRole, getLoginUrlForHost, getSetupUrlForHost } from "@/lib/app-domains";
import { createClient } from "@/lib/supabase/server";

function appendMessage(target: string, message: string) {
  const separator = target.includes("?") ? "&" : "?";
  return `${target}${separator}message=${encodeURIComponent(message)}`;
}

export async function signInWithPassword(formData: FormData) {
  const supabase = await createClient();
  const headerStore = await headers();
  const host = headerStore.get("host");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    redirect(appendMessage(getLoginUrlForHost(host), error.message));
  }

  const user = data.user;

  if (!user) {
    redirect(appendMessage(getLoginUrlForHost(host), "Signed in, but no user record was returned."));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  redirect(getHomeUrlForRole(host, profile?.role));
}

export async function signUpWithPassword(formData: FormData) {
  const supabase = await createClient();
  const headerStore = await headers();
  const host = headerStore.get("host");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    redirect(appendMessage(getLoginUrlForHost(host), error.message));
  }

  if (!data.session) {
    redirect(appendMessage(getLoginUrlForHost(host), "Check your email to confirm your account, then sign in."));
  }

  redirect(getSetupUrlForHost(host));
}

export async function signOutAction() {
  const supabase = await createClient();
  const headerStore = await headers();
  const host = headerStore.get("host");
  await supabase.auth.signOut();
  redirect(getLoginUrlForHost(host));
}
