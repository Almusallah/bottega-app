// ============================================================================
//  Bottega — frontend SPA (bilingue IT/EN)
// ============================================================================
const $ = (s, r = document) => r.querySelector(s);
const api = (u, opts) => fetch(u, opts).then((r) => r.json());
const eur = (n) => "€ " + Number(n).toFixed(2).replace(".", ",");
const catClass = (c) =>
  "cat-" + c.toLowerCase().replace(/\s*&\s*/g, "-").replace(/\s+/g, "-");

let PRODUCTS = [];
let CART = JSON.parse(localStorage.getItem("bottega_cart") || "{}"); // {productId: qty}
let VENDORS = [];
let CATS = [];
let activeCat = null;
let lastQuote = null;
let LANG = localStorage.getItem("bottega_lang") || "it";

// ---- i18n -------------------------------------------------------------------
const I18N = {
  announce: {
    it: "Spedizione intelligente: il corriere giusto per ogni CAP d'Italia — anche l'ultima frazione",
    en: "Smart shipping: the right carrier for every Italian postcode — down to the last hamlet",
  },
  brand_sub: { it: "agricoltori & artigiani d'Italia", en: "Italy's farmers & artisans" },
  search_ph: { it: "Cerca prodotti, produttori, territori…", en: "Search products, producers, regions…" },
  sell_btn: { it: "Vendi su Bottega", en: "Sell on Bottega" },
  cart: { it: "Carrello", en: "Cart" },
  hero_eyebrow: { it: "Made in Italy autentico", en: "Authentic Made in Italy" },
  hero_h1: {
    it: "La bottega dei borghi, <em>a casa tua.</em>",
    en: "The village workshop, <em>at your door.</em>",
  },
  hero_p: {
    it: "Ogni prodotto ha un volto, un borgo, una storia. Bottega dà ai piccoli agricoltori e artigiani un canale di vendita nazionale — e sceglie <b>automaticamente</b> il corriere giusto per la tua zona.",
    en: "Every product has a face, a village, a story. Bottega gives small farmers and artisans a national sales channel — and picks the right carrier for your area <b>automatically</b>.",
  },
  hero_cta1: { it: "Scopri i prodotti", en: "Browse products" },
  hero_cta2: { it: "Apri la tua bottega", en: "Open your bottega" },
  badge1: { it: "📯 Ogni CAP d'Italia", en: "📯 Every Italian postcode" },
  badge2: { it: "❄️ Catena del freddo", en: "❄️ Cold chain" },
  badge3: { it: "🚲 Km0 in giornata", en: "🚲 Same-day km-0" },
  float2_t: { it: "Consegna a Solanas", en: "Delivery to Solanas" },
  float2_s: { it: "via Poste Italiane", en: "via Poste Italiane" },
  stat1: { it: "produttori fondatori", en: "founding producers" },
  stat2: { it: "prodotti a catalogo", en: "products listed" },
  stat3: { it: "reti di consegna", en: "delivery networks" },
  stat4: { it: "CAP italiani coperti", en: "Italian postcodes covered" },
  cat_kicker: { it: "Catalogo", en: "Catalogue" },
  cat_h2: { it: "Il banco del mercato", en: "The market stall" },
  cat_p: { it: "Selezione diretta dai produttori, senza intermediari.", en: "Sourced directly from producers, no middlemen." },
  how_kicker: { it: "Logistica", en: "Logistics" },
  how_h2: { it: "La spedizione che ragiona", en: "Shipping that thinks" },
  how_p: {
    it: "Per ogni ordine, Bottega instrada il pacco sul corriere che copre davvero la tua zona.",
    en: "For every order, Bottega routes the parcel to the carrier that truly covers your area.",
  },
  how1_t: { it: "Ultimo miglio, ovunque", en: "Last mile, everywhere" },
  how1_p: {
    it: "Frazioni, isole, montagna: dove gli espressi non arrivano, il pacco viaggia con Poste Italiane — come fa Amazon a Solanas, in Sardegna.",
    en: "Hamlets, islands, mountains: where express couriers don't reach, parcels travel with Poste Italiane — just as Amazon does at Solanas, Sardinia.",
  },
  how2_t: { it: "Catena del freddo", en: "Cold chain" },
  how2_p: {
    it: "Formaggi d'alpeggio, ortaggi appena raccolti: i freschi viaggiano solo su furgoni refrigerati 0–4°C. Se la zona non è coperta, te lo diciamo prima.",
    en: "Alpine cheeses, just-picked vegetables: fresh goods travel only in 0–4°C refrigerated vans. If your area isn't covered, we tell you before you pay.",
  },
  how3_t: { it: "Filiera corta km0", en: "Km-0 short chain" },
  how3_p: {
    it: "Se produttore e cliente sono nella stessa provincia, consegniamo in giornata con la rete locale — al costo più basso possibile.",
    en: "When producer and customer share a province, we deliver same-day through the local network — at the lowest possible cost.",
  },
  ven_kicker: { it: "Produttori", en: "Producers" },
  ven_h2: { it: "I volti dietro ai prodotti", en: "The faces behind the products" },
  ven_p: { it: "Ogni bottega è una famiglia, un laboratorio, un pezzo d'Italia.", en: "Every bottega is a family, a workshop, a piece of Italy." },
  sb_kicker: { it: "Per produttori", en: "For producers" },
  sb_h2: { it: "Sei un agricoltore o un artigiano?", en: "Are you a farmer or an artisan?" },
  sb_p: {
    it: "Pubblica i tuoi prodotti in pochi minuti. Alla logistica pensa Bottega: ogni ordine viene instradato sul corriere più adatto alla destinazione — Poste dove gli espressi non arrivano, freddo per i freschi, km0 quando il cliente è vicino.",
    en: "List your products in minutes. Bottega handles the logistics: every order is routed to the carrier best suited to its destination — Poste where couriers don't reach, cold chain for fresh goods, km-0 when the customer is nearby.",
  },
  step1_t: { it: "1 · Racconta", en: "1 · Tell" }, step1_s: { it: "la tua azienda", en: "your story" },
  step2_t: { it: "2 · Carica", en: "2 · List" }, step2_s: { it: "i prodotti", en: "your products" },
  step3_t: { it: "3 · Vendi", en: "3 · Sell" }, step3_s: { it: "in tutta Italia", en: "across Italy" },
  sb_btn: { it: "Apri la tua bottega →", en: "Open your bottega →" },
  foot_p: {
    it: "Il marketplace che porta i borghi d'Italia a casa tua, con la logistica giusta per ogni territorio.",
    en: "The marketplace that brings Italy's villages to your door, with the right logistics for every territory.",
  },
  foot_buy: { it: "Comprare", en: "Buy" },
  foot_buy1: { it: "Catalogo", en: "Catalogue" }, foot_buy2: { it: "Come funziona", en: "How it works" }, foot_buy3: { it: "Spedizioni", en: "Shipping" },
  foot_sell: { it: "Vendere", en: "Sell" },
  foot_sell1: { it: "Apri la tua bottega", en: "Open your bottega" }, foot_sell2: { it: "Commissioni", en: "Fees" }, foot_sell3: { it: "Logistica", en: "Logistics" },
  foot_co1: { it: "Chi siamo", en: "About us" }, foot_co2: { it: "Contatti", en: "Contact" }, foot_co3: { it: "Investitori", en: "Investors" },
  foot_base: {
    it: "© 2026 Bottega — MVP dimostrativo. Routing corrieri, catalogo e checkout funzionanti.",
    en: "© 2026 Bottega — demo MVP. Carrier routing, catalogue and checkout fully working.",
  },
  drawer_h2: { it: "Il tuo carrello", en: "Your cart" },
  // dynamic
  all: { it: "Tutti", en: "All" },
  add: { it: "+ Aggiungi", en: "+ Add" },
  fresh: { it: "❄️ FRESCO", en: "❄️ FRESH" },
  none_found: { it: "Nessun prodotto trovato.", en: "No products found." },
  empty_cart: { it: "Il carrello è vuoto 🌾", en: "Your cart is empty 🌾" },
  fresh_small: { it: "fresco", en: "fresh" },
  cap_label: { it: "📍 CAP DI CONSEGNA", en: "📍 DELIVERY POSTCODE" },
  cap_ph: { it: "es. 09040 (Solanas), 20121 (Milano)…", en: "e.g. 09040 (Solanas), 20121 (Milan)…" },
  products_row: { it: "Prodotti", en: "Products" },
  shipping_row: { it: "Spedizione", en: "Shipping" },
  total_row: { it: "Totale", en: "Total" },
  checkout_btn: { it: "Vai al checkout", en: "Go to checkout" },
  computing: { it: "Calcolo del corriere migliore…", en: "Finding the best carrier…" },
  zone: { it: "zona", en: "zone" },
  has_fresh: { it: "❄️ contiene freschi", en: "❄️ contains fresh items" },
  delivery_in: { it: "consegna in", en: "delivery in" },
  days: { it: "gg", en: "days" },
  reliability: { it: "affidabilità", en: "reliability" },
  see_alts: { it: "Vedi {n} alternative", en: "See {n} alternatives" },
  weight: { it: "Peso", en: "Weight" },
  add_to_cart: { it: "+ Aggiungi al carrello", en: "+ Add to cart" },
  fresh_tag: { it: "❄️ Fresco — spedito refrigerato", en: "❄️ Fresh — ships refrigerated" },
  checkout: { it: "Checkout", en: "Checkout" },
  name_label: { it: "NOME E COGNOME", en: "FULL NAME" },
  addr_label: { it: "INDIRIZZO", en: "ADDRESS" },
  cap_short: { it: "CAP", en: "POSTCODE" },
  shipped_with: { it: "Spedito con", en: "Shipped with" },
  confirm_order: { it: "Conferma ordine", en: "Confirm order" },
  need_cap: { it: "Inserisci un CAP valido per calcolare la spedizione.", en: "Enter a valid postcode to calculate shipping." },
  fill_fields: { it: "Compila nome e CAP.", en: "Fill in your name and postcode." },
  order_error: { it: "Errore nell'ordine", en: "Order error" },
  order_ok: { it: "✅ Ordine confermato", en: "✅ Order confirmed" },
  thanks: { it: "Grazie", en: "Thank you" },
  order_confirmed: { it: "Ordine <b>{id}</b> confermato.", en: "Order <b>{id}</b> confirmed." },
  will_ship: {
    it: "Sarà spedito con <b>{c}</b> — consegna stimata in <b>{g} giorni</b>.",
    en: "It will ship with <b>{c}</b> — estimated delivery in <b>{g} days</b>.",
  },
  keep_shopping: { it: "Continua lo shopping", en: "Keep shopping" },
  sell_title: { it: "🌾 Apri la tua bottega", en: "🌾 Open your bottega" },
  sell_p: {
    it: "Raccontaci di te. La logistica la gestiamo noi: ogni ordine viene instradato sul corriere giusto per la destinazione.",
    en: "Tell us about yourself. We handle the logistics: every order is routed to the right carrier for its destination.",
  },
  sell_name: { it: "NOME AZIENDA / LABORATORIO", en: "FARM / WORKSHOP NAME" },
  sell_type: { it: "TIPO", en: "TYPE" },
  sell_type_ph: { it: "Agricoltore / Artigiano", en: "Farmer / Artisan" },
  sell_loc: { it: "LOCALITÀ E CAP", en: "TOWN AND POSTCODE" },
  sell_send: { it: "Invia richiesta", en: "Send request" },
  welcome: { it: "Benvenuto in Bottega", en: "Welcome to Bottega" },
  req_ok: { it: "Richiesta ricevuta!", en: "Request received!" },
  req_p: {
    it: "Il nostro team ti contatterà per completare l'onboarding e caricare i primi prodotti.",
    en: "Our team will contact you to complete onboarding and list your first products.",
  },
  close: { it: "Chiudi", en: "Close" },
};
const T = (k, vars) => {
  let s = (I18N[k] || {})[LANG] || (I18N[k] || {}).it || k;
  if (vars) for (const [key, v] of Object.entries(vars)) s = s.replace(`{${key}}`, v);
  return s;
};
const loc = (obj, field) => (LANG === "en" && obj[field + "_en"]) ? obj[field + "_en"] : obj[field];

