import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "वक्रतुंड प्लाझा CHS — Secretary Command Center",
    short_name: "वक्रतुंड CHS",
    description:
      "Society maintenance ledger, owner exposure rollup, bank passbook reconciliation, and asset inventory portal.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#1E3A8A",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
