import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getHomeUrlForRole, getLoginUrlForHost } from "@/lib/app-domains";
import { getCurrentUser, getProfile } from "@/lib/queries";

export default async function AuthFinishPage() {
  const headerStore = await headers();
  const host = headerStore.get("host");
  const user = await getCurrentUser();

  if (!user) {
    const loginUrl = getLoginUrlForHost(host);
    const separator = loginUrl.includes("?") ? "&" : "?";
    redirect(`${loginUrl}${separator}message=${encodeURIComponent("Please sign in again.")}`);
  }

  const profile = await getProfile(user.id);

  redirect(getHomeUrlForRole(host, profile?.role));
}
