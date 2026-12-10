import { expect, test } from "@playwright/test";
import mysql from "mysql2/promise";
import { SMTPServer } from "smtp-server";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { adminEmail } from "../../lib/admin-mail";
import { openSlots } from "../../lib/rules";
const database = process.env.GOLD_E2E_DATABASE_URL;
test.skip(
  !database,
  "Configure um banco descartável para os testes administrativos.",
);
let lastCode = "";
const smtp = new SMTPServer({
  disabledCommands: ["STARTTLS"], allowInsecureAuth: true,
  onAuth(auth, _session, callback) { callback(null, { user: auth.username }); },
  onData(stream, session, callback) {
    let source = "";
    stream.on("data", (chunk) => { source += chunk.toString(); });
    stream.on("end", () => {
      const body = source.split("\r\n\r\n").slice(1).join("\r\n\r\n");
      const code = body.match(/\b(\d{6})\b/)?.[1];
      if (!code || session.envelope.rcptTo.some((to) => to.address !== adminEmail)) return callback(new Error("Mensagem inválida"));
      lastCode = code;
      callback();
    });
  },
});
test.beforeAll(async () => {
  if (database) await new Promise<void>((resolve) => smtp.listen(2526, "127.0.0.1", resolve));
});
test.afterAll(async () => {
  if (database) await new Promise<void>((resolve) => smtp.close(resolve));
});
test("autenticação, upload, publicação, seleção e solicitação", async ({
  page,
  browser,
}) => {
  if (!database) throw new Error("Banco de testes ausente.");
  const url = new URL(database);
  if (
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    !url.pathname.startsWith("/gold_test_")
  )
    throw new Error("Use um banco local com prefixo gold_test_.");
  const db = await mysql.createConnection(database);
  const stamp = randomUUID();
  const sku = "TEST-" + stamp.slice(0, 8);
  const name = "Acessório de teste " + stamp.slice(0, 8);
  await db.query("DELETE FROM attempts");
  let adminId: number | undefined;
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && /Content Security Policy/.test(msg.text()))
      consoleErrors.push(msg.text());
  });
  try {
    await page.goto("/admin");
    await expect(page.getByLabel("Senha", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Enviar código de acesso" }).click();
    const field = page.getByLabel("Código recebido por e-mail");
    await expect(field).toBeVisible();
    expect(lastCode).toMatch(/^[0-9]{6}$/);
    const challenge = (await page.context().cookies()).find((cookie) => cookie.name === "gold_admin_challenge");
    expect(challenge?.httpOnly).toBe(true);
    expect(challenge?.sameSite).toBe("Strict");
    await field.fill(lastCode === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Código inválido ou expirado");
    await field.fill(lastCode);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("link", { name: "Painel", exact: true })).toBeVisible();
    const [[admin]] = await db.execute<mysql.RowDataPacket[]>("SELECT id FROM admins WHERE email=?", [adminEmail]);
    adminId = admin.id;
    await page.getByRole("link", { name: "Produtos", exact: true }).click();
    const create = page.locator(".admin-create");
    await create.locator(":scope > summary").click();
    await create.getByLabel("Referência ou SKU").fill(sku);
    await create.getByLabel("Nome", { exact: true }).fill(name);
    await create
      .getByLabel("Descrição", { exact: true })
      .fill("Descrição exclusiva para o ambiente descartável de teste.");
    await create
      .getByRole("combobox", { name: "Categoria", exact: true })
      .last()
      .selectOption("brincos");
    await create.getByLabel("Preço (R$)", { exact: true }).fill("89,70");
    await create.getByLabel("Preço promocional (R$)", { exact: true }).fill("69,00");
    const upload = create.getByLabel("Adicionar fotografias");
    await upload.setInputFiles({
      name: "invalido.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("arquivo inválido"),
    });
    await create.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(
      page.getByText("Envie uma fotografia JPEG, PNG ou WebP válida"),
    ).toBeVisible();
    await upload.setInputFiles({
      name: "foto.webp",
      mimeType: "image/webp",
      buffer: await readFile("public/marca/flor.webp"),
    });
    await create.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(
      page.locator(".admin-product").filter({ hasText: name }).locator(":scope > summary"),
    ).toBeVisible();
    await expect(page.locator(".admin-create").getByLabel("Nome", { exact: true })).toHaveValue("");
    await expect(page.locator(".admin-create").getByLabel("Preço (R$)", { exact: true })).toHaveValue("");
    const [[product]] = await db.execute<mysql.RowDataPacket[]>(
      "SELECT p.id,ph.media_id FROM products p JOIN photos ph ON ph.product_id=p.id WHERE sku=?",
      [sku],
    );
    const external = await browser.newContext({
      baseURL: "http://localhost:3099",
    });
    try {
      expect(
        (await (await external.request.get("/api/busca?q=" + sku)).json()).products,
      ).toEqual([]);
      expect(
        (await external.request.get("/produto/" + product.id)).status(),
      ).toBe(404);
      expect(
        (await external.request.get("/media/" + product.media_id)).status(),
      ).toBe(404);
      await page.locator(".admin-product").filter({ hasText: name }).locator(":scope > summary").click();
      const editor = page.locator(".admin-product").filter({ hasText: name });
      await editor.getByRole("link", { name: "Pré-visualizar" }).click();
      await expect(page.getByRole("heading", { name })).toBeVisible();
      await page.goBack();
      const summary = page.locator(".admin-product").filter({ hasText: name }).locator(":scope > summary");
      if (!(await editor.evaluate((el) => (el as HTMLDetailsElement).open)))
        await summary.click();
      await editor.getByLabel("Publicado", { exact: true }).check();
      await editor.getByRole("button", { name: "Salvar", exact: true }).click();
      await expect(
        page.locator(".admin-product").filter({ hasText: name }).locator(":scope > summary").getByText("Publicado", { exact: true }),
      ).toBeVisible();
      const customer = await external.newPage();
      const search = await external.request.get("/api/busca?q=" + sku);
      expect(search.status()).toBe(200);
      expect((await search.json()).products).toEqual([
        expect.objectContaining({ id: product.id, name, sku, cents: 6900 }),
      ]);
      await customer.goto("/catalogo?linha=natura&q=" + sku);
      await expect(
        customer.getByRole("heading", { name: "Nenhum produto encontrado" }),
      ).toBeVisible();
      await customer.goto(
        "/catalogo?linha=semijoias&q=" +
          sku +
          "&categoria=brincos&min=60&max=70&disponibilidade=sim",
      );
      await customer.getByRole("link", { name: new RegExp(name) }).click();
      await expect(customer.getByRole("button", { name: "Favoritar" })).toHaveCount(0);
      await customer
        .getByRole("button", { name: "Adicionar à sacola" })
        .click();
      await expect(customer.getByRole("dialog", { name: "Sua sacola", exact: true })).toBeVisible();
      await customer
        .getByRole("spinbutton", { name: "Quantidade de " + name })
        .fill("2");
      await expect(customer.getByText(/Total estimado.*138,00/)).toBeVisible();
      await customer.reload();
      await customer.getByRole("button", { name: "Sacola", exact: true }).click();
      await expect(
        customer.getByRole("spinbutton", { name: "Quantidade de " + name }),
      ).toHaveValue("2");
      await customer.getByRole("link", {name:"Finalizar pedido",exact:true}).click();
      await customer.getByRole("radio", {name:/Retirada na Gold/}).check();
      await expect(customer.locator(".checkout-next .order-total")).toContainText("138,00");
      await customer.locator(".checkout-copy > summary").click();
      const linkField = customer.getByRole("textbox", {
        name: "Link da seleção",
      });
      await expect(linkField).toHaveValue(/^http:\/\/.+\/solicitacao\?/);
      const link = await linkField.inputValue();
      const recipient = await browser.newPage();
      try {
        await recipient.goto(link);
        await expect(
          recipient.locator(".order-total"),
        ).toContainText("138,00");
      } finally {
        await recipient.close();
      }
      await expect(customer.getByRole("link", {name:"Favoritos",exact:true})).toHaveCount(0);
      await db.execute("UPDATE products SET available=0 WHERE id=?", [
        product.id,
      ]);
      await customer.reload();
      await expect(customer.locator(".order-availability-note")).toContainText("indisponível");
    } finally {
      await external.close();
    }
    await page
      .getByRole("button", { name: "Encerrar todas as sessões" })
      .click();
    await expect(page.getByRole("button", { name: "Enviar código de acesso" })).toBeVisible();
    expect((await page.context().cookies()).some((cookie) => cookie.name === "gold_admin")).toBe(false);
    await expect(page.getByRole("navigation", { name: "Gerenciamento" })).toHaveCount(0);
    expect(consoleErrors).toEqual([]);
  } finally {
    const [media] = await db.execute<mysql.RowDataPacket[]>(
      "SELECT ph.media_id FROM photos ph JOIN products p ON p.id=ph.product_id WHERE p.sku=?",
      [sku],
    );
    await db.execute("DELETE FROM products WHERE sku=?", [sku]);
    for (const image of media)
      await db.execute("DELETE FROM media WHERE id=?", [image.media_id]);
    if (adminId) {
      await db.execute("DELETE FROM audit WHERE admin_id=?", [adminId]);
      await db.execute("DELETE FROM admins WHERE id=?", [adminId]);
    }
    await db.execute("DELETE FROM admin_email_codes");
    await db.end();
  }
});

