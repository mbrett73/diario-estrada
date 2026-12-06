'use strict';
/* Diário de Aventuras - Moto (antes Diário de Estrada) — viagens de moto: roteiro, gastos, manutenção, painel e fotos no mapa.
   Tudo fica salvo no próprio celular (IndexedDB). Backup pelo menu. */

// ---------------------------------------------------------------- versão
// A cada mudança: suba APP_VERSION aqui E a constante VERSION em sw.js (os dois iguais),
// e acrescente uma linha no topo de CHANGELOG.
const APP_VERSION = '1.9';
const CHANGELOG = [
  { v: '1.9', d: '2026-12-06', items: ['Novo logo dentro do app e ícone na tela do celular: o capacete de aventura','Painel mostra quanto falta até a próxima parada; sem paradas no meio do caminho, mostra quanto falta até o destino final'] },
  { v: '1.8', d: '2026-12-06', items: ['A imagem da estrada vista do guidão virou o logo também dentro do app', 'O logo do canal Moto Hacks foi para o menu Backup e ajustes, com links para o YouTube e o Instagram'] },
  { v: '1.7', d: '2026-12-06', items: ['Novo ícone do app no celular: a estrada vista do guidão da moto'] },
  { v: '1.6', d: '2026-12-04', items: ['Logo do canal Moto Hacks no ícone do app, na abertura e no topo da tela', 'Novas cores combinando com o logo: preto, dourado e azul'] },
  { v: '1.5', d: '2026-11-17', items: ['Novo nome: Diário de Aventuras - Moto', 'Tela inicial com as viagens da mais nova para a mais antiga e botão + para planejar ou iniciar uma viagem', 'Painel da viagem em andamento para usar no suporte da moto: velocidade, distância, tempo, máxima, média, inclinação, tanque e próxima parada', 'Plano de manutenção por km e por data, com alarmes quando o km ou a data chegam', 'Durante a gravação, o odômetro da moto avança com o GPS'] },
  { v: '1.4', d: '2026-11-16', items: ['App Android instalável (APK): grava o trajeto com a tela desligada ou com outro app aberto', 'No app Android, backup, planilha e fotos saem pelo menu Compartilhar do celular'] },
  { v: '1.3', d: '2026-11-16', items: ['Hotel e custo de hospedagem em cada parada, somados no total da parada e da viagem', 'Gastos ligados a uma parada; cada parada mostra o seu total, e a aba Gastos mostra o total por parada', 'Fotos por parada: tire ou escolha fotos direto na parada e mude a foto de parada quando quiser'] },
  { v: '1.2', d: '2026-11-15', items: ['Número da versão e histórico de mudanças no menu', 'Aviso de nova versão com botão Atualizar'] },
  { v: '1.1', d: '2026-11-15', items: ['Escolher fotos da galeria e tocar no ponto do trajeto onde aparecem', 'Mudar o ponto de uma foto no trajeto'] },
  { v: '1.0', d: '2026-11-15', items: ['Primeira versão: viagens com roteiro, gastos, moto e manutenção, fotos e trajeto no mapa, backup'] }
];

// NATIVE: rodando dentro do app Android (APK feito com Capacitor), e não no navegador.
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const plug = n => window.Capacitor.Plugins[n];

