// ============================================================================
//  Bottega — Motore di routing corrieri
// ----------------------------------------------------------------------------
//  Dato un CAP di destinazione e le caratteristiche della spedizione (peso,
//  se è fresco/deperibile, valore, contrassegno), sceglie automaticamente il
//  vettore migliore fra quelli che coprono davvero quella zona.
//
//  È lo stesso principio per cui Amazon, in una frazione come Solanas (Sinnai,
//  Sardegna, CAP 09040), si appoggia a Poste Italiane: gli espressi privati
//  non arrivano capillari sull'ultimo miglio rurale/insulare, Poste sì.
// ============================================================================

// ---------------------------------------------------------------------------
//  1. Anagrafica corrieri
//     Ogni corriere dichiara COSA sa fare (capacità) e QUANTO costa.
//     La copertura di zona è gestita separatamente (vedi zoneFor + covers()).
// ---------------------------------------------------------------------------
export const CARRIERS = [
  {
    id: "poste",
    nome: "Poste Italiane",
    logo: "📯",
    // Poste raggiunge ogni CAP d'Italia: unica rete capillare su rurale e isole.
    zone: ["urbana", "suburbana", "rurale", "isola", "montana"],
    refrigerato: false,
    contrassegno: true,
    pesoMaxKg: 30,
    costoBase: 6.9,
    costoPerKg: 0.7,
    giorni: { urbana: 3, suburbana: 3, rurale: 4, isola: 5, montana: 5 },
    affidabilita: 0.93,
    note: "Copertura universale su tutti i CAP, incluse frazioni e isole minori.",
  },
  {
    id: "sda",
    nome: "SDA (Poste Express)",
    logo: "🚚",
    zone: ["urbana", "suburbana", "rurale", "isola"],
    refrigerato: false,
    contrassegno: true,
    pesoMaxKg: 50,
    costoBase: 8.5,
    costoPerKg: 0.9,
    giorni: { urbana: 1, suburbana: 2, rurale: 3, isola: 4, montana: 4 },
    affidabilita: 0.9,
    note: "Braccio espresso di Poste, buon compromesso velocità/copertura.",
  },
  {
    id: "brt",
    nome: "BRT (Bartolini)",
    logo: "📦",
    zone: ["urbana", "suburbana", "rurale"],
    refrigerato: false,
    contrassegno: true,
    pesoMaxKg: 50,
    costoBase: 7.2,
    costoPerKg: 0.75,
    giorni: { urbana: 1, suburbana: 2, rurale: 3, isola: 6, montana: 5 },
    affidabilita: 0.9,
    note: "Rete nazionale forte su terraferma; sulle isole tempi e costi salgono.",
  },
  {
    id: "gls",
    nome: "GLS",
    logo: "🛻",
    zone: ["urbana", "suburbana", "rurale"],
    refrigerato: false,
    contrassegno: true,
    pesoMaxKg: 50,
    costoBase: 7.5,
    costoPerKg: 0.78,
    giorni: { urbana: 1, suburbana: 2, rurale: 3, isola: 6, montana: 5 },
    affidabilita: 0.91,
    note: "Ottima su area urbana e suburbana, meno capillare in montagna/isole.",
  },
  {
    id: "frigo",
    nome: "FrescoExpress (catena del freddo)",
    logo: "❄️",
    // Corriere refrigerato: unico che può portare deperibili, ma non copre isole.
    zone: ["urbana", "suburbana", "rurale"],
    refrigerato: true,
    contrassegno: false,
    pesoMaxKg: 25,
    costoBase: 12.9,
    costoPerKg: 1.4,
    giorni: { urbana: 1, suburbana: 1, rurale: 2, isola: 99, montana: 3 },
    affidabilita: 0.88,
    note: "Furgoni refrigerati 0-4°C per prodotti freschi e deperibili.",
  },
  {
    id: "filiera",
    nome: "Filiera Corta (consegna locale)",
    logo: "🚲",
    // Consegna a km0: solo dentro la stessa provincia del produttore. Copre ogni
    // zona — anche isola/montana — perché il corriere locale è già sul posto:
    // il "problema isola" riguarda i vettori nazionali, non la consegna interna.
    zone: ["urbana", "suburbana", "rurale", "isola", "montana"],
    refrigerato: true,
    contrassegno: true,
    pesoMaxKg: 40,
    costoBase: 3.5,
    costoPerKg: 0.3,
    giorni: { urbana: 1, suburbana: 1, rurale: 1, isola: 1, montana: 1 },
    affidabilita: 0.95,
    soloStessaProvincia: true,
    note: "Consegna in giornata quando compratore e produttore sono nella stessa provincia.",
  },
];

