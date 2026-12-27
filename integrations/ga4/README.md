# Report Analytics Lunara (DEV)

Il report legge Google Analytics 4 tramite la Data API e genera `data/analytics-summary.json`. Lo snapshot originale del 16–21 novembre 2026 è conservato separatamente in `data/analytics-snapshot-2026-11-22.json`.
La dashboard `admin/analytics.html` legge esclusivamente questo file statico: nessuna credenziale Google viene esposta nel browser.

## Attivazione report automatici

1. Crea un service account Google Cloud con Google Analytics Data API abilitata.
2. Aggiungi l'indirizzo email del service account alla proprietà GA4 Lunara con ruolo **Visualizzatore**.
3. In GitHub, repository **Settings → Secrets and variables → Actions**, crea:
   - `GA4_SERVICE_ACCOUNT_JSON`: contenuto JSON completo della chiave privata del service account.
   - `GA4_PROPERTY_ID`: ID numerico della proprietà GA4 (se omesso, viene usato `564440142`).
4. Avvia manualmente il workflow **Aggiorna Analytics GA4 (DEV)** oppure attendi la pianificazione ogni 6 ore.

Il workflow aggiorna il JSON su `dev` e avvia il deployment Pages. Non modifica `master`.

**Nota sull’attivazione:** GitHub esegue le pianificazioni solo per workflow presenti nel branch predefinito del repository. Questa copia è preparata su `dev` per il collaudo; dopo la validazione servirà installare il solo file workflow anche su `master` (senza modificare il sito di produzione) per attivare pianificazione e avvio manuale.

## Dimensioni personalizzate per le preferenze

In GA4 → Amministrazione → Definizioni personalizzate, crea due dimensioni evento:
- Nome parametro `option_name`, nome visualizzato `Nome opzione`.
- Nome parametro `option_value`, nome visualizzato `Valore opzione`.

La raccolta delle scelte è subordinata al consenso locale alle statistiche di test. In DEV gli eventi vengono accodati solo nel dataLayer locale e non inviati a Google; il report API legge la proprietà GA4 ufficiale di Lunara. Non vengono inviati testi liberi inseriti dagli utenti.

## Limiti di interpretazione

- `whatsapp_order_start` e `whatsapp_product_contact` misurano l'avvio di un contatto, non una vendita confermata.
- Gli ordini finalizzati in chat non generano automaticamente un evento `purchase`.
- I report coprono gli ultimi 28 giorni completi, escludendo il giorno corrente.
