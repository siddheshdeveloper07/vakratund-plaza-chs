"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  Bell,
  Boxes,
  Building2,
  CalendarDays,
  Camera,
  Droplets,
  FileSpreadsheet,
  FileText,
  Flame,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPin,
  Moon,
  Play,
  ShieldCheck,
  Store,
  Sun,
  Users,
  Zap,
} from "lucide-react";
import type {
  AppLang,
  InventoryItemRecord,
  MeetingRecord,
  NoticeRecord,
} from "@/lib/types";
import { formatINR } from "@/lib/format";
import { createClient, isSupabaseConfiguredClient } from "@/lib/supabase/client";
import { DroneVideoPlayer } from "./drone-video-player";
import { cn } from "@/lib/utils";

export interface SocietySummaryProps {
  societyNameMr: string;
  societyNameEn: string;
  asOfDate: string;
  totalUnits: number;
  flatCount: number;
  shopCount: number;
  distinctOwnerCount: number;
  grossBilled: number;
  totalCollected: number;
  netBalance: number;
  pendingCount: number;
  clearCount: number;
  advanceCount: number;
  inventory: InventoryItemRecord[];
  notices: NoticeRecord[];
  meetings: MeetingRecord[];
}

const AMENITY_ICONS = [Droplets, Camera, Flame, Zap, ShieldCheck, Building2];

const PORTAL_ROUTES = [
  {
    href: "/dashboard",
    icon: LayoutDashboard,
    labelMr: "आर्थिक डॅशबोर्ड",
    labelEn: "Financial Dashboard",
    descMr: "KPI सारांश, वर्षनिहाय आलेख आणि थकबाकी विभाजन.",
    descEn: "KPI overview, FY-wise collection charts, and action queue.",
  },
  {
    href: "/ledger",
    icon: FileSpreadsheet,
    labelMr: "एकत्रित थकबाकी यादी",
    labelEn: "Master Arrears Ledger",
    descMr: "सर्व युनिट्सचे FY22–26 ते चालू कालावधीचे लेजर.",
    descEn: "Full FY22–26 to current period ledger for all units.",
  },
  {
    href: "/owners",
    icon: Users,
    labelMr: "मालकनिहाय सारांश",
    labelEn: "Owner-Wise Rollup",
    descMr: "बहु-युनिट मालकांची एकत्रित थकबाकी व संपर्क यादी.",
    descEn: "Consolidated dues for multi-unit flat and shop owners.",
  },
  {
    href: "/collections",
    icon: Landmark,
    labelMr: "जमा व पासबुक तपासणी",
    labelEn: "Collections & Passbook",
    descMr: "बँक पासबुक आवक विरुद्ध लेजर जमा रक्कमेचा ताळमेळ.",
    descEn: "Bank passbook inflow vs. ledger credits reconciliation.",
  },
  {
    href: "/inventory",
    icon: Boxes,
    labelMr: "साहित्य व मालमत्ता",
    labelEn: "Society Inventory",
    descMr: "पाणी पंप, CCTV, अग्निशामक यंत्रे व AMC नूतनीकरण.",
    descEn: "Water pumps, CCTV, fire extinguishers, and AMC dates.",
  },
  {
    href: "/documents",
    icon: FileText,
    labelMr: "सूचना व दस्तऐवज",
    labelEn: "Notices & Documents",
    descMr: "AGM इतिवृत्त, उपविधी, Excel संग्रह व परिपत्रके.",
    descEn: "AGM minutes, model bye-laws, Excel archives, and notices.",
  },
] as const;