function applyI18n() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (I18N[k]) el.innerHTML = T(k);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    const k = el.dataset.i18nPh;
    if (I18N[k]) el.placeholder = T(k);
  });
  $("#langBtn").textContent = LANG === "it" ? "EN" : "IT";
}

function setLang(l) {
  LANG = l;
  localStorage.setItem("bottega_lang", l);
  applyI18n();
  renderCats(CATS);
  renderGrid();
  renderVendors(VENDORS);
  if ($("#drawer").classList.contains("open")) renderCart();
}

// ---- Init ------------------------------------------------------------------
async function init() {
  applyI18n();
  const [cats, vendors] = await Promise.all([
    api("/api/categorie"),
    api("/api/vendors"),
    loadProducts(),
  ]);
  CATS = cats; VENDORS = vendors;
  renderCats(cats);
  renderVendors(vendors);
  renderCartBadge();
  wireUI();
}

async function loadProducts() {
  const params = new URLSearchParams();
  if (activeCat) params.set("categoria", activeCat);
  const q = $("#searchInput").value.trim();
  if (q) params.set("q", q);
  PRODUCTS = await api("/api/products?" + params.toString());
  renderGrid();
}

// ---- Catalogo --------------------------------------------------------------
function renderCats(cats) {
  const el = $("#cats");
  el.innerHTML =
    `<button class="cat-chip ${!activeCat ? "active" : ""}" data-cat="">${T("all")}</button>` +
    cats
      .map(
        (c) => `<button class="cat-chip ${activeCat === c ? "active" : ""}" data-cat="${c}">${c}</button>`
      )
      .join("");
  el.querySelectorAll(".cat-chip").forEach((b) =>
    b.addEventListener("click", () => {
      activeCat = b.dataset.cat || null;
      renderCats(cats);
      loadProducts();
    })
  );
}

