import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Arcade",
    short_name: "Arcade",
    description: "Quote, purchase order, and invoice management",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#140b0b",
    theme_color: "#7f1d1d",
    icons: [
      { src: "/icons/icon-192", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
