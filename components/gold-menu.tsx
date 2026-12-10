"use client";
import Link from "next/link";
import { useRef } from "react";
import { storeSections } from "@/lib/store-sections";
import { GoldIcon } from "./gold-icon";

export function GoldMenu() {
  const menu = useRef<HTMLDetailsElement>(null);
  const toggle = useRef<HTMLElementTagNameMap["summary"]>(null);
  return (
    <details
      className="gold-menu"
      ref={menu}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current?.open) {
          menu.current.open = false;
          toggle.current?.focus();
        }
      }}
    >
      <summary ref={toggle} aria-label="Abrir menu">
        <GoldIcon name="menu" />
      </summary>
      <div
        className="gold-menu-panel"
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("a") &&
            menu.current
          )
            menu.current.open = false;
        }}
      >
        <nav aria-label="Categorias do menu">
          <Link href="/">Home</Link>
          {storeSections.map(({ id, name }) => (
            <Link key={id} href={"/catalogo?linha=" + id}>
              {name}
            </Link>
          ))}
        </nav>
      </div>
    </details>
  );
}