function renderGrid() {
  const g = $("#grid");
  if (!PRODUCTS.length) {
    g.innerHTML = `<div class="empty">${T("none_found")}</div>`;
    return;
  }
  g.innerHTML = PRODUCTS.map(
    (p) => `
    <div class="card">
      <div class="thumb ${catClass(p.categoria)}" data-open="${p.id}">
        ${p.fresco ? `<span class="fresh-flag">${T("fresh")}</span>` : ""}
        ${p.emoji}
      </div>
      <div class="body">
        <div class="vendor">${p.vendor?.emoji || "🏡"} ${p.vendor?.nome || ""} <span class="v-loc">· ${p.vendor?.localita || ""}</span></div>
        <h3 data-open="${p.id}">${p.nome}</h3>
        <p class="p-desc">${loc(p, "descrizione")}</p>
        <div class="price-row">
          <span class="price">${eur(p.prezzo)}</span>
          <button class="add" data-add="${p.id}">${T("add")}</button>
        </div>
      </div>
    </div>`
  ).join("");
  g.querySelectorAll("[data-add]").forEach((b) =>
    b.addEventListener("click", () => addToCart(b.dataset.add))
  );
  g.querySelectorAll("[data-open]").forEach((b) =>
    b.addEventListener("click", () => openProduct(b.dataset.open))
  );
}

