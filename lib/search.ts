import { storeSections } from "./store-sections";

export type SearchCategory = { id: string; name: string };
export type SearchProduct = {
  id: string;
  name: string;
  sku: string;
  cents: number;
  available: boolean;
  image: string | null;
};

const catalogCategoryIds = new Set([
  ...storeSections.map(({ id }) => id),
  "natura",
  "avon",
]);
const stopWords = new Set(["e", "de", "da", "do", "das", "dos", "com", "para"]);

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((word) => word && !stopWords.has(word))
    .map((word) =>
      word === "aneis"
        ? "anel"
        : word.length > 3 && word.endsWith("s")
          ? word.slice(0, -1)
          : word,
    )
    .join(" ");
}

export function productCategories(categories: SearchCategory[]) {
  return categories.filter(({ id }) => !catalogCategoryIds.has(id));
}

export function catalogSearchMatches(query: string, categories: SearchCategory[]) {
  const words = normalize(query).split(" ").filter(Boolean);
  const matches = (value: string) => {
    const normalized = normalize(value);
    return words.length > 0 && words.every((word) => normalized.includes(word));
  };
  const groups = categories.filter(({ id, name }) => matches(name + " " + id));
  const directSections = storeSections.filter(({ id, name }) =>
    matches(name + " " + id),
  );

  return {
    categories: productCategories(groups),
    sections: storeSections.filter(
      (section) =>
        directSections.includes(section) ||
        groups.some(({ id }) => section.categories.includes(id)),
    ),
    // Catálogos relacionados são sugestões; só uma busca direta amplia a linha.
    categoryIds: [
      ...new Set([
        ...groups.map(({ id }) => id),
        ...directSections.flatMap(({ categories }) => categories),
      ]),
    ],
  };
}