// ---------------------------------------------------------------- utilidades
const $ =(s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = n => BRL.format(n || 0);
const nf = (n, d = 0) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n || 0);
function parseNum(v) {
  if (v == null) return null;
  let s = String(v).trim().replace(/[R$\s]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isFinite(n) ? n : null;
}
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const toDate = iso => new Date(iso + 'T12:00:00');
const fmtD = (iso, opt = { day: '2-digit', month: 'short' }) => iso ? toDate(iso).toLocaleDateString('pt-BR', opt).replace('.', '') : '';
const fmtDL = iso => iso ? toDate(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, '') : 'Sem data';
const fmtTs = ts => new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '');
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5) + 1;
function haversine(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const LS = {
  get(k, d) { try { const v = localStorage.getItem('de:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('de:' + k, JSON.stringify(v)); } catch { } }
};
let toastT;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------------------------------------------------------------- ícones
const P = {
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  moto: '<circle cx="5" cy="16" r="3.5"/><circle cx="19" cy="16" r="3.5"/><path d="M5 16h6l3-5h-4M14 11l2-4h2M19 16l-3-5"/><path d="M8 11h3"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  locate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  rec: '<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  fuel: '<path d="M4 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15M3 20h12M4 10h10"/><path d="m14 8 3 3v6a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 0-5-5l2.5 2.5-1 2-2 1z"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>',
  install: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 7v7M9 11l3 3 3-3"/>',
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  bed: '<path d="M3 19V6M3 14h18v5M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="10.5" r="1.8"/>',
  gauge: '<path d="M4.5 17a8.5 8.5 0 1 1 15 0"/><path d="m12 13 4-5"/><circle cx="12" cy="13" r="1.4" fill="currentColor"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
};
const ic = (n, extra = '') => `<svg class="ic" ${extra} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

// ---------------------------------------------------------------- banco local
const STORES = ['trips', 'expenses', 'bikes', 'maint', 'photos', 'track'];
let _db;
function db() {
  if (!_db) _db = new Promise((res, rej) => {
    const r = indexedDB.open('diario-estrada', 1);
    r.onupgradeneeded = () => { const d = r.result; for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return _db;
}
function done(t) { return new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
async function dbAll(store) { const d = await db(); return new Promise((res, rej) => { const r = d.transaction(store).objectStore(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function dbPut(store, ...objs) { const d = await db(); const t = d.transaction(store, 'readwrite'); for (const o of objs) t.objectStore(store).put(o); await done(t); askPersist(); }
async function dbDel(store, ...ids) { const d = await db(); const t = d.transaction(store, 'readwrite'); for (const i of ids) t.objectStore(store).delete(i); await done(t); }

const S = { trips: [], expenses: [], bikes: [], maint: [], photos: [], track: [] };
async function save(store, obj) {
  const arr = S[store]; const i = arr.findIndex(x => x.id === obj.id);
  if (i >= 0) arr[i] = obj; else arr.push(obj);
  await dbPut(store, obj);
  return obj;
}
async function remove(store, id) { S[store] = S[store].filter(x => x.id !== id); await dbDel(store, id); }
let persistAsked = false;
function askPersist() { if (persistAsked) return; persistAsked = true; try { navigator.storage?.persist?.(); } catch { } }

// ---------------------------------------------------------------- estado de tela
let tab = LS.get('tab', 'viagem');
let tripOpen = LS.get('tripOpen', false); // aba Viagens: false = lista de viagens, true = viagem aberta
let gf = LS.get('gf', 'trip');
const CATS = [
  { k: 'comb', n: 'Combustível', c: '#d39a00' },
  { k: 'hosp', n: 'Hospedagem', c: '#3b6fb6' },
  { k: 'alim', n: 'Alimentação', c: '#c8582c' },
  { k: 'ped', n: 'Pedágio', c: '#8a5fb0' },
  { k: 'manut', n: 'Manutenção', c: '#1f8a52' },
  { k: 'passeio', n: 'Passeios', c: '#1b8c95' },
  { k: 'outros', n: 'Outros', c: '#77807a' }
];
const cat = k => CATS.find(c => c.k === k) || CATS[CATS.length - 1];
const MAINT_TYPES = ['Troca de óleo', 'Filtro de óleo', 'Filtro de ar', 'Pneu dianteiro', 'Pneu traseiro', 'Relação (kit)', 'Lubrificar corrente', 'Pastilhas de freio', 'Fluido de freio', 'Revisão', 'Bateria', 'Velas', 'Licenciamento', 'Seguro', 'Outros'];
// Plano sugerido: [serviço, a cada km, a cada meses]. O piloto ajusta pelo manual da moto.
const PLAN_SUGG = [['Troca de óleo', 5000, 6], ['Filtro de óleo', 10000, 12], ['Filtro de ar', 10000, 12], ['Lubrificar corrente', 1000, null], ['Relação (kit)', 20000, null], ['Pastilhas de freio', 10000, null], ['Fluido de freio', null, 24], ['Revisão', 6000, 12]];

// ---------------------------------------------------------------- consultas
const curTrip = () => S.trips.find(t => t.id === LS.get('trip', null)) || [...S.trips].sort((a, b) => (b.start || '').localeCompare(a.start || ''))[0] || null;
const curBike = () => S.bikes.find(b => b.id === LS.get('bike', null)) || S.bikes[0] || null;
const tripExp = id => S.expenses.filter(e => e.tripId === id);
const tripPhotos = id => S.photos.filter(p => p.tripId === id).sort((a, b) => a.ts - b.ts);
const tripTrack = id => S.track.filter(p => p.tripId === id).sort((a, b) => a.ts - b.ts);
const sum = (arr, f) => arr.reduce((s, x) => s + (f(x) || 0), 0);
const stopExp = (tripId, sid) => S.expenses.filter(e => e.tripId === tripId && e.stopId === sid);
const stopPhotos = (tripId, sid) => tripPhotos(tripId).filter(p => p.stopId === sid);
const hotelExp = sid => S.expenses.find(e => e.hotelOf === sid);
const stopOf = (tripId, sid) => sid ? S.trips.find(t => t.id === tripId)?.stops?.find(s => s.id === sid) || null : null;
function pathKm(pts) { let k = 0; for (let i = 1; i < pts.length; i++) k += haversine(pts[i - 1], pts[i]); return k; }
const plannedKm = t => sum(t.stops || [], s => s.km);
// Km rodados: a linha gravada no mapa ou a soma das pilotagens, o que for maior.
const riddenKm = t => Math.max(pathKm(tripTrack(t.id)), sum(t.rides || [], r => r.km));
function tripStatus(t) {
  const d = todayISO();
  if (t.start && t.end && d >= t.start && d <= t.end) return 'Na estrada';
  if (t.end && d > t.end) return 'Concluída';
  return 'Planejada';
}
function fuelLog(bikeId) {
  return S.expenses.filter(e => e.cat === 'comb' && e.bikeId === bikeId && e.odo > 0 && e.liters > 0).sort((a, b) => a.odo - b.odo);
}
function avgKmL(bike) {
  if (!bike) return null;
  const log = fuelLog(bike.id);
  if (log.length >= 2) {
    const km = log[log.length - 1].odo - log[0].odo;
    const l = sum(log.slice(1), e => e.liters);
    if (km > 0 && l > 0) return { v: km / l, src: 'abastecimentos' };
  }
  return bike.kmL ? { v: bike.kmL, src: 'informado' } : null;
}
function curOdo(bike) {
  if (!bike) return 0;
  return Math.max(bike.odo || 0, ...S.maint.filter(m => m.bikeId === bike.id).map(m => m.km || 0), ...fuelLog(bike.id).map(e => e.odo));
}
function lastFuelPrice() {
  const f = S.expenses.filter(e => e.cat === 'comb' && e.liters > 0).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  return f ? f.amount / f.liters : null;
}

// ---------------------------------------------------------------- navegação
const TABS = { viagem: ['route', 'Viagens'], gastos: ['wallet', 'Gastos'], painel: ['gauge', 'Painel'], mapa: ['map', 'Mapa'], moto: ['moto', 'Moto'] };
$$('.tabs button').forEach(b => { const [i, n] = TABS[b.dataset.tab]; b.innerHTML = ic(i) + n; b.onclick = () => { if (b.dataset.tab === 'viagem' && tab === 'viagem' && tripOpen) setTripOpen(false); go(b.dataset.tab); }; });
function go(t) { tab = t; LS.set('tab', t); render(); $('#view').scrollTop = 0; }
function setTripOpen(v) { tripOpen = v; LS.set('tripOpen', v); }
function openTrip(id) { LS.set('trip', id); setTripOpen(true); go('viagem'); }

function render() {
  $$('.tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const t = curTrip();
  $('#hdrTrip').textContent = t ? '· ' + t.name : '';
  const isMap = tab === 'mapa';
  $('#view').hidden = isMap; $('#mapView').hidden = !isMap;
  const fab = $('#fab'), gal = $('#galBtn');
  fab.hidden = false; gal.hidden = true; fab.classList.remove('round-fab'); fab.removeAttribute('aria-label');
  if (tab !== 'painel') stopDash();
  const al = maintAlerts(), dot = $('.tabs [data-tab=moto]');
  dot.querySelector('.tab-dot')?.remove();
  if (al.length) dot.insertAdjacentHTML('beforeend', `<i class="tab-dot ${al.some(a => a.s.st === 'due') ? '' : 'soon'}"></i>`);
  if (tab === 'viagem' && (!tripOpen || !t)) { fab.innerHTML = ic('plus'); fab.classList.add('round-fab'); fab.setAttribute('aria-label', 'Nova viagem'); fab.onclick = newTripMenu; fab.hidden = !S.trips.length; renderHome(); }
  else if (tab === 'viagem') { fab.innerHTML = ic('camera') + 'Foto'; fab.onclick = () => startCamera(); renderViagem(); }
  else if (tab === 'painel') { fab.hidden = true; renderPainel(); }
  else if (tab === 'gastos') { fab.innerHTML = ic('plus') + 'Gasto'; fab.onclick = () => expenseForm(); renderGastos(); }
  else if (tab === 'moto') { fab.innerHTML = ic('wrench') + 'Manutenção'; fab.onclick = () => maintForm(); fab.hidden = !curBike(); renderMoto(); }
  else { fab.innerHTML = ic('camera') + 'Foto'; fab.onclick = () => startCamera(); gal.hidden = false; gal.innerHTML = ic('image') + 'Da galeria'; gal.onclick = () => startGallery(); showMap(); }
}

// ---------------------------------------------------------------- VIAGENS (tela inicial)
// Data usada para ordenar: início da viagem; sem data, o dia em que foi criada.
const isoOf = ts => { const d = new Date(ts); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const tripDate = t => t.start || (t.created ? isoOf(t.created) : '');
const sortedTrips = () => [...S.trips].sort((a, b) => tripDate(b).localeCompare(tripDate(a)) || (b.created || 0) - (a.created || 0));
const fmtNum = iso => iso ? iso.split('-').reverse().join('/') : 'Sem data';
const brl0 = n => 'R$ ' + nf(n);
function tripCard(t) {
  const km = riddenKm(t), planned = plannedKm(t), spent = sum(tripExp(t.id), e => e.amount), ph = tripPhotos(t.id).length;
  const days = t.start && t.end ? daysBetween(t.start, t.end) : null;
  const live = rec.watch != null && rec.tripId === t.id, st = tripStatus(t);
  const kmShow = km > 1 ? km : planned;
  return `<li><button class="trip-card" data-act="open-trip" data-id="${t.id}">
    <span class="tc-top"><b>${fmtNum(tripDate(t))}</b><span>${days ? `${days} ${days > 1 ? 'dias' : 'dia'}` : ''}</span></span>
    <span class="tc-name">${esc(t.name)}</span>
    <span class="tc-sub"><span class="chip-s ${live ? 'live' : st === 'Concluída' ? 'done' : ''}">${live ? 'Gravando' : st}</span>${t.origin || t.dest ? `<span>${esc([t.origin, t.dest].filter(Boolean).join(' → '))}</span>` : ''}${t.exemplo ? '<span>Exemplo</span>' : ''}</span>
    <span class="tc-nums">
      <span><b>${nf(kmShow, kmShow && kmShow < 10 ? 1 : 0)}</b><i>km ${km > 1 ? 'rodados' : 'previstos'}</i></span>
      <span><b>${brl0(spent)}</b><i>gasto</i></span>
      <span><b>${ph}</b><i>${ph === 1 ? 'foto' : 'fotos'}</i></span>
    </span></button></li>`;
}
function renderHome() {
  const v = $('#view');
  if (!S.trips.length) {
    v.innerHTML = `<div class="empty">
      <img class="empty-logo" src="icons/logo.png" alt="">
      <h1>Sua próxima aventura começa aqui</h1>
      <p class="muted">Monte o roteiro, controle cada real gasto na estrada, acompanhe a viagem no painel e deixe as fotos marcadas no mapa, no ponto exato onde você parou.</p>
      <ul class="muted small">
        <li>Roteiro com paradas, quilometragem e alerta de autonomia do tanque</li>
        <li>Painel com velocidade, distância e tempo para usar no suporte da moto</li>
        <li>Gastos por categoria, comparados com o orçamento</li>
        <li>Plano de manutenção com alarmes por km e por data</li>
        <li>Fotos com GPS e trajeto gravado no mapa</li>
      </ul>
      <div class="btn-row"><button class="btn primary" data-act="new-trip">${ic('plus')}Planejar viagem</button>
      <button class="btn" data-act="quick-start">${ic('play')}Iniciar agora</button>
      <button class="btn" data-act="demo">Ver com dados de exemplo</button></div>
    </div>`;
    return;
  }
  const al = maintAlerts(), lt = rec.watch != null ? S.trips.find(x => x.id === rec.tripId) : null;
  v.innerHTML = `
    <div class="home-head"><h1>Minhas viagens</h1><span class="muted small">${S.trips.length} ${S.trips.length === 1 ? 'viagem' : 'viagens'}</span></div>
    ${lt ? `<button class="notice live" data-act="go-painel">${ic('rec')}<span>Gravando “${esc(lt.name)}”<small>Toque para abrir o painel</small></span>${ic('gauge')}</button>` : ''}
    ${al.length ? `<button class="notice ${al.some(a => a.s.st === 'due') ? 'due' : ''}" data-act="go-moto">${ic('wrench')}<span>${al.length === 1 ? esc(al[0].it.type) + ': ' + statusText(al[0].s) : al.length + ' manutenções pedem atenção'}<small>${al.length === 1 ? esc(al[0].b.name) : al.map(a => esc(a.it.type)).join(', ')}</small></span></button>` : ''}
    <ul class="trip-list">${sortedTrips().map(tripCard).join('')}</ul>`;
}
function newTripMenu() {
  const lt = rec.watch != null ? S.trips.find(x => x.id === rec.tripId) : null;
  openSheet(`<h3>Nova viagem</h3>
    <div class="menu-list">
      ${lt ? `<button class="btn primary" id="nPanel">${ic('gauge')}Voltar ao painel (gravando “${esc(lt.name)}”)</button>` : ''}
      <button class="btn ${lt ? '' : 'primary'}" id="nStart">${ic('play')}Iniciar viagem agora</button>
      <p class="help">Cria a viagem com a data de hoje, começa a gravar o trajeto e abre o painel.</p>
      <button class="btn" id="nPlan">${ic('route')}Planejar viagem</button>
      <p class="help">Monte antes o roteiro com paradas, datas, hotéis e orçamento.</p>
    </div>
    <div class="sheet-actions"><button class="btn" data-close>Cancelar</button></div>`, null, b => {
    const p = $('#nPanel', b); if (p) p.onclick = () => { closeSheet(); go('painel'); };
    $('#nStart', b).onclick = quickStartForm;
    $('#nPlan', b).onclick = () => tripForm();
  });
}
function quickStartForm() {
  const today = todayISO();
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px" novalidate>
    <h3>Iniciar viagem agora</h3>
    <label>Nome da viagem<input id="q-name" name="name" value="Viagem de ${fmtNum(today).slice(0, 5)}"></label>
    <div class="row2"><label>Saída de<input id="q-origin" name="origin" placeholder="Cidade"></label><label>Destino<input id="q-dest" name="dest" placeholder="Se já souber"></label></div>
    ${rec.watch != null ? `<p class="help">A gravação da viagem atual será encerrada.</p>` : ''}
    <div class="sheet-actions"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn primary">${ic('play')}Iniciar</button></div></form>`, async d => {
    if (rec.watch != null) await stopRec(true);
    const o = { id: uid(), stops: [], created: Date.now(), name: d.name.trim() || 'Viagem de ' + fmtNum(today), origin: d.origin.trim(), dest: d.dest.trim(), start: today, end: today };
    await save('trips', o); LS.set('trip', o.id); setTripOpen(true);
    setTimeout(() => { go('painel'); toggleRec(); }, 0);
  });
}

// ---------------------------------------------------------------- VIAGEM aberta
const photoGrid = list => `<div class="grid">${list.slice().reverse().map(p => `<button type="button" class="thumb" data-act="photo" data-id="${p.id}" aria-label="Foto de ${fmtTs(p.ts)}"><img src="${p.thumb}" alt="">${p.lat == null ? '<span class="nopin">sem local</span>' : ''}</button>`).join('')}</div>`;
function renderViagem() {
  const v = $('#view');
  const t = curTrip();
  const exp = tripExp(t.id), spent = sum(exp, e => e.amount);
  const photos = tripPhotos(t.id), trk = tripTrack(t.id);
  const ridden = riddenKm(t), planned = plannedKm(t);
  const days = t.start && t.end ? daysBetween(t.start, t.end) : null;
  const bike = curBike(), kml = avgKmL(bike), autonomy = bike?.tank && kml ? bike.tank * kml.v : null;
  const kmForCost = ridden > 1 ? ridden : planned;
  const pct = t.budget ? spent / t.budget : 0;
  const stops = t.stops || [];
  const price = t.fuelPrice || lastFuelPrice();
  const live = rec.watch != null && rec.tripId === t.id;
  const rides = (t.rides || []).slice().sort((a, b) => b.start - a.start);
  v.innerHTML = `
  <div class="back-bar"><button class="link" data-act="home">${ic('back')}Viagens</button></div>
  <div class="placa" role="group" aria-label="Resumo da viagem">
    <div class="placa-in">
      <div class="eyebrow"><span class="status">${tripStatus(t)}</span>${t.exemplo ? '<span>Exemplo</span>' : ''}</div>
      <h1>${esc(t.dest || t.name)}</h1>
      <div class="route">${t.origin ? `<span>${esc(t.origin)}</span><span class="arrow">→</span>` : ''}<span>${esc(t.dest || '')}</span>${planned ? `<span class="km-tag num">${nf(planned)} km</span>` : ''}</div>
      <div class="dates">${t.start ? fmtD(t.start, { day: '2-digit', month: 'short', year: 'numeric' }) : 'Sem data'}${t.end ? ' a ' + fmtD(t.end, { day: '2-digit', month: 'short', year: 'numeric' }) : ''}${days ? ` · ${days} ${days > 1 ? 'dias' : 'dia'}` : ''}</div>
    </div>
  </div>
  <div class="stats">
    <div class="stat"><div class="k">Gasto</div><div class="v">${brl(spent)}</div><div class="s">${t.budget ? 'de ' + brl(t.budget) : 'sem orçamento'}</div></div>
    <div class="stat"><div class="k">Rodado</div><div class="v num">${nf(ridden)} km</div><div class="s">${planned ? 'previsto ' + nf(planned) + ' km' : 'grave no Mapa'}</div></div>
    <div class="stat"><div class="k">Custo por km</div><div class="v">${kmForCost > 1 ? brl(spent / kmForCost) : '—'}</div><div class="s">${ridden > 1 ? 'sobre o rodado' : 'sobre o previsto'}</div></div>
    <div class="stat"><div class="k">Fotos</div><div class="v num">${photos.length}</div><div class="s">${!photos.length ? 'nenhuma ainda' : photos.filter(p => p.lat == null).length ? photos.filter(p => p.lat == null).length + ' sem local' : 'todas no mapa'}</div></div>
  </div>
  <button class="btn ${live ? '' : 'primary'} dash-go" data-act="go-painel" style="min-height:56px;font-size:21px">${ic(live ? 'gauge' : 'play')}${live ? 'Gravando · abrir painel' : 'Iniciar no painel'}</button>
  ${t.budget ? `<div class="card" style="display:flex;flex-direction:column;gap:6px">
    <div class="bar ${pct > 1 ? 'over' : pct > .85 ? 'warn' : ''}"><i style="width:${Math.min(100, pct * 100).toFixed(1)}%"></i></div>
    <div class="bar-legend"><span>${nf(pct * 100)}% do orçamento</span><span>${pct > 1 ? 'passou ' + brl(spent - t.budget) : 'restam ' + brl(t.budget - spent)}</span></div></div>` : ''}

  <section class="card">
    <div class="card-head"><h2>Roteiro <span class="count">${stops.length} ${stops.length === 1 ? 'parada' : 'paradas'}</span></h2>
      <button class="btn sm" data-act="add-stop">${ic('plus')}Parada</button></div>
    ${stops.length ? `<ol class="stops">${stops.map((s, i) => `
      <li class="stop ${s.done ? 'done' : ''}">
        <button class="chk" data-act="toggle-stop" data-id="${s.id}" aria-label="${s.done ? 'Desmarcar' : 'Marcar'} ${esc(s.name)} como concluída">${ic('check', 'stroke-width="3"')}</button>
        <button class="stop-main" data-act="open-stop" data-id="${s.id}">
          <b>${esc(s.name)}</b>
          <span class="stop-meta">${s.date ? `<span>${fmtDL(s.date)}</span>` : ''}${s.km ? `<span class="num">${i === 0 ? 'saída · ' : ''}${nf(s.km)} km no trecho</span>` : ''}</span>
          ${(() => {
      const he = hotelExp(s.id), se = stopExp(t.id, s.id), sp = stopPhotos(t.id, s.id);
      return `${s.hotel || he ? `<span class="stop-hotel">${ic('bed')}<span>${esc(s.hotel || 'Hospedagem')}${he ? ` · <b class="num">${brl(he.amount)}</b>` : ''}</span></span>` : ''}
          ${se.length ? `<span class="stop-cost">Total da parada <b class="num">${brl(sum(se, e => e.amount))}</b> · ${se.length} ${se.length === 1 ? 'gasto' : 'gastos'}</span>` : ''}
          ${sp.length ? `<span class="stop-thumbs">${sp.slice(0, 4).map(p => `<img src="${p.thumb}" alt="">`).join('')}${sp.length > 4 ? `<i>+${sp.length - 4}</i>` : ''}</span>` : ''}`;
    })()}
          ${s.notes ? `<span class="stop-notes">${esc(s.notes)}</span>` : ''}
          ${autonomy && s.km > autonomy * .8 ? `<span class="flag">${ic('alert')}Trecho passa de 80% da autonomia (cerca de ${nf(autonomy)} km). Planeje abastecer no caminho.</span>` : ''}
        </button>
      </li>`).join('')}</ol>
      ${(() => { const hs = sum(stops, s => hotelExp(s.id)?.amount), ps = sum(stops, s => sum(stopExp(t.id, s.id), e => e.amount)); return ps ? `<p class="help">Hospedagem nas paradas: <b class="num">${brl(hs)}</b> · Total lançado nas paradas: <b class="num">${brl(ps)}</b>. Toque numa parada para ver gastos e fotos.</p>` : `<p class="help">Toque numa parada para lançar hotel, gastos e fotos dela.</p>`; })()}` : `<p class="muted small">Adicione as cidades e pontos de parada na ordem da viagem. Informe os km de cada trecho para calcular combustível e autonomia.</p>`}
  </section>

  <section class="card">
    <div class="card-head"><h2>${ic('fuel')}Combustível previsto</h2><button class="btn sm ghost" data-act="edit-trip">Preço do litro</button></div>
    ${planned && kml ? (() => { const l = planned / kml.v; return `
      <div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div><div class="muted small">Litros</div><div style="font:700 24px var(--f-display)" class="num">${nf(l, 1)} L</div></div>
        <div><div class="muted small">Custo</div><div style="font:700 24px var(--f-display)">${price ? brl(l * price) : '—'}</div></div>
        <div><div class="muted small">Tanques</div><div style="font:700 24px var(--f-display)" class="num">${bike?.tank ? nf(l / bike.tank, 1) : '—'}</div></div>
      </div>
      <p class="help">${nf(planned)} km a ${nf(kml.v, 1)} km/l (${kml.src === 'abastecimentos' ? 'média dos seus abastecimentos' : 'consumo informado'})${price ? ` · litro a ${brl(price)}` : ' · informe o preço do litro'}${autonomy ? ` · autonomia de ${nf(autonomy)} km` : ''}.</p>`; })()
      : `<p class="help">${!bike ? 'Cadastre sua moto na aba Moto com consumo e tamanho do tanque.' : !kml ? 'Informe o consumo da moto (km/l) na aba Moto ou registre dois abastecimentos com odômetro.' : 'Adicione os km de cada trecho no roteiro.'}</p>`}
  </section>

  <section class="card">
    <div class="card-head"><h2>Fotos <span class="count">${photos.length}</span></h2>
      <div class="btn-row"><button class="btn sm" data-act="gallery">${ic('image')}Galeria</button><button class="btn sm" data-act="camera">${ic('camera')}Câmera</button></div></div>
    ${photos.length ? [...stops.map(s => ({ name: s.name, items: photos.filter(p => p.stopId === s.id) })), { name: 'Sem parada', items: photos.filter(p => !p.stopId || !stops.some(s => s.id === p.stopId)) }]
      .filter(g => g.items.length).map(g => `<div class="day-h"><span>${esc(g.name)}</span><span class="num">${g.items.length}</span></div>${photoGrid(g.items)}`).join('')
      : `<p class="muted small">Cada foto tirada pelo app guarda o ponto do GPS e aparece no mapa da viagem. Para guardar fotos numa parada, toque na parada no roteiro.</p>`}
  </section>

  ${rides.length ? `<section class="card"><h2>${ic('gauge')}Pilotagens <span class="count">${rides.length}</span></h2>
    <ul class="rows">${rides.map(r => `<li><div class="row" style="cursor:default">
      <span class="main"><b>${fmtTs(r.start)}</b><span>${fmtDur(r.end - r.start)} · máx ${nf(r.max)} km/h · média ${nf(r.avg)} km/h${r.lean ? ` · incl. ${nf(r.lean)}°` : ''}</span></span>
      <span class="amt">${nf(r.km, 1)} km</span></div></li>`).join('')}</ul></section>` : ''}
  ${t.notes ? `<section class="card"><h2>Anotações</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(t.notes)}</p></section>` : ''}
  <div class="btn-row"><button class="btn" data-act="edit-trip">${ic('edit')}Editar viagem</button><button class="btn danger" data-act="del-trip">${ic('trash')}Apagar</button></div>`;
}

// ---------------------------------------------------------------- GASTOS
function renderGastos() {
  const v = $('#view'), t = curTrip();
  if (gf === 'trip' && !t) gf = 'all';
  const list = (gf === 'trip' ? tripExp(t.id) : S.expenses).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
  const total = sum(list, e => e.amount);
  const byCat = CATS.map(c => ({ ...c, v: sum(list.filter(e => e.cat === c.k), e => e.amount) })).filter(c => c.v > 0).sort((a, b) => b.v - a.v);
  const max = Math.max(1, ...byCat.map(c => c.v));
  const days = [...new Set(list.map(e => e.date))];
  const fuel = list.filter(e => e.cat === 'comb');
  const liters = sum(fuel, e => e.liters);
  v.innerHTML = `
  <div class="seg" role="group" aria-label="Filtrar gastos">
    <button data-act="gf" data-v="trip" aria-pressed="${gf === 'trip'}" ${t ? '' : 'disabled'}>${t ? esc(t.name) : 'Sem viagem'}</button>
    <button data-act="gf" data-v="all" aria-pressed="${gf === 'all'}">Todos os gastos</button>
  </div>
  <div class="stats">
    <div class="stat"><div class="k">Total</div><div class="v">${brl(total)}</div><div class="s">${list.length} ${list.length === 1 ? 'lançamento' : 'lançamentos'}</div></div>
    <div class="stat"><div class="k">Média por dia</div><div class="v">${days.length ? brl(total / days.length) : '—'}</div><div class="s">${days.length} ${days.length === 1 ? 'dia com gasto' : 'dias com gasto'}</div></div>
    <div class="stat"><div class="k">Combustível</div><div class="v num">${nf(liters, 1)} L</div><div class="s">${liters ? 'média ' + brl(sum(fuel.filter(e => e.liters), e => e.amount) / liters) + '/L' : 'sem abastecimento'}</div></div>
    <div class="stat"><div class="k">${gf === 'trip' && t?.budget ? 'Orçamento' : 'Maior gasto'}</div><div class="v">${gf === 'trip' && t?.budget ? brl(t.budget - total) : byCat[0] ? esc(byCat[0].n) : '—'}</div><div class="s">${gf === 'trip' && t?.budget ? (total > t.budget ? 'acima do orçamento' : 'disponível') : byCat[0] ? brl(byCat[0].v) : ''}</div></div>
  </div>
  ${byCat.length ? `<section class="card"><h2>Por categoria</h2><div class="catbars">${byCat.map(c => `
    <div class="catbar"><span>${c.n}</span><span class="track"><i style="width:${(c.v / max * 100).toFixed(1)}%;background:${c.c}"></i></span><span class="val">${brl(c.v)}</span></div>`).join('')}</div></section>` : ''}
  ${(() => {
      if (gf !== 'trip' || !t?.stops?.length) return '';
      const bs = t.stops.map(s => ({ s, v: sum(stopExp(t.id, s.id), e => e.amount) })).filter(x => x.v > 0);
      const none = total - sum(bs, x => x.v);
      if (!bs.length) return '';
      const mx = Math.max(1, ...bs.map(x => x.v), none);
      return `<section class="card"><h2>Por parada</h2><div class="catbars">${bs.map(x => `
      <button type="button" class="catbar link-row" data-act="open-stop" data-id="${x.s.id}"><span class="nm">${esc(x.s.name)}</span><span class="track"><i style="width:${(x.v / mx * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="val">${brl(x.v)}</span></button>`).join('')}
      ${none > 0.005 ? `<div class="catbar"><span class="nm muted">Sem parada</span><span class="track"><i style="width:${(none / mx * 100).toFixed(1)}%;background:var(--muted)"></i></span><span class="val">${brl(none)}</span></div>` : ''}</div></section>`;
    })()}
  <section class="card">
    <div class="card-head"><h2>Lançamentos</h2></div>
    ${list.length ? days.map(d => {
    const items = list.filter(e => e.date === d);
    return `<div class="day-h"><span>${fmtDL(d)}</span><span class="num">${brl(sum(items, e => e.amount))}</span></div>
      <ul class="rows">${items.map(e => `<li><button class="row" data-act="edit-exp" data-id="${e.id}">
        <span class="dot" style="background:${cat(e.cat).c}"></span>
        <span class="main"><b>${esc(e.desc || cat(e.cat).n)}</b><span>${cat(e.cat).n}${e.liters ? ` · ${nf(e.liters, 2)} L · ${brl(e.amount / e.liters)}/L` : ''}${e.odo ? ` · ${nf(e.odo)} km` : ''}${stopOf(e.tripId, e.stopId) ? ' · ' + esc(stopOf(e.tripId, e.stopId).name) : ''}${gf === 'all' && e.tripId ? ' · ' + esc(S.trips.find(x => x.id === e.tripId)?.name || '') : ''}</span></span>
        <span class="amt">${brl(e.amount)}</span></button></li>`).join('')}</ul>`;
  }).join('') : `<p class="muted small">Nenhum gasto ainda. Toque em <b>Gasto</b> para lançar abastecimento, hospedagem, pedágio ou refeição.</p>`}
  </section>`;
}

// ---------------------------------------------------------------- MOTO
function renderMoto() {
  const v = $('#view'), b = curBike();
  if (!b) {
    v.innerHTML = `<div class="empty"><h1>Cadastre sua moto</h1>
      <p class="muted">Com o tanque e o consumo, o app calcula autonomia e combustível do roteiro. Com o odômetro, avisa quando a troca de óleo estiver perto.</p>
      <button class="btn primary" data-act="new-bike">${ic('plus')}Cadastrar moto</button></div>`;
    return;
  }
  const odo = curOdo(b), kml = avgKmL(b), autonomy = b.tank && kml ? b.tank * kml.v : null;
  const maint = S.maint.filter(m => m.bikeId === b.id).sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.km || 0) - (x.km || 0));
  const log = fuelLog(b.id);
  const fuelAll = S.expenses.filter(e => e.cat === 'comb' && e.bikeId === b.id);
  const plan = (b.plan || []).map(it => ({ it, s: planStatus(b, it) }));
  const order = { due: 0, soon: 1, ok: 2, unknown: 3 };
  plan.sort((x, y) => order[x.s.st] - order[y.s.st] || (x.s.rank ?? 1e9) - (y.s.rank ?? 1e9));
  const oil = `<section class="card"><div class="card-head"><h2>${ic('bell')}Plano de manutenção</h2><button class="btn sm" data-act="plan-add">${ic('plus')}Item</button></div>
    ${plan.length ? `<ul class="plan">${plan.map(({ it, s }) => `<li><button class="plan-row" data-act="plan-item" data-id="${it.id}">
      <span class="pr-top"><b>${esc(it.type)}</b><span class="st ${s.st}">${statusText(s)}</span></span>
      ${s.st !== 'unknown' ? `<span class="bar ${s.st === 'due' ? 'over' : s.st === 'soon' ? 'warn' : ''}"><i style="width:${(Math.min(1, s.p) * 100).toFixed(1)}%"></i></span>` : ''}
      <span class="pr-sub">${planSub(it, s)}</span></button></li>`).join('')}</ul>
      <p class="help">${NATIVE ? 'O celular avisa quando um item chega perto do km ou da data, mesmo com o app fechado (aviso por data) ou durante a gravação do trajeto (aviso por km).' : 'No app Android, o celular também avisa com notificação.'} Ao registrar um serviço com o mesmo nome, o item recomeça a contar.</p>`
      : `<p class="help">Cadastre os serviços da moto com o intervalo em km e/ou em meses. O app mostra quanto falta e avisa quando chegar a hora.</p>
      <div class="btn-row"><button class="btn primary" data-act="plan-sugg">${ic('check')}Usar plano sugerido</button><button class="btn" data-act="plan-add">${ic('plus')}Item próprio</button></div>`}
  </section>`;
  const rows = [];
  for (let i = 1; i < log.length; i++) rows.push({ e: log[i], kml: (log[i].odo - log[i - 1].odo) / log[i].liters });
  v.innerHTML = `
  <div class="switcher"><select id="bikeSel" aria-label="Moto">${S.bikes.map(x => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
    <button class="btn" data-act="new-bike">${ic('plus')}Nova</button></div>
  <div class="placa"><div class="placa-in">
    <div class="eyebrow"><span>${esc([b.model, b.year].filter(Boolean).join(' · ') || 'Moto')}</span>${b.plate ? `<span>${esc(b.plate)}</span>` : ''}</div>
    <h1>${esc(b.name)}</h1>
    <div class="route"><span>Odômetro</span><span class="km-tag num">${nf(odo)} km</span></div>
  </div></div>
  <div class="btn-row"><button class="btn" data-act="odo">${ic('edit')}Atualizar km</button><button class="btn" data-act="edit-bike">Editar moto</button><button class="btn" data-act="fuel">${ic('fuel')}Abastecer</button></div>
  ${oil}
  <div class="stats">
    <div class="stat"><div class="k">Consumo médio</div><div class="v num">${kml ? nf(kml.v, 1) + ' km/l' : '—'}</div><div class="s">${kml ? (kml.src === 'abastecimentos' ? 'dos abastecimentos' : 'informado') : 'faltam dados'}</div></div>
    <div class="stat"><div class="k">Autonomia</div><div class="v num">${autonomy ? nf(autonomy) + ' km' : '—'}</div><div class="s">${b.tank ? 'tanque de ' + nf(b.tank, 1) + ' L' : 'informe o tanque'}</div></div>
    <div class="stat"><div class="k">Manutenção</div><div class="v">${brl(sum(maint, m => m.cost))}</div><div class="s">${maint.length} ${maint.length === 1 ? 'serviço' : 'serviços'}</div></div>
    <div class="stat"><div class="k">Combustível</div><div class="v">${brl(sum(fuelAll, e => e.amount))}</div><div class="s">${nf(sum(fuelAll, e => e.liters), 1)} L no total</div></div>
  </div>
  <section class="card"><div class="card-head"><h2>${ic('wrench')}Manutenções</h2><button class="btn sm" data-act="add-maint">${ic('plus')}Registrar</button></div>
    ${maint.length ? `<ul class="rows">${maint.map(m => `<li><button class="row" data-act="edit-maint" data-id="${m.id}">
      <span class="main"><b>${esc(m.type)}</b><span>${fmtD(m.date, { day: '2-digit', month: 'short', year: 'numeric' })}${m.km ? ' · ' + nf(m.km) + ' km' : ''}${m.shop ? ' · ' + esc(m.shop) : ''}${m.nextKm ? ' · próxima ' + nf(m.nextKm) + ' km' : ''}</span></span>
      <span class="amt">${m.cost ? brl(m.cost) : ''}</span></button></li>`).join('')}</ul>`
      : '<p class="muted small">Registre trocas de óleo, pneus, relação e revisões. O histórico fica junto da moto.</p>'}
  </section>
  <section class="card"><h2>${ic('fuel')}Abastecimentos</h2>
    ${rows.length ? `<ul class="rows">${rows.slice().reverse().slice(0, 15).map(r => `<li><button class="row" data-act="edit-exp" data-id="${r.e.id}">
      <span class="main"><b class="num">${nf(r.kml, 1)} km/l</b><span>${fmtD(r.e.date)} · ${nf(r.e.liters, 2)} L · ${nf(r.e.odo)} km</span></span><span class="amt">${brl(r.e.amount)}</span></button></li>`).join('')}</ul>`
      : '<p class="muted small">Ao lançar um gasto de combustível, informe litros e odômetro. A partir do segundo abastecimento o consumo real aparece aqui. Encha o tanque sempre que possível para a média ficar exata.</p>'}
  </section>
  <button class="btn danger" data-act="del-bike" style="align-self:flex-start">${ic('trash')}Apagar moto</button>`;
  $('#bikeSel').onchange = e => { LS.set('bike', e.target.value); render(); };
}

