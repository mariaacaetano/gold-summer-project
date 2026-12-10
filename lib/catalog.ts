import { hasDb, rows } from "./db";
import { menuPhotography } from "./editorial";
import { storeSections } from "./store-sections";
import { adminProductOrder } from "./admin-sort";
import type { ProductFinish } from "./product-finishes";
import type { ScheduleRule } from "./rules";
export type Category = {
  created_at: string | null;
  id: string;
  name: string;
  position: number;
  active: number;
};
export type Collection = {
  created_at: string | null;
  id: string;
  name: string;
  description: string;
  active: number;
};
export type Product = {
  created_at: string | null;
  updated_at: string;
  id: string;
  sku: string;
  name: string;
  description: string;
  category_id: string;
  collection_id: string | null;
  cents: number;
  promo: number | null;
  available: number;
  launch: number;
  featured: number;
  published: number;
  material: string;
  finish: ProductFinish | null;
  dimensions: string;
  care: string;
  warranty: string;
  image: string | null;
  imageAlt: string | null;
};
export type Content = {
  created_at: string | null;
  id: string;
  title: string;
  body: string;
  image_id: string | null;
  visible: number;
  position: number;
  on_home: number;
};
export type Region = {
  created_at: string | null;
  id: string;
  city: string;
  neighborhood: string;
  min_fee: number;
  max_fee: number;
  active: number;
};
export type Schedule = ScheduleRule & { created_at: string | null };
export function categories(table?: "categories", all?: boolean): Promise<Category[]>;
export function categories(table: "collections", all?: boolean): Promise<Collection[]>;
export function categories(table: "categories" | "collections", all?: boolean): Promise<(Category | Collection)[]>;
export async function categories(
  table: "categories" | "collections" = "categories",
  all = false,
): Promise<(Category | Collection)[]> {
  return hasDb()
    ? rows(
        "SELECT * FROM " +
          table +
          (all ? "" : " WHERE active=1") +
          (table === "collections" ? " ORDER BY name,id" : " ORDER BY position,name"),
      )
    : table === "categories"
      ? [
          ...menuPhotography,
          { id: "colares", name: "Colares" },
          { id: "correntes", name: "Correntes" },
          { id: "outros", name: "Outros" },
          ...storeSections.filter(({ id }) => id !== "natura-avon"),
          { id: "natura", name: "Natura" },
          { id: "avon", name: "Avon" },
        ].map(({ id, name }, position) => ({ id, name, active: 1, created_at: null, position }))
      : [];
}
export async function products({
  id,
  all = false,
  search,
  searchCategoryIds,
  category,
  categoryIds,
  collection,
  availability,
  publication,
  sort,
  launch,
  featured,
  min,
  max,
  limit = 60,
  offset = 0,
  ids,
}: {
  id?: string;
  all?: boolean;
  search?: string;
  searchCategoryIds?: string[];
  category?: string;
  categoryIds?: string[];
  collection?: string;
  availability?: string;
  publication?: string;
  sort?: string;
  launch?: boolean;
  featured?: boolean;
  min?: number;
  max?: number;
  limit?: number;
  offset?: number;
  ids?: string[];
} = {}) {
  if (!hasDb() || ids?.length === 0 || categoryIds?.length === 0) return [];
  const clauses = all ? ["1=1"] : ["p.published=1", "c.active=1"];
  const values: (string | number)[] = [];
  const add = (sql: string, ...args: (string | number)[]) => {
    clauses.push(sql);
    values.push(...args);
  };
  if (id) add("p.id=?", id);
  if (ids) add("p.id IN (" + ids.map(() => "?").join(",") + ")", ...ids);
  if (search) {
    const categoryMatch = searchCategoryIds?.length
      ? " OR p.category_id IN (" + searchCategoryIds.map(() => "?").join(",") + ")"
      : "";
    add(
      "(LOCATE(?, p.name)>0 OR LOCATE(?, p.sku)>0" + categoryMatch + ")",
      search,
      search,
      ...(searchCategoryIds ?? []),
    );
  }

  if (category) add("p.category_id=?", category);
  if (categoryIds)
    add(
      "p.category_id IN (" + categoryIds.map(() => "?").join(",") + ")",
      ...categoryIds,
    );
  if (collection) add("p.collection_id=? AND co.active=1", collection);
  if (availability === "sim" || availability === "nao")
    add("p.available=?", Number(availability === "sim"));
  if (all && (publication === "publicado" || publication === "rascunho"))
    add("p.published=?", Number(publication === "publicado"));
  if (launch) add("p.launch=1");
  if (featured) add("p.featured=1");
  if (min !== undefined) add("COALESCE(p.promo,p.cents)>=?", min);
  if (max !== undefined) add("COALESCE(p.promo,p.cents)<=?", max);
  return rows<Product>(
    "SELECT p.*, ph.media_id AS image, ph.alt AS imageAlt FROM products p JOIN categories c ON c.id=p.category_id LEFT JOIN collections co ON co.id=p.collection_id LEFT JOIN photos ph ON ph.product_id=p.id AND ph.position=0 WHERE " +
      clauses.join(" AND ") +
      " ORDER BY " + (all ? adminProductOrder(sort) : "p.created_at DESC,p.id") + " LIMIT ? OFFSET ?",
    [...values, limit, offset],
  );
}
export const photos = (id: string) =>
  rows<{ media_id: string; alt: string }>(
    "SELECT media_id,alt FROM photos WHERE product_id=? ORDER BY position",
    [id],
  );
export const contents = async (all = false): Promise<Content[]> =>
  hasDb()
    ? rows(
        "SELECT * FROM content " +
          (all ? "" : "WHERE visible=1 ") +
          "ORDER BY position,id",
      )
    : [];
export const regions = async (all = false): Promise<Region[]> =>
  hasDb()
    ? rows(
        "SELECT * FROM regions " +
          (all ? "" : "WHERE active=1 ") +
          "ORDER BY city,neighborhood",
      )
    : [];
export const schedule = async (): Promise<Schedule[]> => {
  if (!hasDb()) return [];
  const [legacy, events] = await Promise.all([
    rows<Schedule>("SELECT kind,day,time,created_at FROM schedule ORDER BY day,time,kind"),
    rows<Schedule>("SELECT id,kind,day,time,recurrence,until_day,created_at FROM schedule_events ORDER BY day,time,kind"),
  ]);
  return [...legacy, ...events];
};
export const productPrice = (product: Product) =>
  product.promo ?? product.cents;
