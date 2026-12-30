import { loadSocietyDataset } from "@/lib/data-service";
import {
  INITIAL_INVENTORY_ITEMS,
  INITIAL_MEETINGS,
  INITIAL_NOTICES,
} from "@/lib/societal-defaults";
import { SocietyShowcase } from "@/components/home/society-showcase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dataset = await loadSocietyDataset();
  const gt = dataset.sectionTotals.GRAND_TOTAL;
  const flats = dataset.sectionTotals.FLAT_101_222;
  const shop1 = dataset.sectionTotals.SHOP_01_34;
  const shop2 = dataset.sectionTotals.SHOP_35_52;

  return (
    <SocietyShowcase
      summary={{
        societyNameMr: dataset.societyNameMr,
        societyNameEn: dataset.societyNameEn,
        asOfDate: dataset.asOfDate,
        totalUnits: gt.unit_count,
        flatCount: flats.unit_count,
        shopCount: shop1.unit_count + shop2.unit_count,
        distinctOwnerCount: dataset.distinctOwnerCount,
        grossBilled: gt.gross_billed,
        totalCollected: gt.total_paid,
        netBalance: gt.net_balance,
        pendingCount: gt.pending_count,
        clearCount: gt.clear_count,
        advanceCount: gt.advance_count,
        inventory: INITIAL_INVENTORY_ITEMS,
        notices: INITIAL_NOTICES,
        meetings: INITIAL_MEETINGS,
      }}
    />
  );
}
