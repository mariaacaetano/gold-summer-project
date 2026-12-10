export const productFinishes = [
  { id: "ouro-18k", label: "Banho em Ouro 18k" },
  { id: "prata-925", label: "Banho em Prata 925" },
  { id: "rodio", label: "Banho em Ródio" },
  { id: "aco-inoxidavel", label: "Aço Inoxidável" },
] as const;

export type ProductFinish = (typeof productFinishes)[number]["id"];
export const productFinishIds = productFinishes.map(finish => finish.id) as [ProductFinish, ...ProductFinish[]];
export const productFinishLabel = (value: string | null | undefined) =>
  productFinishes.find(finish => finish.id === value)?.label || "";
