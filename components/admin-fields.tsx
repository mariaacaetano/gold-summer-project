import { type Product, type Category, type Collection, type Content, type Region, type Schedule, photos } from "@/lib/catalog";
import { AdminForm } from "./admin-form";
import { ContentEditor, MoneyField, PhotoUpload, ScheduleTime } from "./admin-inputs";
import { saveProduct, deleteProduct, saveGroup, deleteGroup, saveContent, saveRegion, deleteRegion, saveSchedule, deleteSchedule } from "@/app/admin/manage";

import { productFinishes } from "@/lib/product-finishes";

export function Check({ name, label, on }: { name: string; label: string; on?: boolean }) {
  return <label className="check"><input type="checkbox" name={name} defaultChecked={on} />{label}</label>;
}

export async function ProductForm({ p, groups, collections }: { p?: Product; groups: Category[]; collections: Collection[] }) {
  const gallery = p ? await photos(p.id) : [];
  return <>
    <AdminForm action={saveProduct} resetOnSuccess={!p}>
      <input type="hidden" name="id" value={p?.id || ""} />
      <fieldset className="admin-fieldset"><legend>1. Conheça a peça</legend><p>Comece pelo essencial. Você pode salvar um rascunho e continuar depois.</p>
        <div className="admin-fields-grid"><label>Nome<input name="name" placeholder="Ex.: Brinco Flor do Verão" defaultValue={p?.name} required maxLength={160} /></label><label>Referência ou SKU<input name="sku" placeholder="Ex.: BR-001" defaultValue={p?.sku} required maxLength={60} /><small>Uma referência única para encontrar esta peça.</small></label></div>
        <label>Descrição<textarea name="description" placeholder="Conte os detalhes que fazem essa peça especial…" defaultValue={p?.description} maxLength={20000} rows={4} /></label>
        <div className="admin-fields-grid"><label>Categoria<select name="category_id" required defaultValue={p?.category_id || ""}><option value="">Selecione uma categoria</option>{groups.map(group => <option value={group.id} key={group.id}>{group.name}{!group.active && " (inativa)"}</option>)}</select></label><label>Coleção<select name="collection_id" defaultValue={p?.collection_id || ""}><option value="">Nenhuma coleção</option>{collections.map(group => <option value={group.id} key={group.id}>{group.name}{!group.active && " (inativa)"}</option>)}</select></label></div>
      </fieldset>
      <fieldset className="admin-fieldset"><legend>2. Banho e material</legend><p>Selecione o banho ou material desta peça.</p><div className="admin-finish-options">
        {productFinishes.map(finish => <label key={finish.id}><input type="radio" name="finish" value={finish.id} defaultChecked={p?.finish === finish.id} /><span>{finish.label}</span></label>)}
        <label className="admin-finish-empty"><input type="radio" name="finish" value="" defaultChecked={!p?.finish} /><span>Não se aplica / não informado</span></label>
      </div></fieldset>
      <fieldset className="admin-fieldset"><legend>3. Preços</legend><p>Informe os valores em reais, do jeito que você fala com as clientes.</p><div className="admin-fields-grid"><MoneyField name="cents" label="Preço (R$)" cents={p?.cents || undefined} /><MoneyField name="promo" label="Preço promocional (R$)" cents={p?.promo} /></div><small>Deixe a promoção em branco quando não houver. O valor promocional deve ser menor que o preço original.</small></fieldset>
      <fieldset className="admin-fieldset"><legend>4. Fotografias</legend><p>Mostre a peça de perto. A foto com a menor posição será a principal.</p>
        {gallery.length > 0 && <div className="admin-photos">{gallery.map((photo, index) => <div key={photo.media_id}><img src={"/media/" + photo.media_id} alt={photo.alt || p?.name || "Foto do produto"} /><label>Posição<input type="number" name={"order-" + photo.media_id} defaultValue={index} min={0} max={50} required /></label><label>Descrição da foto<input name={"alt-" + photo.media_id} defaultValue={photo.alt} maxLength={180} /></label><Check name={"delete-" + photo.media_id} label="Remover foto" /></div>)}</div>}
        <PhotoUpload name="photos" label="Adicionar fotografias" multiple />
      </fieldset>
      <fieldset className="admin-fieldset"><legend>5. Como aparece na loja</legend><p>Salve sem marcar “Publicado” para manter a peça como rascunho.</p><div className="admin-switches"><Check name="available" label="Disponível" on={p ? Boolean(p.available) : true} /><Check name="launch" label="Lançamento" on={Boolean(p?.launch)} /><Check name="featured" label="Destaque" on={Boolean(p?.featured)} /><Check name="published" label="Publicado" on={Boolean(p?.published)} /></div></fieldset>
      <details className="admin-extra-fields"><summary>Mais detalhes da peça <span>Material, dimensões, cuidados e garantia</span></summary><div className="admin-fields-grid"><label>Material<input name="material" defaultValue={p?.material} maxLength={250} /></label><label>Dimensões<input name="dimensions" defaultValue={p?.dimensions} maxLength={250} /></label><label>Cuidados<textarea name="care" defaultValue={p?.care} maxLength={20000} /></label><label>Garantia<textarea name="warranty" defaultValue={p?.warranty} maxLength={20000} /></label></div></details>
    </AdminForm>
    {p && <div className="admin-danger-zone"><a className="button outline" href={"/admin/previa/" + p.id}>Pré-visualizar</a><AdminForm action={deleteProduct} label="Excluir produto" confirmText="Excluir permanentemente este produto e suas fotografias?"><input type="hidden" name="id" value={p.id} /></AdminForm></div>}
  </>;
}