// ---------------------------------------------------------------- ações (delegação)
$('#view').addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id, t = curTrip();
  switch (a) {
    case 'open-trip': return openTrip(id);
    case 'home': setTripOpen(false); return go('viagem');
    case 'go-painel': return go('painel');
    case 'go-moto': { const al = maintAlerts()[0]; if (al) LS.set('bike', al.b.id); return go('moto'); }
    case 'quick-start': return quickStartForm();
    case 'dash-toggle': return dashToggle();
    case 'dash-photo': return startCamera();
    case 'dash-exp': return expenseForm(null, 'comb');
    case 'plan-item': return planItemForm(curBike(), curBike().plan.find(x => x.id === id));
    case 'plan-add': return planItemForm(curBike());
    case 'plan-sugg': return addSuggestedPlan(curBike());
    case 'new-trip': return tripForm();
    case 'edit-trip': return tripForm(t);
    case 'del-trip': return delTrip(t);
    case 'demo': return loadDemo();
    case 'add-stop': return stopForm(t);
    case 'edit-stop': return stopForm(t, t.stops.find(s => s.id === id));
    case 'open-stop': return stopSheet(t, t.stops.find(s => s.id === id));
    case 'toggle-stop': { const s = t.stops.find(x => x.id === id); s.done = !s.done; await save('trips', t); return render(); }
    case 'camera': return startCamera();
    case 'gallery': return startGallery();
    case 'photo': return photoViewer(id);
    case 'gf': gf = el.dataset.v; LS.set('gf', gf); return render();
    case 'edit-exp': return expenseForm(S.expenses.find(x => x.id === id));
    case 'new-bike': return bikeForm();
    case 'edit-bike': return bikeForm(curBike());
    case 'del-bike': return delBike(curBike());
    case 'odo': return odoForm(curBike());
    case 'fuel': return expenseForm(null, 'comb');
    case 'add-maint': return maintForm();
    case 'edit-maint': return maintForm(S.maint.find(x => x.id === id));
  }
});

// ---------------------------------------------------------------- folha (formulários)
const sheet = $('#sheet');
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); if (e.target.closest('[data-close]')) closeSheet(); });
let sheetCleanup = null;
function closeSheet() { if (sheet.open) sheet.close(); }
// O evento "close" chega depois; se a folha já foi reaberta (ex.: voltar para a parada), não limpa nada.
sheet.addEventListener('close', () => { if (sheet.open) return; sheetCleanup?.(); sheetCleanup = null; $('#sheetBody').innerHTML = ''; });
function openSheet(html, onSubmit, after) {
  const prev = sheetCleanup; sheetCleanup = null; prev?.();
  $('#sheetBody').innerHTML = html;
  const f = $('#sheetBody form');
  if (f && onSubmit) f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const btn = f.querySelector('button[type=submit],button:not([type])'); if (btn) btn.disabled = true;
    try { const r = await onSubmit(Object.fromEntries(new FormData(f)), f); if (r !== false) { closeSheet(); render(); } }
    catch (err) { console.error(err); toast('Não foi possível salvar: ' + (err.message || err)); }
    finally { if (btn) btn.disabled = false; }
  });
  if (!sheet.open) sheet.showModal();
  after?.($('#sheetBody'));
}
function confirmSheet(title, msg, ok = 'Apagar') {
  return new Promise(res => {
    let answered = false;
    openSheet(`<h3>${esc(title)}</h3><p>${msg}</p><div class="sheet-actions"><button class="btn" id="cNo">Cancelar</button><button class="btn danger" id="cYes">${esc(ok)}</button></div>`, null, b => {
      $('#cNo', b).onclick = () => { answered = true; res(false); closeSheet(); };
      $('#cYes', b).onclick = () => { answered = true; res(true); closeSheet(); };
    });
    sheetCleanup = () => { if (!answered) res(false); };
  });
}
const actions = (del) => `<div class="sheet-actions">${del ? `<button type="button" class="btn danger grow" id="fDel">${ic('trash')}Apagar</button>` : ''}<button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn primary">Salvar</button></div>`;
const val = v => v == null ? '' : esc(v);
const numVal = (v, d = 2) => v == null || v === '' ? '' : String(+(+v).toFixed(d)).replace('.', ',');

