import { rows } from "@/lib/db";
import { itemId } from "@/lib/rules";
import { currentAdmin } from "@/lib/auth";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!itemId.safeParse(id).success || !process.env.DATABASE_URL)
    return new Response(null, { status: 404 });
  const [media] = await rows<{ data: Buffer }>(
    "SELECT data FROM media m WHERE id=? AND (EXISTS (SELECT 1 FROM photos ph JOIN products p ON p.id=ph.product_id JOIN categories c ON c.id=p.category_id WHERE ph.media_id=m.id AND p.published=1 AND c.active=1) OR EXISTS (SELECT 1 FROM content ct WHERE ct.image_id=m.id AND ct.visible=1))",
    [id],
  );
  const selected =
    media ||
    ((await currentAdmin()) &&
      (
        await rows<{ data: Buffer }>("SELECT data FROM media WHERE id=?", [id])
      )[0]);
  return selected
    ? new Response(new Uint8Array(selected.data), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      })
    : new Response(null, { status: 404 });
}
