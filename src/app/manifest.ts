import type { MetadataRoute } from "next";

// PWA manifest. Icons are generated from the placeholder logo by `pnpm icons`.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RRS Bengaluru — Community Portal",
    short_name: "RRS Bengaluru",
    description: "Member register and community directory of Rajasthan Rajput Sangh (Regd.), Bengaluru.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbf8f3",
    theme_color: "#7a4b2a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
