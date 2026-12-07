import { expect, test } from "@playwright/test";
import mysql from "mysql2/promise";
import { TOTP, Secret } from "otpauth";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { hash, passwordHash, randomToken, seal } from "../../lib/credentials";
import { openSlots } from "../../lib/rules";
const database = process.env.GOLD_E2E_DATABASE_URL;
test.skip(
  !database,
  "Configure um banco descartável para os testes administrativos.",
);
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
  const email = stamp + "@example.invalid";
  const password = stamp + randomUUID();
  const totp = new TOTP({ secret: new Secret({ size: 20 }) });
  const sku = "TEST-" + stamp.slice(0, 8);
  const name = "Acessório de teste " + stamp.slice(0, 8);
  const [admin] = await db.execute<mysql.ResultSetHeader>(
    "INSERT INTO admins (email,password_hash,totp_encrypted) VALUES (?,?,?)",
    [email, await passwordHash(password), seal(totp.secret.base32)],
  );
  const recovery = randomToken(12);
  await db.execute("INSERT INTO recovery_codes VALUES (?,?)", [
    hash(recovery),
    admin.insertId,
  ]);
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && /Content Security Policy/.test(msg.text()))
      consoleErrors.push(msg.text());
  });
  try {
    await page.goto("/admin");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(password);
    const token = totp.generate();
    await page
      .getByLabel("Código do autenticador ou código de recuperação")
      .fill(token === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(
      page.getByText("Credenciais inválidas ou limite de tentativas atingido."),
    ).toBeVisible();
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(password);
    await page
      .getByLabel("Código do autenticador ou código de recuperação")
      .fill(totp.generate());
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.getByRole("link", { name: "Produtos", exact: true }).click();
    await page.getByText("Novo produto", { exact: true }).click();
    await page.getByLabel("Referência ou SKU").fill(sku);
    await page.getByLabel("Nome", { exact: true }).fill(name);
    await page
      .getByLabel("Descrição", { exact: true })
      .fill("Descrição exclusiva para o ambiente descartável de teste.");
    await page
      .getByRole("combobox", { name: "Categoria", exact: true })
      .last()
      .selectOption("brincos");
    await page.getByLabel("Preço em centavos").fill("8970");
    await page.getByLabel("Promoção em centavos").fill("6900");
    const upload = page.getByLabel("Adicionar fotografias");
    await upload.setInputFiles({
      name: "invalido.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("arquivo inválido"),
    });
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(
      page.getByText("Envie uma fotografia JPEG, PNG ou WebP válida"),
    ).toBeVisible();
    await upload.setInputFiles({
      name: "foto.webp",
      mimeType: "image/webp",
      buffer: await readFile("public/marca/flor.webp"),
    });
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(
      page.getByText(name + " · " + sku + " · Rascunho"),
    ).toBeVisible();
    const [[product]] = await db.execute<mysql.RowDataPacket[]>(
      "SELECT p.id,ph.media_id FROM products p JOIN photos ph ON ph.product_id=p.id WHERE sku=?",
      [sku],
    );
    const external = await browser.newContext({
      baseURL: "http://localhost:3099",
    });
    try {
      expect(
        (await external.request.get("/produto/" + product.id)).status(),
      ).toBe(404);
      expect(
        (await external.request.get("/media/" + product.media_id)).status(),
      ).toBe(404);
      await page.getByText(name + " · " + sku + " · Rascunho").click();
      const editor = page.locator("details").filter({ hasText: name });
      await editor.getByRole("link", { name: "Pré-visualizar" }).click();
      await expect(page.getByRole("heading", { name })).toBeVisible();
      await page.goBack();
      const summary = page.getByText(name + " · " + sku + " · Rascunho");
      if (!(await editor.evaluate((el) => (el as HTMLDetailsElement).open)))
        await summary.click();
      await editor.getByLabel("Publicado", { exact: true }).check();
      await editor.getByRole("button", { name: "Salvar", exact: true }).click();
      await expect(
        page.getByText(name + " · " + sku + " · Publicado"),
      ).toBeVisible();
      const customer = await external.newPage();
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
      await customer.getByRole("button", { name: "Favoritar" }).click();
      await customer
        .getByRole("button", { name: "Adicionar à sacola" })
        .click();
      await customer.getByRole("link", { name: "Sacola", exact: true }).click();
      await customer
        .getByRole("spinbutton", { name: "Quantidade de " + name })
        .fill("2");
      await expect(customer.getByText(/Total estimado.*138,00/)).toBeVisible();
      await customer.reload();
      await expect(
        customer.getByRole("spinbutton", { name: "Quantidade de " + name }),
      ).toHaveValue("2");
      const linkField = customer.getByRole("textbox", {
        name: "Link compartilhável",
      });
      await expect(linkField).toHaveValue(/^http:\/\/.+\/solicitacao\?/);
      const link = await linkField.inputValue();
      const recipient = await browser.newPage();
      try {
        await recipient.goto(link);
        await expect(
          recipient.getByText(/Total estimado.*138,00/),
        ).toBeVisible();
      } finally {
        await recipient.close();
      }
      await customer
        .getByRole("link", { name: "Favoritos", exact: true })
        .click();
      await expect(customer.getByRole("link", { name })).toBeVisible();
      await db.execute("UPDATE products SET available=0 WHERE id=?", [
        product.id,
      ]);
      await customer.reload();
      await expect(customer.getByText(/Indisponível/)).toBeVisible();
    } finally {
      await external.close();
    }
    await page
      .getByRole("button", { name: "Encerrar todas as sessões" })
      .click();
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
    for (const expected of ["Painel", "Credenciais inválidas"]) {
      await page.getByLabel("E-mail").fill(email);
      await page.getByLabel("Senha", { exact: true }).fill(password);
      await page
        .getByLabel("Código do autenticador ou código de recuperação")
        .fill(recovery);
      await page.getByRole("button", { name: "Entrar" }).click();
      if (expected === "Painel") {
        await expect(
          page.getByRole("link", { name: "Painel", exact: true }),
        ).toBeVisible();
        await page.getByRole("button", { name: "Sair", exact: true }).click();
      } else
        await expect(page.getByRole("main").getByRole("alert")).toContainText(
          expected,
        );
    }
    expect(consoleErrors).toEqual([]);
  } finally {
    const [media] = await db.execute<mysql.RowDataPacket[]>(
      "SELECT ph.media_id FROM photos ph JOIN products p ON p.id=ph.product_id WHERE p.sku=?",
      [sku],
    );
    await db.execute("DELETE FROM products WHERE sku=?", [sku]);
    for (const image of media)
      await db.execute("DELETE FROM media WHERE id=?", [image.media_id]);
    await db.execute("DELETE FROM audit WHERE admin_id=?", [admin.insertId]);
    await db.execute("DELETE FROM admins WHERE id=?", [admin.insertId]);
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
    await db.execute("INSERT INTO schedule VALUES (?,?,?)", [
      "extra",
      day,
      time,
    ]);
    await page.goto("/gold-em-sua-casa");
    await page.getByRole("combobox", { name: "Região" }).selectOption("reta");
    await expect(
      page.getByText(/R\$\s10,00 a R\$\s15,00 · valor final/),
    ).toBeVisible();
    await page
      .getByRole("combobox", { name: "Data e horário" })
      .selectOption(day + "/" + time);
    await page.getByRole("button", { name: "Preparar solicitação" }).click();
    const linkField = page.getByRole("textbox", {
      name: "Link compartilhável",
    });
    await expect(linkField).toHaveValue(/^http:\/\/.+\/solicitacao\?/);
    const link = await linkField.inputValue();
    await page.goto(link);
    await expect(
      page.getByText("A visita está sujeita à confirmação pelo Instagram."),
    ).toBeVisible();
    await db.execute("INSERT INTO schedule VALUES (?,?,?)", [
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
