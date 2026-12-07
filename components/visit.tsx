"use client";
import { useState } from "react";
import type { Region } from "@/lib/catalog";
import { encodeSelection, selection, price } from "@/lib/rules";
import { Share } from "./selection";
export default function Visit({
  regions,
  slots,
  instagram,
}: {
  regions: Region[];
  slots: { day: string; time: string }[];
  instagram: string;
}) {
  const [region, setRegion] = useState("");
  const [time, setTime] = useState("");
  const [link, setLink] = useState("");
  const selected = regions.find((r) => r.id === region);
  return (
    <>
      <form
        className="filters"
        onChange={() => setLink("")}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const [day, hour] = time.split("/");
          if (!selected || !slots.some((s) => s.day === day && s.time === hour))
            return;
          const query = new URLSearchParams({
            r: selected.id,
            d: day,
            t: hour,
          });
          if (form.has("items"))
            try {
              const items = selection.safeParse(
                JSON.parse(localStorage.getItem("gold-sacola") || "{}"),
              );
              if (items.success && Object.keys(items.data).length)
                query.set("s", encodeSelection(items.data));
            } catch {}
          setLink("/solicitacao?" + query);
        }}
      >
        <label>
          Região
          <select
            required
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          >
            <option value="">Selecione</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.neighborhood ? r.neighborhood + " · " : ""}
                {r.city}
              </option>
            ))}
          </select>
        </label>
        <label>
          Data e horário
          <select
            required
            disabled={!slots.length || !selected}
            value={time}
            onChange={(e) => setTime(e.target.value)}
          >
            <option value="">Selecione</option>
            {slots.map((s) => (
              <option key={s.day + s.time} value={s.day + "/" + s.time}>
                {s.day.split("-").reverse().join("/")} às {s.time}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" name="items" /> Incluir itens da sacola
        </label>
        <button disabled={!selected || !time}>Preparar solicitação</button>
      </form>
      {selected && (
        <p>
          Taxa de visita:{" "}
          {selected.max_fee === 0
            ? "gratuita"
            : selected.min_fee === selected.max_fee
              ? price(selected.max_fee)
              : price(selected.min_fee) +
                " a " +
                price(selected.max_fee) +
                " · valor final confirmado no atendimento"}
          .
        </p>
      )}
      {!slots.length && (
        <p>Por enquanto, consulte novos horários pelo Instagram.</p>
      )}
      {link && <Share instagram={instagram} path={link} />}
    </>
  );
}