function tripForm(t) {
  const n = !t;
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px" novalidate>
    <h3>${n ? 'Nova viagem' : 'Editar viagem'}</h3>
    <label>Nome da viagem<input id="t-name" name="name" required value="${val(t?.name)}" placeholder="Ex.: Serra do Rio do Rastro 2027"></label>
    <div class="row2"><label>Saída de<input id="t-origin" name="origin" value="${val(t?.origin)}" placeholder="Cidade"></label><label>Destino<input id="t-dest" name="dest" value="${val(t?.dest)}" placeholder="Cidade"></label></div>
    <div class="row2"><label>Início<input id="t-start" type="date" name="start" value="${val(t?.start)}"></label><label>Fim<input id="t-end" type="date" name="end" value="${val(t?.end)}"></label></div>
    <div class="row2"><label>Orçamento (R$)<input id="t-budget" name="budget" inputmode="decimal" value="${numVal(t?.budget)}" placeholder="0,00"></label><label>Preço do litro (R$)<input id="t-fuel" name="fuelPrice" inputmode="decimal" value="${numVal(t?.fuelPrice, 3)}" placeholder="${lastFuelPrice() ? numVal(lastFuelPrice(), 2) : '6,29'}"></label></div>
    <label>Anotações<textarea id="t-notes" name="notes" placeholder="Reservas, contatos, documentos, lembretes">${val(t?.notes)}</textarea></label>
    ${actions(false)}</form>`, d => {
    if (!d.name.trim()) { toast('Dê um nome para a viagem'); return false; }
    const o = Object.assign(t || { id: uid(), stops: [], created: Date.now() }, {
      name: d.name.trim(), origin: d.origin.trim(), dest: d.dest.trim(), start: d.start, end: d.end,
      budget: parseNum(d.budget), fuelPrice: parseNum(d.fuelPrice), notes: d.notes.trim()
    });
    LS.set('trip', o.id); setTripOpen(true);
    if (n) { toast('Viagem criada. Adicione as paradas do roteiro.'); if (tab !== 'viagem') setTimeout(() => go('viagem'), 0); }
    return save('trips', o);
  });
}
async function delTrip(t) {
  const ex = tripExp(t.id).length, ph = tripPhotos(t.id).length;
  if (!await confirmSheet('Apagar viagem?', `“${esc(t.name)}” será apagada junto com ${ex} ${ex === 1 ? 'gasto' : 'gastos'}, ${ph} ${ph === 1 ? 'foto' : 'fotos'} e o trajeto gravado. Não dá para desfazer, a não ser que você tenha um backup.`)) return;
  for (const e of tripExp(t.id)) await remove('expenses', e.id);
  for (const p of tripPhotos(t.id)) await remove('photos', p.id);
  const tr = tripTrack(t.id).map(p => p.id); S.track = S.track.filter(p => p.tripId !== t.id); if (tr.length) await dbDel('track', ...tr);
  if (rec.tripId === t.id && rec.watch != null) await stopRec(true);
  await remove('trips', t.id); LS.set('trip', null); setTripOpen(false); toast('Viagem apagada'); render();
}
function stopForm(t, s) {
  const he = s ? hotelExp(s.id) : null;
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px">
    <h3>${s ? 'Editar parada' : 'Nova parada'}</h3>
    <label>Cidade ou ponto<input id="s-name" name="name" required value="${val(s?.name)}" placeholder="Ex.: Mirante da Serra"></label>
    <div class="row2"><label>Data<input id="s-date" type="date" name="date" value="${val(s?.date)}"></label><label>Km do trecho<input id="s-km" name="km" inputmode="numeric" value="${numVal(s?.km, 0)}" placeholder="Desde a parada anterior"></label></div>
    <div class="row2"><label>Hotel ou pousada<input id="s-hotel" name="hotel" value="${val(s?.hotel)}" placeholder="Nome da hospedagem"></label><label>Custo hospedagem (R$)<input id="s-hcost" name="hotelCost" inputmode="decimal" value="${numVal(he?.amount)}" placeholder="0,00"></label></div>
    <p class="help" style="margin-top:-4px">O custo da hospedagem entra nos gastos da viagem, na categoria Hospedagem, e no total da parada.</p>
    <label>Anotações<textarea id="s-notes" name="notes" placeholder="Reserva, contato, posto, atração, horário">${val(s?.notes)}</textarea></label>
    ${s ? '' : `<label class="check"><input type="checkbox" name="last" checked> Adicionar no fim do roteiro</label>`}
    ${actions(!!s)}</form>`, async d => {
    if (!d.name.trim()) { toast('Informe o nome da parada'); return false; }
    t.stops = t.stops || [];
    const o = s || { id: uid(), done: false };
    Object.assign(o, { name: d.name.trim(), date: d.date, km: parseNum(d.km), hotel: d.hotel.trim(), notes: d.notes.trim() });
    if (!s) d.last ? t.stops.push(o) : t.stops.unshift(o);
    await save('trips', t);
    await syncHotel(t, o, parseNum(d.hotelCost));
    if (s) setTimeout(() => stopSheet(t, o), 0);
  }, b => {
    const del = $('#fDel', b); if (del) del.onclick = () => delStop(t, s);
    if (s) $('[data-close]', b).onclick = ev => { ev.stopPropagation(); stopSheet(t, s); };
  });
}
// Mantém um gasto de Hospedagem ligado à parada com o custo informado.
async function syncHotel(t, s, cost) {
  let he = hotelExp(s.id);
  if (cost) {
    he = he || { id: uid(), created: Date.now(), hotelOf: s.id, cat: 'hosp' };
    Object.assign(he, { cat: 'hosp', tripId: t.id, stopId: s.id, amount: cost, desc: (s.hotel || 'Hospedagem') + ' · ' + s.name, date: s.date || he.date || todayISO() });
    await save('expenses', he);
  } else if (he) await remove('expenses', he.id);
}
async function delStop(t, s) {
  const ne = stopExp(t.id, s.id).filter(e => !e.hotelOf).length, np = stopPhotos(t.id, s.id).length, he = hotelExp(s.id);
  if (!await confirmSheet('Apagar parada?', `“${esc(s.name)}” sai do roteiro${he ? ', junto com o custo da hospedagem' : ''}.${ne || np ? ` ${ne ? ne + (ne === 1 ? ' gasto' : ' gastos') : ''}${ne && np ? ' e ' : ''}${np ? np + (np === 1 ? ' foto' : ' fotos') : ''} continuam na viagem, sem parada.` : ''}`)) return stopSheet(t, s);
  if (he) await remove('expenses', he.id);
  for (const e of stopExp(t.id, s.id)) { delete e.stopId; await save('expenses', e); }
  for (const p of stopPhotos(t.id, s.id)) { delete p.stopId; await save('photos', p); }
  t.stops = t.stops.filter(x => x.id !== s.id); await save('trips', t);
  toast('Parada apagada'); render();
}
// Tela da parada: hotel, gastos e fotos daquela parada.
function stopSheet(t, s) {
  if (!t || !s) return;
  const se = stopExp(t.id, s.id).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.created || 0) - (b.created || 0));
  const sp = stopPhotos(t.id, s.id), he = hotelExp(s.id), total = sum(se, e => e.amount);
  const idx = t.stops.indexOf(s);
  openSheet(`<div class="stop-sheet">
    <div class="card-head"><div style="min-width:0"><div class="eyebrow-s">Parada ${idx + 1} de ${t.stops.length}${s.done ? ' · concluída' : ''}</div><h3 style="overflow-wrap:anywhere">${esc(s.name)}</h3></div>
      <button class="btn sm" id="sEdit">${ic('edit')}Editar</button></div>
    <p class="muted small">${[s.date ? fmtDL(s.date) : '', s.km ? nf(s.km) + ' km no trecho' : ''].filter(Boolean).join(' · ') || 'Sem data'}</p>
    <div class="stats">
      <div class="stat flat"><div class="k">Total da parada</div><div class="v">${brl(total)}</div><div class="s">${se.length} ${se.length === 1 ? 'gasto' : 'gastos'}</div></div>
      <div class="stat flat"><div class="k">Hospedagem</div><div class="v">${he ? brl(he.amount) : '—'}</div><div class="s" style="overflow-wrap:anywhere">${s.hotel ? esc(s.hotel) : 'toque em Editar'}</div></div>
    </div>
    <div class="card-head"><h4 class="sh">Gastos</h4><button class="btn sm" id="sAddExp">${ic('plus')}Gasto</button></div>
    ${se.length ? `<ul class="rows">${se.map(e => `<li><button type="button" class="row" data-exp="${e.id}">
      <span class="dot" style="background:${cat(e.cat).c}"></span>
      <span class="main"><b>${esc(e.desc || cat(e.cat).n)}</b><span>${cat(e.cat).n}${e.hotelOf ? ' · hotel da parada' : ''}${e.liters ? ` · ${nf(e.liters, 2)} L` : ''}</span></span>
      <span class="amt">${brl(e.amount)}</span></button></li>`).join('')}</ul>` : '<p class="help">Nenhum gasto nesta parada ainda.</p>'}
    <div class="card-head"><h4 class="sh">Fotos <span class="count">${sp.length}</span></h4>
      <div class="btn-row"><button class="btn sm" id="sGal">${ic('image')}Galeria</button><button class="btn sm" id="sCam">${ic('camera')}Câmera</button></div></div>
    ${sp.length ? photoGrid(sp) : '<p class="help">As fotos tiradas ou escolhidas aqui ficam guardadas nesta parada e aparecem no mapa.</p>'}
    ${s.notes ? `<h4 class="sh">Anotações</h4><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(s.notes)}</p>` : ''}
    <div class="sheet-actions"><button class="btn grow" id="sDone">${ic('check')}${s.done ? 'Desmarcar concluída' : 'Marcar como concluída'}</button><button class="btn" data-close>Fechar</button></div>
  </div>`, null, b => {
    const back = () => stopSheet(t, s);
    $('#sEdit', b).onclick = () => stopForm(t, s);
    $('#sAddExp', b).onclick = () => expenseForm(null, 'alim', { tripId: t.id, stopId: s.id, back });
    $$('[data-exp]', b).forEach(x => x.onclick = () => expenseForm(S.expenses.find(e => e.id === x.dataset.exp), null, { back }));
    $$('[data-act=photo]', b).forEach(x => x.onclick = () => photoViewer(x.dataset.id, back));
    $('#sCam', b).onclick = () => startCamera(s.id);
    $('#sGal', b).onclick = () => startGallery(s.id);
    $('#sDone', b).onclick = async () => { s.done = !s.done; await save('trips', t); render(); back(); };
  });
}

