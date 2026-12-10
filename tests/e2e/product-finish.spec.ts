import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import mysql from "mysql2/promise";
import { randomUUID } from "node:crypto";
import { hash, randomToken } from "../../lib/credentials";
import { adminEmail } from "../../lib/admin-mail";
import { productFinishes } from "../../lib/product-finishes";
const uri = process.env.GOLD_E2E_DATABASE_URL;
test.skip(!uri, "Configure um banco descartável gold_test_.");
test("banho e material persistem e aparecem no produto, com validação no servidor", async ({page}) => {
  const url = new URL(uri!);
  if (!["localhost", "127.0.0.1"].includes(url.hostname) || !url.pathname.startsWith("/gold_test_")) throw new Error("Banco de teste inválido.");
  const db = await mysql.createConnection(uri!);
  const token = randomToken();
  const sku = "FINISH-" + randomUUID().slice(0,8);
  let adminId: number | undefined;
  let productId: string | undefined;
  try {
    await db.execute("INSERT INTO admins (email) VALUES (?) ON DUPLICATE KEY UPDATE email=VALUES(email)", [adminEmail]);
    const [[admin]] = await db.execute<mysql.RowDataPacket[]>("SELECT id FROM admins WHERE email=?", [adminEmail]);
    adminId = admin.id;
    await db.execute("INSERT INTO sessions VALUES (?,?,UTC_TIMESTAMP()+INTERVAL 1 HOUR)", [hash(token), admin.id]);
    await page.context().addCookies([{name:"gold_admin",value:token,domain:"localhost",path:"/",httpOnly:true,sameSite:"Strict"}]);
    await page.setViewportSize({width:390,height:900});
    await page.goto("/admin?area=produtos&novo=1");
    const create = page.locator(".admin-create");
    const section = create.getByRole("group",{name:"2. Banho e material",exact:true});
    for (const finish of productFinishes) await expect(section.getByRole("radio",{name:finish.label,exact:true})).toBeVisible();
    await expect(section.getByRole("radio",{name:"Não se aplica / não informado"})).toBeChecked();
    await create.getByLabel("Nome",{exact:true}).fill("Peça para testar o banho");
    await create.getByLabel("Referência ou SKU").fill(sku);
    await create.getByLabel("Descrição",{exact:true}).fill("Peça exclusiva do banco de testes.");
    await create.getByRole("combobox",{name:"Categoria",exact:true}).selectOption("brincos");
    await section.getByRole("radio",{name:"Banho em Ouro 18k",exact:true}).check();
    await create.getByLabel("Preço (R$)",{exact:true}).fill("59,90");
    await create.getByLabel("Adicionar fotografias").setInputFiles("public/marca/flor.webp");
    await create.getByLabel("Publicado",{exact:true}).check();
    await create.getByRole("button",{name:"Salvar",exact:true}).click();
    await expect(create.getByRole("status")).toHaveText("Alteração salva.");
    await expect(section.getByRole("radio",{name:"Não se aplica / não informado"})).toBeChecked();
    const [[saved]] = await db.execute<mysql.RowDataPacket[]>("SELECT id,finish FROM products WHERE sku=?",[sku]);
    productId = String(saved.id);
    expect(saved.finish).toBe("ouro-18k");
    for (const finish of productFinishes) {
      await page.goto("/admin?area=produtos&editar=" + productId);
      const editor = page.locator(".admin-product").filter({hasText:sku});
      await editor.getByRole("radio",{name:finish.label,exact:true}).check();
      await editor.getByRole("button",{name:"Salvar",exact:true}).click();
      await expect(editor.getByRole("status")).toHaveText("Alteração salva.");
      await page.reload();
      await expect(editor.getByRole("radio",{name:finish.label,exact:true})).toBeChecked();
      await page.goto("/produto/" + productId);
      await expect(page.locator("dl")).toContainText(finish.label);
      await page.goto("/admin/previa/" + productId);
      await expect(page.locator("dl")).toContainText(finish.label);
    }
    await page.setViewportSize({width:1440,height:900});
    await page.goto("/admin?area=produtos&editar=" + productId);
    const editor = page.locator(".admin-product").filter({hasText:sku});
    const audit = await new AxeBuilder({page}).include(".admin-finish-options").withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
    expect(audit.violations.map(v=>v.id)).toEqual([]);
    await editor.getByRole("radio",{name:"Aço Inoxidável",exact:true}).evaluate(node => { (node as HTMLInputElement).value = "invalido"; });
    await editor.getByRole("button",{name:"Salvar",exact:true}).click();
    await expect(editor.getByRole("alert")).toContainText("banho e material");
    const [[unchanged]] = await db.execute<mysql.RowDataPacket[]>("SELECT finish FROM products WHERE id=?",[productId]);
    expect(unchanged.finish).toBe("aco-inoxidavel");
    await page.reload();
    await editor.getByRole("radio",{name:"Não se aplica / não informado"}).check();
    await editor.getByRole("button",{name:"Salvar",exact:true}).click();
    await expect(editor.getByRole("status")).toHaveText("Alteração salva.");
    const [[cleared]] = await db.execute<mysql.RowDataPacket[]>("SELECT finish FROM products WHERE id=?",[productId]);
    expect(cleared.finish).toBeNull();
    await page.goto("/produto/" + productId);
    await expect(page.locator("dt").filter({hasText:"Banho e material"})).toHaveCount(0);
  } finally {
    if (productId) {
      const [photos] = await db.execute<mysql.RowDataPacket[]>("SELECT media_id FROM photos WHERE product_id=?",[productId]);
      await db.execute("DELETE FROM products WHERE id=?",[productId]);
      for (const photo of photos) await db.execute("DELETE FROM media WHERE id=?",[photo.media_id]);
    }
    if(adminId) {
      await db.execute("DELETE FROM sessions WHERE token=?",[hash(token)]);
      await db.execute("DELETE FROM audit WHERE admin_id=?",[adminId]);
      await db.execute("DELETE FROM admins WHERE id=?",[adminId]);
    }
    await db.end();
  }
});