// ---- Produttori ------------------------------------------------------------
function renderVendors(vendors) {
  const el = $("#vendors");
  if (!el) return;
  el.innerHTML = vendors
    .map(
      (v) => `
    <div class="vendor-card">
      <div class="v-avatar">${v.emoji}</div>
      <div>
        <h3>${v.nome}</h3>
        <div class="v-meta">${v.tipo} <span>· ${v.localita}</span></div>
        <p>${loc(v, "storia")}</p>
      </div>
    </div>`
    )
    .join("");
}

// ---- Carrello --------------------------------------------------------------
function saveCart() {
  localStorage.setItem("bottega_cart", JSON.stringify(CART));
  renderCartBadge();
}
function addToCart(id) {
  CART[id] = (CART[id] || 0) + 1;
  saveCart();
  openDrawer();
  renderCart();
}
function setQty(id, q) {
  if (q <= 0) delete CART[id];
  else CART[id] = q;
  saveCart();
  renderCart();
}
function cartLines() {
  return Object.entries(CART)
    .map(([id, qty]) => {
      const p = PRODUCTS.find((x) => x.id === id) || cachedProduct(id);
      return p ? { p, qty } : null;
    })
    .filter(Boolean);
}
const PROD_CACHE = {};
function cachedProduct(id) {
  return PROD_CACHE[id] || null;
}
function renderCartBadge() {
  const n = Object.values(CART).reduce((a, b) => a + b, 0);
  const badge = $("#cartBadge");
  badge.textContent = n;
  badge.style.display = n ? "grid" : "none";
}

