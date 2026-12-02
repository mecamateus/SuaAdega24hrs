import { expect, test, type Page } from "@playwright/test";

const maior18 = async (page: Page) => page.addInitScript(() => localStorage.setItem("sa24:maior18", "sim"));

/** Login por perfil (modo apresentação): um clique, sem senha. */
async function entrar(page: Page, perfil: string, destino: RegExp) {
  await page.goto("/login");
  await page.getByText(perfil).click();
  await expect(page).toHaveURL(destino);
}

test.describe("Loja online", () => {
  test("verificação de idade bloqueia a loja até o cliente confirmar", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("dialog")).toContainText("Você tem 18 anos ou mais?");
    await page.getByRole("button", { name: "Sim, tenho" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("buscar um produto e apagar a busca volta para a vitrine", async ({ page }) => {
    await maior18(page);
    await page.goto("/");
    const busca = page.getByRole("searchbox").first();
    await busca.fill("heineken");
    await busca.press("Enter");
    await expect(page).toHaveURL(/\/busca\?q=heineken/);
    await busca.fill("");
    await expect(page).toHaveURL(/\/$/);
  });

  test("filtro pela ficha técnica (documento JSONB) e ficha na página do produto", async ({ page }) => {
    await maior18(page);
    await page.goto("/categoria/vinhos");
    await page.getByRole("navigation", { name: "Filtrar pela ficha técnica" }).getByRole("link", { name: /^Argentina/ }).click();
    await expect(page).toHaveURL(/f=/);
    await expect(page.getByText("2 produtos")).toBeVisible();
    await page.getByText("Alamos Malbec 750ml").click();
    const ficha = page.getByRole("region", { name: "Ficha técnica" });
    await expect(ficha).toContainText("Malbec");
    await expect(ficha).toContainText("Mendoza");
  });

  test("o carrinho é separado por filial", async ({ page }) => {
    await maior18(page);
    await page.goto("/f/savassi");
    await page.locator("button[aria-label^='Adicionar']").first().click();
    await page.goto("/carrinho");
    await expect(page.getByText("Ir para o pagamento")).toBeVisible();
    await page.goto("/f/pampulha");
    await page.goto("/carrinho");
    await expect(page.getByText("Ir para o pagamento")).toHaveCount(0);
  });

  test("checkout com Pix gera o QR Code e, pago, abre o WhatsApp da filial", async ({ page, context }) => {
    await maior18(page);
    await page.goto("/f/savassi");
    const adicionar = page.locator("button[aria-label^='Adicionar']");
    for (let i = 0; i < 4; i++) await adicionar.nth(i).click();
    await page.goto("/carrinho");
    await page.fill("input[name=nome]", "Cliente Teste");
    await page.fill("input[name=telefone]", "31988887777");
    await page.fill("input[name=logradouro]", "Rua Pernambuco");
    await page.fill("input[name=numero]", "100");
    await page.fill("input[name=bairro]", "Savassi");
    await page.getByText("Ir para o pagamento").click();
    await expect(page).toHaveURL(/\/pedido\//);
    const pix = await page.locator("input[readonly]").first().inputValue();
    expect(pix.startsWith("000201")).toBeTruthy(); // BR Code do Pix
    // não sai para a internet: responde o WhatsApp localmente e só confere o link montado
    await context.route(/wa\.me|whatsapp\.com/, (r) => r.fulfill({ body: "whatsapp" }));
    const [whats] = await Promise.all([context.waitForEvent("page"), page.getByText("Já paguei").click()]);
    await expect(page.getByText("Pagamento aprovado")).toBeVisible();
    await whats.waitForURL(/wa\.me|whatsapp/);
    expect(decodeURIComponent(whats.url())).toMatch(/em preparação|Pedido/i);
  });
});

test.describe("Área da empresa", () => {
  test("admin da matriz entra sem senha e vê a rede inteira", async ({ page }) => {
    await entrar(page, "Admin da matriz", /\/matriz/);
    await expect(page.getByRole("heading", { name: "Visão geral da rede" })).toBeVisible();
    await page.goto("/matriz/filiais");
    for (const f of ["Savassi", "Pampulha", "Centro"]) await expect(page.getByText(new RegExp(f)).first()).toBeVisible();
  });

  test("a filial pede reposição e a matriz aprova o envio", async ({ browser }) => {
    const filial = await (await browser.newContext()).newPage();
    await entrar(filial, "Filial Savassi", /\/admin/);
    await filial.goto("/admin/estoque?filtro=baixo");
    await filial.getByRole("button", { name: /Enviar para a matriz/ }).click();
    await expect(filial.getByText(/Solicitação enviada/)).toBeVisible();

    const matriz = await (await browser.newContext()).newPage();
    await entrar(matriz, "Admin da matriz", /\/matriz/);
    await matriz.goto("/matriz/reposicao");
    const aprovar = matriz.locator("button:has-text('Aprovar e enviar'), button:has-text('Enviar parcial')").first();
    await expect(aprovar).toBeVisible();
    await aprovar.click();
    await expect(matriz.getByText(/enviad/i).first()).toBeVisible();
  });

  test("a filial não acessa o painel da matriz", async ({ page }) => {
    await entrar(page, "Filial Savassi", /\/admin/);
    await page.goto("/matriz");
    await expect(page).not.toHaveURL(/\/matriz$/);
  });

  test("relatórios da matriz mostram o ranking de produtos e de filiais", async ({ page }) => {
    await entrar(page, "Admin da matriz", /\/matriz/);
    await page.goto("/matriz/relatorios?periodo=30");
    await expect(page.getByRole("heading", { name: "Top 10 produtos mais vendidos" })).toBeVisible();
    await expect(page.locator("ol li")).not.toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Ranking de filiais" })).toBeVisible();
    const [csv] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "CSV" }).nth(1).click()]);
    expect(csv.suggestedFilename()).toBe("rede-30d-ranking-produtos.csv");
  });

  test("na apresentação, o botão Abrir o caixa entra direto na tela de venda do PDV", async ({ page }) => {
    await page.goto("/apresentacao");
    await page.getByRole("link", { name: "Abrir o caixa (PDV)" }).click();
    await expect(page).toHaveURL(/\/pdv$/);
    await expect(page.getByText("Finalizar venda")).toBeVisible();
  });
});

