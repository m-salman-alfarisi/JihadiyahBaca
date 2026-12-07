import { getActiveLoansSnapshot } from "@/app/admin/sirkulasi/actions";
import { SirkulasiClient } from "@/components/admin/SirkulasiClient";

export const dynamic = "force-dynamic";

export default async function SirkulasiPage() {
  const activeLoans = await getActiveLoansSnapshot();
  return <SirkulasiClient initialActiveLoans={activeLoans} />;
}
