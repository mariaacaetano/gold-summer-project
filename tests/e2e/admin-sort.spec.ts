import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import mysql from "mysql2/promise";
import {randomUUID} from "node:crypto";
import {hash,randomToken} from "../../lib/credentials";
import {adminEmail} from "../../lib/admin-mail";
const uri=process.env.GOLD_E2E_DATABASE_URL;
test.skip(!uri,"Configure um banco descartável gold_test_.");
test("ordenação de todas as listas, datas desconhecidas e paginação dos produtos",async({page})=>{
  test.setTimeout(60000);
  const url=new URL(uri!);
  if(!["localhost","127.0.0.1"].includes(url.hostname)||!url.pathname.startsWith("/gold_test_")) throw new Error("Banco inválido.");
  const db=await mysql.createConnection(uri!);
  const stamp=randomUUID().slice(0,8), token=randomToken(), prefix="Ordem "+stamp;
  const names=[prefix+" Álfa",prefix+" Beta",prefix+" Gama"];
  const ids=["ordem-"+stamp+"-a","ordem-"+stamp+"-b","ordem-"+stamp+"-c"];
  let adminId:number|undefined;
  const productIds:string[]=[];
  const productNames:string[]=[];
  const prices:number[]=[];
  page.on("dialog",dialog=>dialog.accept());
  try {
    await db.execute("INSERT INTO admins(email) VALUES(?) ON DUPLICATE KEY UPDATE email=VALUES(email)",[adminEmail]);
    const [[admin]]=await db.execute<mysql.RowDataPacket[]>("SELECT id FROM admins WHERE email=?",[adminEmail]);adminId=Number(admin.id);
    await db.execute("INSERT INTO sessions VALUES(?,?,UTC_TIMESTAMP()+INTERVAL 1 HOUR)",[hash(token),adminId]);
    await page.context().addCookies([{name:"gold_admin",value:token,domain:"localhost",path:"/",httpOnly:true,sameSite:"Strict"}]);
    for(let i=0;i<3;i++) {
      const date=i===2?null:`2026-12-0${i+1} 10:00:00`;
      await db.execute("INSERT INTO categories(id,name,active,created_at) VALUES(?,?,?,?)",[ids[i],names[i],i===1?0:1,date]);
      await db.execute("INSERT INTO collections(id,name,description,active,created_at) VALUES(?,?,?,?,?)",[ids[i],names[i],"Descrição "+prefix,i===1?0:1,date]);
      await db.execute("INSERT INTO content(id,title,body,position,visible,on_home,created_at) VALUES(?,?,?, ?,?,0,?)",[ids[i],names[i],"Texto de teste",[3,1,2][i],i===1?0:1,date]);
      await db.execute("INSERT INTO regions(id,city,neighborhood,min_fee,max_fee,active,created_at) VALUES(?,?,?,?,?,?,?)",[ids[i],i===0?"Z Cidade":"A Cidade",names[i],[1500,500,1000][i],[1500,500,1000][i],i===1?0:1,date]);
    }
    const dates=["2030-01-01","2030-01-03","1"], kinds=["extra","blocked","recurring"], times=["10:00","*","09:00"];
    for(let i=0;i<3;i++) await db.execute("INSERT INTO schedule(kind,day,time,created_at) VALUES(?,?,?,?)",[kinds[i],dates[i],times[i],i===2?null:`2026-12-0${i+1} 10:00:00`]);
    for(let i=0;i<17;i++) {
      const id=randomUUID(); productIds.push(id);productNames.push(prefix+" Produto "+String(i).padStart(2,"0"));
      const cents=i===16?0:(16-i)*100,promo=i===0?25:null; prices.push(promo??cents);
      await db.execute("INSERT INTO products(id,sku,name,description,category_id,cents,promo,available,launch,featured,published,material,dimensions,care,warranty,created_at,updated_at) VALUES(?,?,?,'Teste de ordenação','brincos',?,?,1,0,0,0,'','','','',?,?)",[id,"ORD-"+stamp+"-"+i,productNames[i],cents,promo,`2026-11-${String(i+1).padStart(2,"0")} 10:00:00`,`2026-11-${String(i+1).padStart(2,"0")} 10:00:00`]);
    }
    await page.setViewportSize({width:1440,height:1000});
    for(const area of ["categorias","colecoes","conteudo"]) {
      await page.goto("/admin?area="+area);
      const collection=page.locator(".admin-collection");
      await collection.getByRole("searchbox").fill(prefix);
      const control=collection.getByLabel("Ordenar por",{exact:true});
      const titles=collection.locator(".admin-list > div:not([hidden]) > .admin-record > summary strong");
      await control.selectOption("nome-az");await expect(titles).toHaveText(names);
      await control.selectOption("nome-za");await expect(titles).toHaveText([...names].reverse());
      await control.selectOption("recentes");await expect(titles).toHaveText([names[1],names[0],names[2]]);
      await expect(collection.getByText("Registros sem data de criação cadastrada aparecem por último.")).toBeVisible();
      await control.selectOption("antigos");await expect(titles).toHaveText(names);
      await control.selectOption("inativos");await expect(titles).toHaveText([names[1],names[0],names[2]]);
      await expect(page).toHaveURL(new RegExp("ordem=inativos"));
      await page.reload();await expect(control).toHaveValue("inativos");
      await collection.getByRole("searchbox").fill(prefix);
      await expect(titles).toHaveText([names[1],names[0],names[2]]);
      if(area==="categorias") {
        const record=collection.locator(".admin-record").filter({has:page.locator("summary strong",{hasText:names[0]})});
        await record.locator(":scope > summary").click();
        await record.getByLabel("Nome",{exact:true}).fill(names[0]+" revisada");
        await control.selectOption("nome-az");
        await expect(record.getByLabel("Nome",{exact:true})).toHaveValue(names[0]+" revisada");
        await record.getByRole("button",{name:"Salvar",exact:true}).click();
        await expect(record.getByRole("status")).toHaveText("Alteração salva.");
        await expect(control).toHaveValue("nome-az");
        await expect(page).toHaveURL(/ordem=nome-az/);
        await page.screenshot({path:"test-results/ordenacao-categorias-1440.png",fullPage:true});
      }
    }
    await page.setViewportSize({width:390,height:900});
    await page.goto("/admin?area=visitas");
    const regions=page.locator(".admin-collection").filter({has:page.getByRole("searchbox",{name:"Buscar bairro ou cidade",exact:true})});
    await regions.getByRole("searchbox").fill(prefix);
    const regionTitles=regions.locator(".admin-list > div:not([hidden]) > .admin-record > summary strong");
    await regions.getByLabel("Ordenar por",{exact:true}).selectOption("preco-asc");await expect(regionTitles).toHaveText([names[1],names[2],names[0]]);
    await regions.getByLabel("Ordenar por",{exact:true}).selectOption("preco-desc");await expect(regionTitles).toHaveText([names[0],names[2],names[1]]);
    await page.locator(".admin-calendar-all-rules > summary").click();
    const agenda=page.locator(".admin-schedule-list");
    await agenda.getByLabel("Ordenar por",{exact:true}).selectOption("dia-desc");
    await expect(agenda.locator(".admin-schedule-rule strong")).toHaveText(["Bloqueio","Horário especial","Toda semana"]);
    await agenda.getByLabel("Ordenar por",{exact:true}).selectOption("recentes");
    await expect(agenda.locator(".admin-schedule-rule strong")).toHaveText(["Bloqueio","Horário especial","Toda semana"]);
    await expect(page).toHaveURL(/ordem_agenda=recentes/);
    await expect(regions.getByLabel("Ordenar por",{exact:true})).toHaveValue("preco-desc");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const audit=await new AxeBuilder({page}).include(".admin-collection-search").withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
    expect(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
    await page.setViewportSize({width:1440,height:1000});
    await page.goto("/admin?area=produtos&q="+encodeURIComponent(prefix));
    const sort=page.locator(".admin-filters").getByLabel("Ordenar por",{exact:true});
    const productTitles=page.locator(".admin-product > summary .admin-record-title > strong");
    await sort.selectOption("nome-za");await expect(productTitles).toHaveText([...productNames].reverse().slice(0,12));
    await page.getByRole("link",{name:"Próxima",exact:true}).click();
    await expect(page).toHaveURL(/ordem=nome-za/);
    await expect(productTitles).toHaveText([...productNames].reverse().slice(12));
    await sort.selectOption("antigos");await expect(productTitles).toHaveText(productNames.slice(0,12));
    await expect(page.locator(".admin-pagination")).toContainText("Página 1");
    await sort.selectOption("preco-asc");
    const byPrice=productNames.map((name,index)=>({name,index,price:prices[index]})).sort((a,b)=>(a.price===0?1:b.price===0?-1:a.price-b.price));
    await expect(productTitles).toHaveText(byPrice.slice(0,12).map(row=>row.name));
    await page.goto("/admin?area=produtos&q="+encodeURIComponent(prefix)+"&ordem="+encodeURIComponent("p.name; DROP TABLE categories"));
    await expect(sort).toHaveValue("recentes");
    await expect(productTitles).toHaveText([...productNames].reverse().slice(0,12));
    const [[created]]=await db.execute<mysql.RowDataPacket[]>("SELECT created_at FROM categories WHERE id=?",[ids[0]]);
    expect(created.created_at).not.toBeNull();
    const [[legacy]]=await db.execute<mysql.RowDataPacket[]>("SELECT created_at FROM categories WHERE id='brincos'");
    expect(legacy.created_at).toBeNull();
  } finally {
    for(const id of productIds) await db.execute("DELETE FROM products WHERE id=?",[id]);
    for(const table of ["categories","collections","content","regions"]) for(const id of ids) await db.execute("DELETE FROM "+table+" WHERE id=?",[id]);
    await db.execute("DELETE FROM schedule WHERE (kind='extra' AND day='2030-01-01' AND time='10:00') OR (kind='blocked' AND day='2030-01-03' AND time='*') OR (kind='recurring' AND day='1' AND time='09:00')");
    if(adminId) { await db.execute("DELETE FROM audit WHERE admin_id=?",[adminId]);await db.execute("DELETE FROM admins WHERE id=?",[adminId]); }
    await db.end();
  }
});