// ---------------------------------------------------------------------------
//  2. Determinazione della ZONA a partire dal CAP
//     - provincia: derivata dal prefisso CAP (mappa parziale, ampliabile)
//     - isola: Sardegna (07-09) e Sicilia (90-98)
//     - alcune frazioni note sono marcate "rurale/isola remota"
// ---------------------------------------------------------------------------

// CAP che sappiamo essere frazioni/località remote: qui gli espressi privati
// spesso non arrivano e serve Poste. Solanas (Sinnai) è l'esempio del brief.
const CAP_REMOTI = new Set([
  "09040", // Solanas / Sinnai (CA) — Sardegna
  "08040", // Ogliastra frazioni
  "07021", // Arzachena frazioni (Costa Smeralda entroterra)
  "98050", // Isole Eolie
  "92010", // Isole Pelagie / Lampedusa area
  "23030", // Alta Valtellina
  "32040", // Cadore / Dolomiti
]);

// Prefissi CAP → provincia (mappa parziale, sufficiente per la demo).
const PREFISSO_PROVINCIA = [
  { re: /^00|^01/, prov: "RM", nome: "Roma / Lazio" },
  { re: /^20|^21/, prov: "MI", nome: "Milano / Lombardia" },
  { re: /^10/, prov: "TO", nome: "Torino / Piemonte" },
  { re: /^50/, prov: "FI", nome: "Firenze / Toscana" },
  { re: /^80/, prov: "NA", nome: "Napoli / Campania" },
  { re: /^70/, prov: "BA", nome: "Bari / Puglia" },
  { re: /^09/, prov: "CA", nome: "Cagliari / Sardegna" },
  { re: /^07|^08/, prov: "SS", nome: "Sassari-Nuoro / Sardegna" },
  { re: /^90|^91|^92|^93|^94|^95|^96|^97|^98/, prov: "PA", nome: "Sicilia" },
  { re: /^23|^32|^38/, prov: "AL", nome: "Arco Alpino" },
];

function isCapValido(cap) {
  return typeof cap === "string" && /^\d{5}$/.test(cap);
}

// Ritorna { cap, provincia, provinciaNome, zona, isola } per un CAP.
export function zoneFor(cap) {
  if (!isCapValido(cap)) {
    return { cap, provincia: null, provinciaNome: "CAP non valido", zona: null, isola: false };
  }
  const p = PREFISSO_PROVINCIA.find((x) => x.re.test(cap));
  const provincia = p ? p.prov : "??";
  const provinciaNome = p ? p.nome : "Italia (altra provincia)";
  const prefisso2 = cap.slice(0, 2);
  const isola =
    /^0[789]/.test(cap) || // Sardegna 07,08,09
    /^9[0-8]/.test(cap); // Sicilia 90-98

  let zona;
  if (CAP_REMOTI.has(cap)) zona = isola ? "isola" : "montana";
  else if (isola) zona = "isola";
  else if (/^(00|20|10|50|80|70)/.test(cap)) zona = "urbana";
  else if (["23", "32", "38", "39"].includes(prefisso2)) zona = "montana";
  else zona = cap.endsWith("0") ? "rurale" : "suburbana";

  return { cap, provincia, provinciaNome, zona, isola };
}

// ---------------------------------------------------------------------------
//  3. Il corriere copre questa spedizione?
// ---------------------------------------------------------------------------
function covers(carrier, ctx) {
  const { dest, origineProvincia, pesoKg, refrigerato, contrassegno } = ctx;

  // Zona geografica coperta?
  if (!carrier.zone.includes(dest.zona)) return false;

  // Filiera corta: solo stessa provincia produttore↔compratore.
  if (carrier.soloStessaProvincia && origineProvincia !== dest.provincia) return false;

  // Prodotto fresco → serve catena del freddo.
  if (refrigerato && !carrier.refrigerato) return false;

  // Peso.
  if (pesoKg > carrier.pesoMaxKg) return false;

  // Contrassegno richiesto ma non supportato.
  if (contrassegno && !carrier.contrassegno) return false;

  return true;
}

