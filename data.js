// ============================================================
//  SeximCRM — Markaziy ma'lumotlar fayli (data.js)
//  v2.0 — 2 talik oyna + podokolnik m² hisob + mijoz holati
// ============================================================

const DEFAULT_DATA = {
  clients:    [],
  orders:     [],
  income:     0,
  profiles:   [],
  consts:     [],
  colors:     [],
  podokolnik: [],   // faqat { id, price } — 1 ta narx
  dvMexanizm: [],   // 2 talik ochiladigan oyna: { id, name, price }
};

// ---------- STORAGE HELPERS ----------
function loadData() {
  const raw = localStorage.getItem('crm_data');
  if (!raw) {
    const fresh = JSON.parse(JSON.stringify(DEFAULT_DATA));
    localStorage.setItem('crm_data', JSON.stringify(fresh));
    return fresh;
  }
  try { return JSON.parse(raw); }
  catch(e) {
    const fresh = JSON.parse(JSON.stringify(DEFAULT_DATA));
    localStorage.setItem('crm_data', JSON.stringify(fresh));
    return fresh;
  }
}

function saveData(d) {
  localStorage.setItem('crm_data', JSON.stringify(d));
}

function getData() {
  const d = loadData();
  if (!Array.isArray(d.clients))    d.clients    = [];
  if (!Array.isArray(d.orders))     d.orders     = [];
  if (typeof d.income !== 'number') d.income     = 0;
  if (!Array.isArray(d.profiles))   d.profiles   = [];
  if (!Array.isArray(d.consts))     d.consts     = [];
  if (!Array.isArray(d.colors))     d.colors     = [];
  if (!Array.isArray(d.podokolnik)) d.podokolnik = [];
  if (!Array.isArray(d.dvMexanizm)) d.dvMexanizm = [];

  // Eski mijozlarda yangi fieldlar bo'lmasa — qo'shib qo'y
  d.clients.forEach(cl => {
    if (!cl.telegram) cl.telegram = '';
    if (!cl.zakazOlindi) cl.zakazOlindi = 'olinmadi';  // 'olindi' | 'olinmadi'
    if (!cl.zakazHolati) cl.zakazHolati = 'kutilmoqda'; // 'tayyor' | 'qilinvotdi' | 'kutilmoqda'
    (cl.rows || []).forEach(row => {
      if (typeof row.window2Qty === 'undefined') row.window2Qty = '';   // 2 talik soni (faqat display)
      if (typeof row.podokolnikM2 === 'undefined') row.podokolnikM2 = ''; // m²
    });
  });

  return d;
}

// Yangi mijoz ID
function nextClientId() {
  const d = getData();
  if (!d.clients.length) return 1;
  return Math.max(...d.clients.map(c => c.id)) + 1;
}

// Mijoz qo'shish
function addClient(name, phone, address, telegram) {
  const d = getData();
  const newClient = {
    id: nextClientId(),
    name, phone, address,
    telegram: telegram || '',
    zakazOlindi: 'olinmadi',
    zakazHolati: 'kutilmoqda',
    rows: Array.from({length: 30}, (_, i) => ({
      rowIndex: i + 1,
      profile:       '',
      konst:         '',
      color:         '',
      window2:       '',    // 2 talik oyna id/nomi
      podokolnik:    '',    // podokolnik id
      podokolnikM2:  '',    // m² qiymati
      dvMexanizm:    '',
      itog:          0,
    }))
  };
  d.clients.push(newClient);
  saveData(d);
  return newClient;
}

// Mijoz ma'lumotlarini yangilash (holat, telefon, telegram va h.)
function updateClientInfo(clientId, field, value) {
  const d = getData();
  const client = d.clients.find(c => c.id === clientId);
  if (!client) return;
  client[field] = value;
  saveData(d);
}

// Mijoz jadvalini yangilash (bitta qator, bitta maydon)
function updateClientRow(clientId, rowIndex, field, value) {
  const d = getData();
  const client = d.clients.find(c => c.id === clientId);
  if (!client) return;
  const row = client.rows.find(r => r.rowIndex === rowIndex);
  if (!row) return;
  row[field] = value;
  row.itog   = calcRowItog(row, d);
  recalcIncome(d);
  saveData(d);
}

function calcRowItog(row, d) {
  let sum = 0;

  // Profil
  const profItem = findByIdOrName(d.profiles, row.profile);
  if (profItem) sum += (profItem.price || 0);

  // Konst
  const constItem = findByIdOrName(d.consts, row.konst);
  if (constItem) sum += (constItem.price || 0);

  // Rang
  const colorItem = findByIdOrName(d.colors, row.color);
  if (colorItem) sum += (colorItem.price || 0);

  // 2 talik oyna (window2) — dvMexanizm katalogidan narx
  const w2Item = findByIdOrName(d.dvMexanizm, row.window2);
  if (w2Item) sum += (w2Item.price || 0);

  // Podokolnik — narxi × m² (alohida podokolnik katalogi)
  if (d.podokolnik && d.podokolnik.length > 0) {
    const podoPrice = d.podokolnik[0].price || 0;
    const m2 = parseFloat(row.podokolnikM2) || 0;
    sum += podoPrice * m2;
  }

  // DV Mexanizm — window2 DAN ALOHIDA maydon, lekin bir xil katalog
  // Agar window2 va dvMexanizm bir xil qiymat bo'lsa — ikki marta hisoblashni oldini olish
  const dvItem = findByIdOrName(d.dvMexanizm, row.dvMexanizm);
  if (dvItem && row.dvMexanizm !== row.window2) sum += (dvItem.price || 0);

  return sum;
}

function findByIdOrName(arr, val) {
  if (!val || !val.trim || !val.trim()) return null;
  const v = String(val).trim();
  return (arr || []).find(x => x.id === v) ||
         (arr || []).find(x => x.name && x.name.toLowerCase() === v.toLowerCase()) ||
         null;
}

function recalcIncome(d) {
  let total = 0;
  d.orders = [];
  d.clients.forEach(cl => {
    (cl.rows || []).forEach(row => {
      total += (row.itog || 0);
      if (row.itog > 0) d.orders.push({ clientId: cl.id, rowIndex: row.rowIndex, amount: row.itog });
    });
  });
  d.income = total;
}

// Katalogga element qo'shish / o'chirish
function addCatalogItem(catalog, item) {
  const d = getData();
  if (!Array.isArray(d[catalog])) d[catalog] = [];
  d[catalog].push(item);
  saveData(d);
}
function deleteCatalogItem(catalog, id) {
  const d = getData();
  d[catalog] = d[catalog].filter(x => x.id !== id);
  saveData(d);
}

function formatPrice(n) {
  if (!n && n !== 0) return '—';
  if (n === 0) return '$0';
  // Dollar, 2 xona kasr
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
