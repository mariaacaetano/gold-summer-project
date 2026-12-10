import { categories, products, productPrice } from "@/lib/catalog";
import { catalogSearchMatches, type SearchProduct } from "@/lib/search";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const values = new URL(request.url).searchParams.getAll("q");
  const query = values[0]?.trim() ?? "";
  const headers = { "Cache-Control": "no-store" };
  if (values.length !== 1 || values[0].length > 120 || query.length < 2) {
    return Response.json(
      { error: "Digite de 2 a 120 caracteres." },
      { status: 400, headers },
    );
  }
  try {
    const groups = await categories();
    const { categoryIds } = catalogSearchMatches(query, groups);
    const items = await products({
      search: query,
      searchCategoryIds: categoryIds,
      limit: 6,
    });
    const results: SearchProduct[] = items.map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      cents: productPrice(product),
      available: Boolean(product.available),
      image: product.image,
    }));
    return Response.json({ products: results }, { headers });
  } catch {
    return Response.json(
      { error: "Não foi possível buscar os produtos agora." },
      { status: 503, headers },
    );
  }
}
