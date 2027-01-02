import { toDevanagariDigits } from "./normalize";

/** Format integer/number in Indian numbering system: ₹11,66,600 or -₹3,000 */
export function formatINR(amount: number | string | null | undefined, options?: {
  showSign?: boolean;
  devanagariDigits?: boolean;
  compact?: boolean;
}): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return "₹0";

  const abs = Math.abs(Math.round(num));
  let formatted = "";

  if (options?.compact) {
    if (abs >= 100000) {
      formatted = `${(abs / 100000).toFixed(2).replace(/\.?0+$/, "")}L`;
    } else if (abs >= 1000) {
      formatted = `${(abs / 1000).toFixed(1).replace(/\.0$/, "")}k`;
    } else {
      formatted = String(abs);
    }
  } else {
    formatted = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 0,
    }).format(abs);
  }

  if (options?.devanagariDigits) {
    formatted = toDevanagariDigits(formatted);
  }

  if (num < 0) return `-₹${formatted}`;
  if (num > 0 && options?.showSign) return `+₹${formatted}`;
  return `₹${formatted}`;
}

/** Format variance explicitly with + or - sign */
export function formatVarianceINR(amount: number): string {
  return formatINR(amount, { showSign: true });
}

/** Format date nicely for Marathi / English UI */
export function formatDate(dateStr: string | null | undefined, lang: "mr" | "en" = "mr"): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat(lang === "mr" ? "mr-IN" : "en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

/** Generate 1-click Marathi WhatsApp payment reminder text for a single unit */
export function buildUnitWhatsAppMessageMr(unit: {
  unit_label_mr: string;
  primary_owner_display_mr: string;
  net_balance: number;
  arrears_fy22_23: number;
  arrears_fy23_24: number;
  arrears_fy24_25: number;
  arrears_fy25_26: number;
  demand_h1_26_27: number;
  current_year_paid: number;
  unit_type: "FLAT" | "SHOP";
}): string {
  const unitKind = unit.unit_type === "FLAT" ? "फ्लॅट क्र." : "दुकान क्र.";
  const lines: string[] = [
    "नमस्कार,",
    `वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था मर्यादित`,
    "",
    `सदस्य: ${unit.primary_owner_display_mr}`,
    `${unitKind}: ${unit.unit_label_mr}`,
    "",
  ];

  if (unit.net_balance <= 0) {
    lines.push(
      unit.net_balance < 0
        ? `आपली देखभाल शुल्क रक्कम पूर्ण भरलेली असून ${formatINR(Math.abs(unit.net_balance))} आगाऊ जमा (Credit) आहेत. धन्यवाद!`
        : "आपली ३० सप्टेंबर २०२६ पर्यंतची सर्व देखभाल शुल्क रक्कम पूर्णपणे जमा आहे. धन्यवाद!"
    );
    return lines.join("\n");
  }

  lines.push("आपली ३० सप्टेंबर २०२६ पर्यंतची थकीत देखभाल शुल्क तपशील खालीलप्रमाणे आहे:");
  if (unit.arrears_fy22_23 > 0) lines.push(`• FY 2022–23 (जुलै २२ – मार्च २३): ${formatINR(unit.arrears_fy22_23)}`);
  if (unit.arrears_fy23_24 > 0) lines.push(`• FY 2023–24: ${formatINR(unit.arrears_fy23_24)}`);
  if (unit.arrears_fy24_25 > 0) lines.push(`• FY 2024–25: ${formatINR(unit.arrears_fy24_25)}`);
  if (unit.arrears_fy25_26 > 0) lines.push(`• FY 2025–26: ${formatINR(unit.arrears_fy25_26)}`);
  lines.push(`• H1 2026–27 (एप्रिल – सप्टेंबर २६): ${formatINR(unit.demand_h1_26_27)}`);
  if (unit.current_year_paid > 0) lines.push(`• चालू वर्ष जमा: -${formatINR(unit.current_year_paid)}`);
  lines.push("");
  lines.push(`एकूण निव्वळ देय रक्कम: *${formatINR(unit.net_balance)}*`);
  lines.push("");
  lines.push("कृपया वरील रक्कम लवकरात लवकर संस्थेच्या खात्यात जमा करून पावती/UTR क्रमांक पाठवावा. काही शंका असल्यास कृपया सचिव कार्यालयाशी संपर्क साधावा.");
  lines.push("");
  lines.push("आपला नम्र,");
  lines.push("सचिव, वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था मर्यादित");
  return lines.join("\n");
}

/** Generate consolidated WhatsApp reminder for multi-unit owners */
export function buildOwnerConsolidatedWhatsAppMr(owner: {
  owner_display_mr: string;
  units: Array<{ unit_label_mr: string; net_balance: number }>;
  net_balance: number;
}): string {
  const lines = [
    "नमस्कार,",
    "वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था मर्यादित",
    "",
    `आदरणीय ${owner.owner_display_mr},`,
    `आपल्या नावावरील एकूण ${owner.units.length} युनिट्सची ३० सप्टेंबर २०२६ पर्यंतची एकत्रित देखभाल शुल्क थकबाकी खालीलप्रमाणे आहे:`,
    "",
  ];
  for (const u of owner.units) {
    lines.push(`• ${u.unit_label_mr}: ${formatINR(u.net_balance)}`);
  }
  lines.push("");
  lines.push(`एकूण निव्वळ देय रक्कम: *${formatINR(owner.net_balance)}*`);
  lines.push("");
  lines.push("कृपया सदर रक्कम संस्थेच्या खात्यात जमा करून व्यवहाराचा तपशील सचिव कार्यालयास कळवावा. सहकार्याबद्दल धन्यवाद!");
  lines.push("");
  lines.push("सचिव, वक्रतुंड प्लाझा CHS लि.");
  return lines.join("\n");
}

export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

/** Format an owner's address into a clean single-line string */
export function formatOwnerAddress(
  contact?: {
    address_line1?: string | null;
    address_line2?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
  } | null
): string {
  if (!contact) return "";
  const cityState = [contact.city?.trim(), contact.state?.trim()].filter(Boolean).join(", ");
  const cityPin = [cityState, contact.pincode?.trim()].filter(Boolean).join(" - ");
  return [contact.address_line1?.trim(), contact.address_line2?.trim(), cityPin]
    .filter(Boolean)
    .join(", ");
}

/** Check whether an owner has any contact or address saved */
export function hasOwnerContact(
  contact?: {
    phone?: string | null;
    alternate_phone?: string | null;
    whatsapp_number?: string | null;
    email?: string | null;
    address_line1?: string | null;
    address_line2?: string | null;
    city?: string | null;
    pincode?: string | null;
  } | null
): boolean {
  if (!contact) return false;
  return Boolean(
    contact.phone?.trim() ||
      contact.alternate_phone?.trim() ||
      contact.whatsapp_number?.trim() ||
      contact.email?.trim() ||
      contact.address_line1?.trim() ||
      contact.address_line2?.trim() ||
      contact.city?.trim() ||
      contact.pincode?.trim()
  );
}

/** Normalize an Indian mobile number for tel: or wa.me links */
export function normalizeIndianPhoneForWhatsApp(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

/** Build a direct WhatsApp URL pre-filled with a Marathi reminder */
export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string | null {
  const digits = normalizeIndianPhoneForWhatsApp(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