async function renderCart() {
  await ensureCartProducts();
  const lines = cartLines();
  const body = $("#cartBody");
  const foot = $("#cartFoot");
  if (!lines.length) {
    body.innerHTML = `<div class="empty">${T("empty_cart")}</div>`;
    foot.innerHTML = "";
    return;
  }
  body.innerHTML = lines
    .map(
      ({ p, qty }) => `
    <div class="cart-item">
      <div class="ci-emoji">${p.emoji}</div>
      <div class="ci-main">
        <h4>${p.nome}</h4>
        <small>${p.vendor?.nome || ""}${p.fresco ? " · ❄️ " + T("fresh_small") : ""}</small>
        <div class="qty">
          <button data-dec="${p.id}">−</button>
          <span>${qty}</span>
          <button data-inc="${p.id}">+</button>
          <span class="ci-price" style="margin-left:auto">${eur(p.prezzo * qty)}</span>
        </div>
      </div>
    </div>`
    )
    .join("");
  body.querySelectorAll("[data-inc]").forEach((b) =>
    b.addEventListener("click", () => setQty(b.dataset.inc, CART[b.dataset.inc] + 1))
  );
  body.querySelectorAll("[data-dec]").forEach((b) =>
    b.addEventListener("click", () => setQty(b.dataset.dec, CART[b.dataset.dec] - 1))
  );

  const subtot = lines.reduce((a, { p, qty }) => a + p.prezzo * qty, 0);
  foot.innerHTML = `
    <div class="ship-box">
      <label>${T("cap_label")}</label>
      <input type="text" id="capInput" maxlength="5" inputmode="numeric" placeholder="${T("cap_ph")}" />
      <div id="quoteArea"></div>
    </div>
    <div class="totals">
      <div class="row"><span>${T("products_row")}</span><span>${eur(subtot)}</span></div>
      <div class="row" id="shipRow"><span>${T("shipping_row")}</span><span>—</span></div>
      <div class="row grand"><span>${T("total_row")}</span><span id="grandTot">${eur(subtot)}</span></div>
    </div>
    <button class="btn block terra" id="checkoutBtn" style="margin-top:12px">${T("checkout_btn")}</button>
  `;
  $("#capInput").value = localStorage.getItem("bottega_cap") || "";
  $("#capInput").addEventListener("input", (e) => {
    const cap = e.target.value.replace(/\D/g, "").slice(0, 5);
    e.target.value = cap;
    localStorage.setItem("bottega_cap", cap);
    if (cap.length === 5) quoteShipping(cap, subtot);
    else { $("#quoteArea").innerHTML = ""; resetShipRow(subtot); }
  });
  $("#checkoutBtn").addEventListener("click", () => openCheckout(subtot));
  if ($("#capInput").value.length === 5) quoteShipping($("#capInput").value, subtot);
}

async function ensureCartProducts() {
  const missing = Object.keys(CART).filter(
    (id) => !PRODUCTS.find((p) => p.id === id) && !PROD_CACHE[id]
  );
  await Promise.all(
    missing.map(async (id) => {
      PROD_CACHE[id] = await api("/api/products/" + id);
    })
  );
  Object.values(PROD_CACHE).forEach((p) => {
    if (p && !PRODUCTS.find((x) => x.id === p.id)) PRODUCTS.push(p);
  });
}

function resetShipRow(subtot) {
  $("#shipRow").innerHTML = `<span>${T("shipping_row")}</span><span>—</span>`;
  $("#grandTot").textContent = eur(subtot);
}

