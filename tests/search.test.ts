import { describe, expect, it } from "vitest";
import { catalogSearchMatches, productCategories } from "../lib/search";

const categories = [
  { id: "brincos", name: "Brincos" },
  { id: "gargantilhas", name: "Gargantilhas" },
  { id: "aneis", name: "Anéis" },
  { id: "semijoias", name: "Semijoias" },
  { id: "acessorios", name: "Acessórios" },
  { id: "masculino", name: "Masculino" },
  { id: "natura", name: "Natura" },
  { id: "avon", name: "Avon" },
];

describe("Destinos da busca", () => {
  it.each(["brinco", "Brincos", "BRINCO"])("encontra o tipo de produto com %s sem ampliar para toda a linha", (query) => {
    const matches = catalogSearchMatches(query, categories);
    expect(matches.categories.map(({ id }) => id)).toEqual(["brincos"]);
    expect(matches.sections.map(({ id }) => id)).toEqual(["semijoias"]);
    expect(matches.categoryIds).toEqual(["brincos"]);
  });
  it.each(["anel", "anéis", "aneis"])("encontra Anéis com %s", (query) => {
    expect(catalogSearchMatches(query, categories).categoryIds).toEqual(["aneis"]);
  });
  it("permite buscar uma seção sem acento e inclui os tipos dessa seção", () => {
    const matches = catalogSearchMatches("ACESSORIOS", categories);
    expect(matches.sections.map(({ id }) => id)).toEqual(["acessorios"]);
    expect(matches.categoryIds).toEqual(["acessorios", "oculos", "relogios", "outros"]);
    expect(matches.categories).toEqual([]);
  });
  it.each(["Natura & Avon", "natura e avon", "avon"])("leva %s ao catálogo conjunto", (query) => {
    const matches = catalogSearchMatches(query, categories);
    expect(matches.sections.map(({ id }) => id)).toEqual(["natura-avon"]);
    expect(matches.categoryIds).toEqual(expect.arrayContaining(["natura", "avon"]));
    expect(matches.categories).toEqual([]);
  });
  it.each(["", "  ", "de", "produto inexistente xyz"])("não sugere resultados incorretos para %s", (query) => {
    expect(catalogSearchMatches(query, categories)).toEqual({ categories: [], sections: [], categoryIds: [] });
  });
  it("separa tipos de produto das seções e marcas", () => {
    expect(productCategories(categories).map(({ id }) => id)).toEqual(["brincos", "gargantilhas", "aneis"]);
  });
});
