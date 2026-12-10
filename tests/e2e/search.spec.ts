import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1440]) {
  test("busca produtos, tipos de peça e catálogos em " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Buscar no site" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "O que você procura?" });
    const input = dialog.getByRole("searchbox", { name: "Buscar produtos ou categorias" });
    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();
    await expect(page).toHaveURL(/\/$/);
    await input.fill("gargantilha");
    await expect(dialog.getByRole("link", { name: "Gargantilhas", exact: true })).toHaveAttribute("href", "/catalogo?categoria=gargantilhas");
    await expect(dialog.getByRole("link", { name: "Semijoias", exact: true })).toBeVisible();
    await expect(dialog.getByRole("status")).not.toContainText("Buscando produtos");
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(accessibility.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual([]);
    await dialog.getByRole("link", { name: "Gargantilhas", exact: true }).click();
    await expect(page).toHaveURL(/\/catalogo\?categoria=gargantilhas$/);
    await expect(dialog).toBeHidden();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await trigger.click();
    await input.fill("NATURA");
    await dialog.getByRole("link", { name: "Natura & Avon", exact: true }).click();
    await expect(page).toHaveURL(/\/catalogo\?linha=natura-avon$/);
    await trigger.click();
    await input.fill("zzprodutoausentezzz");
    await expect(dialog.getByRole("status")).toContainText("Nenhum produto encontrado");
    for (const name of ["Semijoias", "Acessórios", "Masculino", "Natura & Avon"]) {
      await expect(dialog.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(dialog.getByRole("link", { name: "Explorar catálogo completo" })).toHaveAttribute("href", "/catalogo");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await input.fill("anel");
    if (width === 390) await input.press("Enter");
    else await dialog.getByRole("button", { name: "Pesquisar", exact: true }).click();
    await expect(page).toHaveURL(/\/catalogo\?q=anel$/);
    await expect(dialog).toBeHidden();
    await expect(page.locator('.filters input[name="q"]')).toHaveValue("anel");
  });
}

test("busca mostra produto, preço e referência e permite continuar no catálogo", async ({ page }) => {
  await page.route("**/api/busca?*", (route) => route.fulfill({ json: { products: [{
    id: "produto-busca-teste", name: "Brinco Borboleta", sku: "TEST-01", cents: 5900,
    available: false, image: null,
  }] } }));
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Buscar no site" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "O que você procura?" });
  await dialog.getByRole("searchbox").fill("TEST-01");
  const product = dialog.getByRole("link", { name: /Brinco Borboleta/ });
  await expect(product).toHaveAttribute("href", "/produto/produto-busca-teste");
  await expect(product).toContainText("59,00");
  await expect(product).toContainText("Ref. TEST-01");
  await expect(product).toContainText("Indisponível");
  const close = dialog.getByRole("button", { name: "Fechar busca" });
  await close.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("link", { name: "Explorar catálogo completo" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await dialog.getByRole("link", { name: "Ver resultados no catálogo" }).click();
  await expect(page).toHaveURL(/\/catalogo\?q=TEST-01$/);
  await expect(dialog).toBeHidden();
  await trigger.click();
  await page.mouse.click(4, 4);
  await expect(dialog).toBeHidden();
  await trigger.click();
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("falha na busca de produtos mantém os caminhos para categorias", async ({ page }) => {
  await page.route("**/api/busca?*", (route) => route.fulfill({ status: 503, json: { error: "Indisponível" } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Buscar no site" }).click();
  const dialog = page.getByRole("dialog", { name: "O que você procura?" });
  await dialog.getByRole("searchbox").fill("brinco");
  await expect(dialog.getByRole("status")).toContainText("indisponível agora");
  await dialog.getByRole("link", { name: "Brincos", exact: true }).click();
  await expect(page).toHaveURL(/\/catalogo\?categoria=brincos$/);
  await expect(dialog).toBeHidden();
});

test("resposta atrasada não substitui uma busca mais recente", async ({ page }) => {
  let release: () => void = () => {};
  const first = new Promise<void>((resolve) => { release = resolve; });
  let completed: () => void = () => {};
  const settled = new Promise<void>((resolve) => { completed = resolve; });
  await page.route("**/api/busca?*", async (route) => {
    const old = new URL(route.request().url()).searchParams.get("q") === "brinco";
    if (old) await first;
    try {
      await route.fulfill({ json: { products: [{
        id: old ? "brinco-teste" : "gargantilha-teste",
        name: old ? "Brinco antigo" : "Gargantilha atual",
        sku: "TEST", cents: 5000, available: true, image: null,
      }] } });
    } finally { if (old) completed(); }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Buscar no site" }).click();
  const dialog = page.getByRole("dialog", { name: "O que você procura?" });
  const input = dialog.getByRole("searchbox");
  const request = page.waitForRequest((r) => r.url().includes("/api/busca?q=brinco"));
  await input.fill("brinco");
  await request;
  await input.fill("gargantilha");
  await expect(dialog.getByRole("link", { name: /Gargantilha atual/ })).toBeVisible();
  release();
  await settled;
  await expect(dialog.getByRole("link", { name: /Brinco antigo/ })).toHaveCount(0);
  await expect(dialog.getByRole("link", { name: /Gargantilha atual/ })).toBeVisible();
});

test("API da busca valida o termo e não armazena respostas em cache", async ({ request }) => {
  const response = await request.get("/api/busca?q=brinco");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(Array.isArray((await response.json()).products)).toBe(true);
  for (const query of ["", "?q=a", "?q=brinco&q=anel", "?q=" + "a".repeat(121)]) {
    expect((await request.get("/api/busca" + query)).status()).toBe(400);
  }
});