test("Pix na demonstração: chegou à etapa final, o pagamento é aprovado sozinho", async ({ page }) => {
  await maior18(page);
  await page.goto("/f/centro");
  const adicionar = page.locator("button[aria-label^='Adicionar']");
  for (let i = 0; i < 4; i++) await adicionar.nth(i).click();
  await page.goto("/carrinho");
  await page.getByText("Retirar na loja").click();
  await page.fill("input[name=nome]", "Cliente Teste");
  await page.fill("input[name=telefone]", "31988887777");
  await page.getByText("Ir para o pagamento").click();
  await expect(page).toHaveURL(/\/pedido\//);
  await expect(page.getByText("Pagamento aprovado")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Enviar pedido no WhatsApp da loja")).toBeVisible();
});

test("página comercial mostra a proposta, os passos do cliente e os planos", async ({ page }) => {
  await page.goto("/para-sua-adega");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("24 horas");
  await expect(page.getByText("Pix com QR Code na hora")).toBeAttached();
  for (const plano of ["Loja", "Rede", "Rede+"]) await expect(page.getByRole("heading", { name: plano, exact: true })).toBeAttached();
  await expect(page.getByText("R$ 149")).toHaveCount(0); // sem preços
  await expect(page.getByRole("link", { name: "Entrar em contato" }).first()).toHaveAttribute("href", /\/para-sua-adega\/contato\?plano=Loja/);
});

test("formulário de contato valida os campos e prepara o e-mail", async ({ page }) => {
  await page.goto("/para-sua-adega/contato?plano=Rede");
  await expect(page.locator("select[name=plano]")).toHaveValue("Rede");
  await page.fill("input[name=nome]", "Ricardo Almeida");
  await page.fill("input[name=email]", "ricardo@adega.com.br");
  await page.fill("input[name=telefone]", "31 9");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Informe um telefone com DDD.")).toBeVisible();
  await page.fill("input[name=telefone]", "(31) 98888-7777");
  // sem serviço de e-mail configurado no teste, o formulário prepara o e-mail do visitante já preenchido
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Quase lá!")).toBeVisible();
  const href = await page.getByRole("link", { name: "Abrir meu e-mail" }).getAttribute("href");
  expect(href).toContain("mailto:contato.mateusafonso@gmail.com");
  expect(decodeURIComponent(href!)).toContain("Plano de interesse: Rede");
});
