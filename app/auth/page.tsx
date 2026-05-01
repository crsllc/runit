import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAudienceForHost, getDomainAwarePath, getLoginPathForAudience } from "@/lib/app-domains";
import { AuthForms } from "@/components/auth-forms";

interface AuthPageProps {
  searchParams: Promise<{
    message?: string;
  }>;
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const { message } = await searchParams;
  const headerStore = await headers();
  const host = headerStore.get("host");
  const audience = getAudienceForHost(host);

  if (audience !== "shared") {
    const destination = getDomainAwarePath(host, audience, getLoginPathForAudience(audience));
    const separator = destination.includes("?") ? "&" : "?";
    redirect(message ? `${destination}${separator}message=${encodeURIComponent(message)}` : destination);
  }

  return (
    <main className="auth-shell">
      <AuthForms initialMessage={message} />
    </main>
  );
}