export function SocietyShowcase({ summary }: { summary: SocietySummaryProps }) {
  const [lang, setLang] = useState<AppLang>("mr");
  const [loggingOut, setLoggingOut] = useState(false);
  const { theme, setTheme } = useTheme();
  const reduceMotion = useReducedMotion();

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.09]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (isSupabaseConfiguredClient()) {
        const supabase = createClient();
        const { error } = await supabase.auth.signOut();
        if (error) {
          toast.error(error.message);
          setLoggingOut(false);
          return;
        }
      }
      window.location.assign("/login");
    } catch {
      toast.error(lang === "mr" ? "लॉग आउट करताना त्रुटी" : "Failed to sign out");
      setLoggingOut(false);
    }
  };

  const stats = [
    {
      value: `${summary.totalUnits}`,
      label: lang === "mr" ? "एकूण युनिट्स" : "Total Units",
      sub: lang === "mr" ? "निवासी व व्यावसायिक" : "Residential & retail",
    },
    {
      value: `${summary.flatCount}`,
      label: lang === "mr" ? "निवासी फ्लॅट्स" : "Residential Flats",
      sub: lang === "mr" ? "क्र. १०१ ते २२२" : "Units 101 – 222",
    },
    {
      value: `${summary.shopCount}`,
      label: lang === "mr" ? "व्यावसायिक दुकाने" : "Commercial Shops",
      sub: lang === "mr" ? "दु/०१ ते दु/५२" : "दु/01 – दु/52",
    },
    {
      value: `${summary.distinctOwnerCount}`,
      label: lang === "mr" ? "नोंदणीकृत मालक" : "Registered Owners",
      sub: lang === "mr" ? "भिन्न मालक नोंदी" : "Distinct records",
    },
    {
      value: "₹500",
      label: lang === "mr" ? "मासिक देखभाल दर" : "Monthly Rate",
      sub: lang === "mr" ? "प्रति युनिट / महिना" : "Per unit / month",
    },
  ];

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Single-Line Navigation Header */}
      <header className="sticky top-0 z-40 h-[68px] border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-marathi-display truncate text-lg leading-none text-[var(--text-primary)]">
                वक्रतुंड प्लाझा
              </p>
              <p className="hidden sm:block truncate text-[11px] text-[var(--text-muted)]">
                {lang === "mr" ? "सहकारी गृहनिर्माण संस्था लि." : "Co-op. Housing Society Ltd."}
              </p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]">
            <a href="#overview" className="whitespace-nowrap hover:text-[var(--brand-primary)] transition-colors">
              {lang === "mr" ? "परिचय" : "Spaces"}
            </a>
            <a href="#drone-film" className="whitespace-nowrap hover:text-[var(--brand-primary)] transition-colors">
              {lang === "mr" ? "ड्रोन दृश्य" : "Drone Film"}
            </a>
            <a href="#amenities" className="whitespace-nowrap hover:text-[var(--brand-primary)] transition-colors">
              {lang === "mr" ? "सुविधा" : "Amenities"}
            </a>
            <a href="#notices" className="whitespace-nowrap hover:text-[var(--brand-primary)] transition-colors">
              {lang === "mr" ? "सूचना" : "Notices"}
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {/* Marathi / English toggle */}
            <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5">
              <button
                type="button"
                onClick={() => setLang("mr")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  lang === "mr"
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  lang === "en"
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 sm:px-4 text-xs sm:text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--brand-primary-hover)] active:scale-[0.98] whitespace-nowrap"
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>{lang === "mr" ? "डॅशबोर्ड" : "Dashboard"}</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label={lang === "mr" ? "लॉग आउट" : "Log out"}
              title={lang === "mr" ? "लॉग आउट" : "Log out"}
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--status-overdue-border)] hover:bg-[var(--status-overdue-bg)] hover:text-[var(--status-overdue)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION — Full-bleed twilight photograph + stylish Marathi display typography */}
      <section
        ref={heroRef}
        className="relative flex min-h-[calc(100dvh-68px)] items-end overflow-hidden bg-slate-950"
      >
        <motion.div
          style={reduceMotion ? undefined : { y: heroImageY, scale: heroImageScale }}
          className="absolute inset-0"
        >
          <Image
            src="/media/vakratund-plaza-hero.jpg"
            alt="Vakratund Plaza Co-operative Housing Society exterior aerial view"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </motion.div>

        {/* Rich architectural scrim ensuring AAA text contrast while keeping building vibrant */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/42 to-slate-950/20" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/25 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[1400px] px-4 pb-10 pt-16 sm:px-6 sm:pb-14 lg:px-8 lg:pb-16">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl space-y-5"
          >
            {/* Eyebrow 1 of 2 on page */}
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/45 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-200 backdrop-blur-md">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>
                {lang === "mr"
                  ? "सिंधुदुर्ग · सहकारी गृहनिर्माण संस्था मर्यादित"
                  : "Sindhudurg · Co-operative Housing Society Ltd."}
              </span>
            </div>

            {/* Stylish Marathi Wordmark in Rozha One */}
            <div className="space-y-2">
              <h1
                className="font-marathi-display text-[clamp(3.1rem,8.5vw,6.2rem)] leading-[1.06] text-white"
                style={{
                  textShadow:
                    "0 4px 28px rgba(2, 6, 23, 0.68), 0 1px 0 rgba(251, 191, 36, 0.25)",
                }}
              >
                <span className="bg-gradient-to-b from-white via-amber-50 to-amber-200 bg-clip-text text-transparent">
                  वक्रतुंड प्लाझा
                </span>
              </h1>
              <div className="h-1 w-28 rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-transparent" />
            </div>

            {/* Concise value-prop subtext (≤ 20 words) */}
            <p className="max-w-xl text-sm sm:text-base lg:text-lg leading-relaxed text-slate-200">
              {lang === "mr"
                ? "निवासी घरे, व्यावसायिक दुकाने आणि प्रमुख बँक शाखांचे सुसज्ज, पारदर्शक व्यवस्थापन असलेले आपले आधुनिक संकुल."
                : "Vakratund Plaza unites residential homes, commercial shops, and major banking branches under transparent society governance."}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/dashboard"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-slate-950 shadow-xl transition-transform hover:bg-amber-50 active:scale-[0.98] whitespace-nowrap"
              >
                <LayoutDashboard className="h-4 w-4 text-[var(--brand-primary)]" />
                <span>
                  {lang === "mr" ? "डॅशबोर्ड उघडा" : "Open Dashboard"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#drone-film"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/30 bg-slate-950/55 px-6 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/15 active:scale-[0.98] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-white" />
                <span>
                  {lang === "mr" ? "ड्रोन व्हिडिओ पहा" : "Watch Drone Film"}
                </span>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* LIVE SOCIETY METRICS BAND */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className={cn(
                  "space-y-1",
                  i < stats.length - 1 &&
                    "lg:border-r lg:border-[var(--border-subtle)] lg:pr-6"
                )}
              >
                <p className="font-marathi-heading text-3xl sm:text-4xl font-bold tracking-tight text-[var(--brand-primary)] num-tabular">
                  {stat.value}
                </p>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {stat.label}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{stat.sub}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1400px] space-y-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {/* SECTION 1: ASYMMETRIC SOCIETY SHOWCASE BENTO GRID */}
        <section id="overview" className="scroll-mt-24 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-marathi-heading text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {lang === "mr"
                ? "संकुलाची वैशिष्ट्ये आणि रचना"
                : "Architecture & Living Spaces"}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
              {lang === "mr"
                ? "मोकळ्या आंगणाभोवती उभारलेले सुटसुटीत निवासी आणि व्यावसायिक संकुल, ज्यात मुख्य रस्त्यावरच बँका व दैनंदिन सेवा उपलब्ध आहेत."
                : "Built around a sunlit central courtyard, combining peaceful upper-floor residences with a bustling ground-floor commercial arcade."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Large Primary Feature Card — Commercial Wing & Banking */}
            <motion.article
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="group surface-card overflow-hidden lg:col-span-7 flex flex-col"
            >
              <div className="relative aspect-[16/9.5] overflow-hidden bg-slate-900">
                <Image
                  src="/media/vakratund-courtyard.jpg"
                  alt="Vakratund Plaza front elevation showing SBI and IndusInd Bank"
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm">
                    <Store className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                    {lang === "mr"
                      ? `${summary.shopCount} दुकाने`
                      : `${summary.shopCount} Shops`}
                  </span>
                  <span className="inline-flex items-center rounded-lg bg-slate-950/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                    SBI
                  </span>
                  <span className="inline-flex items-center rounded-lg bg-slate-950/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                    IndusInd Bank
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    {lang === "mr"
                      ? "व्यावसायिक गाळे व बँकिंग केंद्र"
                      : "Commercial Arcade & Banking Hub"}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {lang === "mr"
                      ? "तळमजल्यावर स्टेट बँक ऑफ इंडिया (SBI) व इंडसइंड बँक यांच्या शाखांसह दु/०१ ते दु/५२ अशी व्यावसायिक दुकाने आणि समोरील पेव्हर ब्लॉक पार्किंग."
                      : "Anchored by State Bank of India and IndusInd Bank branches alongside shops दु/01 to दु/52, wide stairways, and paved front parking."}
                  </p>
                </div>
                <Link
                  href="/ledger"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline w-fit"
                >
                  <span>
                    {lang === "mr"
                      ? "दुकान लेजर पहा"
                      : "View shop ledger"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.article>

            {/* Right Feature Card — Residential Courtyard & Glass Lift */}
            <motion.article
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="group surface-card overflow-hidden lg:col-span-5 flex flex-col"
            >
              <div className="relative aspect-[16/11] lg:aspect-[16/10] overflow-hidden bg-slate-900">
                <Image
                  src="/media/vakratund-lift.jpg"
                  alt="Vakratund Plaza inner courtyard and central glass elevator shaft"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    {lang === "mr"
                      ? "मोकळे आंगण व काचेची लिफ्ट"
                      : "Courtyard Homes & Glass Lift"}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {lang === "mr"
                      ? `हवेशीर मध्यवर्ती आंगणाभोवती ${summary.flatCount} निवासी फ्लॅट्स (१०१–२२२), रुंद कॉरिडॉर आणि सर्व मजल्यांना जोडणारी आधुनिक मध्यवर्ती लिफ्ट.`
                      : `${summary.flatCount} well-ventilated flats (101–222) arranged around a serene open courtyard with wide walkways and a central glass elevator.`}
                  </p>
                </div>
                <Link
                  href="/owners"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline w-fit"
                >
                  <span>
                    {lang === "mr"
                      ? "मालक यादी पहा"
                      : "View owners directory"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.article>

            {/* Bottom Wide Split Card — Location & Live Financial Summary */}
            <motion.article
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="surface-card overflow-hidden lg:col-span-12 grid grid-cols-1 md:grid-cols-12"
            >
              <div className="relative md:col-span-6 aspect-[16/9] md:aspect-auto md:min-h-[280px] overflow-hidden bg-slate-900">
                <Image
                  src="/media/vakratund-aerial.jpg"
                  alt="Aerial footprint of Vakratund Plaza surrounded by greenery and main road"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="md:col-span-6 flex flex-col justify-center gap-5 p-6 sm:p-8">
                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                    {lang === "mr"
                      ? "पारदर्शक देखभाल व लेखा स्थिती"
                      : "Transparent Society Accounts"}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {lang === "mr"
                      ? `${summary.asOfDate} पर्यंतच्या सर्व ${summary.totalUnits} युनिट्सच्या देखभाल शुल्काचा एकत्रित सारांश एका नजरेत.`
                      : `Consolidated maintenance snapshot across all ${summary.totalUnits} units recorded as of ${summary.asOfDate}.`}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      {lang === "mr" ? "एकूण आकारणी" : "Gross Billed"}
                    </p>
                    <p className="mt-1 text-sm sm:text-base font-bold text-[var(--text-primary)] num-tabular">
                      {formatINR(summary.grossBilled)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--status-clear-border)] bg-[var(--status-clear-bg)] p-3">
                    <p className="text-[11px] font-medium text-[var(--status-clear)]">
                      {lang === "mr" ? "एकूण जमा" : "Collected"}
                    </p>
                    <p className="mt-1 text-sm sm:text-base font-bold text-[var(--status-clear)] num-tabular">
                      {formatINR(summary.totalCollected)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--status-partial-border)] bg-[var(--status-partial-bg)] p-3">
                    <p className="text-[11px] font-medium text-[var(--status-partial)]">
                      {lang === "mr" ? "निव्वळ बाकी" : "Outstanding"}
                    </p>
                    <p className="mt-1 text-sm sm:text-base font-bold text-[var(--status-partial)] num-tabular">
                      {formatINR(summary.netBalance)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)] whitespace-nowrap"
                  >
                    <span>
                      {lang === "mr"
                        ? "संपूर्ण डॅशबोर्ड पहा"
                        : "Open Full Dashboard"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <span className="text-xs text-[var(--text-muted)] num-tabular">
                    {summary.pendingCount}{" "}
                    {lang === "mr" ? "प्रलंबित" : "pending"} ·{" "}
                    {summary.clearCount} {lang === "mr" ? "निरंक" : "clear"} ·{" "}
                    {summary.advanceCount} {lang === "mr" ? "आगाऊ" : "advance"}
                  </span>
                </div>
              </div>
            </motion.article>
          </div>
        </section>

        {/* SECTION 2: FEATURED DRONE SHOOT VIDEO (CLIPS FROM 55 SEC) */}
        <section id="drone-film" className="scroll-mt-24 space-y-6">
          <div className="space-y-2 max-w-2xl">
            {/* Eyebrow 2 of 2 on page */}
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary)]">
              {lang === "mr" ? "हवाई चित्रण" : "Aerial Cinematography"}
            </p>
            <h2 className="font-marathi-heading text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {lang === "mr"
                ? "वक्रतुंड प्लाझा — ड्रोन दृश्य"
                : "Vakratund Plaza from Above"}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
              {lang === "mr"
                ? "मूळ ड्रोन व्हिडिओतील ५५ व्या सेकंदापासून पुढील स्वच्छ हवाई दर्शन — प्रवेशमार्ग, दर्शनी भाग आणि मध्यवर्ती लिफ्ट आंगण."
                : "Featuring the aerial sequence starting at 0:55 — sweeping over the approach road, front facade, open courtyard, and central elevator."}
            </p>
          </div>

          <DroneVideoPlayer lang={lang} />
        </section>

        {/* SECTION 3: AMENITIES & INFRASTRUCTURE (REAL INVENTORY DATA) */}
        <section id="amenities" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div className="space-y-1.5">
              <h2 className="font-marathi-heading text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                {lang === "mr"
                  ? "सुविधा व पायाभूत मालमत्ता"
                  : "Amenities & Key Infrastructure"}
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                {lang === "mr"
                  ? "संस्थेच्या मालमत्ता नोंदवहीतून थेट प्रदर्शित."
                  : "Tracked directly from the society asset and AMC register."}
              </p>
            </div>
            <Link
              href="/inventory"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-primary)] hover:underline whitespace-nowrap"
            >
              <span>
                {lang === "mr" ? "मालमत्ता नोंदवही पहा" : "Manage Inventory"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {summary.inventory.map((item, idx) => {
              const Icon = AMENITY_ICONS[idx % AMENITY_ICONS.length];
              const isAlert = item.condition === "REPAIR_NEEDED";
              return (
                <motion.div
                  key={item.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  className="surface-card flex flex-col justify-between gap-4 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold num-tabular",
                        isAlert
                          ? "bg-[var(--status-partial-bg)] text-[var(--status-partial)] border border-[var(--status-partial-border)]"
                          : "bg-[var(--status-clear-bg)] text-[var(--status-clear)] border border-[var(--status-clear-border)]"
                      )}
                    >
                      {item.quantity} {item.unit_measure}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      {lang === "mr" ? item.name_mr : item.name_en}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {item.location} · {item.amc_vendor}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: NOTICES & MEETINGS + QUICK PORTAL LAUNCHPAD */}
        <section id="notices" className="scroll-mt-24 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Society Notices & Meetings */}
          <div className="space-y-5 lg:col-span-5">
            <div className="space-y-1">
              <h2 className="font-marathi-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {lang === "mr" ? "सूचना फलक व बैठका" : "Notice Board & Meetings"}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                {lang === "mr"
                  ? "संस्थेच्या ताज्या घोषणा आणि सर्वसाधारण सभा नोंदी."
                  : "Latest society announcements and general body meetings."}
              </p>
            </div>

            <div className="space-y-3">
              {summary.notices.slice(0, 3).map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "surface-card p-4 space-y-1.5 border-l-4",
                    n.priority === "URGENT"
                      ? "border-l-[var(--status-overdue)]"
                      : n.priority === "IMPORTANT"
                      ? "border-l-[var(--status-partial)]"
                      : "border-l-[var(--brand-primary)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Bell className="h-3 w-3" />
                      {n.priority}
                    </span>
                    <span className="num-tabular">{n.published_at}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    {lang === "mr" ? n.title_mr : n.title_en}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                    {lang === "mr" ? n.body_mr : n.body_en}
                  </p>
                </div>
              ))}
            </div>

            {summary.meetings[0] && (
              <div className="rounded-2xl border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--brand-primary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {summary.meetings[0].meeting_type}
                  </span>
                  <span className="num-tabular">
                    {summary.meetings[0].attendance_count}{" "}
                    {lang === "mr" ? "उपस्थित" : "present"}
                  </span>
                </div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {lang === "mr"
                    ? summary.meetings[0].title_mr
                    : summary.meetings[0].title_en}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {summary.meetings[0].venue}
                </p>
              </div>
            )}
          </div>

          {/* Portal Quick Gateway Cards */}
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-1">
              <h2 className="font-marathi-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {lang === "mr" ? "व्यवस्थापन पोर्टल प्रवेश" : "Secretary Portal Modules"}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                {lang === "mr"
                  ? "खालील कोणत्याही विभागावर क्लिक करून थेट कामकाज सुरू करा."
                  : "Jump straight into financial reports, ledgers, collections, or records."}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {PORTAL_ROUTES.map((route) => {
                const Icon = route.icon;
                return (
                  <Link
                    key={route.href}
                    href={route.href}
                    className="group surface-card flex flex-col justify-between gap-4 p-5 transition-all hover:border-[var(--brand-accent-border)] hover:-translate-y-0.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)] transition-colors group-hover:bg-[var(--brand-primary)] group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--brand-primary)]" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        {lang === "mr" ? route.labelMr : route.labelEn}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        {lang === "mr" ? route.descMr : route.descEn}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-marathi-display text-2xl text-[var(--text-primary)]">
              वक्रतुंड प्लाझा
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {summary.societyNameMr} · {summary.societyNameEn}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--text-secondary)]">
            <Link href="/dashboard" className="hover:text-[var(--brand-primary)]">
              {lang === "mr" ? "डॅशबोर्ड" : "Dashboard"}
            </Link>
            <Link href="/ledger" className="hover:text-[var(--brand-primary)]">
              {lang === "mr" ? "लेजर" : "Ledger"}
            </Link>
            <Link href="/owners" className="hover:text-[var(--brand-primary)]">
              {lang === "mr" ? "मालक" : "Owners"}
            </Link>
            <Link href="/collections" className="hover:text-[var(--brand-primary)]">
              {lang === "mr" ? "जमा व पासबुक" : "Passbook"}
            </Link>
            <span className="text-[var(--text-muted)] num-tabular">
              © 2026 Vakratund Plaza CHS
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
