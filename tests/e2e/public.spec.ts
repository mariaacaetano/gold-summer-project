import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("banners e passagens respondem à rolagem com movimento reduzido respeitado", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const banners = page.locator(".gold-scene");
  const bridges = page.locator(".gold-bridge");
  await expect(banners).toHaveCount(3);
  await expect(bridges).toHaveCount(2);
  await expect(page.locator(".gold-home > section:last-child")).toHaveAttribute(
    "id",
    "categorias",
  );
  for (const banner of await banners.all()) {
    await expect(banner).toHaveCSS("position", "relative");
    await expect(banner.locator(".gold-scene-visual")).toHaveCSS(
      "border-top-width",
      "0px",
    );
    await banner.evaluate((scene) => scene.scrollIntoView({ block: "center" }));
    const image = banner.locator(".gold-scene-image");
    const readTransform = () =>
      image.evaluate((node) => getComputedStyle(node).transform);
    await expect.poll(readTransform).not.toBe("none");
    const initial = await readTransform();
    await page.evaluate(() => window.scrollBy(0, 100));
    await expect.poll(readTransform).not.toBe(initial);
  }
  const petal = bridges.first().locator(".gold-bridge-petal--left");
  await bridges
    .first()
    .evaluate((bridge) => bridge.scrollIntoView({ block: "center" }));
  await expect(petal).not.toHaveCSS("transform", "none");
  const initialPetal = await petal.evaluate(
    (node) => getComputedStyle(node).transform,
  );
  await page.evaluate(() => window.scrollBy(0, 100));
  await expect
    .poll(() => petal.evaluate((node) => getComputedStyle(node).transform))
    .not.toBe(initialPetal);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(petal).toHaveCSS("transform", "none");
  for (const image of await banners.locator(".gold-scene-image").all()) {
    await expect(image).toHaveCSS("transform", "none");
  }
});
for (const width of [390, 1440]) {
  test(
    "vitrine, navegação e catálogo em " + width,
    async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(
        page.getByRole("heading", { name: "Gold Summer Store", exact: true }),
      ).toBeVisible();
      const header = page.getByRole("banner");
      const logo = header.getByRole("img", { name: "Gold Summer Store" });
      const headerBox = await header.boundingBox();
      const logoBox = await logo.boundingBox();
      expect(headerBox).not.toBeNull();
      expect(logoBox).not.toBeNull();
      expect(logoBox!.y - headerBox!.y).toBeGreaterThanOrEqual(8);
      expect(
        headerBox!.y + headerBox!.height - logoBox!.y - logoBox!.height,
      ).toBeGreaterThanOrEqual(8);
      expect(
        await page.locator("body").evaluate((el) => el.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (process.env.GOLD_CAPTURE === "1")
        await page.screenshot({
          path: testInfo.outputPath("gold.jpg"),
          fullPage: true,
        });
      const accessibility = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        accessibility.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ).toEqual([]);
      await expect(
        page.getByRole("heading", { name: "Conjunto Borboleta" }),
      ).toBeVisible();
      const expectedMenu = [
        "Home",
        "Semijoias",
        "Acessórios",
        "Masculino",
        "Natura & Avon",
      ];
      const desktopMenu = page.getByRole("navigation", {
        name: "Menu principal",
      });
      const mobileMenu = page.getByRole("navigation", {
        name: "Categorias do menu",
      });
      if (width === 390) {
        await page.getByLabel("Abrir menu").click();
        await expect(mobileMenu.getByRole("link")).toHaveText(expectedMenu);
        await page.keyboard.press("Escape");
        await expect(mobileMenu).toBeHidden();
        await page.getByLabel("Abrir menu").click();
      } else {
        await expect(desktopMenu.getByRole("link")).toHaveText(expectedMenu);
      }
      await (width === 390 ? mobileMenu : desktopMenu)
        .getByRole("link", { name: "Natura & Avon", exact: true })
        .click();
      await expect(page).toHaveURL(/\/catalogo\?linha=natura-avon$/);
      await expect(
        page.getByRole("heading", { name: "Natura & Avon", exact: true }),
      ).toBeVisible();
      if (width === 390) {
        await expect(
          page.getByLabel("Buscar por nome ou referência"),
        ).toBeHidden();
        await page.getByRole("button", { name: "Abrir filtros" }).click();
        await expect(page.getByRole("dialog", { name: "Filtros" })).toBeVisible();
      } else {
        await expect(
          page.getByRole("button", { name: "Abrir filtros" }),
        ).toBeHidden();
        const sidebar = await page
          .getByRole("complementary", { name: "Filtros do catálogo" })
          .boundingBox();
        const results = await page.locator(".catalog-results").boundingBox();
        expect(sidebar!.x + sidebar!.width).toBeLessThan(results!.x);
      }
      await expect(
        page.getByRole("combobox", { name: "Categoria" }).locator("option"),
      ).toHaveText(["Todas", "Avon", "Natura"]);
      await page.goto("/");
      await page
        .getByRole("region", { name: "Explore por categoria" })
        .getByRole("link", { name: "Brincos", exact: true })
        .click();
      if (width === 390)
        await page.getByRole("button", { name: "Abrir filtros" }).click();
      await expect(
        page.getByRole("combobox", { name: "Categoria", exact: true }),
      ).toHaveValue("brincos");
      await page
        .getByLabel("Buscar por nome ou referência")
        .fill("sem registro encontrado xyz");
      await page.getByRole("button", { name: "Aplicar filtros" }).click();
      await expect(
        page.getByRole("heading", { name: "Nenhum acessório encontrado" }),
      ).toBeVisible();
      await expect(page).toHaveURL(/q=sem\+registro\+encontrado\+xyz/);
      if (width === 390) {
        await expect(page.getByRole("dialog")).toBeHidden();
        await page.getByRole("button", { name: "Abrir filtros" }).click();
      }
      await expect(page.getByLabel("Buscar por nome ou referência")).toHaveValue(
        "sem registro encontrado xyz",
      );
    },
  );
}
test("links antigos de Natura e Avon abrem o catálogo conjunto com filtros por marca", async ({
  page,
}) => {
  for (const brand of ["natura", "avon"]) {
    await page.goto("/catalogo?linha=" + brand);
    await expect(
      page.getByRole("heading", { name: "Natura & Avon", exact: true }),
    ).toBeVisible();
    const category = page.getByRole("combobox", { name: "Categoria", exact: true });
    await expect(category.locator("option")).toHaveText(["Todas", "Avon", "Natura"]);
    await category.selectOption(brand);
    await page.getByRole("button", { name: "Aplicar filtros" }).click();
    await expect(page).toHaveURL(new RegExp("linha=natura-avon.*categoria=" + brand));
    await expect(category).toHaveValue(brand);
    await page.getByRole("link", { name: "Limpar", exact: true }).click();
    await expect(page).toHaveURL(/\/catalogo\?linha=natura-avon$/);
    await expect(category).toHaveValue("");
  }
});
test("modal dos filtros fecha, devolve o foco e acompanha a largura da tela", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("/catalogo?linha=natura#filtros");
  const modal = page.getByRole("dialog", { name: "Filtros" });
  const trigger = page.getByRole("button", { name: "Abrir filtros" });
  await expect(modal).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(accessibility.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Fechar filtros" }).click();
  await expect(modal).toBeHidden();
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  await trigger.click();
  await page.getByRole("button", { name: "Fechar filtros" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(modal.getByRole("link", { name: "Limpar" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Fechar filtros" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.mouse.click(4, 4);
  await expect(modal).toBeHidden();
  await page.goto("/catalogo#filtros");
  await expect(modal).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Buscar por nome ou referência")).toBeVisible();
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  await page.goto("/catalogo?linha=natura&q=teste");
  await page.getByRole("link", { name: "Limpar", exact: true }).click();
  await expect(page).toHaveURL(/\/catalogo\?linha=natura-avon$/);
  await page.setViewportSize({ width: 390, height: 640 });
  await expect(page.getByLabel("Buscar por nome ou referência")).toBeHidden();
  await trigger.click();
  await expect(modal).toBeVisible();
  await page.getByLabel("Buscar por nome ou referência").fill("busca temporária");
  await modal.getByRole("link", { name: "Limpar" }).click();
  await expect(modal).toBeHidden();
  await trigger.click();
  await expect(page.getByLabel("Buscar por nome ou referência")).toHaveValue("");
  expect(
    await page.locator("body").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("estados vazios, validação e rotas protegidas", async ({
  page,
  request,
}) => {
  await page.goto("/sacola");
  await expect(
    page.getByRole("heading", { name: "Sua sacola está vazia" }),
  ).toBeVisible();
  await page.goto("/favoritos");
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(page.getByRole("link", {name:"Favoritos",exact:true})).toHaveCount(0);
  await page.goto("/solicitacao?s=1:produto.100");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "link é inválido",
  );
  await expect(page.locator("meta[name=robots]")).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  expect((await request.get("/api/catalogo?ids=<x>")).status()).toBe(400);
  expect((await request.get("/produto/rascunho")).status()).toBe(404);
  expect((await request.get("/media/rascunho")).status()).toBe(404);
  // The admin loading boundary permits Next.js to stream the redirect.
  await page.goto("/admin/previa/rascunho");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", {name:"Gold Admin",exact:true})).toBeVisible();
  await expect(page.getByText(/Pré-visualização privada/)).toHaveCount(0);
});
