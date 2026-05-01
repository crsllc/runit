import { AccountHeader } from "@/components/account-header";
import { CustomerDashboard } from "@/components/customer-dashboard";
import { getCustomerErrands, getProfile, getStoresWithItems, requireUser } from "@/lib/queries";

interface CustomerPageProps {
  searchParams: Promise<{
    message?: string;
  }>;
}

export default async function CustomerPage({ searchParams }: CustomerPageProps) {
  const user = await requireUser();
  const { message } = await searchParams;
  const [profile, errands, stores] = await Promise.all([
    getProfile(user.id),
    getCustomerErrands(user.id),
    getStoresWithItems(),
  ]);

  if (!profile) {
    return null;
  }

  return (
    <>
      <AccountHeader
        title="Customer dashboard"
        subtitle="Customer app"
        profile={profile}
        appHref="/customer"
        appLabel="My errands"
      />
      <CustomerDashboard profile={profile} errands={errands} stores={stores} message={message} />
    </>
  );
}
