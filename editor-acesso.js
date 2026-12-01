// ============================================================
//  ACESSO ESCONDIDO AO PAINEL
//  - Clique 5 vezes seguidas no título do cardápio (ou abra o site com #editar no final do endereço).
//  - O painel abre por cima da página, sem sair dela. O código do painel só é baixado nesse momento.
//  - Se existir um rascunho (mudanças ainda não publicadas), aparece uma faixa avisando — só para o dono.
// ============================================================
(function () {
  "use strict";
  var CHAVE = "moranguinho-rascunho-v1";
  var quadro = null;

  function abrir() {
    if (quadro) return;
    quadro = document.createElement("iframe");
    quadro.src = "admin/index.html";
    quadro.title = "Painel de edição";
    quadro.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99999;background:#f6f2f3";
    document.body.appendChild(quadro);
    document.body.style.overflow = "hidden";
  }
  function fechar() {
    if (!quadro) return;
    quadro.remove(); quadro = null;
    document.body.style.overflow = "";
    try { history.replaceState(null, "", location.pathname + location.search); } catch (_) { /* ok */ }
    location.reload();   // mostra o rascunho atualizado
  }
  window.addEventListener("message", function (e) {
    if ((e.origin === location.origin || location.origin === "null") && e.data && e.data.tipo === "fechar-editor") fechar();
  });

  document.addEventListener("DOMContentLoaded", function () {
    var titulo = document.querySelector(".hero h1");
    var cliques = 0, relogio;
    if (titulo) titulo.addEventListener("click", function () {
      cliques++;
      clearTimeout(relogio);
      relogio = setTimeout(function () { cliques = 0; }, 3000);
      if (cliques >= 5) { cliques = 0; abrir(); }
    });
    if (location.hash === "#editar") abrir();

    var temRascunho = false;
    try { temRascunho = !!localStorage.getItem(CHAVE); } catch (_) { /* ok */ }
    if (!temRascunho) return;

    // Se o site já foi atualizado com as mesmas mudanças, o rascunho some sozinho.
    function canonico(v) {
      if (Array.isArray(v)) return "[" + v.map(canonico).join(",") + "]";
      if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + canonico(v[k]); }).join(",") + "}";
      return JSON.stringify(v);
    }
    function resumo(d) { return canonico({ categorias: d.categorias, produtos: d.produtos, config: d.config }); }
    fetch("dados/dados.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (publicado) {
        var rascunho = JSON.parse(localStorage.getItem(CHAVE));
        if (publicado && rascunho && rascunho.dados && resumo(publicado) === resumo(rascunho.dados)) {
          localStorage.removeItem(CHAVE);
          location.reload();
        }
      })
      .catch(function () { /* sem internet ou arquivo local: mantém o rascunho */ });

    var faixa = document.createElement("div");
    faixa.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9000;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:10px 14px;background:#2a1f22;color:#fff;font:14px/1.4 system-ui,sans-serif";
    faixa.innerHTML = '<span>Você está vendo um <b>rascunho</b> (só aparece neste aparelho).</span>';
    function botao(texto, aoClicar) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = texto;
      b.style.cssText = "cursor:pointer;border:0;border-radius:8px;padding:7px 12px;font:600 14px system-ui,sans-serif;background:#fff;color:#2a1f22";
      b.addEventListener("click", function () { aoClicar(b); });
      faixa.appendChild(b);
    }
    botao("Abrir painel", abrir);
    var pronto = false;
    botao("Descartar rascunho", function (b) {
      if (!pronto) { pronto = true; b.textContent = "Clique de novo para descartar"; setTimeout(function () { pronto = false; b.textContent = "Descartar rascunho"; }, 3000); return; }
      try { localStorage.removeItem(CHAVE); } catch (_) { /* ok */ }
      location.reload();
    });
    document.body.appendChild(faixa);
  });
})();
