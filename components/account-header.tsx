import Link from "next/link";

import { signOutAction } from "@/app/actions/auth";
import type { ProfileRecord } from "@/lib/domain";

export function AccountHeader({
  title,
  subtitle,
  profile,
  appHref,
  appLabel,
}: {
  title: string;
  subtitle: string;
  profile: ProfileRecord;
  appHref: string;
  appLabel: string;
}) {
  return (
    <div className="shell-nav">
      <div>
        <p className="eyebrow">{subtitle}</p>
        <strong>{title}</strong>
        <p className="nav-copy">{profile.full_name ?? "RunIt user"}</p>
      </div>
      <div className="shell-nav-actions">
        <Link className="ghost-button" href={appHref}>
          {appLabel}
        </Link>
        <Link className="ghost-button" href="/setup">
          Profile
        </Link>
        <form action={signOutAction}>
          <button className="primary-button" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
