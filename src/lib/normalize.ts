/**
 * Devanagari & English normalization utilities for Vakratund Plaza CHS.
 * Canonical lookup keys convert Devanagari digits ०–९ -> 0–9 and दु/०५ -> DU-05,
 * while preserving authentic Marathi display strings (NFC normalized).
 */

const DEVANAGARI_DIGITS = "०१२३४५६७८९";
const LATIN_DIGITS = "0123456789";

export function toLatinDigits(input: string): string {
  let out = "";
  for (const ch of input) {
    const idx = DEVANAGARI_DIGITS.indexOf(ch);
    out += idx >= 0 ? LATIN_DIGITS[idx] : ch;
  }
  return out;
}

export function toDevanagariDigits(input: string | number): string {
  const str = String(input);
  let out = "";
  for (const ch of str) {
    const idx = LATIN_DIGITS.indexOf(ch);
    out += idx >= 0 ? DEVANAGARI_DIGITS[idx] : ch;
  }
  return out;
}

/** Unicode NFC normalize, trim, and collapse repeated spaces/tabs (preserving newlines if requested). */
export function cleanText(input: unknown, preserveNewlines = false): string {
  if (input === null || input === undefined) return "";
  const nfc = String(input).normalize("NFC");
  if (preserveNewlines) {
    return nfc
      .split(/\r?\n/)
      .map((line) => line.replace(/[ \t\u00A0]+/g, " ").trim())
      .filter(Boolean)
      .join("\n");
  }
  return nfc.replace(/[\r\n\t\u00A0]+/g, " ").replace(/ {2,}/g, " ").trim();
}

/**
 * Normalize unit code into canonical lookup key.
 * Examples:
 *  "१०१" -> "101"
 *  "105 F" / "105f" / "१०५ F" -> "105F"
 *  "दु/०५" / "du/5" / "DU-05" / "दुकान 5" / "du 05" -> "DU-05"
 *  "दु/२७" / "du/27" -> "DU-27"
 *  "दु. क्र. ३४" -> "DU-34"
 */
export function normalizeUnitCode(raw: unknown): string {
  const cleaned = toLatinDigits(cleanText(raw)).toUpperCase();
  if (!cleaned) return "";

  // Check for Marathi shop prefix दु or English DU / SHOP
  const shopMatch = cleaned.match(
    /^(?:दु(?:\s*\.?\s*क्र\.?)?|DU|SHOP)\s*[\/\-\s\.]*\s*(\d+)([A-Z]?)$/i
  );
  if (shopMatch) {
    const num = parseInt(shopMatch[1], 10);
    const suffix = shopMatch[2] || "";
    return `DU-${String(num).padStart(2, "0")}${suffix.toUpperCase()}`;
  }

  // Flat like "105 F", "105F", "101", "222"
  const flatMatch = cleaned.match(/^(\d+)\s*([A-Z]?)$/);
  if (flatMatch) {
    const num = parseInt(flatMatch[1], 10);
    const suffix = flatMatch[2] || "";
    return `${num}${suffix.toUpperCase()}`;
  }

  return cleaned.replace(/[^A-Z0-9\-]/g, "");
}

/** Check whether a raw or normalized unit code represents a Shop */
export function isShopUnitCode(codeOrRaw: string): boolean {
  const norm = normalizeUnitCode(codeOrRaw);
  return norm.startsWith("DU-");
}

