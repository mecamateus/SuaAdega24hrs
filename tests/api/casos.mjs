// Testes de contrato da API REST (PostgREST/Supabase) contra a especificação docs/api/openapi.json.
// Módulo sem dependências de Node: roda no `node --test` (tests/api/api.test.mjs) e também no navegador.
// Só usa a chave PUBLICÁVEL (a mesma que vai no site) e nenhum caso altera dados: as escritas devem ser barradas.

export function casos({ get, post, patch }) {
  const negado = (r) => [401, 403, 404].includes(r.status) || r.json?.code === "42501";
  return [
    {
      nome: "catálogo público: GET /produtos devolve produtos com preço",
      rota: "GET /produtos",
      async executar(ok) {
        const r = await get("/produtos?select=id,nome,preco&ativo=eq.true&limit=5");
        ok(r.status === 200, `status ${r.status}`);
        ok(r.json.length === 5 && r.json.every((p) => typeof p.preco === "number"), "5 produtos com preço numérico");
      },
    },
    {
      nome: "rede de lojas: GET /lojas traz a matriz e as filiais",
      rota: "GET /lojas",
      async executar(ok) {
        const r = await get("/lojas?select=slug,tipo");
        ok(r.status === 200, `status ${r.status}`);
        ok(r.json.some((l) => l.tipo === "matriz") && r.json.filter((l) => l.tipo === "filial").length >= 3, "1 matriz e 3+ filiais");
      },
    },
    {
      nome: "vitrine de ofertas: GET /promocoes_vigentes responde com lotes restantes",
      rota: "GET /promocoes_vigentes",
      async executar(ok) {
        const r = await get("/promocoes_vigentes?select=preco,restantes&limit=5");
        ok(r.status === 200, `status ${r.status}`);
        ok(r.json.every((p) => p.restantes > 0), "só promoções com unidades restantes");
      },
    },
    {
      nome: "pedidos são privados: GET /pedidos sem login é barrado",
      rota: "GET /pedidos",
      async executar(ok) {
        const r = await get("/pedidos?select=id&limit=1");
        ok(negado(r) || (r.status === 200 && r.json.length === 0), `status ${r.status}`);
      },
    },
    {
      nome: "cadastro protegido: POST /produtos sem login é barrado",
      rota: "POST /produtos",
      async executar(ok) {
        const r = await post("/produtos", { nome: "Produto invasor", preco: 1 });
        ok(negado(r), `status ${r.status} ${r.json?.code ?? ""}`);
      },
    },
    {
      nome: "preço protegido: PATCH /produtos sem login não altera nada",
      rota: "PATCH /produtos",
      async executar(ok) {
        const alvo = (await get("/produtos?select=id,preco&limit=1")).json[0];
        const r = await patch(`/produtos?id=eq.${alvo.id}`, { preco: 0.01 });
        ok(negado(r) || (r.status === 200 && r.json.length === 0), `status ${r.status}`);
        const depois = (await get(`/produtos?select=preco&id=eq.${alvo.id}`)).json[0];
        ok(depois.preco === alvo.preco, "preço continua o mesmo");
      },
    },
    {
      nome: "regra no banco via API: criar_pedido recusa filial inexistente",
      rota: "POST /rpc/criar_pedido",
      async executar(ok) {
        const r = await post("/rpc/criar_pedido", {
          p_tenant_slug: "loja-modelo", p_loja_slug: "filial-que-nao-existe", p_canal: "site",
          p_itens: [], p_forma_pagamento: "pix",
        });
        ok(r.status === 400 && /Filial não encontrada/.test(r.json.message), `status ${r.status} ${r.json?.message ?? ""}`);
      },
    },
    {
      nome: "regra no banco via API: a matriz não vende online",
      rota: "POST /rpc/criar_pedido",
      async executar(ok) {
        const r = await post("/rpc/criar_pedido", {
          p_tenant_slug: "loja-modelo", p_loja_slug: "matriz", p_canal: "site", p_itens: [], p_forma_pagamento: "pix",
        });
        ok(r.status === 400 && /matriz não vende online/.test(r.json.message), `status ${r.status} ${r.json?.message ?? ""}`);
      },
    },
    {
      nome: "pagamento só pelo servidor: POST /rpc/registrar_pagamento é negado ao navegador",
      rota: "POST /rpc/registrar_pagamento",
      async executar(ok) {
        const r = await post("/rpc/registrar_pagamento", { p_pedido: crypto.randomUUID(), p_gateway: "x", p_gateway_id: "x", p_aprovado: true });
        ok(negado(r), `status ${r.status} ${r.json?.code ?? ""}`);
      },
    },
    {
      nome: "dados de demonstração protegidos: POST /rpc/demo_reiniciar é negado",
      rota: "POST /rpc/demo_reiniciar",
      async executar(ok) {
        const r = await post("/rpc/demo_reiniciar", {});
        ok(negado(r), `status ${r.status} ${r.json?.code ?? ""}`);
      },
    },
    {
      nome: "modelo documental: POST /rpc/produtos_por_ficha busca pelo conteúdo do documento",
      rota: "POST /rpc/produtos_por_ficha",
      async executar(ok) {
        const r = await post("/rpc/produtos_por_ficha?select=slug,ficha", { p_tenant: "loja-modelo", p_filtro: { uvas: ["Malbec"] }, p_categoria: "vinhos" });
        ok(r.status === 200, `status ${r.status}`);
        ok(r.json.length >= 2 && r.json.every((p) => p.ficha.uvas.includes("Malbec")), "só vinhos com Malbec na lista de uvas");
      },
    },
    {
      nome: "modelo documental: POST /rpc/facetas_ficha agrega os campos da ficha",
      rota: "POST /rpc/facetas_ficha",
      async executar(ok) {
        const r = await post("/rpc/facetas_ficha", { p_tenant: "loja-modelo", p_categoria: "vinhos" });
        ok(r.status === 200, `status ${r.status}`);
        ok(r.json.some((f) => f.chave === "pais" && f.valor === "Chile" && f.total > 0), "faceta país = Chile com contagem");
      },
    },
    {
      nome: "log de eventos é privado: GET /eventos sem login não devolve nada",
      rota: "GET /eventos",
      async executar(ok) {
        const r = await get("/eventos?select=id&limit=1");
        ok(negado(r) || (r.status === 200 && r.json.length === 0), `status ${r.status}`);
      },
    }
  ];
}

/** Cliente HTTP mínimo para a API (fetch puro). */
export function cliente(url, chave) {
  const req = async (metodo, caminho, corpo) => {
    const r = await fetch(url + "/rest/v1" + caminho, {
      method: metodo,
      headers: { apikey: chave, "Content-Type": "application/json", Prefer: "return=representation" },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const texto = await r.text();
    let json = null;
    try { json = JSON.parse(texto); } catch {}
    return { status: r.status, json };
  };
  return { get: (c) => req("GET", c), post: (c, b) => req("POST", c, b), patch: (c, b) => req("PATCH", c, b) };
}

/** Confere se a rota está documentada na especificação OpenAPI. */
export function documentada(spec, rota) {
  const [metodo, caminho] = rota.split(" ");
  return Boolean(spec.paths?.[caminho]?.[metodo.toLowerCase()]);
}
