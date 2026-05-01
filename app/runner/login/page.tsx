import { AuthForms } from "@/components/auth-forms";

interface RunnerLoginPageProps {
  searchParams: Promise<{
    message?: string;
  }>;
}

export default async function RunnerLoginPage({ searchParams }: RunnerLoginPageProps) {
  const { message } = await searchParams;

  return (
    <main className="auth-shell">
      <AuthForms initialMessage={message} audience="runner" />
    </main>
  );
}
