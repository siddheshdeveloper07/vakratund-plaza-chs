import { loadSocietyDataset } from "@/lib/data-service";
import { AppStateProvider } from "@/components/providers/app-state-provider";
import { AppShell } from "@/components/shell/app-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dataset = await loadSocietyDataset();

  return (
    <AppStateProvider initialDataset={dataset}>
      <AppShell>{children}</AppShell>
    </AppStateProvider>
  );
}
