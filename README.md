# 🌿 Bottega

**Il marketplace degli agricoltori e artigiani italiani** — con il corriere scelto automaticamente in base alla copertura della zona di consegna. / **The marketplace of Italy's farmers & artisans** — with the carrier picked automatically based on real coverage of the delivery area.

Prototipo dimostrativo (ordini simulati, nessun pagamento). Bilingue IT/EN (toggle in alto).

## Il differenziante: il motore di routing corrieri

Per ogni ordine, [src/carriers.js](src/carriers.js) classifica il CAP di destinazione (urbana / suburbana / rurale / isola / montana), verifica i vincoli (peso, catena del freddo, contrassegno) e sceglie la rete migliore per costo/velocità/affidabilità:

- **Poste Italiane** per l'ultimo miglio dove gli espressi non arrivano — lo stesso motivo per cui Amazon usa Poste a Solanas (Sinnai, CAP 09040)
- **Catena del freddo** obbligatoria per i freschi; spedizioni impossibili bloccate *prima* del checkout
- **Filiera corta km0** in giornata quando produttore e cliente sono nella stessa provincia (isole comprese)

## Avvio

```bash
npm install
npm start          # http://localhost:3200
```

## Deploy (Render)

Blueprint: `render.yaml` incluso — dashboard.render.com → New → Blueprint → connetti questo repo.

## Business plan

`docs/make_business_plan.py` genera **Bottega_Business_Plan_EN.pdf** e **Bottega_Piano_Industriale_IT.pdf** (reportlab).

---
© 2026 Bottega — MVP. Prodotti e produttori del seed sono esemplificativi.
