import fs from 'node:fs';
import { BetaAnalyticsDataClient } from '@google-analytics/data';

const propertyId = process.env.GA4_PROPERTY_ID || '564440142';
const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!credentialsPath || !fs.existsSync(credentialsPath)) throw new Error('Credenziali GA4 non configurate.');
const key = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
const client = new BetaAnalyticsDataClient({ credentials: { client_email: key.client_email, private_key: key.private_key, project_id: key.project_id } });
const property = 'properties/' + propertyId;
const dateRanges = [{ startDate: '28daysAgo', endDate: 'yesterday' }];
async function report(config) { const [response] = await client.runReport({ property, dateRanges, ...config }); return response; }
const n = v => Number(v || 0);
const dim = (row, i) => row.dimensionValues?.[i]?.value || '';
const met = (row, i) => n(row.metricValues?.[i]?.value);

const [summary, events, products, channels] = await Promise.all([
  report({ metrics: [{ name: 'activeUsers' }, { name: 'sessions' }] }),
  report({ dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: ['view_item','select_item','add_to_cart','view_cart','remove_from_cart','whatsapp_order_start','whatsapp_product_contact','product_option_select','view_search_results','purchase'] } } }, limit: 100 }),
  report({ dimensions: [{ name: 'itemName' }], metrics: [{ name: 'itemsViewed' }, { name: 'itemsAddedToCart' }], orderBys: [{ metric: { metricName: 'itemsViewed' }, desc: true }], limit: 20 }),
  report({ dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 20 })
]);

let options = [], optionsAvailable = false;
let optionsNote = 'Registra in GA4 le dimensioni personalizzate option_name e option_value per visualizzare le preferenze.';
try {
  const result = await report({ dimensions: [{ name: 'itemName' }, { name: 'customEvent:option_name' }, { name: 'customEvent:option_value' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: 'product_option_select' } } }, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 100 });
  options = (result.rows || []).map(row => ({ product: dim(row,0), option: dim(row,1), value: dim(row,2), count: met(row,0) }));
  optionsAvailable = true; optionsNote = '';
} catch (error) { console.warn('Report preferenze non disponibile:', error.message); optionsNote = 'Le preferenze saranno disponibili dopo la registrazione delle dimensioni personalizzate in GA4.'; }

const eventCounts = Object.fromEntries((events.rows || []).map(row => [dim(row,0), met(row,0)]));
const first = summary.rows?.[0] || {};
const payload = {
  updatedAt: new Date().toISOString(),
  period: { start: '28daysAgo', end: 'yesterday', label: 'Ultimi 28 giorni (escluso oggi)' },
  summary: { activeUsers: met(first,0), sessions: met(first,1) },
  events: eventCounts,
  products: (products.rows || []).map(row => ({ name: dim(row,0), views: met(row,0), addedToCart: met(row,1) })),
  channels: (channels.rows || []).map(row => ({ name: dim(row,0), sessions: met(row,0) })),
  options, optionsAvailable, optionsNote,
  note: 'whatsapp_order_start misura l’avvio del contatto su WhatsApp, non un acquisto concluso.'
};
const outputDir = new URL('../../data/', import.meta.url);
const outputFile = new URL('../../data/analytics-summary.json', import.meta.url);
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputFile, JSON.stringify(payload, null, 2) + '\n');
console.log('Report GA4 generato: ' + payload.summary.activeUsers + ' utenti, ' + payload.summary.sessions + ' sessioni.');