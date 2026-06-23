// ============================================================
//  SeximCRM — main.js  v2.0
// ============================================================

function logout() {
  localStorage.removeItem('crm_auth');
  window.location.href = 'index.html';
}

const PAGES = ['dashboard', 'clients', 'malumotlar', 'sozlamalar'];

function showPage(name) {
  PAGES.forEach(p => {
    document.getElementById('page-' + p).classList.toggle('active', p === name);
    const nav = document.getElementById('nav-' + p);
    if (nav) nav.classList.toggle('active', p === name);
  });
  if (name === 'dashboard')  renderDashboard();
  if (name === 'clients')    renderClients();
  if (name === 'malumotlar') renderMalumotlar();
  if (name === 'sozlamalar') renderSozlamalar();
}

function setDate() {
  const el = document.getElementById('dash-date');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('uz-UZ', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}

/* ======================================================
   DASHBOARD
====================================================== */
function renderDashboard() {
  setDate();
  const d = getData();
  document.getElementById('stat-clients').textContent = d.clients.length;
  document.getElementById('stat-orders').textContent  = (d.orders || []).length;
  document.getElementById('stat-income').textContent  = formatPrice(d.income || 0);

  const recent = document.getElementById('dash-recent');
  recent.innerHTML = '';
  const last = [...d.clients].reverse().slice(0, 3);
  if (!last.length) {
    recent.innerHTML = '<div style="color:var(--muted);font-size:13px;">Hali mijozlar yo\'q.</div>';
    return;
  }
  last.forEach(cl => recent.appendChild(buildClientCard(cl)));
}

/* ======================================================
   CLIENTS
====================================================== */
function renderClients() {
  const d = getData();
  const grid = document.getElementById('clients-grid');
  grid.innerHTML = '';

  const searchEl = document.getElementById('client-search');
  const query = searchEl ? searchEl.value.trim().toLowerCase() : '';

  // Clear button ko'rsatish/yashirish
  const clearBtn = document.getElementById('search-clear');
  if (clearBtn) clearBtn.style.display = query ? 'block' : 'none';

  let list = d.clients;
  if (query) {
    list = d.clients.filter(cl =>
      (cl.name  && cl.name.toLowerCase().includes(query)) ||
      (cl.phone && cl.phone.toLowerCase().includes(query)) ||
      (cl.address && cl.address.toLowerCase().includes(query)) ||
      (cl.telegram && cl.telegram.toLowerCase().includes(query))
    );
  }

  // Natija haqida ma'lumot
  const infoEl = document.getElementById('search-result-info');
  if (infoEl) {
    if (query) {
      infoEl.style.display = 'block';
      infoEl.textContent = list.length
        ? `"${query}" bo'yicha ${list.length} ta mijoz topildi`
        : `"${query}" bo'yicha hech narsa topilmadi`;
    } else {
      infoEl.style.display = 'none';
    }
  }

  if (!list.length && !query) {
    grid.innerHTML = '<div style="color:var(--muted);font-size:14px;grid-column:span 3;padding:40px 0;">Hali mijozlar yo\'q. "Mijoz qo\'shish" tugmasini bosing.</div>';
    return;
  }
  if (!list.length && query) {
    grid.innerHTML = '<div style="color:var(--muted);font-size:14px;grid-column:span 3;padding:40px 0;">😕 Hech qanday mijoz topilmadi.</div>';
    return;
  }
  list.forEach(cl => grid.appendChild(buildClientCard(cl)));
}

function clearSearch() {
  const el = document.getElementById('client-search');
  if (el) { el.value = ''; el.focus(); }
  renderClients();
}

function zakazBadge(cl) {
  const olindiColor  = cl.zakazOlindi === 'olindi' ? '#c8f03c' : '#ff5252';
  const olindiText   = cl.zakazOlindi === 'olindi' ? '✓ Olindi' : '✗ Olinmadi';
  let holatColor = '#666';
  let holatText  = '⏳ Kutilmoqda';
  if (cl.zakazHolati === 'tayyor')      { holatColor = '#c8f03c'; holatText = '✓ Tayyor'; }
  if (cl.zakazHolati === 'qilinvotdi') { holatColor = '#3c6fff'; holatText = '⚙ Qilinvotdi'; }
  return `<span style="font-size:10px;background:${olindiColor}22;color:${olindiColor};border-radius:5px;padding:2px 7px;">${olindiText}</span>
          <span style="font-size:10px;background:${holatColor}22;color:${holatColor};border-radius:5px;padding:2px 7px;">${holatText}</span>`;
}

function buildClientCard(cl) {
  const card = document.createElement('div');
  card.className = 'client-card';
  card.onclick = () => { window.location.href = 'client-detail.html?id=' + cl.id; };
  const total = (cl.rows || []).reduce((s, r) => s + (r.itog || 0), 0);
  card.innerHTML = `
    <div>
      <div class="client-num">Mijoz-${cl.id}</div>
      <div class="client-name">${cl.name}</div>
      <div class="client-phone">${cl.phone || ''}</div>
      <div class="client-addr">${cl.address || ''}</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">${zakazBadge(cl)}</div>
    </div>
    <div class="client-footer">
      <div class="client-total">${total > 0 ? formatPrice(total) : '—'}</div>
      <div style="display:flex;align-items:center;gap:8px;">
        <button class="eye-btn" onclick="openClientInfoModal(event,${cl.id})" title="Mijoz haqida ma'lumot">👁</button>
        <button class="del-client-btn" onclick="deleteClient(event,${cl.id})" title="O'chirish">🗑</button>
        <div class="client-arrow">→</div>
      </div>
    </div>
  `;
  return card;
}

/* ======================================================
   MIJOZ MA'LUMOT MODALI (👁 ko'z)
====================================================== */
function openClientInfoModal(e, clientId) {
  e.stopPropagation();
  const d = getData();
  const cl = d.clients.find(c => c.id === clientId);
  if (!cl) return;

  document.getElementById('ci-name').textContent     = cl.name;
  document.getElementById('ci-phone').textContent    = cl.phone || '—';
  document.getElementById('ci-address').textContent  = cl.address || '—';
  document.getElementById('ci-telegram').textContent = cl.telegram || '—';

  // Zakaz olindi
  const oEl = document.getElementById('ci-zakaz-olindi');
  oEl.value = cl.zakazOlindi || 'olinmadi';
  oEl.onchange = () => {
    updateClientInfo(clientId, 'zakazOlindi', oEl.value);
    renderClients();
    renderDashboard();
  };

  // Zakaz holati
  const hEl = document.getElementById('ci-zakaz-holati');
  hEl.value = cl.zakazHolati || 'kutilmoqda';
  hEl.onchange = () => {
    updateClientInfo(clientId, 'zakazHolati', hEl.value);
    renderClients();
    renderDashboard();
  };

  // Telegram tahrirlash
  const tgEl = document.getElementById('ci-telegram-inp');
  tgEl.value = cl.telegram || '';
  tgEl.onblur = () => {
    updateClientInfo(clientId, 'telegram', tgEl.value.trim());
    document.getElementById('ci-telegram').textContent = tgEl.value.trim() || '—';
  };

  // Jami summa
  const total = (cl.rows || []).reduce((s, r) => s + (r.itog || 0), 0);
  document.getElementById('ci-total').textContent = formatPrice(total);

  document.getElementById('modal-client-info').style.display = 'flex';
}

function deleteClient(e, clientId) {
  e.stopPropagation();
  if (!confirm('Bu mijozni o\'chirasizmi?')) return;
  const d = getData();
  d.clients = d.clients.filter(c => c.id !== clientId);
  recalcIncome(d);
  saveData(d);
  renderClients();
  renderDashboard();
}

function openAddClientModal() {
  document.getElementById('inp-name').value     = '';
  document.getElementById('inp-phone').value    = '';
  document.getElementById('inp-addr').value     = '';
  document.getElementById('inp-telegram').value = '';
  document.getElementById('modal-add-client').style.display = 'flex';
  setTimeout(() => document.getElementById('inp-name').focus(), 80);
}

function submitAddClient() {
  const name     = document.getElementById('inp-name').value.trim();
  const phone    = document.getElementById('inp-phone').value.trim();
  const addr     = document.getElementById('inp-addr').value.trim();
  const telegram = document.getElementById('inp-telegram').value.trim();
  if (!name) { document.getElementById('inp-name').focus(); return; }
  addClient(name, phone, addr, telegram);
  closeModal('modal-add-client');
  renderClients();
  renderDashboard();
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
});