export function GroupForm({ group, table }: { group?: Category | Collection; table: "categories" | "collections" }) {
  return <>
    <AdminForm action={saveGroup} resetOnSuccess={!group}>
      <input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={group?.id || ""} />
      <label>Nome<input name="name" defaultValue={group?.name} required maxLength={160} /></label>
      {table === "collections" && <label>Descrição<textarea name="description" aria-label="Descrição" defaultValue={group && "description" in group ? group.description : ""} maxLength={20000} rows={4} placeholder="Conte o que torna essa coleção especial…" /><small>Descreva a inspiração ou as peças que fazem parte desta coleção.</small></label>}
      {table === "categories" && <label>Posição<input type="number" name="position" defaultValue={group && "position" in group ? group.position : 0} min={0} max={10000} required /></label>}
      <Check name="active" label="Ativo" on={group ? Boolean(group.active) : true} />
    </AdminForm>
    {group && <div className="admin-danger-zone"><p>Exclua apenas se não houver peças vinculadas.</p><AdminForm action={deleteGroup} label="Excluir" confirmText="Excluir este registro?"><input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={group.id} /></AdminForm></div>}
  </>;
}

export function ContentForm({ item }: { item?: Content }) {
  return <AdminForm action={saveContent} resetOnSuccess={!item}>
    {item ? <input type="hidden" name="id" value={item.id} /> : <label>Identificador da seção<input name="id" required pattern="[a-z0-9][a-z0-9-]{0,63}" placeholder="Ex.: novidades-do-verao" /><small>Use letras minúsculas e hífens, sem espaços ou acentos.</small></label>}
    <label>Título<input name="title" required defaultValue={item?.title} maxLength={160} /></label>
    {item?.id === "canais" ? <label>URL do Instagram e e-mail em linhas separadas<textarea name="body" defaultValue={item.body} maxLength={20000} /><small>Perfil do Instagram na primeira linha e e-mail na segunda.</small></label> : <ContentEditor text={item?.body || ""} rich={item?.id === "garantia" || item?.id === "cuidados"} />}
    {item?.image_id && <div className="admin-current-image"><img src={"/media/" + item.image_id} alt={item.title} width={160} /><Check name="remove-image" label="Remover fotografia" /></div>}
    <PhotoUpload name="image" label="Fotografia" />
    <fieldset className="admin-fieldset"><legend>Exibição</legend><div className="admin-switches"><Check name="visible" label="Visível" on={Boolean(item?.visible)} /><Check name="on_home" label="Exibir na página inicial" on={Boolean(item?.on_home)} /></div><label>Posição na página inicial<input type="number" name="position" defaultValue={item?.position ?? 0} min={0} max={10000} required /><small>Números menores aparecem primeiro.</small></label></fieldset>
    {item?.id === "garantia" && <Check name="reviewed" label="Confirmo que o texto jurídico foi revisado" on={Boolean(item.visible)} />}
  </AdminForm>;
}

export function RegionForm({ region: r }: { region?: Region }) {
  return <>
    <AdminForm action={saveRegion} resetOnSuccess={!r}>
      <input type="hidden" name="id" value={r?.id || ""} />
      <div className="admin-fields-grid"><label>Cidade<input name="city" defaultValue={r?.city} required maxLength={120} placeholder="Ex.: São Francisco do Sul" /></label><label>Bairro<input name="neighborhood" defaultValue={r?.neighborhood} maxLength={120} placeholder="Ex.: Centro" /></label><MoneyField name="min_fee" label="Taxa mínima (R$)" cents={r?.min_fee ?? 0} required allowZero /><MoneyField name="max_fee" label="Taxa máxima (R$)" cents={r?.max_fee ?? 0} required allowZero /></div>
      <div className="admin-inline-tip">Para uma taxa fixa, repita o valor nos dois campos. Para gratuidade, use 0,00 nos dois.</div>
      <Check name="active" label="Região atendida" on={r ? Boolean(r.active) : true} />
    </AdminForm>
    {r && <div className="admin-danger-zone"><AdminForm action={deleteRegion} label="Excluir região" confirmText="Excluir esta região?"><input type="hidden" name="id" value={r.id} /></AdminForm></div>}
  </>;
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
          {Object.entries({ kind: rule.kind, day: rule.day, time: rule.time }).map(([name, value]) => (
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
