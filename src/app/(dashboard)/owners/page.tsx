import { Suspense } from "react";
import { OwnersView } from "@/components/views/owners-view";

export default function OwnersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--text-muted)]">Loading owners...</div>}>
      <OwnersView />
    </Suspense>
  );
}
