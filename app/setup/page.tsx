import { redirect } from "next/navigation";

import { saveProfileAction } from "@/app/actions/profile";
import { getCurrentUser, getProfile, getRunnerProfile } from "@/lib/queries";

interface SetupPageProps {
  searchParams: Promise<{
    message?: string;
    role?: string;
  }>;
}

export default async function SetupPage({ searchParams }: SetupPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth");
  }

  const profile = await getProfile(user.id);
  const runnerProfile = await getRunnerProfile(user.id);
  const { message, role } = await searchParams;
  const defaultRole = profile?.role ?? (role === "runner" ? "runner" : "customer");

  return (
    <main className="auth-shell">
      <section className="auth-hero">
        <p className="kicker">Onboarding</p>
        <h1>Tell RunIt how you want to use the platform.</h1>
        <p className="lede">
          Choose your primary role, set your name and phone number, and add a home base for faster
          errand creation.
        </p>
        {message ? <p className="auth-message">{message}</p> : null}
      </section>

      <section className="card auth-card setup-card">
        <form action={saveProfileAction} className="booking-form auth-form">
          <label>
            Full name
            <input
              name="full_name"
              type="text"
              defaultValue={profile?.full_name ?? user.user_metadata.full_name ?? ""}
              required
            />
          </label>
          <label>
            Phone
            <input name="phone" type="tel" defaultValue={profile?.phone ?? ""} placeholder="(312) 555-0198" />
          </label>
          <label>
            Home address
            <input
              name="home_address"
              type="text"
              defaultValue={profile?.home_address ?? ""}
              placeholder="123 Oak Street"
            />
          </label>
          <label>
            Primary role
            <select name="role" defaultValue={defaultRole}>
              <option value="customer">Customer</option>
              <option value="runner">Runner</option>
            </select>
          </label>
          <label>
            Vehicle type
            <input
              name="vehicle_type"
              type="text"
              defaultValue={runnerProfile?.vehicle_type ?? "car"}
              placeholder="car"
            />
          </label>
          <button className="primary-button" type="submit">
            Save and continue
          </button>
        </form>
      </section>
    </main>
  );
}
