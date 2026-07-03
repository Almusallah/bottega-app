// ============================================================================
//  Bottega — server
// ============================================================================
import express from "express";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { routeShipment, CARRIERS, zoneFor } from "./src/carriers.js";
import * as store from "./src/store.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3200;

app.use(express.json());
app.use(express.static(join(__dirname, "public")));

// ---- API: catalogo ---------------------------------------------------------
app.get("/api/products", (req, res) => {
  const { q, categoria, vendorId } = req.query;
  res.json(store.listProducts({ q, categoria, vendorId }));
});

app.get("/api/products/:id", (req, res) => {
  const p = store.getProduct(req.params.id);
  if (!p) return res.status(404).json({ error: "Prodotto non trovato" });
  res.json(p);
});

app.get("/api/vendors", (_req, res) => res.json(store.listVendors()));
app.get("/api/categorie", (_req, res) => res.json(store.categorie()));
app.get("/api/carriers", (_req, res) => res.json(CARRIERS));

// ---- API: routing corriere (il cuore) --------------------------------------
//  Body: { cap, items: [{ productId, qty }] }
//  Calcola peso totale, se c'è almeno un prodotto fresco, provincia d'origine
//  (se tutti gli item sono dello stesso produttore → filiera corta possibile).
app.post("/api/shipping/quote", (req, res) => {
  const { cap, items = [], contrassegno = false } = req.body || {};
  if (!cap) return res.status(400).json({ error: "CAP mancante" });

  let pesoKg = 0;
  let fresco = false;
  const province = new Set();
  for (const it of items) {
    const p = store.getProduct(it.productId);
    if (!p) continue;
    const qty = Math.max(1, Number(it.qty) || 1);
    pesoKg += p.pesoKg * qty;
    if (p.fresco) fresco = true;
    if (p.vendor) province.add(p.vendor.provincia);
  }
  pesoKg = +pesoKg.toFixed(2) || 1;

  // Filiera corta è possibile solo se tutti gli item vengono dalla stessa provincia.
  const origineProvincia = province.size === 1 ? [...province][0] : null;

  const result = routeShipment({
    capDestinazione: String(cap).trim(),
    origineProvincia,
    pesoKg,
    refrigerato: fresco,
    contrassegno,
  });

  res.json({ ...result, pesoKg, fresco, origineProvincia });
});

// Utility: solo la zona di un CAP (per la UI istantanea).
app.get("/api/zone/:cap", (req, res) => res.json(zoneFor(req.params.cap)));

// ---- API: checkout ---------------------------------------------------------
app.post("/api/orders", (req, res) => {
  const { cap, indirizzo, cliente, items = [], contrassegno = false } = req.body || {};
  if (!cap || !cliente || items.length === 0)
    return res.status(400).json({ error: "Dati ordine incompleti" });

  // Ricalcola lato server (non fidarsi del client).
  let pesoKg = 0, fresco = false, totale = 0;
  const province = new Set();
  const righe = [];
  for (const it of items) {
    const p = store.getProduct(it.productId);
    if (!p) continue;
    const qty = Math.max(1, Number(it.qty) || 1);
    pesoKg += p.pesoKg * qty;
    totale += p.prezzo * qty;
    if (p.fresco) fresco = true;
    if (p.vendor) province.add(p.vendor.provincia);
    righe.push({ productId: p.id, nome: p.nome, prezzo: p.prezzo, qty });
  }
  if (righe.length === 0) return res.status(400).json({ error: "Nessun prodotto valido" });

  const origineProvincia = province.size === 1 ? [...province][0] : null;
  const shipping = routeShipment({
    capDestinazione: String(cap).trim(),
    origineProvincia,
    pesoKg: +pesoKg.toFixed(2),
    refrigerato: fresco,
    contrassegno,
  });
  if (!shipping.ok)
    return res.status(422).json({ error: shipping.motivo, shipping });

  const spedizione = shipping.scelto;
  const order = store.createOrder({
    creatoIl: new Date().toISOString(),
    cliente,
    indirizzo,
    cap,
    righe,
    totaleProdotti: +totale.toFixed(2),
    corriere: { id: spedizione.id, nome: spedizione.nome, costo: spedizione.costo, giorni: spedizione.giorniStimati },
    totale: +(totale + spedizione.costo).toFixed(2),
    zona: shipping.dest.zona,
  });
  res.json({ ok: true, order });
});

app.get("/api/orders", (_req, res) => res.json(store.listOrders()));
app.get("/healthz", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`🧡 Bottega in ascolto su http://localhost:${PORT}`);
});
