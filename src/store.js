// ============================================================================
//  Bottega — Data store
//  MVP: dati in memoria con persistenza degli ordini su file JSON (nessuna
//  dipendenza nativa). In produzione si sostituisce con Postgres.
// ============================================================================
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { seedVendors, seedProducts } from "./seed.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "data");
const ORDERS_FILE = join(DATA_DIR, "orders.json");

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

// In-memory anagrafiche (seed).
const vendors = new Map(seedVendors.map((v) => [v.id, v]));
const products = new Map(seedProducts.map((p) => [p.id, p]));

// Ordini persistiti su disco.
let orders = [];
if (existsSync(ORDERS_FILE)) {
  try {
    orders = JSON.parse(readFileSync(ORDERS_FILE, "utf8"));
  } catch {
    orders = [];
  }
}
function persistOrders() {
  writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

// ---- Query -----------------------------------------------------------------
export function listVendors() {
  return [...vendors.values()];
}
export function getVendor(id) {
  return vendors.get(id) || null;
}
export function listProducts({ q, categoria, vendorId } = {}) {
  let out = [...products.values()];
  if (categoria) out = out.filter((p) => p.categoria === categoria);
  if (vendorId) out = out.filter((p) => p.vendorId === vendorId);
  if (q) {
    const s = q.toLowerCase();
    out = out.filter(
      (p) =>
        p.nome.toLowerCase().includes(s) ||
        p.descrizione.toLowerCase().includes(s) ||
        (vendors.get(p.vendorId)?.nome || "").toLowerCase().includes(s)
    );
  }
  // Arricchisci col produttore.
  return out.map((p) => ({ ...p, vendor: vendors.get(p.vendorId) || null }));
}
export function getProduct(id) {
  const p = products.get(id);
  if (!p) return null;
  return { ...p, vendor: vendors.get(p.vendorId) || null };
}
export function categorie() {
  return [...new Set([...products.values()].map((p) => p.categoria))].sort();
}

// ---- Ordini ----------------------------------------------------------------
export function createOrder(order) {
  const id = "ORD-" + (1000 + orders.length + 1);
  const rec = { id, creatoIl: order.creatoIl, ...order, stato: "confermato" };
  orders.push(rec);
  persistOrders();
  return rec;
}
export function listOrders() {
  return orders;
}
