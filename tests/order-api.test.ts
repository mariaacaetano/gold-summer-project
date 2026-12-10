import {beforeEach,describe,expect,it,vi} from "vitest";
const mocks=vi.hoisted(()=>({products:vi.fn(),regions:vi.fn()}));
vi.mock("@/lib/catalog",()=>mocks);
import {GET} from "../app/api/pedido/route";
beforeEach(()=>{
 mocks.products.mockReset().mockResolvedValue([{id:"brinco",name:"Brinco",sku:"BR-1",cents:6900,promo:5900,available:1,category_id:"brincos",image:null,imageAlt:null}]);
 mocks.regions.mockReset().mockResolvedValue([{id:"paulas",city:"São Francisco do Sul",neighborhood:"Paulas",active:1,min_fee:500,max_fee:500}]);
});
describe("Consulta pública da estimativa de pedido",()=>{
 it("consulta preços e taxas no servidor e ignora valores forjados",async()=>{
  const response=await GET(new Request("https://example.test/api/pedido?s=1:brinco.2&entrega=local&r=paulas&total=1&fee=0"));expect(response.status).toBe(200);expect(response.headers.get("cache-control")).toBe("no-store");
  const {estimate}=await response.json();expect(estimate.totalMin).toBe(12300);expect(mocks.products).toHaveBeenCalledWith({ids:["brinco"]});
 });
 it.each(["", "?s=1:brinco.100", "?s=1:brinco.1&entrega=evil", "?s=1:brinco.1&r=<x>", "?s=1:brinco.1&s=1:outro.2"])("rejeita entrada inválida antes de consultar: %s",async query=>{
  expect((await GET(new Request("https://example.test/api/pedido"+query))).status).toBe(400);expect(mocks.products).not.toHaveBeenCalled();expect(mocks.regions).not.toHaveBeenCalled();
 });
 it("não permite continuar com região desativada ou desconhecida",async()=>{
  const response=await GET(new Request("https://example.test/api/pedido?s=1:brinco.1&entrega=local&r=inexistente"));const {estimate}=await response.json();expect(estimate.ready).toBe(false);expect(estimate.totalMin).toBeNull();
 });
 it("devolve falha recuperável se não conseguir consultar a estimativa",async()=>{
  mocks.products.mockRejectedValueOnce(Error("Banco indisponível"));expect((await GET(new Request("https://example.test/api/pedido?s=1:brinco.1"))).status).toBe(503);
 });
});
