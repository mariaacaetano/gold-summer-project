export type AdminSortKey =
  | "nome-az" | "nome-za" | "recentes" | "antigos"
  | "atualizados" | "posicao-asc" | "posicao-desc"
  | "ativos" | "inativos" | "preco-asc" | "preco-desc"
  | "referencia-az" | "referencia-za" | "cidade-az" | "cidade-za"
  | "dia-asc" | "dia-desc";
export type AdminSortOption = { value: AdminSortKey; label: string };
export type AdminSortData = {
  name: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  position?: number;
  active?: number;
  price?: number;
  city?: string;
  day?: string;
};
const names: AdminSortOption[] = [
  { value: "nome-az", label: "Nome: A–Z" },
  { value: "nome-za", label: "Nome: Z–A" },
];
const dates: AdminSortOption[] = [
  { value: "recentes", label: "Criação: mais recentes" },
  { value: "antigos", label: "Criação: mais antigos" },
];
const positions: AdminSortOption[] = [
  { value: "posicao-asc", label: "Posição: menor primeiro" },
  { value: "posicao-desc", label: "Posição: maior primeiro" },
];
const status: AdminSortOption[] = [
  { value: "ativos", label: "Ativos primeiro" },
  { value: "inativos", label: "Inativos primeiro" },
];
export const adminSortOptions = {
  categorias: [...names, ...dates, ...positions, ...status],
  colecoes: [...names, ...dates, ...status],
  conteudo: [...names, ...dates, ...positions, { value: "ativos", label: "Visíveis primeiro" }, { value: "inativos", label: "Ocultos primeiro" }],
  regioes: [...names, ...dates, { value: "preco-asc", label: "Taxa: menor primeiro" }, { value: "preco-desc", label: "Taxa: maior primeiro" }, { value: "cidade-az", label: "Cidade: A–Z" }, { value: "cidade-za", label: "Cidade: Z–A" }, ...status],
  agenda: [{ value: "dia-asc", label: "Dia e horário: crescente" }, { value: "dia-desc", label: "Dia e horário: decrescente" }, { value: "nome-az", label: "Tipo: A–Z" }, { value: "nome-za", label: "Tipo: Z–A" }, ...dates],
  produtos: [...names, ...dates, { value: "atualizados", label: "Atualizados recentemente" }, { value: "preco-asc", label: "Preço: menor primeiro" }, { value: "preco-desc", label: "Preço: maior primeiro" }, { value: "referencia-az", label: "Referência: A–Z" }, { value: "referencia-za", label: "Referência: Z–A" }, { value: "ativos", label: "Publicados primeiro" }, { value: "inativos", label: "Rascunhos primeiro" }],
} satisfies Record<string, AdminSortOption[]>;

export function resolveAdminSort(value: string | undefined, options: readonly AdminSortOption[], fallback: AdminSortKey): AdminSortKey {
  return options.some(option => option.value === value) ? value as AdminSortKey : fallback;
}
const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
function compareValue(a: string | number | null | undefined, b: string | number | null | undefined, direction = 1) {
  // Unknown dates stay last in either direction; no historical date is invented.
  if (a == null) return b == null ? 0 : 1;
  if (b == null) return -1;
  return (typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b))) * direction;
}
export function compareAdminItems(a: {id: string; sort: AdminSortData}, b: {id: string; sort: AdminSortData}, order: AdminSortKey) {
  const left = a.sort, right = b.sort;
  let difference = 0;
  switch (order) {
    case "nome-az": difference = compareValue(left.name, right.name); break;
    case "nome-za": difference = compareValue(left.name, right.name, -1); break;
    case "recentes": difference = compareValue(left.createdAt, right.createdAt, -1); break;
    case "antigos": difference = compareValue(left.createdAt, right.createdAt); break;
    case "atualizados": difference = compareValue(left.updatedAt, right.updatedAt, -1); break;
    case "posicao-asc": difference = compareValue(left.position, right.position); break;
    case "posicao-desc": difference = compareValue(left.position, right.position, -1); break;
    case "ativos": difference = compareValue(left.active, right.active, -1); break;
    case "inativos": difference = compareValue(left.active, right.active); break;
    case "preco-asc": difference = compareValue(left.price, right.price); break;
    case "preco-desc": difference = compareValue(left.price, right.price, -1); break;
    case "cidade-az": difference = compareValue(left.city, right.city); break;
    case "cidade-za": difference = compareValue(left.city, right.city, -1); break;
    case "dia-asc": difference = compareValue(left.day, right.day); break;
    case "dia-desc": difference = compareValue(left.day, right.day, -1); break;
  }
  return difference || collator.compare(left.name, right.name) || collator.compare(a.id, b.id);
}

// Only these constant SQL fragments may be used in the administrative query.
const productOrders: Partial<Record<AdminSortKey, string>> = {
  "nome-az": "p.name ASC,p.id",
  "nome-za": "p.name DESC,p.id",
  recentes: "p.created_at DESC,p.name,p.id",
  antigos: "p.created_at ASC,p.name,p.id",
  atualizados: "p.updated_at DESC,p.name,p.id",
  "preco-asc": "(p.cents=0) ASC,COALESCE(p.promo,p.cents) ASC,p.name,p.id",
  "preco-desc": "(p.cents=0) ASC,COALESCE(p.promo,p.cents) DESC,p.name,p.id",
  "referencia-az": "p.sku ASC,p.id",
  "referencia-za": "p.sku DESC,p.id",
  ativos: "p.published DESC,p.name,p.id",
  inativos: "p.published ASC,p.name,p.id",
};
export function adminProductOrder(value?: string) {
  const sort = resolveAdminSort(value, adminSortOptions.produtos, "recentes");
  return productOrders[sort]!;
}