function expenseForm(e, presetCat, opts = {}) {
  const t = curTrip(), b = curBike();
  const c = e?.cat || presetCat || 'comb';
  const tripSel = e ? e.tripId : (opts.tripId || t?.id);
  const stopSel = e ? e.stopId : opts.stopId;
  const stopOpts = (tid, sel) => `<option value="">Sem parada</option>` + (S.trips.find(x => x.id === tid)?.stops || []).map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px">
    <h3>${e ? 'Editar gasto' : 'Novo gasto'}</h3>
    <label class="big">Valor (R$)<input id="e-amount" name="amount" inputmode="decimal" required placeholder="0,00" value="${numVal(e?.amount)}" autocomplete="off"></label>
    <fieldset class="chips" aria-label="Categoria">${CATS.map(x => `<label class="chip"><input type="radio" name="cat" value="${x.k}" ${x.k === c ? 'checked' : ''}><span><i style="background:${x.c}"></i>${x.n}</span></label>`).join('')}</fieldset>
    <div class="row2 fuel-only"><label>Litros<input id="e-liters" name="liters" inputmode="decimal" value="${numVal(e?.liters, 3)}" placeholder="0,00"></label><label>Odômetro (km)<input id="e-odo" name="odo" inputmode="numeric" value="${numVal(e?.odo, 0)}" placeholder="${b ? nf(curOdo(b)) : ''}"></label></div>
    <label class="fuel-only">Moto<select id="e-bike" name="bikeId"><option value="">—</option>${S.bikes.map(x => `<option value="${x.id}" ${(e ? e.bikeId : b?.id) === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Descrição<input id="e-desc" name="desc" value="${val(e?.desc)}" placeholder="Ex.: Posto na BR-101, pousada, almoço"></label>
    <div class="row2"><label>Data<input id="e-date" type="date" name="date" value="${val(e?.date || todayISO())}"></label>
      <label>Viagem<select id="e-trip" name="tripId" ${e?.hotelOf ? 'disabled' : ''}><option value="">Sem viagem</option>${S.trips.map(x => `<option value="${x.id}" ${tripSel === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>
    <label>Parada<select id="e-stop" name="stopId" ${e?.hotelOf ? 'disabled' : ''}>${stopOpts(tripSel, stopSel)}</select></label>
    ${e?.hotelOf ? `<p class="help" style="margin-top:-4px">Este é o custo da hospedagem da parada. Mudar o valor aqui também muda na parada.</p>` : ''}
    ${e ? '' : `<label class="check"><input type="checkbox" name="geo"> Guardar o local atual</label>`}
    ${actions(!!e)}</form>`, async d => {
    const amount = parseNum(d.amount);
    if (!amount) { toast('Informe o valor'); return false; }
    const o = e || { id: uid(), created: Date.now() };
    Object.assign(o, { amount, cat: d.cat, desc: d.desc.trim(), date: d.date || todayISO() });
    if (!o.hotelOf) { o.tripId = d.tripId || null; o.stopId = (o.tripId && d.stopId) || null; }
    if (d.cat === 'comb') { o.liters = parseNum(d.liters); o.odo = parseNum(d.odo); o.bikeId = d.bikeId || null; }
    else { delete o.liters; delete o.odo; delete o.bikeId; }
    if (d.geo) { const p = await getPos(8000); if (p) { o.lat = p.lat; o.lng = p.lng; } }
    await save('expenses', o);
    if (o.odo && o.bikeId) { const bk = S.bikes.find(x => x.id === o.bikeId); if (bk && o.odo > (bk.odo || 0)) { bk.odo = o.odo; await save('bikes', bk); } maintChanged(); }
    toast(e ? 'Gasto atualizado' : 'Gasto lançado: ' + brl(amount));
    if (opts.back) setTimeout(opts.back, 0);
  }, body => {
    const sync = () => { const isF = $('input[name=cat]:checked', body)?.value === 'comb'; $$('.fuel-only', body).forEach(x => x.hidden = !isF); };
    $$('input[name=cat]', body).forEach(r => r.onchange = sync); sync();
    $('#e-trip', body).onchange = ev => { $('#e-stop', body).innerHTML = stopOpts(ev.target.value, null); };
    if (opts.back) $('[data-close]', body).onclick = ev => { ev.stopPropagation(); opts.back(); };
    const del = $('#fDel', body); if (del) del.onclick = async () => { await remove('expenses', e.id); closeSheet(); toast('Gasto apagado'); render(); if (opts.back) opts.back(); };
    if (!e) setTimeout(() => $('#e-amount', body)?.focus(), 50);
  });
}

function bikeForm(b) {
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px">
    <h3>${b ? 'Editar moto' : 'Nova moto'}</h3>
    <label>Apelido<input id="b-name" name="name" required value="${val(b?.name)}" placeholder="Ex.: A Laranja"></label>
    <div class="row2"><label>Modelo<input id="b-model" name="model" value="${val(b?.model)}" placeholder="Marca e modelo"></label><label>Ano<input id="b-year" name="year" inputmode="numeric" value="${val(b?.year)}"></label></div>
    <div class="row2"><label>Placa<input id="b-plate" name="plate" value="${val(b?.plate)}" style="text-transform:uppercase"></label><label>Odômetro (km)<input id="b-odo" name="odo" inputmode="numeric" value="${numVal(b ? curOdo(b) : null, 0)}"></label></div>
    <div class="row2"><label>Tanque (litros)<input id="b-tank" name="tank" inputmode="decimal" value="${numVal(b?.tank, 1)}" placeholder="Ex.: 17"></label><label>Consumo (km/l)<input id="b-kml" name="kmL" inputmode="decimal" value="${numVal(b?.kmL, 1)}" placeholder="Se souber"></label></div>
    <p class="help">Os intervalos de troca de óleo, filtros, relação e revisão ficam no <b>Plano de manutenção</b>, na tela da moto.</p>
    ${actions(false)}</form>`, async d => {
    if (!d.name.trim()) { toast('Dê um nome para a moto'); return false; }
    const o = Object.assign(b || { id: uid(), created: Date.now(), plan: [] }, {
      name: d.name.trim(), model: d.model.trim(), year: d.year.trim(), plate: d.plate.trim().toUpperCase(),
      odo: parseNum(d.odo), tank: parseNum(d.tank), kmL: parseNum(d.kmL)
    });
    LS.set('bike', o.id);
    await save('bikes', o); maintChanged();
  });
}

// ---------------------------------------------------------------- PLANO DE MANUTENÇÃO
// Cada item: { id, type, everyKm, everyMonths, lastKm, lastDate, warnKm, warnDays }.
// A "última vez" é a mais recente entre o que foi informado no item e o histórico de serviços com o mesmo nome.
const addMonths = (iso, m) => { const d = toDate(iso); const day = d.getDate(); d.setMonth(d.getMonth() + m); if (d.getDate() < day) d.setDate(0); return isoOf(d.getTime()); };
const sameType = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
function lastDone(b, it) {
  const recs = S.maint.filter(m => m.bikeId === b.id && sameType(m.type, it.type));
  let km = it.lastKm ?? null, date = it.lastDate || null;
  for (const m of recs) { if (m.km != null && (km == null || m.km > km)) km = m.km; if (m.date && (!date || m.date > date)) date = m.date; }
  return { km, date };
}
function planStatus(b, it) {
  const odo = curOdo(b), last = lastDone(b, it);
  let kmLeft = null, daysLeft = null, dueKm = null, dueDate = null, p = 0;
  if (it.everyKm && last.km != null) { dueKm = last.km + it.everyKm; kmLeft = dueKm - odo; p = Math.max(p, (odo - last.km) / it.everyKm); }
  if (it.everyMonths && last.date) { dueDate = addMonths(last.date, it.everyMonths); daysLeft = Math.round((toDate(dueDate) - toDate(todayISO())) / 864e5); const tot = (toDate(dueDate) - toDate(last.date)) / 864e5; p = Math.max(p, tot ? 1 - daysLeft / tot : 1); }
  const wk = it.warnKm ?? 500, wd = it.warnDays ?? 15;
  let st = 'ok';
  if (kmLeft == null && daysLeft == null) st = 'unknown';
  else if ((kmLeft != null && kmLeft <= 0) || (daysLeft != null && daysLeft <= 0)) st = 'due';
  else if ((kmLeft != null && kmLeft <= wk) || (daysLeft != null && daysLeft <= wd)) st = 'soon';
  // rank: o que vence antes (km convertido em dias a ~100 km/dia só para ordenar)
  const rank = Math.min(kmLeft != null ? kmLeft / 100 : Infinity, daysLeft != null ? daysLeft : Infinity);
  return { st, kmLeft, daysLeft, dueKm, dueDate, last, p: Math.max(0, p), rank };
}
function statusText(s) {
  const km = s.kmLeft, d = s.daysLeft, dt = n => n >= 60 ? nf(n / 30.4) + ' meses' : n + (n === 1 ? ' dia' : ' dias');
  if (s.st === 'unknown') return 'informe a última vez';
  if (s.st === 'due') {
    if (km != null && km <= 0) return km === 0 ? 'chegou o km' : 'passou ' + nf(-km) + ' km';
    return d === 0 ? 'vence hoje' : 'venceu há ' + dt(-d);
  }
  const parts = []; if (km != null) parts.push('faltam ' + nf(km) + ' km'); if (d != null) parts.push((km != null ? '' : 'faltam ') + dt(d));
  return parts.join(' · ');
}
function planSub(it, s) {
  const every = [it.everyKm ? 'a cada ' + nf(it.everyKm) + ' km' : '', it.everyMonths ? (it.everyKm ? 'ou ' : 'a cada ') + it.everyMonths + (it.everyMonths === 1 ? ' mês' : ' meses') : ''].filter(Boolean).join(' ');
  const last = [s.last.km != null ? nf(s.last.km) + ' km' : '', s.last.date ? fmtNum(s.last.date) : ''].filter(Boolean).join(' · ');
  const next = [s.dueKm != null ? nf(s.dueKm) + ' km' : '', s.dueDate ? fmtNum(s.dueDate) : ''].filter(Boolean).join(' ou ');
  return [every, last ? 'última: ' + last : 'sem registro', next ? 'próxima: ' + next : ''].filter(Boolean).join(' · ');
}
function maintAlerts() {
  const out = [];
  for (const b of S.bikes) for (const it of b.plan || []) { const s = planStatus(b, it); if (s.st === 'due' || s.st === 'soon') out.push({ b, it, s }); }
  return out.sort((x, y) => (x.s.st === 'due' ? 0 : 1) - (y.s.st === 'due' ? 0 : 1) || x.s.rank - y.s.rank);
}
async function addSuggestedPlan(b) {
  b.plan = b.plan || [];
  for (const [type, everyKm, everyMonths] of PLAN_SUGG) if (!b.plan.some(x => sameType(x.type, type))) b.plan.push({ id: uid(), type, everyKm, everyMonths });
  await save('bikes', b); render(); maintChanged();
  toast('Plano criado. Toque em cada item para ajustar o intervalo e informar a última vez.', 5000);
}
function planItemForm(b, it) {
  if (!b) return;
  const s = it ? planStatus(b, it) : null;
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px">
    <h3>${it ? 'Item do plano' : 'Novo item do plano'}</h3>
    ${s && s.st !== 'unknown' ? `<p class="st" style="font-weight:600;color:${s.st === 'due' ? 'var(--danger)' : s.st === 'soon' ? 'var(--warn)' : 'var(--accent)'}">${statusText(s)}${s.dueKm != null || s.dueDate ? ` · próxima em ${[s.dueKm != null ? nf(s.dueKm) + ' km' : '', s.dueDate ? fmtNum(s.dueDate) : ''].filter(Boolean).join(' ou ')}` : ''}</p>` : ''}
    <label>Serviço<input id="p-type" name="type" list="p-types" required value="${val(it?.type)}" placeholder="Ex.: Troca de óleo, Seguro"><datalist id="p-types">${MAINT_TYPES.filter(x => x !== 'Outros').map(x => `<option value="${x}">`).join('')}</datalist></label>
    <div class="row2"><label>A cada (km)<input id="p-km" name="everyKm" inputmode="numeric" value="${numVal(it?.everyKm, 0)}" placeholder="Ex.: 5000"></label><label>A cada (meses)<input id="p-mo" name="everyMonths" inputmode="numeric" value="${numVal(it?.everyMonths, 0)}" placeholder="Ex.: 6"></label></div>
    <p class="help" style="margin-top:-4px">Preencha um ou os dois. Vale o que chegar primeiro.</p>
    <div class="row2"><label>Última vez no km<input id="p-lkm" name="lastKm" inputmode="numeric" value="${numVal(s ? s.last.km : null, 0)}" placeholder="${nf(curOdo(b))}"></label><label>Última vez em<input id="p-ldate" type="date" name="lastDate" value="${val(s?.last.date)}"></label></div>
    <div class="row2"><label>Avisar antes (km)<input id="p-wkm" name="warnKm" inputmode="numeric" value="${numVal(it?.warnKm ?? 500, 0)}"></label><label>Avisar antes (dias)<input id="p-wd" name="warnDays" inputmode="numeric" value="${numVal(it?.warnDays ?? 15, 0)}"></label></div>
    ${it ? `<button type="button" class="btn" id="pDone">${ic('check')}Registrar serviço feito</button>` : ''}
    ${actions(!!it)}</form>`, async d => {
    if (!d.type.trim()) { toast('Informe o serviço'); return false; }
    const everyKm = parseNum(d.everyKm), everyMonths = parseNum(d.everyMonths);
    if (!everyKm && !everyMonths) { toast('Informe o intervalo em km ou em meses'); return false; }
    b.plan = b.plan || [];
    const o = it || { id: uid() };
    Object.assign(o, { type: d.type.trim(), everyKm: everyKm || null, everyMonths: everyMonths || null, lastKm: parseNum(d.lastKm), lastDate: d.lastDate || null, warnKm: parseNum(d.warnKm) ?? 500, warnDays: parseNum(d.warnDays) ?? 15 });
    if (!it) b.plan.push(o);
    await save('bikes', b); maintChanged(true);
    toast(it ? 'Item atualizado' : 'Item adicionado ao plano');
  }, body => {
    const del = $('#fDel', body); if (del) del.onclick = async () => { b.plan = b.plan.filter(x => x.id !== it.id); await save('bikes', b); closeSheet(); render(); maintChanged(); };
    const dn = $('#pDone', body); if (dn) dn.onclick = () => maintForm(null, it.type);
  });
}

// Alarmes: notificação quando um item fica perto ou vence (km ou data).
const NOTIF = () => NATIVE ? plug('LocalNotifications') : null;
const nid = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000 + 1000; };
let notifAsked = false;
async function notifReady(ask) {
  const N = NOTIF(); if (!N) return false;
  try {
    let p = await N.checkPermissions();
    if (p.display !== 'granted' && ask && !notifAsked) { notifAsked = true; p = await N.requestPermissions(); }
    return p.display === 'granted';
  } catch { return false; }
}
// Chamada quando o odômetro ou o plano mudam. Avisa uma vez por estado (perto / vencido) de cada item.
async function maintChanged(ask) {
  const sent = LS.get('notified', {}), now = maintAlerts(), fresh = [];
  for (const a of now) {
    const key = `${a.it.id}|${a.s.st}|${a.s.last.km}|${a.s.last.date}`;
    if (!sent[key]) { sent[key] = Date.now(); fresh.push(a); }
  }
  LS.set('notified', sent);
  if (fresh.length) {
    const ok = await notifReady(ask);
    if (ok) {
      try { await NOTIF().schedule({ notifications: fresh.map(a => ({ id: nid(a.it.id + a.s.st + Date.now()), title: `${a.s.st === 'due' ? 'Manutenção vencida' : 'Manutenção chegando'}: ${a.it.type}`, body: `${a.b.name} · ${statusText(a.s)} · odômetro ${nf(curOdo(a.b))} km`, extra: { bike: a.b.id } })) }); } catch (e) { console.error(e); }
    } else toast(`${ic('wrench')} ${fresh[0].it.type}: ${statusText(fresh[0].s)}`.replace(/<[^>]+>/g, ''), 5000);
  }
  scheduleDateAlarms(ask);
  if (tab === 'viagem' || tab === 'moto') render(); else { const dot = $('.tabs [data-tab=moto]'); dot.querySelector('.tab-dot')?.remove(); const al = now; if (al.length) dot.insertAdjacentHTML('beforeend', `<i class="tab-dot ${al.some(a => a.s.st === 'due') ? '' : 'soon'}"></i>`); }
}
// Agenda no Android os avisos por data (funcionam com o app fechado).
async function scheduleDateAlarms(ask) {
  const N = NOTIF(); if (!N) return;
  const items = []; for (const b of S.bikes) for (const it of b.plan || []) { const s = planStatus(b, it); if (s.dueDate) items.push({ b, it, s }); }
  if (!items.length && !LS.get('dateAlarms', []).length) return;
  if (!await notifReady(ask)) return;
  try {
    const old = LS.get('dateAlarms', []);
    if (old.length) await N.cancel({ notifications: old.map(id => ({ id })) });
    const list = [], now = Date.now();
    for (const { b, it, s } of items) {
      const at = (iso, h = 9) => { const d = toDate(iso); d.setHours(h, 0, 0, 0); return d; };
      const warn = at(addDays(s.dueDate, -(it.warnDays ?? 15))), due = at(s.dueDate);
      if (warn > now) list.push({ id: nid(it.id + 'w' + s.dueDate), title: `Manutenção chegando: ${it.type}`, body: `${b.name} · vence em ${fmtNum(s.dueDate)}`, schedule: { at: warn, allowWhileIdle: true } });
      if (due > now) list.push({ id: nid(it.id + 'd' + s.dueDate), title: `Manutenção vence hoje: ${it.type}`, body: `${b.name} · ${it.everyMonths} ${it.everyMonths === 1 ? 'mês' : 'meses'} desde a última vez`, schedule: { at: due, allowWhileIdle: true } });
    }
    if (list.length) await N.schedule({ notifications: list });
    LS.set('dateAlarms', list.map(x => x.id));
  } catch (e) { console.error(e); }
}
const addDays = (iso, n) => { const d = toDate(iso); d.setDate(d.getDate() + n); return isoOf(d.getTime()); };
// Motos antigas (até a 1.4) guardavam só a troca de óleo; vira o primeiro item do plano.
async function migratePlans() {
  for (const b of S.bikes) {
    if (b.plan) continue;
    b.plan = b.oilEvery ? [{ id: uid(), type: 'Troca de óleo', everyKm: b.oilEvery, everyMonths: null, lastKm: b.lastOilKm ?? null, lastDate: null }] : [];
    await save('bikes', b);
  }
}
async function delBike(b) {
  if (!await confirmSheet('Apagar moto?', `“${esc(b.name)}” e o histórico de manutenção serão apagados. Os gastos de combustível continuam na viagem.`)) return;
  for (const m of S.maint.filter(m => m.bikeId === b.id)) await remove('maint', m.id);
  await remove('bikes', b.id); LS.set('bike', null); render();
}
function odoForm(b) {
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px"><h3>Atualizar odômetro</h3>
    <label class="big">Km no painel<input id="o-km" name="odo" inputmode="numeric" required value="${numVal(curOdo(b), 0)}"></label>
    ${actions(false)}</form>`, async d => { const k = parseNum(d.odo); if (k == null) return false; b.odo = k; toast('Odômetro: ' + nf(k) + ' km'); await save('bikes', b); maintChanged(); },
    body => setTimeout(() => $('#o-km', body).select(), 50));
}
function maintForm(m, presetType) {
  const b = m ? S.bikes.find(x => x.id === m.bikeId) || curBike() : curBike();
  if (!b) { toast('Cadastre a moto primeiro'); return; }
  const t = curTrip();
  const types = [...new Set([...(b.plan || []).map(x => x.type), ...MAINT_TYPES])];
  openSheet(`<form class="form" style="display:flex;flex-direction:column;gap:12px">
    <h3>${m ? 'Editar manutenção' : 'Registrar manutenção'}</h3>
    <label>Serviço<input id="m-type" name="type" list="m-types" required value="${val(m?.type || presetType || '')}" placeholder="Ex.: Troca de óleo"><datalist id="m-types">${types.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
    ${(b.plan || []).length ? `<p class="help" style="margin-top:-4px">Use o mesmo nome do item do plano para ele recomeçar a contar.</p>` : ''}
    <div class="row2"><label>Data<input id="m-date" type="date" name="date" value="${val(m?.date || todayISO())}"></label><label>Km<input id="m-km" name="km" inputmode="numeric" value="${numVal(m ? m.km : curOdo(b), 0)}"></label></div>
    <div class="row2"><label>Custo (R$)<input id="m-cost" name="cost" inputmode="decimal" value="${numVal(m?.cost)}" placeholder="0,00"></label><label>Oficina<input id="m-shop" name="shop" value="${val(m?.shop)}"></label></div>
    <label>Anotações<textarea id="m-notes" name="notes" placeholder="Peças, marca do óleo, garantia">${val(m?.notes)}</textarea></label>
    ${!m && t ? `<label class="check"><input type="checkbox" name="asExp"> Lançar também como gasto em “${esc(t.name)}”</label>` : ''}
    ${actions(!!m)}</form>`, async d => {
    if (!d.type.trim()) { toast('Informe o serviço'); return false; }
    const o = m || { id: uid(), bikeId: b.id, created: Date.now() };
    const pi = (b.plan || []).find(x => sameType(x.type, d.type));
    Object.assign(o, { type: pi ? pi.type : d.type.trim(), date: d.date, km: parseNum(d.km), cost: parseNum(d.cost), shop: d.shop.trim(), notes: d.notes.trim() });
    await save('maint', o);
    if (o.km > (b.odo || 0)) { b.odo = o.km; await save('bikes', b); }
    if (d.asExp && o.cost) await save('expenses', { id: uid(), created: Date.now(), amount: o.cost, cat: 'manut', desc: o.type + (o.shop ? ' · ' + o.shop : ''), date: o.date, tripId: t.id });
    toast(pi ? `Manutenção registrada. ${pi.type} recomeça a contar.` : 'Manutenção registrada');
    maintChanged();
  }, body => { const del = $('#fDel', body); if (del) del.onclick = async () => { await remove('maint', m.id); closeSheet(); render(); maintChanged(); }; });
}

// ---------------------------------------------------------------- GPS
function getPos(timeout = 12000) {
  return new Promise(res => {
    if (!navigator.geolocation) return res(null);
    if (lastFix && Date.now() - lastFix.ts < 60000) return res(lastFix);
    navigator.geolocation.getCurrentPosition(
      p => { lastFix = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now() }; res(lastFix); },
      err => { if (err.code === 1) toast('Permita a localização para marcar fotos no mapa', 4000); res(null); },
      { enableHighAccuracy: true, timeout, maximumAge: 30000 });
  });
}
let lastFix = null;

