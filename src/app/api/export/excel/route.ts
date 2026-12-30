import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { loadSocietyDataset } from "@/lib/data-service";

export async function GET(req: NextRequest) {
  const dataset = await loadSocietyDataset();
  const unitType = req.nextUrl.searchParams.get("type") || "ALL";
  const status = req.nextUrl.searchParams.get("status") || "ALL";

  let rows = dataset.units;
  if (unitType === "FLAT") rows = rows.filter((u) => u.unit_type === "FLAT");
  if (unitType === "SHOP") rows = rows.filter((u) => u.unit_type === "SHOP");
  if (status === "ZERO_PAID") rows = rows.filter((u) => u.zero_paid_fy22_26);
  else if (status === "PENDING") rows = rows.filter((u) => u.net_balance > 0);
  else if (status === "CLEAR") rows = rows.filter((u) => u.net_balance === 0);
  else if (status === "ADVANCE") rows = rows.filter((u) => u.net_balance < 0);
  else if (status === "NEEDS_CHECK") rows = rows.filter((u) => u.open_action_flags > 0);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Vakratund Plaza CHS Command Center";
  wb.created = new Date();

  const ws = wb.addWorksheet("एकत्रित थकबाकी यादी", {
    views: [{ state: "frozen", xSplit: 3, ySplit: 3 }],
  });

  ws.mergeCells("A1:L1");
  ws.getCell("A1").value = "वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था मर्यादित";
  ws.getCell("A1").font = { size: 14, bold: true, color: { argb: "FF1E3A8A" } };
  ws.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(1).height = 26;

  ws.mergeCells("A2:L2");
  ws.getCell("A2").value = `एकत्रित थकबाकी व जमा पत्रक (३० सप्टेंबर २०२६ पर्यंत) — ${rows.length} युनिट्स`;
  ws.getCell("A2").font = { size: 10, italic: true, color: { argb: "FF475569" } };
  ws.getCell("A2").alignment = { horizontal: "center" };

  const headers = [
    "अ क्र",
    "घर/दुकान नं.",
    "मालकाचे नाव",
    "विभाग",
    "FY 22-23",
    "FY 23-24",
    "FY 24-25",
    "FY 25-26",
    "थकबाकी (22-26)",
    "H1 26-27",
    "चालू जमा",
    "निव्वळ बाकी",
    "स्थिती",
    "शेरा",
  ];
  const headerRow = ws.getRow(3);
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
  });
  headerRow.height = 24;

  rows.forEach((u, idx) => {
    const r = ws.addRow([
      idx + 1,
      u.unit_label_mr,
      u.primary_owner_display_mr,
      u.section_code === "FLAT_101_222" ? "फ्लॅट्स" : u.section_code === "SHOP_01_34" ? "दुकाने 01-34" : "दुकाने 35-52",
      u.arrears_fy22_23,
      u.arrears_fy23_24,
      u.arrears_fy24_25,
      u.arrears_fy25_26,
      u.arrears_fy22_26,
      u.demand_h1_26_27,
      u.current_year_paid,
      u.net_balance,
      u.status,
      u.raw_remark || "",
    ]);

    for (let c = 5; c <= 12; c++) {
      const cell = r.getCell(c);
      cell.numFmt = "₹#,##0;[Red]-₹#,##0";
      cell.alignment = { horizontal: "right" };
    }
    if (u.zero_paid_fy22_26) {
      r.getCell(12).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } };
      r.getCell(12).font = { color: { argb: "FFDC2626" }, bold: true };
    } else if (u.net_balance < 0) {
      r.getCell(12).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0F9FF" } };
      r.getCell(12).font = { color: { argb: "FF0284C7" }, bold: true };
    } else if (u.net_balance === 0) {
      r.getCell(12).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFECFDF5" } };
      r.getCell(12).font = { color: { argb: "FF059669" }, bold: true };
    }
  });

  // Grand total row
  const sum = (fn: (u: typeof rows[number]) => number) => rows.reduce((s, x) => s + fn(x), 0);
  const totalRow = ws.addRow([
    "",
    "एकूण",
    `${rows.length} युनिट्स`,
    "",
    sum((u) => u.arrears_fy22_23),
    sum((u) => u.arrears_fy23_24),
    sum((u) => u.arrears_fy24_25),
    sum((u) => u.arrears_fy25_26),
    sum((u) => u.arrears_fy22_26),
    sum((u) => u.demand_h1_26_27),
    sum((u) => u.current_year_paid),
    sum((u) => u.net_balance),
    "",
    "",
  ]);
  totalRow.font = { bold: true };
  totalRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
  for (let c = 5; c <= 12; c++) {
    totalRow.getCell(c).numFmt = "₹#,##0;[Red]-₹#,##0";
  }

  ws.columns = [
    { width: 6 },
    { width: 12 },
    { width: 32 },
    { width: 14 },
    { width: 11 },
    { width: 11 },
    { width: 11 },
    { width: 11 },
    { width: 14 },
    { width: 11 },
    { width: 11 },
    { width: 14 },
    { width: 12 },
    { width: 20 },
  ];

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="vakratund-plaza-arrears-2026-09-30.xlsx"`,
    },
  });
}
