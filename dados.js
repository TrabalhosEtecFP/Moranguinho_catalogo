// ============================================================
//  CARREGAMENTO DOS DADOS DO CARDÁPIO
//  0) rascunho do painel (só para o dono)  ->  1) arquivo dados/dados.json  ->  2) última cópia salva no navegador  ->  3) dados-padrao.js
// ============================================================
const CACHE_DADOS = "moranguinho-dados-v2";

async function lerDados() {
  const ctrl = new AbortController();
  const limite = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch("dados/dados.json", { cache: "no-cache", signal: ctrl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    return {
      categorias: d.categorias,
      produtos: d.produtos.filter((p) => p.ativo !== false),   // escondidos não aparecem
      config: d.config || {},
    };
  } finally {
    clearTimeout(limite);
  }
}

// Rascunho criado pelo painel (só existe no navegador de quem editou; visitantes nunca têm)
function lerRascunho() {
  try {
    const r = JSON.parse(localStorage.getItem("moranguinho-rascunho-v1"));
    if (r && r.dados && Array.isArray(r.dados.categorias) && Array.isArray(r.dados.produtos)) {
      window.MORANGUINHO_RASCUNHO = { fotos: r.fotos || {} };
      return {
        categorias: r.dados.categorias,
        produtos: r.dados.produtos.filter((p) => p.ativo !== false),
        config: r.dados.config || {},
      };
    }
  } catch (_) { /* sem rascunho */ }
  return null;
}

async function carregarDados() {
  const rascunho = lerRascunho();
  if (rascunho) return rascunho;
  let dados = null;
  try {
    dados = await lerDados();
    if (dados) {
      try { localStorage.setItem(CACHE_DADOS, JSON.stringify(dados)); } catch (_) { /* ok */ }
    }
  } catch (_) { /* tenta o plano B */ }

  if (!dados) {
    try { dados = JSON.parse(localStorage.getItem(CACHE_DADOS)); } catch (_) { /* ok */ }
  }
  if (!dados || !dados.categorias || !dados.produtos) dados = window.DADOS_PADRAO;
  return dados;
}

// Converte as linhas do banco no formato que o catálogo já usa
function montarCatalogo(dados) {
  const unidades = {}, nomes = {};
  const secoes = dados.categorias
    .slice()
    .sort((a, b) => a.ordem - b.ordem)
    .map((c) => {
      unidades[c.id] = c.unidade || "";
      nomes[c.id] = c.nome;
      const itens = dados.produtos
        .filter((p) => p.categoria_id === c.id)
        .sort((a, b) => a.ordem - b.ordem)
        .map((p) => [
          p.nome,
          p.descricao || "",
          p.preco_antigo == null ? null : Number(p.preco_antigo),
          Number(p.preco),
          p.imagem || "",
        ]);
      return { id: c.id, nome: c.nome, nota: c.nota || "", itens };
    })
    .filter((s) => s.itens.length > 0);   // categoria sem produtos não aparece
  return { secoes, unidades, nomes };
}
