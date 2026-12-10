"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/auth";
import {
  body,
  checked,
  idSchema,
  imageData,
  integer,
  positiveMoney,
  removeUnusedMedia,
  small,
  transaction,
  values,
} from "@/lib/admin-data";
import { dateKey, hourFormat, validDate, validTime } from "@/lib/rules";
import type { FormState } from "@/components/admin-form";
import { productFinishIds } from "@/lib/product-finishes";
import { scheduleBatchSchema } from "@/lib/visit-calendar";
const messages: Record<string, string> = {
  ER_DUP_ENTRY: "Já existe um registro com essa referência ou horário.",
  ER_ROW_IS_REFERENCED_2:
    "O registro está vinculado a produtos ou conteúdo. Remova os vínculos primeiro.",
  ER_NO_REFERENCED_ROW_2: "O registro relacionado já foi removido.",
};
const fieldLabels: Record<string, string> = {
  id: "identificador", sku: "referência", name: "nome", description: "descrição",
  category_id: "categoria", collection_id: "coleção", cents: "preço", promo: "preço promocional",
  city: "cidade", neighborhood: "bairro", min_fee: "taxa mínima", max_fee: "taxa máxima",
  day: "data ou dia da semana", time: "horário", title: "título", body: "texto", position: "posição",
  finish: "banho e material",
  times: "blocos de horário", recurrence: "repetição", until_day: "data final da repetição",
};
class Validation extends Error {}
async function save(
  label: string,
  work: (connection: PoolConnection) => Promise<unknown>,
): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await transaction(async (db) => {
      await work(db);
      await db.execute("INSERT INTO audit (admin_id,action) VALUES (?,?)", [
        admin.id,
        label,
      ]);
    });
    revalidatePath("/", "layout");
    return { message: "Alteração salva.", ok: true };
  } catch (error) {
    if (error instanceof Validation) return { message: error.message };
    if (error instanceof z.ZodError)
      return {
        message:
          "Verifique os campos: " +
          [...new Set(error.issues.map((x) => fieldLabels[String(x.path[0])] || "informações preenchidas"))].join(", ") +
          ".",
      };
    const code =
      typeof error === "object" && error && "code" in error
        ? String(error.code)
        : "";
    if (!messages[code])
      console.error("Falha administrativa", label, code || "UNEXPECTED");
    return { message: messages[code] || "A alteração não pôde ser salva." };
  }
}
const productSchema = z.object({
  id: z.union([idSchema, z.literal("")]),
  sku: z.string().trim().min(1).max(60),
  name: small,
  description: body,
  category_id: idSchema,
  collection_id: z.union([idSchema, z.literal("")]),
  cents: z.union([z.literal(""), positiveMoney]),
  promo: z.union([z.literal(""), positiveMoney]),
  material: z.string().max(250),
  finish: z.union([z.enum(productFinishIds), z.literal("")]),
  dimensions: z.string().max(250),
  care: body,
  warranty: body,
});
export async function saveProduct(_prev: FormState, form: FormData) {
  return save("product-save", async (db) => {
    const p = productSchema.parse(values(form));
    const id = p.id || randomUUID();
    const publish = checked(form, "published");
    const original = p.cents || 0,
      promo = p.promo || null;
    if (promo !== null && promo >= original)
      throw new Validation(
        "O preço promocional deve ser menor que o original.",
      );
    if (publish && (!p.description.trim() || !original))
      throw new Validation(
        "Preencha a descrição e um preço válido antes de publicar.",
      );
    const [current] = await db.execute<RowDataPacket[]>(
      "SELECT id FROM products WHERE id=? FOR UPDATE",
      [id],
    );
    if (p.id && !current.length)
      throw new Validation("Este produto já foi removido.");
    const data = [
      p.sku,
      p.name,
      p.description,
      p.category_id,
      p.collection_id || null,
      original,
      promo,
      checked(form, "available"),
      checked(form, "launch"),
      checked(form, "featured"),
      publish,
      p.material,
      p.finish || null,
      p.dimensions,
      p.care,
      p.warranty,
    ];
    if (p.id)
      await db.execute(
        "UPDATE products SET sku=?,name=?,description=?,category_id=?,collection_id=?,cents=?,promo=?,available=?,launch=?,featured=?,published=?,material=?,finish=?,dimensions=?,care=?,warranty=? WHERE id=?",
        [...data, id],
      );
    else
      await db.execute(
        "INSERT INTO products (sku,name,description,category_id,collection_id,cents,promo,available,launch,featured,published,material,finish,dimensions,care,warranty,id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [...data, id],
      );
    const [existing] = await db.execute<RowDataPacket[]>(
      "SELECT media_id,alt,position FROM photos WHERE product_id=? ORDER BY position",
      [id],
    );
    const deleted: string[] = [];
    const gallery: { id: string; alt: string; order: number }[] = [];
    for (const photo of existing) {
      const mediaId = String(photo.media_id);
      if (form.has("delete-" + mediaId)) {
        deleted.push(mediaId);
        continue;
      }
      const order = integer.max(50).parse(form.get("order-" + mediaId));
      const alt = z
        .string()
        .max(180)
        .parse(form.get("alt-" + mediaId));
      gallery.push({ id: mediaId, alt, order });
    }
    const uploads = form
      .getAll("photos")
      .filter((file) => file instanceof File && file.size > 0);
    if (uploads.length + gallery.length > 8)
      throw new Validation("Use até oito fotografias por produto.");
    for (const upload of uploads) {
      const image = await imageData(upload).catch((e) => {
        throw new Validation(e.message);
      });
      if (!image) continue;
      await db.execute("INSERT INTO media (id,data) VALUES (?,?)", [
        image.id,
        image.data,
      ]);
      gallery.push({ id: image.id, alt: p.name, order: 51 });
    }
    if (publish && !gallery.length)
      throw new Validation("Inclua uma fotografia antes de publicar.");
    if (publish) {
      const [active] = await db.execute<RowDataPacket[]>(
        "SELECT active FROM categories WHERE id=? FOR UPDATE",
        [p.category_id],
      );
      if (!active[0]?.active)
        throw new Validation("Selecione uma categoria ativa para publicar.");
    }
    await db.execute("DELETE FROM photos WHERE product_id=?", [id]);
    for (const [position, photo] of gallery
      .sort((a, b) => a.order - b.order)
      .entries())
      await db.execute("INSERT INTO photos VALUES (?,?,?,?)", [
        id,
        photo.id,
        position,
        photo.alt,
      ]);
    for (const id of deleted) await removeUnusedMedia(db, id);
  });
}
export async function deleteProduct(_prev: FormState, form: FormData) {
  return save("product-delete", async (db) => {
    const id = idSchema.parse(form.get("id"));
    await db.execute("SELECT id FROM products WHERE id=? FOR UPDATE", [id]);
    const [photos] = await db.execute<RowDataPacket[]>(
      "SELECT media_id FROM photos WHERE product_id=?",
      [id],
    );
    await db.execute("DELETE FROM products WHERE id=?", [id]);
    for (const photo of photos)
      await removeUnusedMedia(db, String(photo.media_id));
  });
}
const groupFields = {
  id: z.union([idSchema, z.literal("")]),
  name: small,
};
const groupSchema = z.discriminatedUnion("table", [
  z.object({ ...groupFields, table: z.literal("categories"), position: integer.max(10000) }),
  z.object({ ...groupFields, table: z.literal("collections"), description: body }),
]);
export async function saveGroup(_prev: FormState, form: FormData) {
  return save("taxonomy-save", async (db) => {
    const input = groupSchema.parse(values(form));
    const { id, name, table } = input;
    if (input.table === "collections") {
      if (id)
        await db.execute("UPDATE collections SET name=?,description=?,active=? WHERE id=?", [name, input.description, checked(form, "active"), id]);
      else
        await db.execute("INSERT INTO collections (id,name,description,active) VALUES (?,?,?,?)", [randomUUID(), name, input.description, checked(form, "active")]);
      return;
    }
    if (id)
      await db.execute(
        "UPDATE " + table + " SET name=?,position=?,active=? WHERE id=?",
        [name, input.position, checked(form, "active"), id],
      );
    else
      await db.execute(
        "INSERT INTO " + table + " (id,name,position,active) VALUES (?,?,?,?)",
        [randomUUID(), name, input.position, checked(form, "active")],
      );
  });
}
export async function deleteGroup(_prev: FormState, form: FormData) {
  return save("taxonomy-delete", async (db) => {
    const table = z
      .enum(["categories", "collections"])
      .parse(form.get("table"));
    await db.execute("DELETE FROM " + table + " WHERE id=?", [
      idSchema.parse(form.get("id")),
    ]);
  });
}
export async function saveContent(_prev: FormState, form: FormData) {
  return save("content-save", async (db) => {
    const input = z
      .object({
        id: idSchema,
        title: small,
        body,
        position: integer.max(10000),
      })
      .parse(values(form));
    if (input.id === "canais") {
      const [social, contact, extra] = input.body.trim().split(/\r?\n/);
      let url: URL;
      try {
        url = new URL(social);
      } catch {
        throw new Validation(
          "Informe a URL do Instagram seguida do e-mail em outra linha.",
        );
      }
      if (
        url.protocol !== "https:" ||
        !["www.instagram.com", "instagram.com"].includes(url.hostname) ||
        !/^\/[A-Za-z0-9._]+\/?$/.test(url.pathname) ||
        url.username ||
        url.password ||
        url.port ||
        url.search ||
        url.hash ||
        !z.email().safeParse(contact).success ||
        extra !== undefined
      )
        throw new Validation(
          "Informe uma URL de perfil do Instagram seguida de um e-mail válido.",
        );
      input.body = url.href + "\n" + contact;
    }
    if (
      input.id === "garantia" &&
      checked(form, "visible") &&
      (!form.has("reviewed") ||
        input.body.includes("Texto preliminar para revisão"))
    )
      throw new Validation(
        "Conclua a revisão do texto jurídico e retire a indicação de rascunho antes de publicar.",
      );
    const [old] = await db.execute<RowDataPacket[]>(
      "SELECT image_id FROM content WHERE id=? FOR UPDATE",
      [input.id],
    );
    const image = await imageData(form.get("image")).catch((e) => {
      throw new Validation(e.message);
    });
    if (image)
      await db.execute("INSERT INTO media (id,data) VALUES (?,?)", [
        image.id,
        image.data,
      ]);
    const previous = old[0]?.image_id as string | undefined;
    const media =
      image?.id || (form.has("remove-image") ? null : (previous ?? null));
    await db.execute(
      "INSERT INTO content (id,title,body,image_id,position,on_home,visible) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE title=VALUES(title),body=VALUES(body),image_id=VALUES(image_id),position=VALUES(position),on_home=VALUES(on_home),visible=VALUES(visible)",
      [
        input.id,
        input.title,
        input.body,
        media,
        input.position,
        checked(form, "on_home"),
        checked(form, "visible"),
      ],
    );
    if (previous && previous !== media) await removeUnusedMedia(db, previous);
  });
}
const regionSchema = z.object({
  id: z.union([idSchema, z.literal("")]),
  city: small.max(120),
  neighborhood: z.string().trim().max(120),
  min_fee: integer,
  max_fee: integer,
});
export async function saveRegion(_prev: FormState, form: FormData) {
  return save("region-save", async (db) => {
    const p = regionSchema.parse(values(form));
    if (p.max_fee < p.min_fee)
      throw new Validation("A taxa máxima deve ser maior ou igual à mínima.");
    const data = [
      p.city,
      p.neighborhood,
      p.min_fee,
      p.max_fee,
      checked(form, "active"),
      p.id || randomUUID(),
    ];
    if (p.id)
      await db.execute(
        "UPDATE regions SET city=?,neighborhood=?,min_fee=?,max_fee=?,active=? WHERE id=?",
        data,
      );
    else
      await db.execute(
        "INSERT INTO regions (city,neighborhood,min_fee,max_fee,active,id) VALUES (?,?,?,?,?,?)",
        data,
      );
  });
}
export async function deleteRegion(_prev: FormState, form: FormData) {
  return save("region-delete", (db) =>
    db.execute("DELETE FROM regions WHERE id=?", [
      idSchema.parse(form.get("id")),
    ]),
  );
}
const scheduleInput = z.object({
  kind: z.enum(["recurring", "extra", "blocked"]),
  day: z.string(),
  time: z.string(),
});
function scheduleFields(form: FormData) {
  const { kind, day, time } = scheduleInput.parse(values(form));
  if (
    kind === "recurring"
      ? !/^[0-6]$/.test(day)
      : !validDate.safeParse(day).success
  )
    throw new Validation("Informe um dia da semana ou uma data válida.");
  if (
    !(kind === "blocked" && time === "*") &&
    !validTime.safeParse(time).success
  )
    throw new Validation("Informe o horário no formato HH:MM.");
  return { kind, day, time };
}
export async function saveSchedule(_prev: FormState, form: FormData) {
  return save("schedule-add", (db) => {
    const { kind, day, time } = scheduleFields(form);
    if (kind !== "recurring" && day < dateKey(new Date()))
      throw new Validation("Escolha uma data atual ou futura.");
    return db.execute("INSERT INTO schedule (kind,day,time) VALUES (?,?,?)", [
      kind,
      day,
      time,
    ]);
  });
}
export async function deleteSchedule(_prev: FormState, form: FormData) {
  return save("schedule-delete", (db) => {
    if (form.get("id")) return db.execute("DELETE FROM schedule_events WHERE id=?", [z.uuid().parse(form.get("id"))]);
    const { kind, day, time } = scheduleFields(form);
    return db.execute(
      "DELETE FROM schedule WHERE kind=? AND day=? AND time=?",
      [kind, day, time],
    );
  });
}
export async function saveScheduleBlocks(_prev: FormState, form: FormData) {
  return save("schedule-blocks-add", async (db) => {
    const data = scheduleBatchSchema.parse({...values(form), times: form.getAll("times")});
    const now = new Date(), today = dateKey(now);
    if (data.day < today) throw new Validation("Escolha uma data atual ou futura.");
    if (data.day === today && data.times.some(time => time !== "*" && time <= hourFormat.format(now)))
      throw new Validation("Selecione horários que ainda não passaram hoje.");
    for (const time of data.times) {
      await db.execute("INSERT INTO schedule_events (id,kind,day,time,recurrence,until_day) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE id=id", [randomUUID(), data.kind, data.day, time, data.recurrence, data.until_day]);
    }
  });
}
