import {
  type Product,
  type Category,
  type Content,
  type Region,
  type Schedule,
  photos,
} from "@/lib/catalog";
import { AdminForm } from "./admin-form";
import {
  saveProduct,
  deleteProduct,
  saveGroup,
  deleteGroup,
  saveContent,
  saveRegion,
  deleteRegion,
  saveSchedule,
  deleteSchedule,
} from "@/app/admin/manage";
export function Check({
  name,
  label,
  on,
}: {
  name: string;
  label: string;
  on?: boolean;
}) {
  return (
    <label className="check">
      <input type="checkbox" name={name} defaultChecked={on} />
      {label}
    </label>
  );
}
export async function ProductForm({
  p,
  groups,
  collections,
}: {
  p?: Product;
  groups: Category[];
  collections: Category[];
}) {
  const gallery = p ? await photos(p.id) : [];
  return (
    <>
      <AdminForm action={saveProduct}>
        <input type="hidden" name="id" value={p?.id || ""} />
        <label>
          Referência ou SKU
          <input name="sku" defaultValue={p?.sku} required maxLength={60} />
        </label>
        <label>
          Nome
          <input name="name" defaultValue={p?.name} required maxLength={160} />
        </label>
        <label>
          Descrição
          <textarea
            name="description"
            defaultValue={p?.description}
            maxLength={20000}
          />
        </label>
        <label>
          Categoria
          <select
            name="category_id"
            required
            defaultValue={p?.category_id || ""}
          >
            <option value="">Selecione</option>
            {groups.map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
                {!x.active && " (inativa)"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Coleção
          <select name="collection_id" defaultValue={p?.collection_id || ""}>
            <option value="">Nenhuma</option>
            {collections.map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Preço em centavos
          <input
            name="cents"
            type="number"
            min={1}
            max={999999999}
            defaultValue={p?.cents || undefined}
          />
        </label>
        <label>
          Promoção em centavos
          <input
            name="promo"
            type="number"
            min={1}
            max={999999999}
            defaultValue={p?.promo ?? undefined}
          />
        </label>
        <label>
          Material
          <input name="material" defaultValue={p?.material} maxLength={250} />
        </label>
        <label>
          Dimensões
          <input
            name="dimensions"
            defaultValue={p?.dimensions}
            maxLength={250}
          />
        </label>
        <label>
          Cuidados
          <textarea name="care" defaultValue={p?.care} maxLength={20000} />
        </label>
        <label>
          Garantia legal
          <textarea
            name="warranty"
            defaultValue={p?.warranty}
            maxLength={20000}
          />
        </label>
        <Check
          name="available"
          label="Disponível"
          on={p ? Boolean(p.available) : true}
        />
        <Check name="launch" label="Lançamento" on={Boolean(p?.launch)} />
        <Check name="featured" label="Destaque" on={Boolean(p?.featured)} />
        <Check name="published" label="Publicado" on={Boolean(p?.published)} />
        {gallery.length > 0 && (
          <>
            <p>A imagem com a menor posição será a principal.</p>
            <div className="admin-photos">
              {gallery.map((x, i) => (
                <div key={x.media_id}>
                  <img src={"/media/" + x.media_id} alt={x.alt} />
                  <label>
                    Posição
                    <input
                      type="number"
                      name={"order-" + x.media_id}
                      defaultValue={i}
                      min={0}
                      max={50}
                      required
                    />
                  </label>
                  <label>
                    Texto alternativo
                    <input
                      name={"alt-" + x.media_id}
                      defaultValue={x.alt}
                      maxLength={180}
                    />
                  </label>
                  <Check name={"delete-" + x.media_id} label="Remover foto" />
                </div>
              ))}
            </div>
          </>
        )}
        <label>
          Adicionar fotografias (JPEG, PNG ou WebP)
          <input
            type="file"
            name="photos"
            multiple
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
      </AdminForm>
      {p && (
        <div className="actions">
          <a href={"/admin/previa/" + p.id}>Pré-visualizar</a>
          <AdminForm
            action={deleteProduct}
            label="Excluir produto"
            confirmText="Excluir permanentemente este produto e suas fotografias?"
          >
            <input type="hidden" name="id" value={p.id} />
          </AdminForm>
        </div>
      )}
    </>
  );
}
export function GroupForm({
  group,
  table,
}: {
  group?: Category;
  table: "categories" | "collections";
}) {
  return (
    <>
      <AdminForm action={saveGroup}>
        <input type="hidden" name="table" value={table} />
        <input type="hidden" name="id" value={group?.id || ""} />
        <label>
          Nome
          <input
            name="name"
            defaultValue={group?.name}
            required
            maxLength={160}
          />
        </label>
        <label>
          Posição
          <input
            type="number"
            name="position"
            defaultValue={group?.position ?? 0}
            min={0}
            max={10000}
            required
          />
        </label>
        <Check
          name="active"
          label="Ativo"
          on={group ? Boolean(group.active) : true}
        />
      </AdminForm>
      {group && (
        <AdminForm
          action={deleteGroup}
          label="Excluir"
          confirmText="Excluir este registro?"
        >
          <input type="hidden" name="table" value={table} />
          <input type="hidden" name="id" value={group.id} />
        </AdminForm>
      )}
    </>
  );
}
export function ContentForm({ item }: { item?: Content }) {
  return (
    <AdminForm action={saveContent}>
      <label>
        Identificador
        <input
          name="id"
          defaultValue={item?.id}
          readOnly={Boolean(item)}
          required
          pattern="[a-z0-9][a-z0-9-]{0,63}"
        />
      </label>
      <label>
        Título
        <input
          name="title"
          required
          defaultValue={item?.title}
          maxLength={160}
        />
      </label>
      <label>
        {item?.id === "canais"
          ? "URL do Instagram e e-mail em linhas separadas"
          : "Texto"}
        <textarea name="body" defaultValue={item?.body} maxLength={20000} />
      </label>
      <label>
        Posição na página inicial
        <input
          type="number"
          name="position"
          defaultValue={item?.position ?? 0}
          min={0}
          max={10000}
          required
        />
      </label>
      <Check name="visible" label="Visível" on={Boolean(item?.visible)} />
      <Check
        name="on_home"
        label="Exibir na página inicial"
        on={Boolean(item?.on_home)}
      />
      {item?.id === "garantia" && (
        <Check
          name="reviewed"
          label="Confirmo que o texto jurídico foi revisado"
          on={Boolean(item.visible)}
        />
      )}
      {item?.image_id && (
        <>
          <img width="110" src={"/media/" + item.image_id} alt={item.title} />
          <Check name="remove-image" label="Remover fotografia" />
        </>
      )}
      <label>
        Fotografia
        <input
          type="file"
          name="image"
          accept="image/jpeg,image/png,image/webp"
        />
      </label>
    </AdminForm>
  );
}
export function RegionForm({ region: r }: { region?: Region }) {
  return (
    <>
      <AdminForm action={saveRegion}>
        <input type="hidden" name="id" value={r?.id || ""} />
        <label>
          Cidade
          <input name="city" defaultValue={r?.city} required maxLength={120} />
        </label>
        <label>
          Bairro
          <input
            name="neighborhood"
            defaultValue={r?.neighborhood}
            maxLength={120}
          />
        </label>
        <label>
          Taxa mínima (centavos)
          <input
            type="number"
            name="min_fee"
            defaultValue={r?.min_fee ?? 0}
            min={0}
            required
          />
        </label>
        <label>
          Taxa máxima (centavos)
          <input
            type="number"
            name="max_fee"
            defaultValue={r?.max_fee ?? 0}
            min={0}
            required
          />
        </label>
        <Check
          name="active"
          label="Região atendida"
          on={r ? Boolean(r.active) : true}
        />
      </AdminForm>
      {r && (
        <AdminForm
          action={deleteRegion}
          label="Excluir região"
          confirmText="Excluir esta região?"
        >
          <input type="hidden" name="id" value={r.id} />
        </AdminForm>
      )}
    </>
  );
}
const days = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
const types = {
  recurring: "Recorrente",
  extra: "Especial",
  blocked: "Bloqueio",
};
export function ScheduleForm({ rule }: { rule?: Schedule }) {
  if (rule)
    return (
      <div className="actions">
        <span>
          {types[rule.kind as keyof typeof types]} ·{" "}
          {rule.kind === "recurring"
            ? days[Number(rule.day)]
            : rule.day.split("-").reverse().join("/")}{" "}
          · {rule.time === "*" ? "Dia inteiro" : rule.time}
        </span>
        <AdminForm
          action={deleteSchedule}
          label="Remover horário"
          confirmText="Remover esta regra de agenda?"
        >
          {Object.entries(rule).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
        </AdminForm>
      </div>
    );
  return (
    <div className="grid">
      {Object.entries(types).map(([kind, label]) => (
        <div className="panel" key={kind}>
          <h3>{label}</h3>
          <AdminForm action={saveSchedule} label="Adicionar">
            <input type="hidden" name="kind" value={kind} />
            {kind === "recurring" ? (
              <label>
                Dia da semana
                <select name="day">
                  {days.map((d, i) => (
                    <option value={i} key={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Data
                <input type="date" name="day" required />
              </label>
            )}
            {kind === "blocked" ? (
              <label>
                Horário (HH:MM) ou * para o dia inteiro
                <input name="time" placeholder="*" maxLength={5} required />
              </label>
            ) : (
              <label>
                Horário
                <input type="time" name="time" required />
              </label>
            )}
          </AdminForm>
        </div>
      ))}
    </div>
  );
}
