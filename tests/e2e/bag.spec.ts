import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import mysql from "mysql2/promise";
import {randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
const uri=process.env.GOLD_E2E_DATABASE_URL;
for(const width of [1440,390]) {
 test("sacola lateral: abrir, fechar, foco e rota antiga em "+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  if(width===390)await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/catalogo");
  const trigger=page.getByRole("button",{name:"Sacola",exact:true});
  const drawer=page.getByRole("dialog",{name:"Sua sacola",exact:true});
  await trigger.click();
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("heading",{name:"Sua sacola está vazia",exact:true})).toBeVisible();
  await expect(drawer.getByRole("button",{name:"Fechar sacola",exact:true})).toBeFocused();
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(page.locator("body")).toHaveCSS("overflow","hidden");
  const before=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,300);expect(await page.evaluate(()=>scrollY)).toBe(before);
  await page.keyboard.press("Shift+Tab");await expect(drawer.getByRole("button",{name:"Continuar escolhendo",exact:true})).toBeFocused();
  await page.keyboard.press("Tab");await expect(drawer.getByRole("button",{name:"Fechar sacola",exact:true})).toBeFocused();
  await page.keyboard.press("Escape");await expect(drawer).not.toBeVisible();await expect(trigger).toBeFocused();
  await expect(page.locator("body")).not.toHaveCSS("overflow","hidden");
  await trigger.click();await expect(drawer).toBeVisible();
  if(width===1440){await page.mouse.click(20,300);await expect(drawer).not.toBeVisible();await trigger.click();}
  await drawer.getByRole("link",{name:"Explorar catálogo",exact:true}).click();await expect(drawer).not.toBeVisible();
  await page.goto("/sacola");await expect(drawer).toBeVisible();await expect(page).toHaveURL(/\/catalogo$/);
  await expect(drawer).toHaveCSS("transform","matrix(1, 0, 0, 1, 0, 0)");
  const box=await drawer.boundingBox();expect(box!.x+box!.width).toBeCloseTo(width,0);expect(box!.width).toBe(width===390?390:460);
  if(width===390)expect(await drawer.evaluate(element=>parseFloat(getComputedStyle(element).transitionDuration))).toBeLessThan(0.001);
  const audit=await new AxeBuilder({page}).include(".bag-drawer").withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
  expect(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
  await page.screenshot({path:testInfo.outputPath("sacola-vazia-"+width+".png")});
  await drawer.getByRole("button",{name:"Fechar sacola",exact:true}).click();await expect(drawer).not.toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
 test("sacola com peças, quantidades, preços reais e compartilhamento em "+width,async({page,context},testInfo)=>{
  test.skip(!uri,"Configure um banco descartável gold_test_.");
  test.setTimeout(60000);
  const url=new URL(uri!);if(!["localhost","127.0.0.1"].includes(url.hostname)||!url.pathname.startsWith("/gold_test_"))throw new Error("Banco de teste inválido.");
  const db=await mysql.createConnection(uri!);
  const ids=[randomUUID(),randomUUID(),randomUUID()],media=randomUUID(),removed=randomUUID();
  const name="Brinco de verão "+width;
  try{
   for(let i=0;i<3;i++)await db.execute("INSERT INTO products(id,sku,name,description,category_id,cents,promo,available,launch,featured,published,material,dimensions,care,warranty) VALUES(?,?,?,'Peça de teste','brincos',?,?,?,0,0,?,'','','','')",[ids[i],"BAG-"+ids[i],i===0?name:i===1?"Peça indisponível":"Peça privada",i===0?6900:3900,i===0?5900:null,i===1?0:1,i===2?0:1]);
   await db.execute("INSERT INTO media(id,data) VALUES(?,?)",[media,await readFile("public/marca/flor.webp")]);
   await db.execute("INSERT INTO photos(product_id,media_id,position,alt) VALUES(?,?,0,'Fotografia da peça')",[ids[0],media]);
   await page.setViewportSize({width,height:900});
   await context.grantPermissions(["clipboard-read","clipboard-write"]);
   await page.goto("/produto/"+ids[0]);
   await page.getByRole("button",{name:"Adicionar à sacola",exact:true}).click();
   const drawer=page.getByRole("dialog",{name:"Sua sacola",exact:true});
   const trigger=page.getByRole("button",{name:"Sacola",exact:true});
   const quantity=drawer.getByRole("spinbutton",{name:"Quantidade de "+name,exact:true});
   const close=()=>drawer.getByRole("button",{name:"Fechar sacola",exact:true}).click();
   await expect(drawer).toBeVisible();await expect(page).toHaveURL(new RegExp("/produto/"+ids[0]+"$"));
   await expect(quantity).toHaveValue("1");await expect(drawer.locator(".bag-total")).toContainText("59,00");
   await drawer.getByRole("button",{name:"Aumentar quantidade de "+name,exact:true}).click();
   await expect(quantity).toHaveValue("2");await expect(drawer.locator(".bag-total")).toContainText("118,00");
   expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("gold-sacola")||"{}"))).toEqual({[ids[0]]:2});
   await quantity.fill("99");await expect(drawer.getByRole("button",{name:"Aumentar quantidade de "+name,exact:true})).toBeDisabled();
   await quantity.fill("1");await expect(drawer.getByRole("button",{name:"Diminuir quantidade de "+name,exact:true})).toBeDisabled();
   await quantity.fill("2");await close();await expect(trigger.locator(".bag-count")).toHaveText("2");
   await page.reload();await trigger.click();await expect(quantity).toHaveValue("2");await close();
   await db.execute("UPDATE products SET cents=7900,promo=NULL WHERE id=?",[ids[0]]);
   await trigger.click();await expect(drawer.locator(".bag-total")).toContainText("158,00");
   const other=await context.newPage();
   try{
    await other.goto("/catalogo");
    await other.evaluate(items=>localStorage.setItem("gold-sacola",JSON.stringify(items)),{[ids[0]]:3});
    await expect(quantity).toHaveValue("3");await expect(drawer.locator(".bag-total")).toContainText("237,00");
    await other.evaluate(items=>localStorage.setItem("gold-sacola",JSON.stringify(items)),{[ids[0]]:2,[ids[1]]:1,[ids[2]]:1,[removed]:1});
    await expect(drawer.locator(".selection-list li")).toHaveCount(4);
    await expect(drawer.getByText(/Indisponível/,{exact:false}).first()).toBeVisible();
    await expect(drawer.getByText("Peça privada",{exact:true})).toHaveCount(0);
    await expect(drawer.getByText("Acessório removido ou indisponível no catálogo.",{exact:true})).toHaveCount(2);
    await expect(drawer.locator(".bag-total")).toContainText("158,00");
   }finally{await other.close();}
   await expect(drawer.getByRole("link",{name:"Finalizar pedido",exact:true})).toHaveAttribute("href","/finalizar-pedido");
   const audit=await new AxeBuilder({page}).include(".bag-drawer").withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
   expect(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
   await page.screenshot({path:testInfo.outputPath("sacola-com-pecas-"+width+".png")});
   await drawer.getByRole("button",{name:"Remover "+name,exact:true}).click();await expect(drawer.locator(".bag-total")).toContainText("0,00");
   page.once("dialog",dialog=>dialog.accept());await drawer.getByRole("button",{name:"Limpar sacola",exact:true}).click();
   await expect(drawer.getByRole("heading",{name:"Sua sacola está vazia",exact:true})).toBeVisible();
   expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("gold-sacola")||"{}"))).toEqual({});
   await close();await expect(trigger.locator(".bag-count")).toHaveCount(0);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }finally{
   for(const id of ids)await db.execute("DELETE FROM products WHERE id=?",[id]);
   await db.execute("DELETE FROM media WHERE id=?",[media]);await db.end();
  }
 });
}
