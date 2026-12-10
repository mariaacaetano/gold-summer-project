import type { MetadataRoute } from "next";
import { contents, products } from "@/lib/catalog";
import { requireProductionUrl } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = requireProductionUrl();
  const [items, sections] = await Promise.all([
    products({ limit: 10000 }),
    contents(),
  ]);
  return [
    "/",
    "/catalogo",
    "/gold-em-sua-casa",
    "/entregas",
    "/contato",
    "/privacidade",
    ...sections
      .filter((c) =>
        ["historia", "fundadora", "garantia", "cuidados"].includes(c.id),
      )
      .map((c) => "/" + c.id),
    ...items.map((p) => "/produto/" + p.id),
  ].map((path) => ({ url: new URL(path, base).href }));
}
