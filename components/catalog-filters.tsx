"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { GoldIcon } from "./gold-icon";

export function CatalogFilters({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mobile, setMobile] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const openFilters = useCallback(() => {
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      setIsOpen(true);
    }
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 800px)");
    const update = () => {
      setMobile(media.matches);
      setIsOpen(false);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!mobile) return;
    const openFromLink = () => {
      if (window.location.hash === "#filtros") openFilters();
    };
    openFromLink();
    window.addEventListener("hashchange", openFromLink);
    return () => window.removeEventListener("hashchange", openFromLink);
  }, [mobile, openFilters]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  const content = (
    <div className="catalog-filter-panel">
      <div className="catalog-filter-heading">
        <h2 id="catalog-filter-title">
          <GoldIcon name="filter" /> Filtros
        </h2>
        {mobile && (
          <button
            type="button"
            className="catalog-filter-close"
            aria-label="Fechar filtros"
            onClick={() => dialog.current?.close()}
          >
            <GoldIcon name="close" />
          </button>
        )}
      </div>
      {children}
    </div>
  );

  return (
    <aside
      id="filtros"
      className="catalog-filter-sidebar"
      aria-label="Filtros do catálogo"
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) {
          event.currentTarget.querySelector("form")?.reset();
          dialog.current?.close();
        }
      }}
    >
      <button
        type="button"
        className="catalog-filter-trigger outline"
        aria-label="Abrir filtros"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={mobile ? "filtros-modal" : undefined}
        onClick={openFilters}
      >
        <GoldIcon name="filter" />
        <span>Filtros</span>
      </button>
      {mobile ? (
        <dialog
          ref={dialog}
          id="filtros-modal"
          className="catalog-filter-modal"
          aria-labelledby="catalog-filter-title"
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const controls = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                'button, input:not([type="hidden"]), select, textarea, a[href]',
              ),
            ).filter((control) => !control.matches(":disabled"));
            const first = controls[0];
            const last = controls.at(-1);
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first?.focus();
            }
          }}
          onClose={() => {
            setIsOpen(false);
            if (window.location.hash === "#filtros") {
              window.history.replaceState(
                window.history.state,
                "",
                window.location.pathname + window.location.search,
              );
            }
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current?.close();
          }}
        >
          {content}
        </dialog>
      ) : content}
    </aside>
  );
}