// ---------------------------------------------------------------- FOTOS
function ensureTrip() {
  if (curTrip()) return true;
  toast('Crie uma viagem primeiro'); go('viagem'); return false;
}
let pendingPos = null, camStop = null, galStop = null;
// stopId: guarda a foto direto numa parada (quando aberta pela tela da parada).
function startCamera(stopId = null) { if (!ensureTrip()) return; camStop = stopId; pendingPos = getPos(20000); $('#camInput').value = ''; $('#camInput').click(); }
let galMode = 'route';
function startGallery(stopId = null) {
  if (!ensureTrip()) return;
  galStop = stopId;
  const s = stopOf(curTrip().id, stopId);
  openSheet(`<h3>Fotos da galeria</h3>${s ? `<p class="muted small" style="margin-top:-8px">Para a parada <b>${esc(s.name)}</b></p>` : ''}
    <div class="menu-list">
      <button class="btn primary" id="gRoute">${ic('route')}Escolher o ponto no trajeto</button>
      <p class="help">Escolha uma ou mais fotos e depois toque no mapa, no trecho do trajeto onde cada uma deve aparecer.</p>
      <button class="btn" id="gExif">${ic('pin')}Usar o local gravado na foto</button>
      <p class="help">Para fotos tiradas com a localização da câmera ativada. As que não tiverem local você posiciona depois.</p>
    </div>
    <div class="sheet-actions"><button class="btn" data-close>Cancelar</button></div>`, null, b => {
    const pick = m => { galMode = m; closeSheet(); $('#galInput').value = ''; $('#galInput').click(); };
    $('#gRoute', b).onclick = () => pick('route');
    $('#gExif', b).onclick = () => pick('exif');
  });
}
$('#camInput').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  const sid = camStop;
  let pos = await pendingPos; if (!pos) pos = await getPos(10000);
  await addPhoto(f, pos, true, false, false, sid);
  if (sid) { const t = curTrip(); stopSheet(t, stopOf(t.id, sid)); }
};
$('#galInput').onchange = async e => {
  const files = [...e.target.files]; if (!files.length) return;
  const sid = galStop;
  toast(`Processando ${files.length} ${files.length > 1 ? 'fotos' : 'foto'}…`);
  if (galMode === 'route') {
    const added = [];
    for (const f of files) { const r = await addPhoto(f, null, false, true, true, sid); if (r) added.push(r); }
    if (added.length) { go('mapa'); setTimeout(() => startPlacing(added[0], added.slice(1)), 120); }
    return;
  }
  let semLocal = 0;
  for (const f of files) { const r = await addPhoto(f, null, false, true, false, sid); if (r && r.lat == null) semLocal++; }
  toast(semLocal ? `${files.length - semLocal} no mapa, ${semLocal} sem localização na foto. Toque em “sem local” para posicionar.` : `${files.length} ${files.length > 1 ? 'fotos adicionadas' : 'foto adicionada'} ao mapa`, 4500);
  render();
  if (sid) { const t = curTrip(); stopSheet(t, stopOf(t.id, sid)); }
};
async function addPhoto(file, pos, fromCamera, quiet, noLoc, stopId = null) {
  try {
    const t = curTrip();
    const ex = await readExif(file);
    const o = { id: uid(), tripId: t.id, stopId: stopId || null, ts: ex?.ts || (fromCamera ? Date.now() : file.lastModified || Date.now()), caption: '', lat: null, lng: null, src: null };
    if (noLoc) { /* o ponto será escolhido no trajeto */ }
    else if (ex?.lat != null) Object.assign(o, { lat: ex.lat, lng: ex.lng, src: 'exif' });
    else if (pos) Object.assign(o, { lat: pos.lat, lng: pos.lng, acc: pos.acc, src: 'gps' });
    o.blob = await resizeImage(file, 1600, .82);
    o.thumb = await thumbOf(o.blob, 180);
    await save('photos', o);
    if (!quiet) { toast(o.lat != null ? 'Foto marcada no mapa' : 'Foto salva sem localização. Toque nela para posicionar no mapa.', 3500); render(); }
    return o;
  } catch (err) { console.error(err); toast('Não consegui ler esta imagem'); return null; }
}
function loadImg(blob) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(blob); const i = new Image(); i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(u), 1000); }; i.onerror = rej; i.src = u; });
}
async function resizeImage(file, max, q) {
  const img = await loadImg(file);
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', q));
}
async function thumbOf(blob, size) {
  const img = await loadImg(blob);
  const m = Math.min(img.naturalWidth, img.naturalHeight);
  const c = document.createElement('canvas'); c.width = c.height = size;
  c.getContext('2d').drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, size, size);
  return c.toDataURL('image/jpeg', .7);
}
// Lê GPS e data/hora gravados pela câmera (EXIF) em arquivos JPEG.
async function readExif(file) {
  try {
    const buf = await file.slice(0, 512 * 1024).arrayBuffer();
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return null;
    let off = 2;
    while (off + 4 < v.byteLength) {
      const marker = v.getUint16(off), size = v.getUint16(off + 2);
      if (marker === 0xFFE1 && v.getUint32(off + 4) === 0x45786966) return parseTiff(v, off + 10);
      if ((marker & 0xFF00) !== 0xFF00 || marker === 0xFFDA) break;
      off += 2 + size;
    }
  } catch { }
  return null;
}
function parseTiff(v, t) {
  const le = v.getUint16(t) === 0x4949;
  const u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le);
  const entries = ifd => { const n = u16(ifd), out = {}; for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; out[u16(e)] = { type: u16(e + 2), cnt: u32(e + 4), e }; } return out; };
  const rat = (en) => { const o = t + u32(en.e + 8), a = []; for (let k = 0; k < en.cnt; k++) { const den = u32(o + k * 8 + 4); a.push(den ? u32(o + k * 8) / den : 0); } return a; };
  const ascii = (en) => { const o = en.cnt > 4 ? t + u32(en.e + 8) : en.e + 8; let s = ''; for (let k = 0; k < en.cnt - 1; k++) s += String.fromCharCode(v.getUint8(o + k)); return s; };
  const out = {};
  const ifd0 = entries(t + u32(t + 4));
  if (ifd0[0x8769]) {
    const exif = entries(t + u32(ifd0[0x8769].e + 8));
    const dt = exif[0x9003] || exif[0x9004];
    if (dt) { const m = ascii(dt).match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/); if (m) out.ts = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(); }
  }
  if (ifd0[0x8825]) {
    const g = entries(t + u32(ifd0[0x8825].e + 8));
    if (g[2] && g[4]) {
      const dms = a => a[0] + a[1] / 60 + a[2] / 3600;
      let lat = dms(rat(g[2])), lng = dms(rat(g[4]));
      if (g[1] && ascii(g[1]) === 'S') lat = -lat;
      if (g[3] && ascii(g[3]) === 'W') lng = -lng;
      if (isFinite(lat) && isFinite(lng) && !(lat === 0 && lng === 0)) { out.lat = lat; out.lng = lng; }
    }
  }
  return out;
}
let viewerUrl = null;
function photoViewer(id, back) {
  const p = S.photos.find(x => x.id === id); if (!p) return;
  if (viewerUrl) URL.revokeObjectURL(viewerUrl);
  viewerUrl = URL.createObjectURL(p.blob);
  const srcTxt = { gps: 'GPS do celular', exif: 'gravado pela câmera', manual: 'marcado no mapa', route: 'escolhido no trajeto' }[p.src] || '';
  openSheet(`<form class="form viewer" style="display:flex;flex-direction:column;gap:12px">
    <img src="${viewerUrl}" alt="${esc(p.caption || 'Foto da viagem')}">
    <label>Legenda<input id="p-cap" name="caption" value="${val(p.caption)}" placeholder="Onde é, o que aconteceu"></label>
    <label>Parada<select id="p-stop" name="stopId"><option value="">Sem parada</option>${(S.trips.find(x => x.id === p.tripId)?.stops || []).map(s => `<option value="${s.id}" ${s.id === p.stopId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    <dl class="kv"><dt>Quando</dt><dd>${fmtTs(p.ts)}</dd>
      ${stopOf(p.tripId, p.stopId) ? `<dt>Parada</dt><dd>${esc(stopOf(p.tripId, p.stopId).name)}</dd>` : ''}
      <dt>Local</dt><dd>${p.lat != null ? `<span class="num">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span> · ${srcTxt}<br><a href="https://www.google.com/maps?q=${p.lat},${p.lng}" target="_blank" rel="noopener">Abrir no Google Maps</a>` : '<b style="color:var(--warn)">Sem localização</b>'}</dd></dl>
    <div class="btn-row">
      <button type="button" class="btn sm" id="pMap">${ic('pin')}${p.lat != null ? 'Ver no mapa' : 'Colocar no trajeto'}</button>
      ${p.lat != null ? `<button type="button" class="btn sm" id="pMove">${ic('route')}Mudar ponto no trajeto</button>` : ''}
      ${NATIVE || navigator.canShare ? `<button type="button" class="btn sm" id="pShare">${ic('share')}Compartilhar</button>` : ''}
    </div>
    ${actions(true)}</form>`, async d => {
    p.caption = d.caption.trim(); p.stopId = d.stopId || null; await save('photos', p);
    if (back) setTimeout(back, 0);
  }, body => {
    if (back) $('[data-close]', body).onclick = ev => { ev.stopPropagation(); back(); };
    $('#pMap', body).onclick = () => { closeSheet(); p.lat != null ? focusPhoto(p) : startPlacing(p); };
    const mv = $('#pMove', body); if (mv) mv.onclick = () => { closeSheet(); startPlacing(p); };
    const sh = $('#pShare', body); if (sh) sh.onclick = async () => {
      const file = new File([p.blob], `foto-${new Date(p.ts).toISOString().slice(0, 10)}.jpg`, { type: 'image/jpeg' });
      if (NATIVE) return downloadBlob(p.blob, file.name, p.caption || 'Foto');
      try { if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: p.caption || '' }); } catch { }
    };
    $('#fDel', body).onclick = async () => { if (await confirmSheet('Apagar foto?', 'A foto será removida do app e do mapa.')) { await remove('photos', p.id); toast('Foto apagada'); render(); if (back) back(); } else photoViewer(id, back); };
  });
}

// ---------------------------------------------------------------- MAPA
let map, layer, fittedFor = null, placing = null, meMarker = null;
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', TILE_OPT = { maxZoom: 19, attribution: '&copy; OpenStreetMap' };
// No app Android não há service worker: os trechos do mapa já vistos são guardados aqui, para uso sem sinal.
const CachedTiles = L.TileLayer.extend({
  createTile(coords, done) {
    const img = document.createElement('img'); img.alt = '';
    const url = this.getTileUrl(coords);
    (async () => {
      try {
        const c = await caches.open('de-tiles');
        let r = await c.match(url);
        if (!r) { r = await fetch(url); if (!r.ok) throw new Error('tile'); c.put(url, r.clone()); if (Math.random() < .03) trimTiles(c); }
        const u = URL.createObjectURL(await r.blob());
        img.onload = () => { URL.revokeObjectURL(u); done(null, img); };
        img.onerror = () => done(new Error('tile'), img);
        img.src = u;
      } catch (e) { done(e, img); }
    })();
    return img;
  }
});
async function trimTiles(c) { const ks = await c.keys(); if (ks.length > 4000) for (const k of ks.slice(0, ks.length - 3700)) await c.delete(k); }
function initMap() {
  if (map) return;
  map = L.map('map', { zoomControl: false, attributionControl: true }).setView([-15.8, -47.9], 4);
  (NATIVE ? new CachedTiles(TILE_URL, TILE_OPT) : L.tileLayer(TILE_URL, TILE_OPT)).addTo(map);
  layer = L.layerGroup().addTo(map);
  map.on('click', async e => {
    if (!placing) return;
    const p = placing, q = placeQueue.slice(); stopPlacing();
    const ll = snapToRoute(e.latlng, p.tripId, p.id);
    Object.assign(p, { lat: ll.lat, lng: ll.lng, src: ll.snapped ? 'route' : 'manual' });
    await save('photos', p); drawMap();
    toast(ll.snapped ? 'Foto colocada no trajeto' : 'Foto posicionada (fora do trajeto)');
    const next = q.shift() || tripPhotos(p.tripId).find(x => x.lat == null);
    if (next) setTimeout(() => startPlacing(next, q), 500);
  });
  $('#btnLocate').innerHTML = ic('locate');
  $('#btnLocate').onclick = async () => {
    const p = await getPos(10000); if (!p) return toast('Não consegui obter a posição');
    if (!meMarker) meMarker = L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7de1', fillOpacity: 1 }).addTo(map);
    meMarker.setLatLng([p.lat, p.lng]); map.setView([p.lat, p.lng], Math.max(map.getZoom(), 14));
  };
  $('#btnRec').onclick = toggleRec;
  $('#btnPlaceCancel').onclick = stopPlacing;
  $('#btnUnplaced').onclick = () => { const p = tripPhotos(curTrip().id).find(x => x.lat == null); if (p) startPlacing(p); };
}
function showMap() {
  initMap();
  setTimeout(() => { map.invalidateSize(); drawMap(); }, 30);
}
// A linha do trajeto usa o GPS gravado e as fotos com local real (GPS ou câmera).
// Fotos colocadas à mão no trajeto não alteram a linha.
function routePoints(tripId, excludeId) {
  return [...tripTrack(tripId).map(p => ({ ts: p.ts, lat: p.lat, lng: p.lng })),
  ...tripPhotos(tripId).filter(p => p.lat != null && p.id !== excludeId && (p.src === 'gps' || p.src === 'exif')).map(p => ({ ts: p.ts, lat: p.lat, lng: p.lng }))].sort((a, b) => a.ts - b.ts);
}
// Encaixa o toque no ponto mais próximo da linha do trajeto (até ~48 px de distância na tela).
function snapToRoute(latlng, tripId, excludeId) {
  const r = routePoints(tripId, excludeId);
  if (r.length < 2) return { lat: latlng.lat, lng: latlng.lng, snapped: false };
  const q = map.latLngToLayerPoint(latlng);
  let best = null, bd = Infinity;
  for (let i = 1; i < r.length; i++) {
    const a = map.latLngToLayerPoint([r[i - 1].lat, r[i - 1].lng]), b = map.latLngToLayerPoint([r[i].lat, r[i].lng]);
    const c = L.LineUtil.closestPointOnSegment(q, a, b), d = c.distanceTo(q);
    if (d < bd) { bd = d; best = c; }
  }
  if (bd <= 48) { const ll = map.layerPointToLatLng(best); return { lat: ll.lat, lng: ll.lng, snapped: true }; }
  return { lat: latlng.lat, lng: latlng.lng, snapped: false };
}
function drawMap() {
  if (!map) return;
  layer.clearLayers();
  const t = curTrip();
  updateRecUi();
  if (!t) { $('#mapInfo').textContent = 'Crie uma viagem para começar'; $('#btnUnplaced').hidden = true; return; }
  const route = routePoints(t.id);
  const photos = tripPhotos(t.id);
  if (route.length > 1) {
    const ll = route.map(p => [p.lat, p.lng]);
    L.polyline(ll, { color: '#ffffff', weight: 8, opacity: .85 }).addTo(layer);
    L.polyline(ll, { color: '#1559d6', weight: 4.5 }).addTo(layer);
    L.circleMarker(ll[0], { radius: 7, color: '#0a0d12', weight: 3, fillColor: '#f2b51d', fillOpacity: 1 }).bindTooltip('Início').addTo(layer);
  }
  for (const p of photos.filter(p => p.lat != null)) {
    L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'ph-pin', html: `<img src="${p.thumb}" alt="">`, iconSize: [44, 44], iconAnchor: [22, 22] }), title: p.caption || fmtTs(p.ts) })
      .on('click', () => { if (!placing) photoViewer(p.id); }).addTo(layer);
  }
  const km = pathKm(tripTrack(t.id));
  const placed = photos.filter(p => p.lat != null).length;
  $('#mapInfo').textContent = `${t.name} · ${nf(km, km < 10 ? 1 : 0)} km gravados · ${placed} ${placed === 1 ? 'foto' : 'fotos'}`;
  const unp = photos.length - placed;
  $('#btnUnplaced').hidden = !unp || !!placing;
  $('#btnUnplaced').textContent = `${unp} ${unp === 1 ? 'foto' : 'fotos'} sem local · posicionar`;
  if (fittedFor !== t.id) {
    const pts = [...route.map(p => [p.lat, p.lng])];
    if (pts.length > 1) map.fitBounds(pts, { padding: [50, 50], maxZoom: 15 });
    else if (pts.length === 1) map.setView(pts[0], 13);
    fittedFor = t.id;
  }
}
function focusPhoto(p) { go('mapa'); setTimeout(() => map.setView([p.lat, p.lng], 15), 80); }
let placeQueue = [];
function startPlacing(p, queue) {
  if (tab !== 'mapa') go('mapa');
  placing = p; placeQueue = queue || [];
  $('#placeThumb').src = p.thumb;
  const n = placeQueue.length;
  $('#placeText').textContent = 'Toque no trajeto onde esta foto deve aparecer' + (n ? ` (mais ${n} depois)` : '');
  $('#placeHint').hidden = false; $('#btnUnplaced').hidden = true;
  $('#map').style.cursor = 'crosshair';
  if (map) { const r = routePoints(p.tripId, p.id); if (r.length > 1 && !map.getBounds().intersects(L.latLngBounds(r.map(x => [x.lat, x.lng])))) map.fitBounds(r.map(x => [x.lat, x.lng]), { padding: [50, 50] }); }
}
function stopPlacing() { placing = null; placeQueue = []; $('#placeHint').hidden = true; $('#map').style.cursor = ''; drawMap(); }

// Gravação do trajeto. No navegador: só com o app aberto e a tela ligada.
// No app Android: um serviço com aviso fixo na barra de notificações segue gravando com a tela desligada.
const rec = { watch: null, wake: null, tripId: null, last: null };
// Pilotagem: um trecho gravado (do Iniciar ao Encerrar). Fica guardada para não se perder se o app recarregar.
let ride = LS.get('ride', null);
const saveRide = () => LS.set('ride', ride);
async function toggleRec() {
  if (rec.watch != null) return stopRec();
  const t = curTrip(); if (!t) return toast('Crie uma viagem primeiro');
  if (ride) await finishRide();
  ride = { tripId: t.id, bikeId: curBike()?.id || null, start: Date.now(), lastTs: Date.now(), dist: 0, max: 0, moving: 0, leanL: 0, leanR: 0, lastPt: null };
  saveRide(); motion(true);
  if (NATIVE) return startRecNative(t);
  if (!navigator.geolocation) { ride = null; saveRide(); return toast('Este aparelho não tem GPS disponível'); }
  rec.tripId = t.id; rec.last = tripTrack(t.id).slice(-1)[0] || null;
  rec.watch = navigator.geolocation.watchPosition(onFix, err => { if (err.code === 1) { toast('Permita a localização para gravar o trajeto', 4000); stopRec(); } }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 30000 });
  await keepAwake();
  toast('Gravando. Deixe o app aberto e a tela ligada (pode baixar o brilho).', 5000);
  updateRecUi(); afterRecChange();
}
async function startRecNative(t) {
  rec.tripId = t.id; rec.last = tripTrack(t.id).slice(-1)[0] || null;
  rec.watch = 'starting'; updateRecUi(); afterRecChange();
  try {
    const id = await plug('BackgroundGeolocation').addWatcher({
      backgroundTitle: 'Gravando o trajeto', backgroundMessage: 'Diário de Aventuras está registrando sua rota. Abra o app para parar.',
      requestPermissions: true, stale: false, distanceFilter: 10
    }, (loc, err) => {
      if (err) { if (err.code === 'NOT_AUTHORIZED') { toast('Permita a localização nas configurações do Android para gravar o trajeto', 6000); stopRec(); } return; }
      if (loc) onFix({ coords: { latitude: loc.latitude, longitude: loc.longitude, accuracy: loc.accuracy, speed: loc.speed, altitude: loc.altitude }, timestamp: loc.time });
    });
    if (rec.watch !== 'starting') { plug('BackgroundGeolocation').removeWatcher({ id }).catch(() => { }); return; }
    rec.watch = id;
    toast('Gravando. Pode apagar a tela ou usar outros apps; só não feche o Diário de Aventuras.', 6000);
  } catch (e) { console.error(e); rec.watch = null; ride = null; saveRide(); toast('Não foi possível iniciar a gravação', 4000); }
  updateRecUi(); afterRecChange();
}
async function stopRec(silent) {
  if (NATIVE) { if (rec.watch && rec.watch !== 'starting') plug('BackgroundGeolocation').removeWatcher({ id: rec.watch }).catch(() => { }); }
  else if (rec.watch != null) navigator.geolocation.clearWatch(rec.watch);
  rec.watch = null; try { rec.wake?.release(); } catch { } rec.wake = null;
  updateRecUi();
  const r = await finishRide(true);
  if (!silent) toast(r ? `Pilotagem salva: ${nf(r.km, 1)} km em ${fmtDur(r.end - r.start)}` : 'Gravação parada', 4000);
  if (tab !== 'painel') motion(false);
  afterRecChange();
}
function afterRecChange() { if (tab === 'painel' || (tab === 'viagem')) render(); }
// Guarda o resumo da pilotagem na viagem.
async function finishRide(atStop) {
  await flushOdo();
  const r = ride; ride = null; saveRide();
  if (!r || r.dist < 0.05) return null;
  const t = S.trips.find(x => x.id === r.tripId); if (!t) return null;
  const sum_ = { start: r.start, end: atStop ? Date.now() : Math.max(r.lastTs || r.start, r.start), km: r.dist, max: r.max, avg: r.moving > 20000 ? r.dist / (r.moving / 3.6e6) : 0, lean: Math.round(Math.max(r.leanL, r.leanR)) || 0 };
  t.rides = t.rides || []; t.rides.push(sum_);
  await save('trips', t);
  return sum_;
}
async function keepAwake() { try { if ('wakeLock' in navigator && document.visibilityState === 'visible') rec.wake = await navigator.wakeLock.request('screen'); } catch { } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!NATIVE && rec.watch != null) keepAwake();
  if (tab === 'painel') { awake(true); updateDash(); }
});

// Velocidade e dados ao vivo (cada leitura do GPS, antes dos filtros do trajeto).
let live = null;
function liveFix(c, ts) {
  const pos = { lat: c.latitude, lng: c.longitude };
  let spd = c.speed != null && c.speed >= 0 ? c.speed * 3.6 : null;
  if (spd == null && live && ts > live.ts) { const v = haversine(live, pos) / ((ts - live.ts) / 3.6e6); spd = v < 300 ? v : null; }
  const prev = live;
  live = { ...pos, ts, spd: spd ?? 0, alt: c.altitude ?? prev?.alt ?? null, acc: c.accuracy };
  if (ride && rec.watch != null) {
    if (spd != null && c.accuracy <= 30 && spd < 300 && spd > ride.max) ride.max = spd;
    if (prev && (spd ?? 0) > 4 && ts > prev.ts && ts - prev.ts < 30000) ride.moving += ts - prev.ts;
    ride.lastTs = ts;
  }
  queueDash();
}
// Odômetro da moto avança com a distância gravada (salvo a cada 0,5 km).
let odoAcc = 0;
async function addOdo(km) {
  odoAcc += km;
  if (odoAcc >= .5) await flushOdo();
}
async function flushOdo() {
  if (odoAcc <= 0) return;
  const b = S.bikes.find(x => x.id === ride?.bikeId) || curBike(); const k = odoAcc; odoAcc = 0;
  if (!b) return;
  b.odo = curOdo(b) + k; await save('bikes', b);
  maintChanged();
}
async function onFix(p) {
  const c = p.coords, ts = p.timestamp || Date.now();
  lastFix = { lat: c.latitude, lng: c.longitude, acc: c.accuracy, ts: Date.now() };
  liveFix(c, ts);
  if (c.accuracy > 60) return;
  const pt = { id: uid(), tripId: rec.tripId, ts, lat: c.latitude, lng: c.longitude, spd: c.speed };
  if (rec.last) { const d = haversine(rec.last, pt) * 1000; if (d < 40) return; }
  if (ride && rec.watch != null) {
    if (ride.lastPt) {
      const dk = haversine(ride.lastPt, pt), h = (ts - ride.lastPt.ts) / 3.6e6;
      if (h > 0 && dk / h < 250) { ride.dist += dk; addOdo(dk); }
    }
    ride.lastPt = { lat: pt.lat, lng: pt.lng, ts }; saveRide();
  }
  rec.last = pt; S.track.push(pt); await dbPut('track', pt);
  dashTripKm = null; queueDash();
  if (tab === 'mapa') {
    drawMap();
    if (!meMarker) meMarker = L.circleMarker([pt.lat, pt.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#2f7de1', fillOpacity: 1 }).addTo(map);
    meMarker.setLatLng([pt.lat, pt.lng]);
    if (!map.getBounds().pad(-.2).contains([pt.lat, pt.lng])) map.panTo([pt.lat, pt.lng]);
  }
}
function updateRecUi() {
  const on = rec.watch != null;
  const b = $('#btnRec'); b.classList.toggle('on', on); b.innerHTML = ic(on ? 'stop' : 'rec');
  b.setAttribute('aria-label', on ? 'Parar gravação do trajeto' : 'Gravar trajeto');
  $('#recPill').hidden = !on;
}

// ---------------------------------------------------------------- PAINEL (viagem em andamento)
const pad2 = n => String(Math.floor(n)).padStart(2, '0');
const hms = ms => { const s = Math.max(0, ms / 1000); return `${pad2(s / 3600)}:${pad2(s % 3600 / 60)}:${pad2(s % 60)}`; };
function fmtDur(ms) { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + pad2(m % 60) + ' min'; }
let dashTimer = null, dashQueued = false, dashTripKm = null;
const dashTrip = () => (rec.watch != null && S.trips.find(x => x.id === rec.tripId)) || curTrip();
function renderPainel() {
  const v = $('#view'), t = dashTrip(), on = rec.watch != null;
  dashTripKm = null;
  v.innerHTML = `<div class="dash">
    <div class="dash-top"><span class="dash-trip">${t ? esc(t.name) : 'Nenhuma viagem'}</span>${t ? `<button class="btn sm" data-act="open-trip" data-id="${t.id}">${ic('route')}Viagem</button>` : ''}</div>
    <div class="dash-state ${on ? 'on' : ''}" id="dState">${on ? 'Gravando' : 'Pronto'}</div>
    <div class="dash-timer" id="dTimer">00:00:00</div>
    <div class="dash-big"><div><b id="dSpd">0</b><span>km/h</span></div><div><b id="dDist">0,0</b><span>km</span></div></div>
    <div class="dash-grid">
      <div class="dcard"><div class="k">Máxima</div><div class="v"><span id="dMax">0</span><small>km/h</small></div></div>
      <div class="dcard"><div class="k">Média</div><div class="v"><span id="dAvg">0</span><small>km/h</small></div><div class="s">em movimento</div></div>
      <div class="dcard wide"><div class="k">Inclinação</div>
        <div class="lean"><span class="side" id="dLL">◀ 0°</span><span class="v" id="dLean">0°</span><span class="side" id="dLR">0° ▶</span></div>
        <div class="s" id="dLeanS">máximas da pilotagem · estimada pelo giroscópio e GPS</div></div>
      <div class="dcard"><div class="k">Tanque</div><div class="v" id="dTank">—</div><div class="s" id="dTankS">sem dados</div></div>
      <div class="dcard"><div class="k">Altitude</div><div class="v"><span id="dAlt">—</span><small>m</small></div><div class="s" id="dGps">GPS</div></div>
      <div class="dcard wide" id="dNextCard" hidden><div class="k" id="dNextK">Falta até a próxima parada</div><div class="v next-km" id="dNextKm">—</div><div class="s" id="dNextS"></div></div>
      <div class="dcard wide"><div class="k">Andamento da viagem</div><div class="v" style="font-size:26px" id="dTripKm">—</div>
        <div class="bar"><i id="dTripBar" style="width:0%"></i></div><div class="s" id="dNext"></div></div>
    </div>
    <button class="btn ${on ? 'stop' : 'primary'} dash-go" data-act="dash-toggle">${on ? ic('stop') + 'Encerrar pilotagem' : ic('play') + 'Iniciar pilotagem'}</button>
    <div class="dash-quick"><button class="btn" data-act="dash-photo">${ic('camera')}Foto</button><button class="btn" data-act="dash-exp">${ic('fuel')}Abastecer / gasto</button></div>
    <p class="help">A tela fica ligada enquanto o painel estiver aberto. ${NATIVE ? 'Para economizar bateria, troque de aba ou apague a tela: a gravação continua.' : 'No navegador, a gravação só funciona com a tela ligada.'}</p>
  </div>`;
  startDash(); updateDash();
}
function startDash() { if (!dashTimer) dashTimer = setInterval(updateDash, 1000); motion(true); awake(true); }
function stopDash() {
  if (dashTimer) { clearInterval(dashTimer); dashTimer = null; }
  if (rec.watch == null) motion(false);
  awake(false);
}
function queueDash() { if (tab !== 'painel' || dashQueued) return; dashQueued = true; requestAnimationFrame(updateDash); }
function tankInfo(b) {
  const kml = avgKmL(b); if (!b?.tank || !kml) return null;
  const last = S.expenses.filter(e => e.cat === 'comb' && e.bikeId === b.id && e.odo > 0).sort((x, y) => y.odo - x.odo)[0];
  const auto = b.tank * kml.v;
  if (!last) return { auto, left: null };
  return { auto, left: auto - (curOdo(b) + odoAcc - last.odo) };
}
function updateDash() {
  dashQueued = false;
  if (tab !== 'painel' || !$('#dSpd')) return;
  const on = rec.watch != null, r = on ? ride : null, now = Date.now();
  const stale = !live || now - live.ts > 8000;
  const set = (id, txt) => { const el = $('#' + id); if (el && el.textContent !== txt) el.textContent = txt; };
  set('dSpd', on && !stale ? nf(live.spd) : '0');
  set('dDist', nf(r?.dist || 0, (r?.dist || 0) < 100 ? 1 : 0));
  set('dTimer', r ? hms(now - r.start) : '00:00:00');
  set('dMax', nf(r?.max || 0));
  set('dAvg', r && r.moving > 20000 ? nf(r.dist / (r.moving / 3.6e6)) : '0');
  set('dState', on ? (rec.watch === 'starting' ? 'Iniciando GPS…' : stale ? 'Gravando · procurando GPS' : 'Gravando') : 'Pronto');
  const ln = Math.round(leanNow);
  set('dLean', Math.abs(ln) + '°');
  set('dLL', '◀ ' + nf(r?.leanL || 0) + '°'); set('dLR', nf(r?.leanR || 0) + '° ▶');
  $('#dLL').style.color = ln <= -3 ? 'var(--accent)' : ''; $('#dLR').style.color = ln >= 3 ? 'var(--accent)' : '';
  set('dAlt', live?.alt != null ? nf(live.alt) : '—');
  set('dGps', live ? (stale ? 'sem sinal recente' : `precisão ${nf(live.acc)} m`) : on ? 'aguardando GPS' : 'GPS desligado');
  const b = S.bikes.find(x => x.id === ride?.bikeId) || curBike(), tk = tankInfo(b);
  set('dTank', tk?.left != null ? nf(Math.max(0, tk.left)) + ' km' : '—');
  set('dTankS', !b ? 'cadastre a moto' : !tk ? 'informe tanque e consumo' : tk.left == null ? 'lance um abastecimento com km' : 'restantes de ~' + nf(tk.auto) + ' km');
  $('#dTank').style.color = tk?.left != null && tk.left < tk.auto * .2 ? 'var(--danger)' : '';
  const t = dashTrip();
  if (t) {
    if (dashTripKm == null) dashTripKm = riddenKm(t);
    const pl = plannedKm(t), next = (t.stops || []).find(s => !s.done);
    // Distância que falta: km planejados até a parada menos o já rodado na viagem
    // (ou a soma dos trechos já concluídos, se for maior). Sem paradas no meio, a próxima é o destino final.
    const stops = t.stops || [], ni = next ? stops.indexOf(next) : -1, card = $('#dNextCard');
    card.hidden = !stops.length;
    if (stops.length) {
      const done = sum(stops.filter(s => s.done), s => s.km), base = Math.max(dashTripKm, done);
      const fmtK = k => nf(k, k < 10 ? 1 : 0) + ' km';
      const toFinal = pl ? Math.max(0, pl - base) : null;
      if (!next) {
        set('dNextK', 'Destino final'); set('dNextKm', 'Chegou'); set('dNextS', 'Todas as paradas concluídas');
      } else {
        const isFinal = ni === stops.length - 1;
        set('dNextK', isFinal ? 'Falta até o destino final' : 'Falta até a próxima parada');
        if (!next.km) {
          set('dNextKm', '—'); set('dNextS', `${next.name} · informe o km do trecho na parada`);
        } else {
          const rem = sum(stops.slice(0, ni + 1), s => s.km) - base;
          set('dNextKm', rem > 0.5 ? fmtK(rem) : 'Chegando');
          set('dNextS', rem > 0.5 ? next.name + (!isFinal && toFinal != null ? ` · destino final em ${fmtK(toFinal)}` : '') : `${next.name} · marque a parada como concluída na viagem`);
        }
      }
    }
    set('dTripKm', pl ? `${nf(dashTripKm)} de ${nf(pl)} km` : `${nf(dashTripKm, dashTripKm < 10 ? 1 : 0)} km rodados`);
    $('#dTripBar').style.width = pl ? Math.min(100, dashTripKm / pl * 100).toFixed(1) + '%' : '0%';
    set('dNext', next ? `Próxima parada: ${next.name}${next.km ? ' · trecho de ' + nf(next.km) + ' km' : ''}` : (t.stops || []).length ? 'Todas as paradas concluídas' : 'Sem paradas no roteiro');
  }
}
// Mantém a tela ligada com o painel aberto.
let screenLock = null, awakeOn = false;
async function awake(on) {
  if (on === awakeOn && !(on && !NATIVE && !screenLock)) return;
  awakeOn = on;
  if (NATIVE) { try { on ? await plug('KeepAwake').keepAwake() : await plug('KeepAwake').allowSleep(); } catch (e) { console.warn(e); } return; }
  try {
    if (on && 'wakeLock' in navigator && document.visibilityState === 'visible') screenLock = await navigator.wakeLock.request('screen');
    else if (!on) { await screenLock?.release(); screenLock = null; }
  } catch { }
}
// Inclinação estimada: numa curva, sen(inclinação) ≈ velocidade × giro em torno do eixo vertical / g.
// Não depende de como o celular está preso no suporte.
let leanNow = 0, motionOn = false;
function onMotion(e) {
  const g = e.accelerationIncludingGravity, rr = e.rotationRate;
  if (!g || !rr || g.x == null || rr.alpha == null) return;
  const gm = Math.hypot(g.x, g.y, g.z); if (gm < 5 || gm > 15) return;
  const yaw = ((rr.beta || 0) * g.x + (rr.gamma || 0) * g.y + (rr.alpha || 0) * g.z) / gm * Math.PI / 180;
  const v = live && Date.now() - live.ts < 8000 ? live.spd / 3.6 : 0;
  const s = v > 4 ? Math.max(-1, Math.min(1, v * yaw / 9.81)) : 0;
  const a = -Math.asin(s) * 180 / Math.PI; // negativo = esquerda, positivo = direita
  leanNow = leanNow * .92 + a * .08;
  if (ride && rec.watch != null && v > 4) {
    if (leanNow < -ride.leanL) ride.leanL = Math.min(65, -leanNow);
    if (leanNow > ride.leanR) ride.leanR = Math.min(65, leanNow);
  }
  queueDash();
}
function motion(on) {
  if (on === motionOn || typeof DeviceMotionEvent === 'undefined') return;
  motionOn = on;
  on ? window.addEventListener('devicemotion', onMotion) : window.removeEventListener('devicemotion', onMotion);
  if (!on) leanNow = 0;
}
// Botão Iniciar do painel: viagem já encerrada pergunta se continua nela ou começa outra.
function dashToggle() {
  if (rec.watch != null) return stopRec();
  const t = curTrip();
  if (!t) return quickStartForm();
  if (tripStatus(t) !== 'Concluída') return toggleRec();
  openSheet(`<h3>Iniciar pilotagem</h3><p class="muted">“${esc(t.name)}” já terminou (${fmtNum(t.end)}).</p>
    <div class="menu-list"><button class="btn primary" id="dqNew">${ic('plus')}Começar uma viagem nova</button>
    <button class="btn" id="dqCont">${ic('route')}Continuar gravando em “${esc(t.name)}”</button></div>
    <div class="sheet-actions"><button class="btn" data-close>Cancelar</button></div>`, null, b => {
    $('#dqNew', b).onclick = quickStartForm;
    $('#dqCont', b).onclick = () => { closeSheet(); toggleRec(); };
  });
}

// ---------------------------------------------------------------- MENU: backup, instalação
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
$('#btnMenu').onclick = async () => {
  let usage = '';
  try { const est = await navigator.storage.estimate(); usage = `${nf(est.usage / 1048576, 1)} MB usados neste aparelho`; } catch { }
  let persisted = false; try { persisted = await navigator.storage.persisted(); } catch { }
  const hasDemo = [...S.trips, ...S.bikes].some(x => x.exemplo);
  const canShareFile = !!navigator.canShare && (() => { try { return navigator.canShare({ files: [new File(['x'], 'a.json', { type: 'application/json' })] }); } catch { return false; } })();
  openSheet(`<h3>Backup e ajustes</h3>
    <p class="help">Seus dados ficam guardados só neste celular. Faça backup com frequência, principalmente antes de trocar de aparelho ou limpar o navegador.${usage ? ' ' + usage + '.' : ''}${persisted ? '' : ' O armazenamento ainda não está marcado como permanente; instalar o app ajuda.'}</p>
    <div class="menu-list">
      ${installEvt ? `<button class="btn primary" id="mInstall">${ic('install')}Instalar na tela inicial</button>` : ''}
      ${canShareFile ? `<button class="btn" id="mShare">${ic('share')}Enviar backup (Drive, WhatsApp, e-mail)</button>` : ''}
      <button class="btn" id="mExport">${ic(NATIVE ? 'share' : 'download')}${NATIVE ? 'Enviar ou salvar backup completo (com fotos)' : 'Baixar backup completo (com fotos)'}</button>
      <button class="btn" id="mImport">${ic('upload')}Restaurar backup</button>
      <button class="btn" id="mCsv">${ic('table')}Exportar gastos para planilha (CSV)</button>
      ${hasDemo ? `<button class="btn danger" id="mDemo">${ic('trash')}Apagar dados de exemplo</button>` : ''}
    </div>
    <p class="help"><b>Dicas de estrada.</b> ${NATIVE ? 'A gravação do trajeto continua com a tela desligada; um aviso fica na barra de notificações enquanto grava. Não feche o app pela lista de apps recentes durante a gravação.' : 'Para gravar o trajeto, deixe o app aberto na aba Mapa com a tela ligada; o navegador pausa o GPS com a tela apagada.'} Os trechos do mapa que você já viu ficam guardados para uso sem sinal.</p>
    <div class="channel">
      <img src="icons/motohacks.png" alt="Logo do canal Moto Hacks">
      <h4>Canal Moto Hacks</h4>
      <p>Viaje longe, viva intenso e compartilhe essa paixão. Dicas, manutenção e viagens de moto no YouTube e no Instagram.</p>
      <div class="btn-row">
        <a class="btn sm" href="https://www.youtube.com/channel/UCSC6bUeFe8V6MJ28QM31nGw" target="_blank" rel="noopener">${ic('play')}YouTube</a>
        <a class="btn sm" href="https://www.instagram.com/motohacks73/" target="_blank" rel="noopener">${ic('camera')}@motohacks73</a>
      </div>
    </div>
    <details class="versions">
      <summary><b>Versão ${APP_VERSION}</b> · ${fmtD(CHANGELOG[0].d, { day: '2-digit', month: '2-digit', year: 'numeric' })} · o que mudou</summary>
      ${CHANGELOG.map(c => `<div class="ver"><b>${c.v}</b> <span class="muted">${fmtD(c.d, { day: '2-digit', month: '2-digit', year: 'numeric' })}</span><ul>${c.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}
      ${NATIVE ? '<p class="help">App Android: para atualizar, instale o APK da versão nova por cima. Seus dados continuam.</p>' : '<button class="btn sm" id="mCheck" type="button">Procurar atualização</button>'}
    </details>
    <div class="sheet-actions"><button class="btn" data-close>Fechar</button></div>`, null, b => {
    const ins = $('#mInstall', b); if (ins) ins.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; closeSheet(); };
    const sh = $('#mShare', b); if (sh) sh.onclick = async () => { const blob = await buildBackup(); const f = new File([blob], backupName(), { type: 'application/json' }); try { await navigator.share({ files: [f], title: 'Backup Diário de Aventuras' }); } catch { } };
    $('#mExport', b).onclick = async () => { toast('Gerando backup…'); downloadBlob(await buildBackup(), backupName()); };
    $('#mImport', b).onclick = () => { $('#importInput').value = ''; $('#importInput').click(); };
    $('#mCsv', b).onclick = exportCsv;
    const dm = $('#mDemo', b); if (dm) dm.onclick = clearDemo;
    const ck = $('#mCheck', b); if (ck) ck.onclick = checkUpdate;
  });
};
const backupName = () => `diario-aventuras-backup-${todayISO()}.json`;
// No app Android não existe "baixar arquivo": o arquivo é gravado na área temporária do app
// e abre o menu Compartilhar do celular (Drive, WhatsApp, e-mail, Arquivos).
async function nativeShareFile(blob, name, title) {
  const FS = plug('Filesystem'), CH = 3 * 256 * 1024; // múltiplo de 3: os pedaços em base64 se juntam sem sobra
  try {
    for (let o = 0; o === 0 || o < blob.size; o += CH) {
      const data = (await blobToData(blob.slice(o, o + CH))).split(',')[1] || '';
      await (o === 0 ? FS.writeFile({ path: name, directory: 'CACHE', data }) : FS.appendFile({ path: name, directory: 'CACHE', data }));
    }
    const { uri } = await FS.getUri({ path: name, directory: 'CACHE' });
    await plug('Share').share({ title: title || name, files: [uri] });
  } catch (e) { if (!/cancel/i.test(e?.message || '')) { console.error(e); toast('Não foi possível compartilhar o arquivo', 4000); } }
}
function downloadBlob(blob, name, title) {
  if (NATIVE) return nativeShareFile(blob, name, title);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const blobToData = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
async function buildBackup() {
  const parts = [`{"app":"diario-estrada","version":1,"exportedAt":${Date.now()}`];
  for (const s of ['trips', 'expenses', 'bikes', 'maint', 'track']) parts.push(`,"${s}":${JSON.stringify(S[s])}`);
  parts.push(',"photos":[');
  for (let i = 0; i < S.photos.length; i++) {
    const { blob, ...meta } = S.photos[i];
    meta.image = blob ? await blobToData(blob) : null;
    parts.push((i ? ',' : '') + JSON.stringify(meta));
  }
  parts.push(']}');
  return new Blob(parts, { type: 'application/json' });
}
$('#importInput').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  let data; try { data = JSON.parse(await f.text()); } catch { return toast('Arquivo inválido'); }
  if (data.app !== 'diario-estrada') return toast('Este arquivo não é um backup do Diário de Aventuras');
  const n = (data.trips || []).length, ph = (data.photos || []).length;
  if (!await confirmSheet('Restaurar backup?', `O backup tem ${n} ${n === 1 ? 'viagem' : 'viagens'} e ${ph} fotos. Registros com o mesmo código serão substituídos; os demais dados deste celular continuam.`, 'Restaurar')) return;
  toast('Restaurando…', 6000);
  for (const s of ['trips', 'expenses', 'bikes', 'maint', 'track']) { const arr = data[s] || []; for (const o of arr) { const i = S[s].findIndex(x => x.id === o.id); i >= 0 ? S[s][i] = o : S[s].push(o); } if (arr.length) await dbPut(s, ...arr); }
  for (const p of data.photos || []) { if (p.image) { p.blob = await (await fetch(p.image)).blob(); } delete p.image; await save('photos', p); }
  toast('Backup restaurado'); render();
};
function exportCsv() {
  const q = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const dec = (n, d = 2) => n == null ? '' : n.toFixed(d).replace('.', ',');
  const lines = ['Data;Viagem;Parada;Categoria;Descrição;Valor (R$);Litros;Odômetro (km)'];
  for (const e of S.expenses.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''))) {
    lines.push([e.date ? e.date.split('-').reverse().join('/') : '', q(S.trips.find(t => t.id === e.tripId)?.name || ''), q(stopOf(e.tripId, e.stopId)?.name || ''), q(cat(e.cat).n), q(e.desc), dec(e.amount), dec(e.liters, 2), e.odo ?? ''].join(';'));
  }
  downloadBlob(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' }), `gastos-${todayISO()}.csv`);
}

// ---------------------------------------------------------------- dados de exemplo
async function loadDemo() {
  const bike = { id: uid(), exemplo: true, name: 'Exemplo · Trail 300', model: 'Trail 300', year: '2023', plate: 'ABC1D23', odo: 18420, tank: 17, kmL: 28, created: Date.now() };
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
  bike.plan = [
    { id: uid(), type: 'Troca de óleo', everyKm: 5000, everyMonths: 6, lastKm: 13600, lastDate: d(-150), warnKm: 500, warnDays: 15 },
    { id: uid(), type: 'Lubrificar corrente', everyKm: 1000, everyMonths: null, lastKm: 17700, lastDate: d(-12), warnKm: 150, warnDays: 15 },
    { id: uid(), type: 'Relação (kit)', everyKm: 20000, everyMonths: null, lastKm: 4200, lastDate: null, warnKm: 1000, warnDays: 15 },
    { id: uid(), type: 'Fluido de freio', everyKm: null, everyMonths: 24, lastKm: null, lastDate: d(-700), warnKm: 500, warnDays: 30 }
  ];
  const old = { id: uid(), exemplo: true, name: 'Exemplo · Bate e volta no litoral', origin: 'Florianópolis', dest: 'Garopaba', start: d(-38), end: d(-38), budget: 250, created: Date.now() - 38 * 864e5, stops: [],
    rides: [{ start: Date.now() - 38 * 864e5, end: Date.now() - 38 * 864e5 + 5.2e6, km: 186.4, max: 118, avg: 74, lean: 31 }] };
  const trip = {
    id: uid(), exemplo: true, name: 'Exemplo · Serra do Rio do Rastro', origin: 'Florianópolis', dest: 'Bom Jardim da Serra', start: d(-1), end: d(2), budget: 1800, fuelPrice: 6.29, created: Date.now(),
    notes: 'Exemplo para você ver como o app funciona. Apague pelo menu quando quiser.',
    stops: [
      { id: uid(), name: 'Florianópolis', date: d(-1), km: 0, notes: 'Saída cedo, calibrar pneus', done: true },
      { id: uid(), name: 'Tubarão', date: d(-1), km: 135, notes: 'Abastecer e café', done: true },
      { id: uid(), name: 'Lauro Müller', date: d(0), km: 48, notes: 'Pé da serra', done: false },
      { id: uid(), name: 'Mirante da Serra do Rio do Rastro', date: d(0), km: 22, notes: 'Pôr do sol no mirante', done: false },
      { id: uid(), name: 'Bom Jardim da Serra', date: d(0), km: 12, hotel: 'Pousada Serra Verde', notes: 'Reserva confirmada, check-in até 22h', done: false }
    ]
  };
  const [sFln, sTub, , sMir, sBjs] = trip.stops;
  const ex = [
    { cat: 'comb', amount: 98.4, liters: 15.6, odo: 17990, desc: 'Posto, Florianópolis', date: d(-1), stopId: sFln.id },
    { cat: 'alim', amount: 34.9, desc: 'Café da manhã', date: d(-1), stopId: sFln.id },
    { cat: 'ped', amount: 9.3, desc: 'Pedágio BR-101', date: d(-1) },
    { cat: 'comb', amount: 76.2, liters: 12.1, odo: 18330, desc: 'Posto, Tubarão', date: d(-1), stopId: sTub.id },
    { cat: 'hosp', amount: 260, desc: 'Pousada Serra Verde · Bom Jardim da Serra', date: d(0), stopId: sBjs.id, hotelOf: sBjs.id },
    { cat: 'alim', amount: 62, desc: 'Almoço na serra', date: d(0), stopId: sMir.id }
  ].map(e => ({ id: uid(), created: Date.now(), tripId: trip.id, bikeId: e.cat === 'comb' ? bike.id : undefined, exemplo: true, ...e }));
  const base = Date.now() - 864e5;
  const pts = [[-27.595, -48.548], [-27.85, -48.63], [-28.12, -48.70], [-28.30, -48.78], [-28.467, -49.007], [-28.43, -49.20], [-28.393, -49.396], [-28.39, -49.50], [-28.389, -49.555], [-28.337, -49.627]]
    .map((p, i) => ({ id: uid(), tripId: trip.id, ts: base + i * 1800e3, lat: p[0], lng: p[1], exemplo: true }));
  ex.push(...[{ cat: 'comb', amount: 64.5, liters: 10.2, odo: 14650, desc: 'Posto, Garopaba', date: d(-38) }, { cat: 'alim', amount: 88, desc: 'Almoço na praia', date: d(-38) }]
    .map(e => ({ id: uid(), created: Date.now(), tripId: old.id, exemplo: true, ...e })));
  S.bikes.push(bike); S.trips.push(trip, old); S.expenses.push(...ex); S.track.push(...pts);
  await dbPut('bikes', bike); await dbPut('trips', trip, old); await dbPut('expenses', ...ex); await dbPut('track', ...pts);
  LS.set('trip', trip.id); LS.set('bike', bike.id); setTripOpen(false);
  toast('Exemplo carregado. Apague pelo menu quando quiser.', 3500); render(); maintChanged();
}
async function clearDemo() {
  for (const s of STORES) { const ids = S[s].filter(x => x.exemplo || (s !== 'trips' && s !== 'bikes' && S.trips.some(t => t.exemplo && t.id === x.tripId))).map(x => x.id); if (ids.length) { S[s] = S[s].filter(x => !ids.includes(x.id)); await dbDel(s, ...ids); } }
  LS.set('trip', null); LS.set('bike', null); setTripOpen(false); closeSheet(); toast('Exemplo apagado'); render(); maintChanged();
}

// ---------------------------------------------------------------- início
(async function boot() {
  try { for (const s of STORES) S[s] = await dbAll(s); }
  catch (e) { console.error(e); toast('Não foi possível abrir o armazenamento do navegador', 6000); }
  try { await migratePlans(); if (ride) await finishRide(); } catch (e) { console.error(e); }
  if (tab === 'viagem' && tripOpen && !curTrip()) setTripOpen(false);
  render();
  setupUpdates();
  setTimeout(() => maintChanged(false), 1500);
})();

// ---------------------------------------------------------------- atualizações
// O app fica guardado no celular. Quando uma versão nova é publicada, ela é baixada em segundo plano
// e aparece o aviso "Nova versão disponível". Ao tocar em Atualizar, a página recarrega na versão nova.
let swReg = null, updating = false;
function setupUpdates() {
  if (NATIVE) return setupNative();
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    swReg = reg;
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { }); });
    setInterval(() => reg.update().catch(() => { }), 30 * 60e3);
  }).catch(() => { });
}
// App Android: o botão Voltar fecha a janela aberta; sem janela, só minimiza o app (assim a gravação do trajeto não para).
function setupNative() {
  plug('App').addListener('backButton', () => {
    if (sheet.open) closeSheet();
    else if (placing) stopPlacing();
    else if (tab === 'viagem' && tripOpen) { setTripOpen(false); render(); }
    else if (tab !== 'viagem') { setTripOpen(false); go('viagem'); }
    else plug('App').minimizeApp();
  });
  // Tocar no aviso de manutenção abre a moto.
  try { plug('LocalNotifications').addListener('localNotificationActionPerformed', a => { const id = a?.notification?.extra?.bike; if (id) LS.set('bike', id); go('moto'); }); } catch { }
}
function showUpdate(worker) {
  const bar = $('#updBar'); bar.hidden = false;
  $('#updBtn').onclick = () => {
    if (rec.watch != null) stopRec();
    updating = true; $('#updBtn').disabled = true; $('#updBtn').textContent = 'Atualizando…';
    worker.postMessage('skipWaiting');
    setTimeout(() => location.reload(), 4000);
  };
  $('#updLater').onclick = () => { bar.hidden = true; };
}
async function checkUpdate() {
  if (!swReg) return toast('Atualização automática só funciona no app publicado');
  toast('Procurando atualização…');
  try { await swReg.update(); } catch { return toast('Sem internet para procurar atualização'); }
  setTimeout(() => { if (!swReg.waiting && !swReg.installing) toast(`Você já está na versão mais nova (${APP_VERSION})`); else closeSheet(); }, 2500);
}
