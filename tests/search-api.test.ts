import { beforeEach, describe, expect, it, vi } from "vitest";

const catalog = vi.hoisted(() => ({
  categories: vi.fn(async () => [{ id: "brincos", name: "Brincos" }]),
  products: vi.fn(async () => [{
    id: "brinco-teste", name: "Brinco de teste", sku: "TEST-01",
    cents: 6900, promo: 5900, available: 0, image: null,
    description: "Descrição completa fora do resumo", published: 1,
  }]),
}));
vi.mock("../lib/catalog", () => ({
  ...catalog,
  productPrice: (product: { cents: number; promo: number | null }) => product.promo ?? product.cents,
}));
import { GET } from "../app/api/busca/route";

describe("API da busca", () => {
  beforeEach(() => vi.clearAllMocks());
  it("devolve um resumo com preço promocional e disponibilidade do catálogo", async () => {
    const response = await GET(new Request("http://localhost/api/busca?q=brinco"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ products: [{
      id: "brinco-teste", name: "Brinco de teste", sku: "TEST-01",
      cents: 5900, available: false, image: null,
    }] });
    expect(catalog.products).toHaveBeenCalledWith({ search: "brinco", searchCategoryIds: ["brincos"], limit: 6 });
  });
  it.each(["", "?q=a", "?q=%20%20", "?q=brinco&q=anel", "?q=" + "a".repeat(121)])("rejeita uma busca inválida sem consultar o banco: %s", async (query) => {
    const response = await GET(new Request("http://localhost/api/busca" + query));
    expect(response.status).toBe(400);
    expect(catalog.products).not.toHaveBeenCalled();
    expect(catalog.categories).not.toHaveBeenCalled();
  });
  it("devolve erro recuperável quando o catálogo está indisponível", async () => {
    catalog.products.mockRejectedValueOnce(new Error("Banco indisponível"));
    const response = await GET(new Request("http://localhost/api/busca?q=brinco"));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "Não foi possível buscar os produtos agora." });
  });
});