// ---- Routing corriere (motore lato server) ---------------------------------
async function quoteShipping(cap, subtot) {
  const items = Object.entries(CART).map(([productId, qty]) => ({ productId, qty }));
  $("#quoteArea").innerHTML = `<div style="font-size:13px;color:var(--grigio);margin-top:8px">${T("computing")}</div>`;
  const r = await api("/api/shipping/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cap, items }),
  });
  lastQuote = r;
  if (!r.ok) {
    const motivo = LANG === "en" && r.motivo_en ? r.motivo_en : r.motivo;
    $("#quoteArea").innerHTML = `<div class="carrier-why" style="background:#fbeaea;color:#a13a2f">⚠️ ${motivo}</div>`;
    resetShipRow(subtot);
    return;
  }
  const d = r.dest, s = r.scelto;
  const motivazione = LANG === "en" && r.motivazione_en ? r.motivazione_en : r.motivazione;
  const alts = r.opzioni
    .slice(1)
    .map(
      (o) => `<div class="alt-row"><span>${o.logo} ${o.nome}</span><span>${eur(o.costo)} · ${o.giorniStimati}${T("days") === "gg" ? "gg" : "d"}</span></div>`
    )
    .join("");
  $("#quoteArea").innerHTML = `
    <span class="zone-pill zone-${d.zona}">📍 ${d.provinciaNome} · ${T("zone")} ${d.zona}</span>
    ${r.fresco ? `<span class="zone-pill zone-isola" style="margin-left:6px">${T("has_fresh")}</span>` : ""}
    <div class="carrier-choice">
      <div class="cc-head">
        <div class="cc-logo">${s.logo}</div>
        <div>
          <div class="cc-name">${s.nome}</div>
          <div class="cc-meta">${eur(s.costo)} · ${T("delivery_in")} ${s.giorniStimati} ${T("days")} · ${T("reliability")} ${Math.round(s.affidabilita*100)}%</div>
        </div>
      </div>
      <div class="carrier-why">🧭 ${motivazione}</div>
      ${alts ? `<details class="carrier-alts"><summary>${T("see_alts", { n: r.opzioni.length - 1 })}</summary>${alts}</details>` : ""}
    </div>`;
  $("#shipRow").innerHTML = `<span>${T("shipping_row")} (${s.nome})</span><span>${eur(s.costo)}</span>`;
  $("#grandTot").textContent = eur(subtot + s.costo);
}

// ---- Drawer ----------------------------------------------------------------
function openDrawer() {
  $("#drawer").classList.add("open");
  $("#overlay").classList.add("open");
  renderCart();
}
function closeDrawer() {
  $("#drawer").classList.remove("open");
  $("#overlay").classList.remove("open");
}

// ---- Modal helpers ---------------------------------------------------------
function showModal(html) {
  $("#modal").innerHTML = html;
  $("#modalBg").classList.add("open");
}
function closeModal() { $("#modalBg").classList.remove("open"); }

async function openProduct(id) {
  let p = PRODUCTS.find((x) => x.id === id) || (await api("/api/products/" + id));
  showModal(`
    <div class="modal-head"><h2 style="margin:0">${p.emoji} ${p.nome}</h2></div>
    <div class="modal-body">
      <div class="vendor" style="color:var(--terra);font-weight:700">${p.vendor?.emoji} ${p.vendor?.nome} · ${p.vendor?.localita}</div>
      <p style="color:var(--grigio);font-size:13px">${p.vendor ? loc(p.vendor, "storia") : ""}</p>
      <span class="tag cat">${p.categoria}</span> ${p.fresco ? `<span class="tag fresco">${T("fresh_tag")}</span>` : ""}
      <p>${loc(p, "descrizione")}</p>
      <p style="font-size:13px;color:var(--grigio)">${T("weight")}: ${p.pesoKg} kg</p>
      <div class="price-row">
        <span class="price">${eur(p.prezzo)}</span>
        <button class="btn terra" id="modalAdd">${T("add_to_cart")}</button>
      </div>
    </div>`);
  $("#modalAdd").addEventListener("click", () => { addToCart(p.id); closeModal(); });
}

