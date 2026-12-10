"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { openBag, readSelection, selectionChanged } from "@/lib/browser-selection";
import { BagSelection } from "./selection";
import { GoldIcon } from "./gold-icon";

export function BagDrawer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [count, setCount] = useState(0);
  const pathname = usePathname();
  const show = useCallback(() => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setIsOpen(true);
    closeButton.current?.focus({preventScroll:true});
  }, []);
  useEffect(() => {
    const refresh = () => setCount(Object.values(readSelection("gold-sacola")).reduce((sum,quantity)=>sum+quantity,0));
    const close = () => dialog.current?.close();
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(selectionChanged, refresh);
    window.addEventListener(openBag, show);
    window.addEventListener("popstate", close);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(selectionChanged, refresh);
      window.removeEventListener(openBag, show);
      window.removeEventListener("popstate", close);
    };
  }, [show]);
  useEffect(() => { dialog.current?.close(); }, [pathname]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (pathname !== "/catalogo" || url.searchParams.get("sacola") !== "1") return;
    show();
    url.searchParams.delete("sacola");
    window.history.replaceState(null, "", url.toString());
  }, [pathname, show]);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [isOpen]);
  return <>
    <button ref={trigger} type="button" className="bag-trigger" aria-label="Sacola" aria-haspopup="dialog" aria-expanded={isOpen} aria-controls="gold-bag-drawer" onClick={show}>
      <GoldIcon name="bag"/>{count>0&&<span className="bag-count" aria-hidden="true">{count>99?"99+":count}</span>}
    </button>
    <dialog ref={dialog} className="bag-drawer" id="gold-bag-drawer" aria-labelledby="gold-bag-title" aria-describedby="gold-bag-description" onClose={()=>{if(dialog.current?.open)return;setIsOpen(false);trigger.current?.focus({preventScroll:true});}}
      onClick={event=>{
        if(event.target instanceof Element && event.target.closest("a"))dialog.current?.close();
        if(event.target===event.currentTarget){const rect=event.currentTarget.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.current?.close();}
      }}
      onKeyDown={event=>{
        if(event.key!=="Tab")return;
        const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button, input, select, a[href], summary, [tabindex="0"]')).filter(element=>!element.matches(":disabled")&&element.getClientRects().length>0);
        const first=controls[0],last=controls.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      }}>
      <div className="bag-heading"><div><h2 id="gold-bag-title">Sua sacola</h2><p>{count} {count===1?"peça selecionada":"peças selecionadas"}</p></div><button ref={closeButton} type="button" aria-label="Fechar sacola" onClick={()=>dialog.current?.close()}><GoldIcon name="close"/></button></div>
      <p id="gold-bag-description" className="sr-only">Confira suas peças, ajuste as quantidades e prepare seu pedido para o atendimento.</p>
      {isOpen&&<BagSelection/>}
      <button type="button" className="bag-continue" onClick={()=>dialog.current?.close()}>Continuar escolhendo</button>
    </dialog>
  </>;
}

export function OpenBagOnLoad() {
  useEffect(() => {
    window.dispatchEvent(new Event(openBag));
    const url = new URL(window.location.href);
    url.searchParams.delete("sacola");
    window.history.replaceState(null, "", url.toString());
  }, []);
  return null;
}
