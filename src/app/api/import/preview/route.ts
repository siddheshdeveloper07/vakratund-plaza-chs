import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { cleanText, normalizeUnitCode, parseAmount } from "@/lib/normalize";
import { loadSocietyDataset } from "@/lib/data-service";

export interface ImportDiffRow {
  unit_code_norm: string;
  unit_label_mr: string;
  owner_mr: string;
  change_type: "ADDED" | "MODIFIED" | "UNCHANGED" | "MISSING_IN_UPLOAD";
  old_net_balance: number | null;
  new_net_balance: number | null;
  delta: number;
  note: string;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No Excel (.xlsx) file uploaded" }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      return NextResponse.json({ error: "Only .xlsx files are supported" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);

    const sheetNames = wb.worksheets.map((w) => w.name);
    const hasRetiredSheet = sheetNames.some((n) => n.includes("थकबाकीची यादी"));
    const targetSheet =
      wb.getWorksheet("जुनी यादी") ||
      wb.worksheets.find((w) => w.name.includes("जुनी")) ||
      wb.worksheets[0];

    if (!targetSheet) {
      return NextResponse.json({ error: "Workbook has no readable sheets" }, { status: 400 });
    }

    const current = await loadSocietyDataset();
    const currentMap = new Map(current.units.map((u) => [u.unit_code_norm, u]));
    const uploadedMap = new Map<string, { label: string; owner: string; net: number; rowNum: number; formulaWarn: boolean }>();

    targetSheet.eachRow((row, rowNumber) => {
      if (rowNumber < 5 || rowNumber > 95) return;
      const cellB = row.getCell(2).value;
      const rawUnit = cleanText(
        cellB && typeof cellB === "object" && "result" in cellB
          ? cellB.result
          : cellB
      );
      if (!rawUnit || rawUnit.includes("एकूण") || rawUnit.includes("बेरीज")) return;
      const codeNorm = normalizeUnitCode(rawUnit);
      if (!/^(?:\d+[A-Z]?|DU-\d+[A-Z]?)$/.test(codeNorm)) return;

      const ownerRaw = cleanText(row.getCell(3).value);
      const cellJ = row.getCell(10).value;
      const hasFormula = Boolean(cellJ && typeof cellJ === "object" && "formula" in cellJ);
      const net = parseAmount(cellJ);
      uploadedMap.set(codeNorm, {
        label: rawUnit,
        owner: ownerRaw,
        net,
        rowNum: rowNumber,
        formulaWarn: hasFormula && (cellJ as { result?: unknown }).result === undefined,
      });
    });

    const diffs: ImportDiffRow[] = [];
    const formulaWarnings: string[] = [];

    for (const [code, up] of uploadedMap.entries()) {
      const existing = currentMap.get(code);
      if (up.formulaWarn) {
        formulaWarnings.push(`Row ${up.rowNum} (${up.label}): formula cell has no cached result.`);
      }
      if (!existing) {
        diffs.push({
          unit_code_norm: code,
          unit_label_mr: up.label,
          owner_mr: up.owner,
          change_type: "ADDED",
          old_net_balance: null,
          new_net_balance: up.net,
          delta: up.net,
          note: "New unit detected in uploaded sheet",
        });
      } else if (existing.net_balance !== up.net) {
        diffs.push({
          unit_code_norm: code,
          unit_label_mr: existing.unit_label_mr,
          owner_mr: existing.primary_owner_display_mr,
          change_type: "MODIFIED",
          old_net_balance: existing.net_balance,
          new_net_balance: up.net,
          delta: up.net - existing.net_balance,
          note: "Net balance changed vs. master register",
        });
      } else {
        diffs.push({
          unit_code_norm: code,
          unit_label_mr: existing.unit_label_mr,
          owner_mr: existing.primary_owner_display_mr,
          change_type: "UNCHANGED",
          old_net_balance: existing.net_balance,
          new_net_balance: up.net,
          delta: 0,
          note: "Exact match",
        });
      }
    }

    for (const existing of current.units) {
      if (!uploadedMap.has(existing.unit_code_norm)) {
        diffs.push({
          unit_code_norm: existing.unit_code_norm,
          unit_label_mr: existing.unit_label_mr,
          owner_mr: existing.primary_owner_display_mr,
          change_type: "MISSING_IN_UPLOAD",
          old_net_balance: existing.net_balance,
          new_net_balance: null,
          delta: -existing.net_balance,
          note: "Present in master register, missing from uploaded file",
        });
      }
    }

    const summary = {
      fileName: file.name,
      sheetUsed: targetSheet.name,
      allSheets: sheetNames,
      hasRetiredSheetWarning: hasRetiredSheet,
      totalUploadedUnits: uploadedMap.size,
      added: diffs.filter((d) => d.change_type === "ADDED").length,
      modified: diffs.filter((d) => d.change_type === "MODIFIED").length,
      missing: diffs.filter((d) => d.change_type === "MISSING_IN_UPLOAD").length,
      unchanged: diffs.filter((d) => d.change_type === "UNCHANGED").length,
      formulaWarnings,
    };

    return NextResponse.json({ summary, diffs });
  } catch (err) {
    console.error("Import preview error:", err);
    return NextResponse.json({ error: "Could not parse uploaded Excel file" }, { status: 500 });
  }
}
