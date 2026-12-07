import type { MetadataRoute } from "next";
import { requireProductionUrl } from "@/lib/db";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/preview",
        "/api",
        "/solicitacao",
        "/favoritos",
        "/sacola",
      ],
    },
    sitemap: new URL("/sitemap.xml", requireProductionUrl()).href,
  };
}