/** Normalize owner string for matching & deduplication (NFC, Latin digits, single-spaced, lower). */
export function normalizeOwnerKey(raw: unknown): string {
  return toLatinDigits(cleanText(raw, false))
    .replace(/[().,/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export type ParsedOwnerRole = "PRIMARY" | "CO_OWNER" | "TRANSFEREE";

export interface ParsedOwnerEntry {
  nameMr: string;
  nameNorm: string;
  role: ParsedOwnerRole;
}

/**
 * Split multi-line / parenthesized co-owners and transferees without losing
 * the exact primary owner rollup string from `जुनी यादी`.
 */
export function parseOwnerEntries(raw: unknown): {
  primaryDisplayMr: string;
  rawOwnerKey: string;
  entries: ParsedOwnerEntry[];
} {
  const multiline = cleanText(raw, true);
  const flatDisplay = cleanText(raw, false);

  if (!multiline) {
    return {
      primaryDisplayMr: "",
      rawOwnerKey: "",
      entries: [],
    };
  }

  const lines = multiline.split("\n").map((l) => l.trim()).filter(Boolean);
  const entries: ParsedOwnerEntry[] = [];

  lines.forEach((line, lineIdx) => {
    // Check if the entire line is wrapped in parentheses -> transferee / co-owner note
    const parenOnly = line.match(/^\((.+)\)$/);
    if (parenOnly) {
      const inner = cleanText(parenOnly[1]);
      if (inner) {
        entries.push({
          nameMr: inner,
          nameNorm: normalizeOwnerKey(inner),
          role: inner.includes("खरेदी") || inner.includes("हस्तांतर") || lineIdx > 0 ? "TRANSFEREE" : "CO_OWNER",
        });
      }
      return;
    }

    // Check inline parenthetical e.g. "नाम (दुसरे नाव)"
    const inlineMatch = line.match(/^([^()]+?)\s*\(([^()]+)\)(.*)$/);
    if (inlineMatch) {
      const mainPart = cleanText(inlineMatch[1] + (inlineMatch[3] || ""));
      const parenPart = cleanText(inlineMatch[2]);
      if (mainPart) {
        entries.push({
          nameMr: mainPart,
          nameNorm: normalizeOwnerKey(mainPart),
          role: lineIdx === 0 ? "PRIMARY" : "CO_OWNER",
        });
      }
      if (parenPart) {
        entries.push({
          nameMr: parenPart,
          nameNorm: normalizeOwnerKey(parenPart),
          role: "TRANSFEREE",
        });
      }
      return;
    }

    entries.push({
      nameMr: line,
      nameNorm: normalizeOwnerKey(line),
      role: lineIdx === 0 ? "PRIMARY" : "CO_OWNER",
    });
  });

  // Deduplicate exact same normalized name within a unit while preserving highest role priority
  const seen = new Set<string>();
  const deduped: ParsedOwnerEntry[] = [];
  for (const e of entries) {
    if (!e.nameNorm || seen.has(`${e.role}:${e.nameNorm}`)) continue;
    seen.add(`${e.role}:${e.nameNorm}`);
    deduped.push(e);
  }

  return {
    primaryDisplayMr: flatDisplay,
    rawOwnerKey: normalizeOwnerKey(flatDisplay),
    entries: deduped,
  };
}

/**
 * Search matcher supporting Devanagari digits, Latin digits, DU/05, du/27, 105f,
 * Marathi owner names, surnames, and partial substrings.
 */
export function matchesUnitSearch(
  query: string,
  target: {
    unit_code_norm: string;
    unit_label_mr: string;
    primary_owner_display_mr: string;
    owners_text?: string;
    raw_remark?: string | null;
  }
): boolean {
  const q = cleanText(query);
  if (!q) return true;

  const qNormCode = normalizeUnitCode(q);
  const qLatin = toLatinDigits(q).toLowerCase();
  const qCompact = qLatin.replace(/[\s\/\-\.]+/g, "");

  const codeNormLower = target.unit_code_norm.toLowerCase();
  const codeCompact = codeNormLower.replace(/[\s\/\-\.]+/g, "");
  const labelLatin = toLatinDigits(target.unit_label_mr).toLowerCase();
  const labelCompact = labelLatin.replace(/[\s\/\-\.]+/g, "");

  // Direct canonical unit code match (e.g., "du/27" -> "DU-27", "201" -> "201", "105f" -> "105F")
  if (
    qNormCode &&
    (target.unit_code_norm === qNormCode ||
      target.unit_code_norm.includes(qNormCode) ||
      codeCompact === qNormCode.replace(/[\-\s]/g, "").toLowerCase())
  ) {
    return true;
  }

  // Raw compact code match (e.g. "du27", "105f")
  if (
    codeNormLower.includes(qLatin) ||
    codeCompact.includes(qCompact) ||
    labelLatin.includes(qLatin) ||
    labelCompact.includes(qCompact) ||
    target.unit_label_mr.toLowerCase().includes(q.toLowerCase())
  ) {
    return true;
  }

  // Owner name / co-owner / remark match (NFC normalized)
  const ownerCombined = `${target.primary_owner_display_mr} ${target.owners_text || ""} ${target.raw_remark || ""}`
    .normalize("NFC")
    .toLowerCase();
  const ownerLatinDigits = toLatinDigits(ownerCombined);

  if (ownerCombined.includes(q.toLowerCase()) || ownerLatinDigits.includes(qLatin)) {
    return true;
  }

  // Tokenized AND search for multi-word owner searches
  const tokens = qLatin.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    return tokens.every((tok) => ownerLatinDigits.includes(tok) || codeNormLower.includes(tok));
  }

  return false;
}

/** Parse currency number from Excel cell (handles blanks, dashes, Devanagari digits, strings). */
export function parseAmount(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.round(value) : 0;
  }
  if (typeof value === "object") {
    // ExcelJS formula cell object { formula, result }
    if ("result" in value) {
      return parseAmount((value as { result: unknown }).result);
    }
    if ("richText" in value && Array.isArray((value as { richText: Array<{ text: string }> }).richText)) {
      const joined = (value as { richText: Array<{ text: string }> }).richText.map((t) => t.text).join("");
      return parseAmount(joined);
    }
    return 0;
  }
  const str = toLatinDigits(cleanText(value))
    .replace(/[₹,\s]/g, "")
    .replace(/[–—]/g, "-");
  if (!str || str === "-" || str === "NA" || str === "N/A") return 0;
  const num = Number(str);
  return Number.isFinite(num) ? Math.round(num) : 0;
}
