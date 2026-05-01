import type { ProfileRecord } from "@/lib/domain";

export type AppAudience = "shared" | "customer" | "runner";

const DEFAULT_CUSTOMER_DOMAIN = "runitapp.us";
const DEFAULT_RUNNER_DOMAIN = "runitwork.com";

function normalizeHost(host: string | null | undefined) {
  const value = (host ?? "").trim().toLowerCase();

  if (!value) {
    return "";
  }

  return value.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "");
}

function isLocalHost(host: string) {
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
}

function isManagedPreviewHost(host: string) {
  return host.endsWith(".vercel.app");
}

function isHostMatch(host: string, target: string) {
  return host === target || host === `www.${target}`;
}

function getConfiguredDomain(value: string | undefined, fallback: string) {
  return normalizeHost(value) || fallback;
}

export function getConfiguredAppDomains() {
  return {
    customer: getConfiguredDomain(
      process.env.NEXT_PUBLIC_CUSTOMER_APP_DOMAIN ?? process.env.CUSTOMER_APP_DOMAIN,
      DEFAULT_CUSTOMER_DOMAIN,
    ),
    runner: getConfiguredDomain(
      process.env.NEXT_PUBLIC_RUNNER_APP_DOMAIN ?? process.env.RUNNER_APP_DOMAIN,
      DEFAULT_RUNNER_DOMAIN,
    ),
  };
}

export function getAudienceForHost(host: string | null | undefined): AppAudience {
  const normalizedHost = normalizeHost(host);
  const domains = getConfiguredAppDomains();

  if (!normalizedHost || isLocalHost(normalizedHost) || isManagedPreviewHost(normalizedHost)) {
    return "shared";
  }

  if (isHostMatch(normalizedHost, domains.customer)) {
    return "customer";
  }

  if (isHostMatch(normalizedHost, domains.runner)) {
    return "runner";
  }

  return "shared";
}

export function getAudienceForRole(role: ProfileRecord["role"] | null | undefined): AppAudience {
  if (role === "runner") {
    return "runner";
  }

  if (role === "customer") {
    return "customer";
  }

  return "shared";
}

export function getLoginPathForAudience(audience: AppAudience) {
  if (audience === "customer") {
    return "/customer/login";
  }

  if (audience === "runner") {
    return "/runner/login";
  }

  return "/auth";
}

export function getSetupPathForAudience(audience: AppAudience) {
  if (audience === "customer") {
    return "/setup?role=customer";
  }

  if (audience === "runner") {
    return "/setup?role=runner";
  }

  return "/setup";
}

export function getHomePathForRole(role: ProfileRecord["role"] | null | undefined) {
  if (role === "runner") {
    return "/runner";
  }

  if (role === "customer") {
    return "/customer";
  }

  return "/setup";
}

function getDomainForAudience(audience: AppAudience) {
  const domains = getConfiguredAppDomains();

  if (audience === "customer") {
    return domains.customer;
  }

  if (audience === "runner") {
    return domains.runner;
  }

  return "";
}

export function getDomainAwarePath(host: string | null | undefined, audience: AppAudience, path: string) {
  const normalizedHost = normalizeHost(host);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const targetDomain = getDomainForAudience(audience);

  if (
    !normalizedHost ||
    !targetDomain ||
    audience === "shared" ||
    isLocalHost(normalizedHost) ||
    isManagedPreviewHost(normalizedHost) ||
    isHostMatch(normalizedHost, targetDomain)
  ) {
    return normalizedPath;
  }

  return `https://${targetDomain}${normalizedPath}`;
}

export function getLoginUrlForHost(host: string | null | undefined) {
  const audience = getAudienceForHost(host);
  return getDomainAwarePath(host, audience, getLoginPathForAudience(audience));
}

export function getSetupUrlForHost(host: string | null | undefined) {
  const audience = getAudienceForHost(host);
  return getDomainAwarePath(host, audience, getSetupPathForAudience(audience));
}

export function getHomeUrlForRole(host: string | null | undefined, role: ProfileRecord["role"] | null | undefined) {
  const audience = getAudienceForRole(role);

  if (audience === "shared") {
    return getSetupUrlForHost(host);
  }

  return getDomainAwarePath(host, audience, getHomePathForRole(role));
}
