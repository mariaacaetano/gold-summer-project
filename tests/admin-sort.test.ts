import { describe, expect, it } from "vitest";
import { adminProductOrder, adminSortOptions, compareAdminItems, resolveAdminSort, type AdminSortData, type AdminSortKey } from "../lib/admin-sort";
const item = (id: string, sort: AdminSortData) => ({id,sort});
function ordered(items: ReturnType<typeof item>[], order: AdminSortKey) { return [...items].sort((a,b)=>compareAdminItems(a,b,order)).map(row=>row.id); }
describe("Ordenação das listas administrativas", () => {
  it("ordena nomes em português e trata números naturalmente", () => {
    const items = [item("brincos",{name:"Brincos"}),item("dez",{name:"Anel 10"}),item("dois",{name:"Anel 2"}),item("aneis",{name:"Anéis"})];
    expect(ordered(items,"nome-az")).toEqual(["aneis","dois","dez","brincos"]);
    expect(ordered(items,"nome-za")).toEqual(["brincos","dez","dois","aneis"]);
  });
  it.each(["recentes","antigos"] as const)("mantém datas desconhecidas no fim em %s",order=>{
    const items = [item("sem-data",{name:"A",createdAt:null}),item("novo",{name:"B",createdAt:"2026-12-07 11:00:00"}),item("antigo",{name:"C",createdAt:"2026-12-01 11:00:00"})];
    expect(ordered(items,order)).toEqual(order==="recentes"?["novo","antigo","sem-data"]:["antigo","novo","sem-data"]);
  });
  it("ordena taxas como valores numéricos e posições sem alterar o array original",()=>{
    const items=[item("b",{name:"B",price:1500,position:2}),item("a",{name:"A",price:500,position:10})];
    expect(ordered(items,"preco-asc")).toEqual(["a","b"]);
    expect(ordered(items,"posicao-asc")).toEqual(["b","a"]);
    expect(items.map(row=>row.id)).toEqual(["b","a"]);
  });
  it("usa nome e identificador como desempates estáveis",()=>{
    const items=[item("c",{name:"B",createdAt:null}),item("b",{name:"A",createdAt:null}),item("a",{name:"A",createdAt:null})];
    expect(ordered(items,"recentes")).toEqual(["a","b","c"]);
  });
  it("não oferece posição para coleções",()=>{
    expect(adminSortOptions.colecoes.some(option=>option.value.startsWith("posicao"))).toBe(false);
    expect(resolveAdminSort("posicao-asc",adminSortOptions.colecoes,"nome-az")).toBe("nome-az");
  });
  it.each(["p.name; DROP TABLE products", "__proto__", "constructor", "posicao-asc", undefined])("ignora parâmetro SQL não permitido: %s",value=>{
    expect(adminProductOrder(value)).toBe("p.created_at DESC,p.name,p.id");
  });
  it("ordena pelo preço efetivo e coloca preços pendentes no fim",()=>{
    expect(adminProductOrder("preco-asc")).toBe("(p.cents=0) ASC,COALESCE(p.promo,p.cents) ASC,p.name,p.id");
  });
});