// ---------------------------------------------------------------------------
//  4. Preventivo per un singolo corriere.
// ---------------------------------------------------------------------------
function quote(carrier, ctx) {
  const { dest, pesoKg } = ctx;
  const costo = +(carrier.costoBase + carrier.costoPerKg * pesoKg).toFixed(2);
  const giorni = carrier.giorni[dest.zona] ?? 5;
  return {
    id: carrier.id,
    nome: carrier.nome,
    logo: carrier.logo,
    costo,
    giorniStimati: giorni,
    affidabilita: carrier.affidabilita,
    refrigerato: carrier.refrigerato,
    note: carrier.note,
  };
}

// Punteggio: bilancia costo, velocità e affidabilità. Più alto = meglio.
function score(q) {
  // Normalizzazioni grezze ma sensate per un MVP.
  const costoScore = 1 / (1 + q.costo / 10); // costo basso → alto
  const velocitaScore = 1 / (1 + q.giorniStimati / 3); // veloce → alto
  return costoScore * 0.45 + velocitaScore * 0.3 + q.affidabilita * 0.25;
}

// ---------------------------------------------------------------------------
//  5. API principale: scegli il corriere migliore + alternative.
//     ctx = { capDestinazione, origineProvincia, pesoKg, refrigerato,
//             contrassegno }
// ---------------------------------------------------------------------------
export function routeShipment(ctx) {
  const dest = zoneFor(ctx.capDestinazione);
  if (!dest.zona) {
    return { ok: false, motivo: "CAP di destinazione non valido.", motivo_en: "Invalid destination postcode.", dest };
  }

  const fullCtx = {
    dest,
    origineProvincia: ctx.origineProvincia ?? null,
    pesoKg: ctx.pesoKg ?? 1,
    refrigerato: !!ctx.refrigerato,
    contrassegno: !!ctx.contrassegno,
  };

  const idonei = CARRIERS.filter((c) => covers(c, fullCtx));

  if (idonei.length === 0) {
    return {
      ok: false,
      dest,
      motivo:
        fullCtx.refrigerato && dest.zona === "isola"
          ? "Nessun corriere refrigerato copre le isole: prodotto fresco non spedibile qui."
          : "Nessun corriere disponibile per questa combinazione zona/peso/servizio.",
      motivo_en:
        fullCtx.refrigerato && dest.zona === "isola"
          ? "No refrigerated carrier covers the islands: fresh products cannot ship here."
          : "No carrier available for this zone/weight/service combination.",
      opzioni: [],
    };
  }

  const opzioni = idonei
    .map((c) => quote(c, fullCtx))
    .map((q) => ({ ...q, punteggio: +score(q).toFixed(3) }))
    .sort((a, b) => b.punteggio - a.punteggio);

  const scelto = opzioni[0];
  return {
    ok: true,
    dest,
    scelto,
    opzioni,
    motivazione: motivaScelta(scelto, dest, fullCtx, "it"),
    motivazione_en: motivaScelta(scelto, dest, fullCtx, "en"),
  };
}

function motivaScelta(scelto, dest, ctx, lang = "it") {
  const en = lang === "en";
  if (scelto.id === "poste" && (dest.zona === "isola" || dest.zona === "montana")) {
    return en
      ? `${dest.zona === "isola" ? "Island" : "Mountain"} zone (${dest.provinciaNome}): only Poste Italiane guarantees the last mile. The same reason Amazon relies on Poste at Solanas.`
      : `Zona ${dest.zona} (${dest.provinciaNome}): solo Poste Italiane garantisce l'ultimo miglio. Stesso motivo per cui Amazon usa Poste a Solanas.`;
  }
  if (scelto.id === "filiera") {
    return en
      ? `Buyer and producer in the same province (${dest.provincia}): km-0 same-day delivery at the lowest cost.`
      : `Compratore e produttore nella stessa provincia (${dest.provincia}): consegna a km0 in giornata, al costo più basso.`;
  }
  if (scelto.refrigerato) {
    return en
      ? `Fresh product: routed on the cold chain to keep it perfectly preserved.`
      : `Prodotto fresco: instradato su catena del freddo per rispettare la conservazione.`;
  }
  return en
    ? `Best cost/speed/reliability balance for the "${dest.zona}" zone.`
    : `Miglior equilibrio costo/velocità/affidabilità per zona ${dest.zona}.`;
}
