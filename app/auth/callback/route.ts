import { NextResponse } from "next/server";

import {
  getAudienceForHost,
  getDomainAwarePath,
  getHomeUrlForRole,
  getLoginPathForAudience,
  getSetupPathForAudience,
  type AppAudience,
} from "@/lib/app-domains";
import { createClient } from "@/lib/supabase/server";

function resolveAudience(value: string | null, fallback: AppAudience): AppAudience {
  return value === "customer" || value === "runner" || value === "shared" ? value : fallback;
}

function toRedirectUrl(target: string, origin: string) {
  return target.startsWith("http://") || target.startsWith("https://") ? new URL(target) : new URL(target, origin);
}

function withMessage(target: string, message: string) {
  const separator = target.includes("?") ? "&" : "?";
  return `${target}${separator}message=${encodeURIComponent(message)}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const hostAudience = getAudienceForHost(url.host);
  const audience = resolveAudience(url.searchParams.get("audience"), hostAudience);
  const next = url.searchParams.get("next") ?? getSetupPathForAudience(audience);
  const loginTarget = getDomainAwarePath(url.host, audience, getLoginPathForAudience(audience));
  const error = url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");

  if (error) {
    return NextResponse.redirect(
      toRedirectUrl(
        withMessage(loginTarget, errorDescription ?? "Authentication was cancelled or failed."),
        url.origin,
      ),
    );
  }

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      return NextResponse.redirect(toRedirectUrl(withMessage(loginTarget, exchangeError.message), url.origin));
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      return NextResponse.redirect(toRedirectUrl(getHomeUrlForRole(url.host, profile?.role), url.origin));
    }

    const setupTarget = getDomainAwarePath(url.host, audience, next);
    return NextResponse.redirect(toRedirectUrl(setupTarget, url.origin));
  }

  return NextResponse.redirect(
    toRedirectUrl(
      withMessage(loginTarget, "Open the sign-in page first to start the auth flow."),
      url.origin,
    ),
  );
}
