import {products,regions} from "@/lib/catalog";
import {decodeSelection,itemId} from "@/lib/rules";
import {deliveryMethods,estimateOrder,type DeliveryMethod} from "@/lib/checkout";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const query=new URL(request.url).searchParams;
  const items=decodeSelection(query.get("s")||"");
  const method=query.get("entrega")||"",region=query.get("r")||"";
  if(!items||!Object.keys(items).length||!deliveryMethods.includes(method as DeliveryMethod)||(region&&!itemId.safeParse(region).success)||["s","entrega","r"].some(key=>query.getAll(key).length>1))
    return Response.json({error:"Confira as peças e a opção de entrega."},{status:400,headers:{"Cache-Control":"no-store"}});
  try{
    const [list,places]=await Promise.all([products({ids:Object.keys(items)}),regions()]);
    return Response.json({estimate:estimateOrder(items,list,places,method as DeliveryMethod,region),regions:places.map(({id,city,neighborhood,min_fee,max_fee})=>({id,city,neighborhood,min_fee,max_fee}))},{headers:{"Cache-Control":"no-store"}});
  }catch{return Response.json({error:"Não foi possível atualizar a estimativa. Tente novamente."},{status:503,headers:{"Cache-Control":"no-store"}});}
}