/* ======================================================
   MA'LUMOTLAR — catalog tables
====================================================== */
const EMPTY_ROWS = 30;

const CAT_META = {
  profiles:   { nameLabel: 'Profil nomi' },
  consts:     { nameLabel: 'Konst nomi' },
  colors:     { nameLabel: 'Rangi', isColor: true, extraPrices: ['oynaPrice','eshiPrice'], extraLabels: ['Oyna rangi narhi','Eshik rangi narhi'] },
  podokolnik: { onlyPrice: true },        // faqat bitta narx
  dvMexanizm: { nameLabel: '2 talik ochiladigan oyna' },
};

function renderMalumotlar() {
  Object.keys(CAT_META).forEach(cat => renderCatalog(cat));
}

function renderCatalog(cat) {
  const d    = getData();
  const meta = CAT_META[cat];
  const tbody = document.getElementById('tbody-' + cat);
  if (!tbody) return;
  tbody.innerHTML = '';
  const items = d[cat] || [];
  const extra = meta.extraPrices || [];

  /* ---- PODOKOLNIK: faqat 1 ta narx qatori ---- */
  if (meta.onlyPrice) {
    const currentPrice = items.length > 0 ? (items[0].price || '') : '';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="cell-num" style="padding:11px 14px;">1</td>
      <td style="padding:11px 14px;color:var(--muted);font-size:13px;">Podokolnik narxi (1 m² uchun)</td>
      <td>
        <input class="cell-input" type="number" id="podokolnik-price-inp"
          value="${currentPrice}" placeholder="0"
          style="color:var(--accent);"
          onblur="savePodokolnikPrice(this.value)"
          onkeydown="if(event.key==='Enter')this.blur()"/>
      </td>
      <td></td>
    `;
    tbody.appendChild(tr);
    return;
  }

  /* ---- Saqlangan qatorlar ---- */
  items.forEach((item, idx) => {
    const tr = document.createElement('tr');
    tr.className = 'saved-row';
    tr.dataset.id  = item.id;
    tr.dataset.cat = cat;

    let nameCell;
    if (meta.isColor) {
      nameCell = `<td>
        <div class="color-swatch-box">
          <input type="color" value="${item.hex || '#888888'}"
            onchange="updateItemField('${cat}','${item.id}','hex',this.value)" title="Rang"/>
          <input class="color-name-input" type="text" value="${item.name || ''}"
            placeholder="Rang nomi..."
            onblur="updateItemField('${cat}','${item.id}','name',this.value)"
            onkeydown="if(event.key==='Enter')this.blur()"/>
        </div></td>`;
    } else {
      nameCell = `<td><input class="cell-input" type="text" value="${item.name || ''}"
        placeholder="Nomi..."
        onblur="updateItemField('${cat}','${item.id}','name',this.value)"
        onkeydown="if(event.key==='Enter')this.blur()"/></td>`;
    }

    let extraCells = extra.map(field => `<td>
      <input class="cell-input" type="number" value="${item[field] || ''}" placeholder="0"
        onblur="updateItemField('${cat}','${item.id}','${field}',this.value)"
        onkeydown="if(event.key==='Enter')this.blur()"
        style="color:var(--accent);"/></td>`).join('');

    tr.innerHTML = `
      <td class="cell-num">${idx + 1}</td>
      ${nameCell}
      <td><input class="cell-input" type="number" value="${item.price || ''}" placeholder="0"
        onblur="updateItemField('${cat}','${item.id}','price',this.value)"
        onkeydown="if(event.key==='Enter')this.blur()"
        style="color:var(--accent);"/></td>
      ${extraCells}
      <td><button class="del-btn" onclick="delMalRow('${cat}','${item.id}')">✕</button></td>
    `;
    tbody.appendChild(tr);
  });

  /* ---- Bo'sh qatorlar ---- */
  for (let i = 0; i < EMPTY_ROWS; i++) {
    const rowNum = items.length + i + 1;
    const tr = document.createElement('tr');
    tr.dataset.cat = cat;

    let emptyNameCell;
    if (meta.isColor) {
      emptyNameCell = `<td><div class="color-swatch-box">
        <input type="color" value="#888888" id="ehex-${cat}-${i}" title="Rang"/>
        <input class="color-name-input" type="text" id="ename-${cat}-${i}"
          placeholder="Rang nomi..." onblur="saveEmptyRow('${cat}',${i})"/>
      </div></td>`;
    } else {
      emptyNameCell = `<td><input class="cell-input" type="text" id="ename-${cat}-${i}"
        placeholder=""
        onblur="saveEmptyRow('${cat}',${i})"
        onkeydown="if(event.key==='Enter')this.blur()"/></td>`;
    }

    let emptyExtraCells = extra.map((field) => `<td>
      <input class="cell-input" type="number" id="e${field}-${cat}-${i}"
        placeholder="" onblur="saveEmptyRow('${cat}',${i})"
        onkeydown="if(event.key==='Enter')this.blur()"
        style="color:var(--accent);"/></td>`).join('');

    tr.innerHTML = `
      <td class="cell-num" style="color:#333;">${rowNum}</td>
      ${emptyNameCell}
      <td><input class="cell-input" type="number" id="eprice-${cat}-${i}"
        placeholder="" onblur="saveEmptyRow('${cat}',${i})"
        onkeydown="if(event.key==='Enter')this.blur()"
        style="color:var(--accent);"/></td>
      ${emptyExtraCells}
      <td></td>
    `;
    tbody.appendChild(tr);
  }
}

// Podokolnik — faqat bitta narx
function savePodokolnikPrice(rawVal) {
  const price = parseFloat(rawVal) || 0;
  const d = getData();
  if (!Array.isArray(d.podokolnik)) d.podokolnik = [];
  if (d.podokolnik.length === 0) {
    d.podokolnik.push({ id: 'podo1', price });
  } else {
    d.podokolnik[0].price = price;
  }
  // Barcha mijozlarni qayta hisoblash
  d.clients.forEach(cl => {
    (cl.rows || []).forEach(row => {
      row.itog = calcRowItog(row, d);
    });
  });
  recalcIncome(d);
  saveData(d);
}

function updateItemField(cat, id, field, rawVal) {
  const d = getData();
  const item = (d[cat] || []).find(x => x.id === id);
  if (!item) return;
  if (field === 'price' || field === 'oynaPrice' || field === 'eshiPrice') {
    item[field] = parseFloat(rawVal) || 0;
  } else {
    item[field] = rawVal;
  }
  // Narx o'zgarse — barcha mijozlarni qayta hisoblash
  if (field === 'price') {
    d.clients.forEach(cl => {
      (cl.rows || []).forEach(row => { row.itog = calcRowItog(row, d); });
    });
    recalcIncome(d);
  }
  saveData(d);
}

function saveEmptyRow(cat, rowIdx) {
  const meta   = CAT_META[cat];
  if (meta.onlyPrice) return;
  const nameEl  = document.getElementById('ename-' + cat + '-' + rowIdx);
  const priceEl = document.getElementById('eprice-' + cat + '-' + rowIdx);
  if (!nameEl) return;
  const name = nameEl.value.trim();
  if (!name) return;
  const price = parseFloat(priceEl ? priceEl.value : '0') || 0;
  const id    = cat[0] + Date.now() + rowIdx;
  const item  = { id, name, price };
  if (meta.isColor) {
    const hexEl = document.getElementById('ehex-' + cat + '-' + rowIdx);
    item.hex = hexEl ? hexEl.value : '#888888';
  }
  (meta.extraPrices || []).forEach(field => {
    const el = document.getElementById('e' + field + '-' + cat + '-' + rowIdx);
    item[field] = parseFloat(el ? el.value : '0') || 0;
  });
  addCatalogItem(cat, item);
  renderCatalog(cat);
}

function delMalRow(cat, id) {
  if (!confirm('Bu qatorni o\'chirasizmi?')) return;
  deleteCatalogItem(cat, id);
  renderCatalog(cat);
}

function addMalRow(cat) {
  const nameEl = document.getElementById('ename-' + cat + '-0');
  if (nameEl) nameEl.focus();
  else {
    // Podokolnik uchun
    const priceInp = document.getElementById('podokolnik-price-inp');
    if (priceInp) priceInp.focus();
  }
}

/* ======================================================
   SOZLAMALAR
====================================================== */
function renderSozlamalar() {
  const d = getData();
  const stat = document.getElementById('settings-stat');
  if (stat) stat.textContent = `${d.clients.length} mijoz, ${(d.orders||[]).length} zakaz`;
}

function clearAllData() {
  if (!confirm('Barcha ma\'lumotlar o\'chiriladi! Davom etasizmi?')) return;
  localStorage.removeItem('crm_data');
  renderSozlamalar();
  renderDashboard();
  alert('Ma\'lumotlar tozalandi.');
}

/* ======================================================
   INIT
====================================================== */
document.addEventListener('DOMContentLoaded', () => {
  renderDashboard();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
    // Qidiruv ochiq bo'lsa — tozalash
    const se = document.getElementById('client-search');
    if (se && se.value) { se.value = ''; renderClients(); }
  }
  if (e.key === 'Enter' && document.getElementById('modal-add-client').style.display !== 'none') submitAddClient();
});