// ---- Checkout --------------------------------------------------------------
function openCheckout(subtot) {
  if (!lastQuote || !lastQuote.ok) {
    alert(T("need_cap"));
    return;
  }
  const s = lastQuote.scelto;
  showModal(`
    <div class="modal-head"><h2 style="margin:0">${T("checkout")}</h2></div>
    <div class="modal-body">
      <div class="field"><label>${T("name_label")}</label><input id="ckNome" placeholder="Mario Rossi" /></div>
      <div class="field"><label>${T("addr_label")}</label><input id="ckInd" placeholder="Via Roma 1" /></div>
      <div class="field"><label>${T("cap_short")}</label><input id="ckCap" value="${localStorage.getItem("bottega_cap")||""}" maxlength="5" /></div>
      <div class="carrier-choice">
        <div class="cc-head"><div class="cc-logo">${s.logo}</div>
          <div><div class="cc-name">${T("shipped_with")} ${s.nome}</div>
          <div class="cc-meta">${eur(s.costo)} · ${s.giorniStimati} ${T("days")} · ${T("zone")} ${lastQuote.dest.zona}</div></div>
        </div>
      </div>
      <div class="totals">
        <div class="row"><span>${T("products_row")}</span><span>${eur(subtot)}</span></div>
        <div class="row"><span>${T("shipping_row")}</span><span>${eur(s.costo)}</span></div>
        <div class="row grand"><span>${T("total_row")}</span><span>${eur(subtot + s.costo)}</span></div>
      </div>
      <button class="btn block terra" id="confirmOrder" style="margin-top:14px">${T("confirm_order")}</button>
    </div>`);
  $("#confirmOrder").addEventListener("click", () => confirmOrder());
}

async function confirmOrder() {
  const cliente = $("#ckNome").value.trim();
  const indirizzo = $("#ckInd").value.trim();
  const cap = $("#ckCap").value.trim();
  if (!cliente || !cap) { alert(T("fill_fields")); return; }
  const items = Object.entries(CART).map(([productId, qty]) => ({ productId, qty }));
  const r = await api("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cliente, indirizzo, cap, items }),
  });
  if (!r.ok) { alert(r.error || T("order_error")); return; }
  CART = {}; saveCart();
  closeDrawer();
  const o = r.order;
  showModal(`
    <div class="modal-head"><h2 style="margin:0">${T("order_ok")}</h2></div>
    <div class="modal-body success-box">
      <div class="big">📦</div>
      <h3>${T("thanks")}, ${o.cliente.split(" ")[0]}!</h3>
      <p>${T("order_confirmed", { id: o.id })}</p>
      <p>${T("will_ship", { c: o.corriere.nome, g: o.corriere.giorni })}</p>
      <p style="font-family:var(--serif);font-size:24px;font-weight:700;color:var(--verde-ink)">${eur(o.totale)}</p>
      <button class="btn terra" id="doneBtn">${T("keep_shopping")}</button>
    </div>`);
  $("#doneBtn").addEventListener("click", closeModal);
}

// ---- Onboarding produttori -------------------------------------------------
function openSell() {
  showModal(`
    <div class="modal-head"><h2 style="margin:0">${T("sell_title")}</h2></div>
    <div class="modal-body">
      <p style="color:var(--grigio)">${T("sell_p")}</p>
      <div class="field"><label>${T("sell_name")}</label><input id="szNome" placeholder="Az. Agricola…" /></div>
      <div class="field"><label>${T("sell_type")}</label><input id="szTipo" placeholder="${T("sell_type_ph")}" /></div>
      <div class="field"><label>${T("sell_loc")}</label><input id="szLoc" placeholder="Sinnai (CA) · 09040" /></div>
      <button class="btn block terra" id="szSend">${T("sell_send")}</button>
    </div>`);
  $("#szSend").addEventListener("click", () => {
    showModal(`
      <div class="modal-head"><h2 style="margin:0">${T("welcome")}</h2></div>
      <div class="modal-body success-box">
        <div class="big">🤝</div>
        <h3>${T("req_ok")}</h3>
        <p>${T("req_p")}</p>
        <button class="btn terra" id="doneBtn2">${T("close")}</button>
      </div>`);
    $("#doneBtn2").addEventListener("click", closeModal);
  });
}

// ---- Wiring ----------------------------------------------------------------
function wireUI() {
  $("#cartBtn").addEventListener("click", openDrawer);
  $("#closeDrawer").addEventListener("click", closeDrawer);
  $("#overlay").addEventListener("click", closeDrawer);
  $("#modalBg").addEventListener("click", (e) => { if (e.target.id === "modalBg") closeModal(); });
  $("#sellBtn").addEventListener("click", openSell);
  $("#sellBtn2").addEventListener("click", openSell);
  const heroSell = $("#heroSell");
  if (heroSell) heroSell.addEventListener("click", openSell);
  $("#langBtn").addEventListener("click", () => setLang(LANG === "it" ? "en" : "it"));
  let t;
  $("#searchInput").addEventListener("input", () => { clearTimeout(t); t = setTimeout(loadProducts, 250); });
}

init();
