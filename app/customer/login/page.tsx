import { AuthForms } from "@/components/auth-forms";

interface CustomerLoginPageProps {
  searchParams: Promise<{
    message?: string;
  }>;
}

export default async function CustomerLoginPage({ searchParams }: CustomerLoginPageProps) {
  const { message } = await searchParams;

  return (
    <main className="auth-shell">
      <AuthForms initialMessage={message} audience="customer" />
    </main>
  );
}
