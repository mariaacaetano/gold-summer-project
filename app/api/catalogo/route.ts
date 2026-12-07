import { products } from "@/lib/catalog";
import { itemId } from "@/lib/rules";
export async function GET(request: Request) {
  const value = new URL(request.url).searchParams.get("ids") || "";
  if (value.length > 1700) return new Response(null, { status: 400 });
  const ids = value.split(",");
  if (ids.length > 25 || ids.some((id) => !itemId.safeParse(id).success))
    return new Response(null, { status: 400 });
  return Response.json(await products({ ids }), {
    headers: { "Cache-Control": "no-store" },
  });
}
