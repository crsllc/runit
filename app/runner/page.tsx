import { AccountHeader } from "@/components/account-header";
import { RunnerDashboard } from "@/components/runner-dashboard";
import {
  getProfile,
  getRunnerAssignedErrands,
  getRunnerAvailableErrands,
  getRunnerProfile,
  requireUser,
} from "@/lib/queries";

interface RunnerPageProps {
  searchParams: Promise<{
    message?: string;
  }>;
}

export default async function RunnerPage({ searchParams }: RunnerPageProps) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const runnerProfile = await getRunnerProfile(user.id);
  const { message } = await searchParams;
  const [availableErrands, activeErrands] = await Promise.all([
    getRunnerAvailableErrands(user.id),
    getRunnerAssignedErrands(user.id),
  ]);

  if (!profile) {
    return null;
  }

  return (
    <>
      <AccountHeader
        title="Runner console"
        subtitle="Runner app"
        profile={profile}
        appHref="/runner"
        appLabel="Dispatch board"
      />
      <RunnerDashboard
        profile={profile}
        runnerProfile={runnerProfile}
        availableErrands={availableErrands}
        activeErrands={activeErrands}
        message={message}
      />
    </>
  );
}
