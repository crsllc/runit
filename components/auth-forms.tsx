"use client";

import Link from "next/link";
import { startTransition, useState } from "react";

import { createClient } from "@/lib/supabase/client";

type AuthAudience = "shared" | "customer" | "runner";

const customerDomain = process.env.NEXT_PUBLIC_CUSTOMER_APP_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? "";
const runnerDomain = process.env.NEXT_PUBLIC_RUNNER_APP_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? "";

function getAudienceHref(audience: AuthAudience, path: string) {
  if (audience === "customer" && customerDomain) {
    return `https://${customerDomain}${path}`;
  }

  if (audience === "runner" && runnerDomain) {
    return `https://${runnerDomain}${path}`;
  }

  return path;
}

function OAuthButton({
  provider,
  label,
  audience,
}: {
  provider: "google" | "apple";
  label: string;
  audience: AuthAudience;
}) {
  return (
    <Link className="ghost-button wide-button" href={`/auth/oauth?provider=${provider}&audience=${audience}`}>
      {label}
    </Link>
  );
}

function getAudienceCopy(audience: AuthAudience) {
  if (audience === "customer") {
    return {
      kicker: "Customer authentication",
      title: "Sign in to the customer app or create a new customer account.",
      body: "Use this entry point for people booking errands, tracking runners, and managing household requests.",
      signInBadge: "Customer access",
      signUpBadge: "New customer",
      alternateHref: getAudienceHref("runner", "/runner/login"),
      alternateLabel: "Runner login",
      sharedHref: "/auth",
      roleHint: "customer",
    };
  }

  if (audience === "runner") {
    return {
      kicker: "Runner authentication",
      title: "Sign in to the runner app or create a new runner account.",
      body: "Use this entry point for drivers accepting errands, managing availability, and completing checklists.",
      signInBadge: "Runner access",
      signUpBadge: "New runner",
      alternateHref: getAudienceHref("customer", "/customer/login"),
      alternateLabel: "Customer login",
      sharedHref: "/auth",
      roleHint: "runner",
    };
  }

  return {
    kicker: "Authentication",
    title: "Sign in to RunIt or create your operator account.",
    body: "Email/password is ready in the app. Google and Apple are wired in the code and will start working as soon as those providers are enabled in your Supabase dashboard.",
    signInBadge: "Existing account",
    signUpBadge: "New user",
    alternateHref: getAudienceHref("customer", "/customer/login"),
    alternateLabel: "Customer login",
    sharedHref: "/auth",
    roleHint: "",
  };
}

export function AuthForms({
  initialMessage,
  audience = "shared",
}: {
  initialMessage?: string;
  audience?: AuthAudience;
}) {
  const [message, setMessage] = useState(initialMessage ?? "");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const copy = getAudienceCopy(audience);

  async function handleSignIn(formData: FormData) {
    setIsSigningIn(true);
    setMessage("");

    const supabase = createClient();
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setIsSigningIn(false);
      return;
    }

    window.location.href = "/auth/finish";
  }

  async function handleSignUp(formData: FormData) {
    setIsSigningUp(true);
    setMessage("");

    const supabase = createClient();
    const fullName = String(formData.get("full_name") ?? "");
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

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
      setMessage(error.message);
      setIsSigningUp(false);
      return;
    }

    if (!data.session) {
      setMessage("Check your email to confirm your account, then sign in.");
      setIsSigningUp(false);
      return;
    }

    const setupHref = copy.roleHint ? `/setup?role=${copy.roleHint}` : "/setup";
    window.location.href = setupHref;
  }

  return (
    <>
      <section className="auth-hero">
        <p className="kicker">{copy.kicker}</p>
        <h1>{copy.title}</h1>
        <p className="lede">{copy.body}</p>
        <div className="auth-switcher">
          <Link className="ghost-button" href={copy.sharedHref}>
            Shared login
          </Link>
          <Link className="ghost-button" href={copy.alternateHref}>
            {copy.alternateLabel}
          </Link>
        </div>
        {message ? <p className="auth-message">{message}</p> : null}
      </section>

      <div className="auth-grid">
        <section className="card auth-card">
          <div className="mini-heading">
            <span>Sign in</span>
            <span className="badge success">{copy.signInBadge}</span>
          </div>
          <form
            className="booking-form auth-form"
            action={(formData) => startTransition(() => void handleSignIn(formData))}
          >
            <label>
              Email
              <input name="email" type="email" placeholder="you@example.com" required />
            </label>
            <label>
              Password
              <input name="password" type="password" placeholder="••••••••" required />
            </label>
            <button className="primary-button" type="submit" disabled={isSigningIn}>
              {isSigningIn ? "Signing in..." : "Sign in"}
            </button>
          </form>
          <div className="auth-divider">Or continue with</div>
          <div className="oauth-grid">
            <OAuthButton provider="google" label="Google" audience={audience} />
            <OAuthButton provider="apple" label="Apple" audience={audience} />
          </div>
        </section>

        <section className="card auth-card">
          <div className="mini-heading">
            <span>Create account</span>
            <span className="badge">{copy.signUpBadge}</span>
          </div>
          <form
            className="booking-form auth-form"
            action={(formData) => startTransition(() => void handleSignUp(formData))}
          >
            <label>
              Full name
              <input name="full_name" type="text" placeholder="Jordan Hayes" required />
            </label>
            <label>
              Email
              <input name="email" type="email" placeholder="you@example.com" required />
            </label>
            <label>
              Password
              <input name="password" type="password" placeholder="Create a strong password" required />
            </label>
            <button className="primary-button" type="submit" disabled={isSigningUp}>
              {isSigningUp ? "Creating account..." : "Create account"}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
