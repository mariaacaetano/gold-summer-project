"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { adminSortOptions, compareAdminItems, resolveAdminSort, type AdminSortData, type AdminSortKey, type AdminSortOption } from "@/lib/admin-sort";
import { InstitutionalContent } from "./institutional-content";

export function MoneyField({ name, label, cents, required = false, allowZero = false }: {
  name: string; label: string; cents?: number | null; required?: boolean; allowZero?: boolean;
}) {
  const [value, setValue] = useState(cents === undefined || cents === null ? "" : (cents / 100).toFixed(2).replace(".", ","));
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setValue(cents === undefined || cents === null ? "" : (cents / 100).toFixed(2).replace(".", ","));
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [cents]);
  const valid = /^\d+(?:[,.]\d{1,2})?$/.test(value.trim());
  const amount = valid ? Math.round(Number(value.trim().replace(",", ".")) * 100) : "";
  const validAmount = typeof amount === "number" && amount <= 999999999 && (allowZero ? amount >= 0 : amount > 0);
  const hint = useId();
  return (
    <label>
      {label}
      <span className="admin-money-input"><span aria-hidden="true">R$</span><input
        ref={input} aria-label={label} aria-describedby={hint} inputMode="decimal" value={value} placeholder="0,00" required={required}
        onChange={(event) => {
          const next = event.target.value;
          event.target.setCustomValidity(next && !/^\d+(?:[,.]\d{1,2})?$/.test(next.trim()) ? "Informe um valor em reais, como 89,90." : "");
          setValue(next);
        }}
        onBlur={() => { if (validAmount) setValue((Number(amount) / 100).toFixed(2).replace(".", ",")); }}
      /></span>
      <input type="hidden" name={name} value={validAmount ? amount : value ? "invalido" : ""} />
      <small id={hint}>{value && !validAmount ? "Confira o valor informado." : "Digite em reais. Ex.: 89,90"}</small>
    </label>
  );
}

export function PhotoUpload({ name, label, multiple = false }: { name: string; label: string; multiple?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ url: string; name: string }[]>([]);
  useEffect(() => {
    const next = files.filter(file => /^image\/(jpeg|png|webp)$/.test(file.type)).map(file => ({ url: URL.createObjectURL(file), name: file.name }));
    setPreviews(next);
    return () => next.forEach(preview => URL.revokeObjectURL(preview.url));
  }, [files]);
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setFiles([]);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);
  return (
    <div className="admin-upload">
      <label>{label}<input ref={input} type="file" name={name} multiple={multiple} accept="image/jpeg,image/png,image/webp"
        onChange={event => setFiles(Array.from(event.target.files || []))} />
        <small>{multiple ? "Até 8 fotos por produto." : "Escolha uma foto para esta página."} JPEG, PNG ou WebP.</small>
      </label>
      {files.length > 0 && <p className="admin-upload-count" role="status">{files.length} {files.length === 1 ? "arquivo selecionado" : "arquivos selecionados"}</p>}
      {previews.length > 0 && <div className="admin-upload-previews">{previews.map(preview => <img key={preview.url} src={preview.url} alt={"Prévia de " + preview.name} />)}</div>}
    </div>
  );
}

export function ContentEditor({ text, rich = false }: { text: string; rich?: boolean }) {
  const [value, setValue] = useState(text);
  const [preview, setPreview] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const hint = useId();
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setValue(text);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [text]);
  return (
    <div className="admin-text-editor">
      <div className="admin-editor-heading"><span>Conteúdo da página</span><button type="button" className="admin-quiet-button" aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? "Ocultar prévia" : "Ver prévia do texto"}</button></div>
      <label>Texto<textarea ref={input} name="body" aria-describedby={hint} value={value} onChange={event => setValue(event.target.value)} maxLength={20000} rows={12} /></label>
      <small id={hint}>Escreva em Markdown (MD). Separe os parágrafos com uma linha em branco.{rich && " Use ### para subtítulos, - para listas e [texto](https://...) para links."}</small>
      {preview && <div className="admin-content-preview"><p className="admin-overline">Prévia do texto</p>{rich ? <InstitutionalContent text={value || "O seu texto aparece aqui enquanto você escreve."} /> : <div className="institutional-content">{(value || "O seu texto aparece aqui enquanto você escreve.").split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{/^\*\*.+\*\*$/s.test(paragraph) ? <strong>{paragraph.slice(2, -2)}</strong> : paragraph}</p>)}</div>}</div>}
    </div>
  );
}

export function AdminProductSort({ value }: { value: string }) {
  return <label>Ordenar por<select aria-label="Ordenar por" key={value} name="ordem" defaultValue={value} onChange={event => event.currentTarget.form?.requestSubmit()}>{adminSortOptions.produtos.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

export function AdminCollection({ items, label, placeholder, sortOptions, defaultSort, initialSort, sortParam = "ordem" }: {
  items: { id: string; text: string; sort: AdminSortData; children: ReactNode }[];
  label: string; placeholder: string; sortOptions: readonly AdminSortOption[];
  defaultSort: AdminSortKey; initialSort?: string; sortParam?: string;
}) {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState(() => resolveAdminSort(initialSort, sortOptions, defaultSort));
  useEffect(() => setOrder(resolveAdminSort(initialSort, sortOptions, defaultSort)), [initialSort, sortOptions, defaultSort]);
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const matches = (text: string) => normalize(text).includes(normalize(query.trim()));
  const count = items.filter(item => matches(item.text)).length;
  const sorted = [...items].sort((a,b) => compareAdminItems(a,b,order));
  const unknownDates = (order === "recentes" || order === "antigos") && items.some(item => !item.sort.createdAt);
  return (
    <div className="admin-collection">
      <div className="admin-collection-search">
        <label>{label}<input type="search" placeholder={placeholder} value={query} onChange={event => setQuery(event.target.value)} /></label>
        <label className="admin-order-control">Ordenar por<select aria-label="Ordenar por" value={order} onChange={event => {
          const next = resolveAdminSort(event.target.value, sortOptions, defaultSort);
          setOrder(next);
          const url = new URL(window.location.href);
          url.searchParams.set(sortParam, next);
          window.history.replaceState(null, "", url.toString());
        }}>{sortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <span role="status">{count} {count === 1 ? "registro" : "registros"}</span>
      </div>
      {unknownDates && <p className="admin-sort-note">Registros sem data de criação cadastrada aparecem por último.</p>}
      <div className="admin-list">{sorted.map(item => <div key={item.id} hidden={!matches(item.text)}>{item.children}</div>)}</div>
      {count === 0 && <div className="admin-empty"><h3>Nenhum resultado por aqui</h3><p>Tente outro termo para encontrar o que procura.</p><button className="admin-quiet-button" onClick={() => setQuery("")}>Limpar busca</button></div>}
    </div>
  );
}

export function ScheduleTime() {
  const [allDay, setAllDay] = useState(true);
  return (
    <div className="admin-schedule-time">
      <label className="check"><input type="checkbox" checked={allDay} onChange={event => setAllDay(event.target.checked)} />Bloquear o dia inteiro</label>
      {allDay ? <input type="hidden" name="time" value="*" /> : <label>Horário do bloqueio<input type="time" name="time" required /></label>}
    </div>
  );
}
