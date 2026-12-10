import { selection, type Selection } from "./rules";

export const selectionChanged = "gold-selection-change";
export const openBag = "gold-bag-open";

export function readSelection(key: string): Selection {
  try {
    const result = selection.safeParse(JSON.parse(localStorage.getItem(key) || "{}"));
    return result.success ? result.data : {};
  } catch { return {}; }
}

export function persistSelection(key: string, items: Selection) {
  if (!selection.safeParse(items).success) return false;
  try { localStorage.setItem(key, JSON.stringify(items)); }
  catch { return false; }
  window.dispatchEvent(new CustomEvent(selectionChanged, { detail: { key } }));
  return true;
}