test("consulta de visita sem produtos e bloqueio de horário", async ({
  page,
}) => {
  if (!database) throw new Error("Banco de testes ausente.");
  const url = new URL(database);
  if (
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    !url.pathname.startsWith("/gold_test_")
  )
    throw new Error("Use um banco local com prefixo gold_test_.");
  const db = await mysql.createConnection(database);
  const { day, time } = openSlots(
    Array.from({ length: 7 }, (_, index) => ({
      kind: "recurring",
      day: String(index),
      time: "15:17",
    })),
  )[4];
  try {
    await db.execute("INSERT INTO schedule (kind,day,time) VALUES (?,?,?)", [
      "extra",
      day,
      time,
    ]);
    await page.goto("/gold-em-sua-casa");
    await page.getByRole("combobox", { name: "Região" }).selectOption("reta");
    await expect(page.getByRole("complementary",{name:"Resumo da solicitação"})).toContainText("Gratuita");
    await page.getByRole("tab",{name:"Lista de horários",exact:true}).click();
    await page.getByRole("combobox",{name:"Data e horário"}).selectOption(day+"/"+time);
    await expect(page.getByRole("button",{name:"Enviar solicitação por e-mail",exact:true})).toBeEnabled();
    await page.goto("/solicitacao?"+new URLSearchParams({r:"reta",d:day,t:time}));
    await expect(
      page.getByText("A visita está sujeita à confirmação da Gold."),
    ).toBeVisible();
    await db.execute("INSERT INTO schedule (kind,day,time) VALUES (?,?,?)", [
      "blocked",
      day,
      time,
    ]);
    await page.reload();
    await expect(
      page.getByText("O horário ou região já não está disponível."),
    ).toBeVisible();
  } finally {
    await db.execute("DELETE FROM schedule WHERE day=? AND time=?", [
      day,
      time,
    ]);
    await db.end();
  }
});
