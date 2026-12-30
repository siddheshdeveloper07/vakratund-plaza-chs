import type { Metadata, Viewport } from "next";
import {
  Inter,
  JetBrains_Mono,
  Khand,
  Noto_Sans_Devanagari,
  Rozha_One,
} from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

const rozhaOne = Rozha_One({
  subsets: ["devanagari", "latin"],
  weight: ["400"],
  variable: "--font-rozha-one",
  display: "swap",
});

const khand = Khand({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-khand",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "वक्रतुंड प्लाझा CHS | Secretary Command Center",
  description:
    "Authoritative society maintenance ledger, owner exposure rollup, bank passbook reconciliation, and asset inventory portal for Vakratund Plaza Co-operative Housing Society Ltd.",
  appleWebApp: {
    capable: true,
    title: "वक्रतुंड CHS",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1120" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="mr"
      suppressHydrationWarning
      className={`${inter.variable} ${notoDevanagari.variable} ${rozhaOne.variable} ${khand.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="bottom-right"
            mobileOffset={{ bottom: 84, left: 12, right: 12 }}
            richColors
            closeButton
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
