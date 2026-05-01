import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getHomeUrlForRole, getLoginUrlForHost } from "@/lib/app-domains";
import { getProfileForCurrentUser } from "@/lib/queries";

export default async function HomePage() {
  const profile = await getProfileForCurrentUser();
  const headerStore = await headers();
  const host = headerStore.get("host");

  if (profile) {
    redirect(getHomeUrlForRole(host, profile.role));
  }

  redirect(getLoginUrlForHost(host));
}
