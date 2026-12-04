/* =====================================================================
   PIXEL DA META — Carreira Visual
   Um arquivo só para o site inteiro. Para trocar de pixel, mude o ID
   na linha PIXEL_ID e pronto: vale para todas as páginas.

   Como funciona
   • O pixel só é carregado DEPOIS que a pessoa aceita os cookies (LGPD).
     Antes disso, nada da Meta é baixado nem enviado.
   • A escolha vale para o domínio inteiro: quem aceitou na home não é
     perguntado de novo nas landing pages, e vice-versa.
   • A plataforma e o Ateliê já têm aviso próprio (data-aviso="proprio"
     na tag do script). Nas outras páginas este arquivo mostra um aviso
     discreto no rodapé da tela.

   Eventos enviados para a Meta
   • PageView          toda página
   • ViewContent       landing pages de produto (com o nome do produto)
   • InitiateCheckout  clique em link de checkout (Hotmart, Kirvano, Kiwify…)
   • Contact           clique em link de WhatsApp

   A compra (Purchase) acontece dentro da Hotmart / Kirvano, fora do site.
   Para a Meta enxergar as vendas, cadastre este mesmo ID lá também.
   ===================================================================== */
(function () {
  "use strict";
  if (window.CVPixel) return;                       // nunca carrega duas vezes

  var PIXEL_ID = "725609506895797";                 // pixel "PRESET FUJI"
  var CHAVE    = "cv-privacidade";                  // mesma chave do aviso da plataforma
  var ACEITO   = "ok";
  var RECUSADO = "min";

  /* Nome de cada produto como vai aparecer nos relatórios da Meta.
     A chave é o nome da pasta (o endereço da página). */
  var PRODUTOS = {
    "mentoria-direcao":                   "Mentoria Direção",
    "domine-sua-fuji":                    "Domine Sua Fuji",
    "domine-sua-fuji2":                   "Domine Sua Fuji",
    "fotografia-para-iniciantes":         "Fotografia para Iniciantes",
    "janela-de-oportunidade":             "Janela de Oportunidade",
    "quadros-lucrativos":                 "Quadros Lucrativos",
    "o-que-fica":                         "O Que Fica",
    "lap":                                "Técnica LAP",
    "corre-y-cria":                       "Corre y Cria",
    "masterclass-documentario-esportivo": "Masterclass Documentário Esportivo",
    "presets-fuji":                       "Presets Fuji",
    "vintagefilm":                        "VintageFilm LUTs",
    "atelie-prado":                       "Ateliê Prado"
  };

  /* Plataformas de pagamento: qualquer link para elas conta como início de compra. */
  var CHECKOUT = /(^|\.)(hotmart\.com|kirvano\.com|kiwify\.com\.br|kiwify\.app|eduzz\.com|ticto\.app|greenn\.com\.br|perfectpay\.com\.br|monetizze\.com\.br|buy\.stripe\.com|mercadopago\.com\.br)$/i;
  var ZAP      = /(^|\.)(wa\.me|whatsapp\.com)$/i;

  var script  = document.currentScript;
  var avisoProprio = !!(script && script.getAttribute("data-aviso") === "proprio");
  var pasta   = (location.pathname.split("/")[1] || "").toLowerCase();
  var produto = PRODUTOS[pasta] || "";
  var ligado  = false;     // pixel carregado nesta página
  var pausado = false;     // pessoa recusou depois de ter aceitado

  function ler()      { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
  function gravar(v)  { try { localStorage.setItem(CHAVE, v); } catch (e) {} }
  function apagar()   { try { localStorage.removeItem(CHAVE); } catch (e) {} }

  /* ---------- carrega o pixel (código oficial da Meta) ---------- */
  function ligar() {
    if (ligado) {
      if (pausado && window.fbq) { window.fbq("consent", "grant"); pausado = false; }
      return;
    }
    ligado = true;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
    if (produto) window.fbq("track", "ViewContent", { content_name: produto, content_type: "product" });
  }

  function pausar() {
    if (ligado && window.fbq && !pausado) { window.fbq("consent", "revoke"); pausado = true; }
  }

  /* ---------- cliques em checkout e WhatsApp ---------- */
  function classificar(href) {
    var u;
    try { u = new URL(href, location.href); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    if (CHECKOUT.test(u.hostname)) return "checkout";
    if (ZAP.test(u.hostname))      return "zap";
    return null;
  }

  var ultimos = {};
  function disparar(tipo, url) {
    if (!ligado || pausado || !window.fbq) return false;
    var chave = tipo + "|" + url, agora = Date.now();
    if (ultimos[chave] && agora - ultimos[chave] < 2000) return false;   // clique duplo / link + window.open
    ultimos[chave] = agora;
    var dados = produto ? { content_name: produto } : {};
    window.fbq("track", tipo === "checkout" ? "InitiateCheckout" : "Contact", dados);
    return true;
  }

  document.addEventListener("click", function (e) {
    if (!ligado || pausado) return;
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var tipo = classificar(a.href);
    if (!tipo || !disparar(tipo, a.href)) return;

    /* Link que abre na mesma aba: segura a troca de página por um instante
       para o evento chegar na Meta antes de a página sumir. */
    var mesmaAba = !a.target || a.target === "_self";
    var cliqueSimples = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (mesmaAba && cliqueSimples && !e.defaultPrevented && !a.hasAttribute("download")) {
      e.preventDefault();
      var destino = a.href;
      setTimeout(function () { location.href = destino; }, 350);
    }
  }, false);

  /* Páginas que abrem o WhatsApp ou o checkout por código (sem link). */
  var abrirOriginal = window.open;
  window.open = function (url) {
    try {
      if (url) {
        var tipo = classificar(String(url));
        if (tipo) disparar(tipo, new URL(String(url), location.href).href);
      }
    } catch (e) {}
    return abrirOriginal.apply(window, arguments);
  };

  /* ---------- aviso de cookies (só nas páginas sem aviso próprio) ---------- */
  var aviso = null;

  function estilo() {
    if (document.getElementById("cvpx-estilo")) return;
    var css =
      ".cvpx{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:540px;margin:0 auto;" +
      "box-sizing:border-box;padding:18px 20px;border-radius:14px;background:#111;color:#f2f2f0;" +
      "border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 50px -12px rgba(0,0,0,.55);" +
      "font:400 14px/1.5 system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;" +
      "opacity:0;transform:translateY(14px);transition:opacity .35s ease,transform .35s ease;text-align:left}" +
      ".cvpx.on{opacity:1;transform:none}" +
      ".cvpx p{margin:0 0 14px;color:inherit;font:inherit}" +
      ".cvpx a{color:#fff;text-decoration:underline;text-underline-offset:2px}" +
      ".cvpx-btns{display:flex;flex-wrap:wrap;gap:10px}" +
      ".cvpx button{appearance:none;-webkit-appearance:none;cursor:pointer;margin:0;border-radius:999px;" +
      "padding:10px 18px;font:600 13.5px/1 system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;letter-spacing:0;text-transform:none;" +
      "border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff}" +
      ".cvpx button.cvpx-sim{background:#fff;color:#111;border-color:#fff}" +
      ".cvpx button:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
      "@media(min-width:720px){.cvpx{left:24px;right:auto;bottom:24px;margin:0}}" +
      "@media(prefers-reduced-motion:reduce){.cvpx{transition:none}}";
    var s = document.createElement("style");
    s.id = "cvpx-estilo";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function mostrarAviso(agora) {
    if (aviso) { aviso.classList.add("on"); return; }
    estilo();
    aviso = document.createElement("div");
    aviso.className = "cvpx";
    aviso.setAttribute("role", "dialog");
    aviso.setAttribute("aria-label", "Aviso de privacidade");
    aviso.innerHTML =
      '<p>Usamos cookies e o pixel da Meta para medir nossos anúncios e melhorar sua experiência. ' +
      'Nada é ativado sem a sua permissão. <a href="/privacidade">Política de Privacidade</a></p>' +
      '<div class="cvpx-btns">' +
        '<button type="button" class="cvpx-sim" data-cvpx="' + ACEITO + '">Aceitar</button>' +
        '<button type="button" data-cvpx="' + RECUSADO + '">Só o essencial</button>' +
      '</div>';
    aviso.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-cvpx]") : null;
      if (b) api.consentir(b.getAttribute("data-cvpx"));
    });
    document.body.appendChild(aviso);
    setTimeout(function () { if (aviso) aviso.classList.add("on"); }, agora ? 30 : 1200);
  }

  function fecharAviso() {
    if (!aviso) return;
    var el = aviso; aviso = null;
    el.classList.remove("on");
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 400);
  }

  /* ---------- o que as páginas podem chamar ---------- */
  var api = {
    /* chamado pelos botões de aviso: "ok" = aceitou, "min" = só o essencial */
    consentir: function (valor) {
      var v = valor === ACEITO ? ACEITO : RECUSADO;
      gravar(v);
      if (v === ACEITO) ligar(); else pausar();
      fecharAviso();
    },
    /* "rever minha escolha": apaga e mostra o aviso de novo */
    reabrir: function () {
      apagar();
      mostrarAviso(true);
    },
    estado: function () { return ler(); },
    id: PIXEL_ID
  };
  window.CVPixel = api;

  /* se a pessoa decidir em outra aba, esta acompanha */
  window.addEventListener("storage", function (e) {
    if (e.key !== CHAVE) return;
    if (e.newValue === ACEITO) ligar();
    else if (e.newValue === RECUSADO) pausar();
  });

  /* ---------- início ---------- */
  var escolha = ler();
  if (escolha === ACEITO) {
    ligar();
  } else if (!escolha && !avisoProprio) {
    if (document.body) mostrarAviso(false);
    else document.addEventListener("DOMContentLoaded", function () { mostrarAviso(false); });
  }
})();
