import { NextResponse } from "next/server";

import {
  getAudienceForHost,
  getLoginPathForAudience,
  getSetupPathForAudience,
  type AppAudience,
} from "@/lib/app-domains";
import { createClient } from "@/lib/supabase/server";

function resolveAudience(value: string | null, fallback: AppAudience): AppAudience {
  return value === "customer" || value === "runner" || value === "shared" ? value : fallback;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const provider = url.searchParams.get("provider");
  const audience = resolveAudience(url.searchParams.get("audience"), getAudienceForHost(url.host));
  const loginPath = getLoginPathForAudience(audience);

  if (provider !== "google" && provider !== "apple") {
    return NextResponse.redirect(
      new URL(`${loginPath}?message=${encodeURIComponent("Unsupported provider")}`, url.origin),
    );
  }

  const supabase = await createClient();
  const redirectTo = new URL("/auth/callback", url.origin);
  redirectTo.searchParams.set("audience", audience);

  if (audience !== "shared") {
    redirectTo.searchParams.set("next", getSetupPathForAudience(audience));
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: redirectTo.toString(),
    },
  });

  if (error || !data.url) {
    return NextResponse.redirect(
      new URL(
        `${loginPath}?message=${encodeURIComponent(error?.message ?? "Unable to start OAuth flow.")}`,
        url.origin,
      ),
    );
  }

  return NextResponse.redirect(data.url);
}
