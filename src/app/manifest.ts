import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SIKHO",
    short_name: "SIKHO",
    description:
      "Short, practical Gujarati lessons for everyday conversations.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#fffaf2",
    theme_color: "#ff6b4a",
    orientation: "portrait",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
