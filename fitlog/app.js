'use strict';

/* =========================================================
   FitLog — tracker gym & lari
   Semua data disimpan di localStorage browser (tanpa server).
   ========================================================= */

const KEY = 'fitlog-v1';
const MUSCLES = ['Dada', 'Punggung', 'Bahu', 'Bisep', 'Trisep', 'Kaki', 'Perut', 'Cardio'];
const RUN_TYPES = ['Santai', 'Tempo', 'Interval', 'Long run', 'Lomba'];
const FEELS = ['Berat', 'Capek', 'Biasa', 'Enak', 'Mantap'];
const COMMON_EX = [
  'Bench press', 'Incline bench press', 'Dumbbell press', 'Chest fly', 'Push up',
  'Pull up', 'Lat pulldown', 'Seated row', 'Barbell row', 'Deadlift',
  'Shoulder press', 'Lateral raise', 'Face pull', 'Bicep curl', 'Hammer curl',
  'Tricep pushdown', 'Skull crusher', 'Dips', 'Squat', 'Leg press', 'Lunge',
  'Leg curl', 'Leg extension', 'Calf raise', 'Plank', 'Crunch', 'Leg raise'
];
const BACKUP_REMIND_DAYS = 7;
// Warna diambil dari tema aktif di themes.css
function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (k) => cs.getPropertyValue(k).trim();
  return { accent: v('--accent'), run: v('--accent'), gym: v('--gym'), gymBlock: v('--steel'), bg: v('--bg'), text: v('--text'), warn: v('--warn'), red: v('--red') };
}
let C = readColors();

const ICON = {
  gym: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/></svg>',
  run: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="15" cy="4" r="2"/><path d="M7 21l3-6 3 2 1 4M5 12l3-4 5 1 3 3 3 1"/></svg>',
  flame: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 2 3 4"/></svg>',
  palette: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.6 0-1.3-1-1.7-1-2.9 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>',
  edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  left: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
};

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayIso = () => iso(new Date());
const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); };
const weekStartIso = (s = todayIso()) => { const d = parseIso(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const daysBetween = (a, b) => Math.round((parseIso(b) - parseIso(a)) / 86400000);
const fmtNum = (n, dec = 1) => Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: dec });
const fmtDate = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => parseIso(s).toLocaleDateString('id-ID', o);
const shortDate = (s) => fmtDate(s, { day: 'numeric', month: 'short' });
const byDateDesc = (a, b) => (a.date === b.date ? (b.created || 0) - (a.created || 0) : a.date < b.date ? 1 : -1);
const byDateAsc = (a, b) => -byDateDesc(a, b);

function fmtDur(sec) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
function fmtDurShort(sec) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h ? `${h}j ${m}m` : `${m}m`;
}
function fmtPace(spk) {
  if (!isFinite(spk) || spk <= 0) return '–';
  let m = Math.floor(spk / 60), s = Math.round(spk % 60);
  if (s === 60) { m++; s = 0; }
  return `${m}'${pad(s)}"`;
}

/* ---------- storage ---------- */
function defaultDb() {
  return { gym: [], runs: [], templates: [], goals: { km: 20, gym: 4 }, profile: { sex: 'm', weight: null, height: null, age: null, act: 1.55 }, lastBackup: null };
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.gym) && Array.isArray(d.runs)) {
      const base = defaultDb();
      return { ...base, ...d, goals: { ...base.goals, ...(d.goals || {}) }, profile: { ...base.profile, ...(d.profile || {}) }, templates: Array.isArray(d.templates) ? d.templates : [] };
    }
  } catch (e) { /* data rusak / storage tidak tersedia */ }
  return defaultDb();
}
let db = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch (e) { toast('Gagal menyimpan di browser ini'); return false; }
}

/* ---------- toast & modal ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function openModal(html, onMount) {
  $('#modal-body').innerHTML = html;
  $('#modal').hidden = false;
  if (onMount) onMount($('#modal-body'));
}
function closeModal() {
  $('#modal').hidden = true;
  $('#modal-body').innerHTML = '';
}
function confirmBox(title, msg, okLabel = 'Hapus') {
  return new Promise((res) => {
    openModal(
      `<h3>${esc(title)}</h3><p class="muted">${esc(msg)}</p>
       <div class="row-btns"><button class="btn ghost" data-a="no">Batal</button><button class="btn danger" data-a="yes">${esc(okLabel)}</button></div>`,
      (b) => {
        $('[data-a=no]', b).onclick = () => { closeModal(); res(false); };
        $('[data-a=yes]', b).onclick = () => { closeModal(); res(true); };
      }
    );
  });
}
function promptBox(title, placeholder, value = '') {
  return new Promise((res) => {
    openModal(
      `<h3>${esc(title)}</h3><input class="input" id="pb-in" placeholder="${esc(placeholder)}" value="${esc(value)}">
       <div class="row-btns"><button class="btn ghost" data-a="no">Batal</button><button class="btn primary accent" data-a="yes">Simpan</button></div>`,
      (b) => {
        const i = $('#pb-in', b);
        setTimeout(() => i.focus(), 50);
        const ok = () => { const v = i.value.trim(); closeModal(); res(v || null); };
        $('[data-a=no]', b).onclick = () => { closeModal(); res(null); };
        $('[data-a=yes]', b).onclick = ok;
        i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
      }
    );
  });
}

/* ---------- tabs ---------- */
function showTab(t) {
  $$('.tab').forEach((s) => s.classList.toggle('active', s.id === 'tab-' + t));
  $$('.nav-btn').forEach((b) => {
    const on = b.dataset.tab === t;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (t === 'home') renderHome();
  if (t === 'history') renderHistory();
  if (t === 'gym') renderExercises();
  if (t === 'calc') renderCalc();
  if (t === 'run') updatePace();
  window.scrollTo(0, 0);
}

/* ---------- exercise names ---------- */
function allExerciseNames() {
  const map = new Map();
  const add = (n) => { const k = n.trim().toLowerCase(); if (k && !map.has(k)) map.set(k, n.trim()); };
  [...db.gym].sort(byDateDesc).forEach((g) => g.exercises.forEach((e) => add(e.name)));
  db.templates.forEach((t) => t.exercises.forEach((e) => add(e.name)));
  COMMON_EX.forEach(add);
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'id'));
}
function canonicalName(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  if (!n) return '';
  const found = allExerciseNames().find((x) => x.toLowerCase() === n.toLowerCase());
  return found || n.charAt(0).toUpperCase() + n.slice(1);
}
function refreshDatalist() {
  $('#ex-list').innerHTML = allExerciseNames().map((n) => `<option value="${esc(n)}"></option>`).join('');
}
function setsText(sets) {
  return sets.map((s) => (s.kg ? `${fmtNum(s.kg)}kg` : 'BB') + `×${s.reps || 0}`).join(', ');
}
function lastPerformance(name, excludeId) {
  const k = String(name || '').trim().toLowerCase();
  if (!k) return null;
  const sessions = db.gym.filter((g) => g.id !== excludeId).sort(byDateDesc);
  for (const g of sessions) {
    const ex = g.exercises.find((e) => e.name.toLowerCase() === k);
    if (ex) return { date: g.date, sets: ex.sets };
  }
  return null;
}
function lastHtml(last) {
  return last ? `Terakhir (${shortDate(last.date)}): ${esc(setsText(last.sets))}` : '';
}

/* =========================================================
   GYM FORM
   ========================================================= */
let gymEdit = null;
let gymEx = [];
let gymMuscles = new Set();
const blankEx = () => ({ name: '', sets: [{ reps: '', kg: '' }] });

function resetGymForm() {
  gymEdit = null;
  gymEx = [blankEx()];
  gymMuscles = new Set();
  $('#gym-date').value = todayIso();
  $('#gym-dur').value = '';
  $('#gym-notes').value = '';
  $('#gym-title').textContent = 'Catat latihan';
  $('#gym-cancel').hidden = true;
  renderMuscles();
  renderExercises();
  renderTemplateSelect();
}
function renderMuscles() {
  $('#gym-muscles').innerHTML = MUSCLES.map((m) =>
    `<button type="button" class="chip ${gymMuscles.has(m) ? 'on' : ''}" data-muscle="${m}" aria-pressed="${gymMuscles.has(m)}">${m}</button>`
  ).join('');
}
function renderExercises() {
  $('#gym-exercises').innerHTML = gymEx.map((ex, i) => `
    <div class="card" data-ex="${i}">
      <div class="ex-head">
        <input class="input ex-name" list="ex-list" placeholder="Nama latihan, mis. Bench press" value="${esc(ex.name)}" data-i="${i}" aria-label="Nama latihan ${i + 1}" autocomplete="off">
        <button type="button" class="icon-btn" data-del-ex="${i}" aria-label="Hapus latihan">${ICON.x}</button>
      </div>
      <div class="last" data-last="${i}">${lastHtml(lastPerformance(ex.name, gymEdit))}</div>
      <div class="sets-head"><span>Set</span><span>Repetisi</span><span>Beban (kg)</span><span></span></div>
      ${ex.sets.map((s, j) => `
        <div class="set-row">
          <span class="set-no">${j + 1}</span>
          <input class="input sm" type="number" inputmode="numeric" min="0" placeholder="10" value="${esc(s.reps)}" data-i="${i}" data-j="${j}" data-f="reps" aria-label="Repetisi set ${j + 1}">
          <input class="input sm" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0" value="${esc(s.kg)}" data-i="${i}" data-j="${j}" data-f="kg" aria-label="Beban set ${j + 1} (kg)">
          <button type="button" class="icon-btn" data-del-set="${i}:${j}" aria-label="Hapus set ${j + 1}">−</button>
        </div>`).join('')}
      <button type="button" class="btn link" data-add-set="${i}">+ Tambah set</button>
    </div>`).join('');
}

function initGymForm() {
  const box = $('#gym-exercises');

  box.addEventListener('input', (e) => {
    const el = e.target;
    const i = Number(el.dataset.i);
    if (Number.isNaN(i) || !gymEx[i]) return;
    if (el.classList.contains('ex-name')) {
      gymEx[i].name = el.value;
      const hint = $(`[data-last="${i}"]`, box);
      if (hint) hint.innerHTML = lastHtml(lastPerformance(el.value, gymEdit));
    } else if (el.dataset.f) {
      gymEx[i].sets[Number(el.dataset.j)][el.dataset.f] = el.value;
    }
  });

  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.addSet !== undefined) {
      const ex = gymEx[Number(b.dataset.addSet)];
      const prev = ex.sets[ex.sets.length - 1] || { reps: '', kg: '' };
      ex.sets.push({ reps: prev.reps, kg: prev.kg });
      renderExercises();
    } else if (b.dataset.delSet !== undefined) {
      const [i, j] = b.dataset.delSet.split(':').map(Number);
      gymEx[i].sets.splice(j, 1);
      if (!gymEx[i].sets.length) gymEx[i].sets.push({ reps: '', kg: '' });
      renderExercises();
    } else if (b.dataset.delEx !== undefined) {
      gymEx.splice(Number(b.dataset.delEx), 1);
      if (!gymEx.length) gymEx.push(blankEx());
      renderExercises();
    }
  });

  $('#add-ex').addEventListener('click', () => {
    gymEx.push(blankEx());
    renderExercises();
    const inputs = $$('.ex-name', box);
    inputs[inputs.length - 1]?.focus();
  });

  $('#gym-muscles').addEventListener('click', (e) => {
    const b = e.target.closest('[data-muscle]');
    if (!b) return;
    const m = b.dataset.muscle;
    gymMuscles.has(m) ? gymMuscles.delete(m) : gymMuscles.add(m);
    renderMuscles();
  });

  $('#gym-cancel').addEventListener('click', () => { resetGymForm(); showTab('history'); });
  $('#gym-form').addEventListener('submit', saveGym);

  $('#tpl-select').addEventListener('change', (e) => {
    const t = db.templates.find((x) => x.id === e.target.value);
    if (!t) return;
    gymEx = t.exercises.map((ex) => ({ name: ex.name, sets: ex.sets.map((s) => ({ reps: s.reps ? String(s.reps) : '', kg: s.kg ? String(s.kg) : '' })) }));
    if (!gymEx.length) gymEx = [blankEx()];
    gymMuscles = new Set(t.muscles || []);
    renderMuscles();
    renderExercises();
    toast(`Template "${t.name}" dipakai`);
    e.target.value = '';
  });
  $('#tpl-save').addEventListener('click', saveTemplate);
  $('#tpl-manage').addEventListener('click', manageTemplates);
}

function collectExercises() {
  return gymEx
    .map((ex) => ({
      name: canonicalName(ex.name),
      sets: ex.sets
        .filter((s) => String(s.reps).trim() !== '' || String(s.kg).trim() !== '')
        .map((s) => ({ reps: Math.max(0, Number(s.reps) || 0), kg: Math.max(0, Number(s.kg) || 0) }))
    }))
    .filter((ex) => ex.name && ex.sets.length);
}

function saveGym(e) {
  e.preventDefault();
  const exercises = collectExercises();
  if (!exercises.length && !gymMuscles.size) { toast('Isi minimal satu latihan atau pilih otot'); return; }
  const old = gymEdit ? db.gym.find((g) => g.id === gymEdit) : null;
  const entry = {
    id: gymEdit || uid(),
    date: $('#gym-date').value || todayIso(),
    duration: Math.max(0, Number($('#gym-dur').value) || 0),
    muscles: MUSCLES.filter((m) => gymMuscles.has(m)),
    exercises,
    notes: $('#gym-notes').value.trim(),
    created: old ? old.created : Date.now()
  };
  if (old) db.gym = db.gym.map((g) => (g.id === gymEdit ? entry : g));
  else db.gym.push(entry);
  if (!save()) return;
  toast(old ? 'Sesi gym diperbarui' : 'Sesi gym tersimpan');
  resetGymForm();
  refreshDatalist();
  showTab('home');
}

function editGym(id) {
  const g = db.gym.find((x) => x.id === id);
  if (!g) return;
  gymEdit = id;
  gymEx = g.exercises.map((ex) => ({ name: ex.name, sets: ex.sets.map((s) => ({ reps: String(s.reps), kg: String(s.kg) })) }));
  if (!gymEx.length) gymEx = [blankEx()];
  gymMuscles = new Set(g.muscles);
  $('#gym-date').value = g.date;
  $('#gym-dur').value = g.duration || '';
  $('#gym-notes').value = g.notes || '';
  $('#gym-title').textContent = 'Edit sesi gym';
  $('#gym-cancel').hidden = false;
  renderMuscles();
  showTab('gym');
}

/* ---------- templates ---------- */
function renderTemplateSelect() {
  const sel = $('#tpl-select');
  sel.innerHTML = `<option value="">${db.templates.length ? 'Pakai template…' : 'Belum ada template'}</option>` +
    db.templates.map((t) => `<option value="${esc(t.id)}">${esc(t.name)} (${t.exercises.length} latihan)</option>`).join('');
}
async function saveTemplate() {
  const exercises = collectExercises();
  if (!exercises.length) { toast('Isi dulu daftar latihannya'); return; }
  const name = await promptBox('Simpan sebagai template', 'Nama template, mis. Push day');
  if (!name) return;
  const existing = db.templates.find((t) => t.name.toLowerCase() === name.toLowerCase());
  const tpl = { id: existing ? existing.id : uid(), name, muscles: MUSCLES.filter((m) => gymMuscles.has(m)), exercises };
  db.templates = existing ? db.templates.map((t) => (t.id === existing.id ? tpl : t)) : [...db.templates, tpl];
  save();
  renderTemplateSelect();
  refreshDatalist();
  toast(existing ? `Template "${name}" diperbarui` : `Template "${name}" tersimpan`);
}
function manageTemplates() {
  const render = () => {
    const list = db.templates.length
      ? db.templates.map((t) => `
        <div class="tpl-item">
          <div><div style="font-weight:600">${esc(t.name)}</div><div class="sm muted">${esc(t.exercises.map((e) => e.name).join(', '))}</div></div>
          <button class="icon-btn" data-del-tpl="${esc(t.id)}" aria-label="Hapus template ${esc(t.name)}">${ICON.trash}</button>
        </div>`).join('')
      : '<p class="muted">Belum ada template. Isi daftar latihan, lalu tekan "Simpan template".</p>';
    openModal(`<h3>Template latihan</h3><div>${list}</div><button class="btn" data-a="close">Tutup</button>`, (b) => {
      $('[data-a=close]', b).onclick = closeModal;
      $$('[data-del-tpl]', b).forEach((btn) => {
        btn.onclick = () => {
          db.templates = db.templates.filter((t) => t.id !== btn.dataset.delTpl);
          save();
          renderTemplateSelect();
          render();
          toast('Template dihapus');
        };
      });
    });
  };
  render();
}

/* =========================================================
   RUN FORM
   ========================================================= */
let runEdit = null;
let runType = 'Santai';
let runFeel = 0;

const hmsSec = (h, m, s) => (Number($(h).value) || 0) * 3600 + (Number($(m).value) || 0) * 60 + (Number($(s).value) || 0);
const runSec = () => hmsSec('#run-h', '#run-m', '#run-s');           // moving time
const elapsedSec = () => hmsSec('#run-eh', '#run-em', '#run-es');    // elapsed time
const bodyWeight = () => Number(db.profile.weight) || 60;
// estimasi kalori lari: ±1,036 kkal per kg berat badan per km
const estKcal = (km, weight = bodyWeight()) => Math.round(km * weight * 1.036);
const runKcal = (r) => (r.kcal ? r.kcal : estKcal(r.km));
function setHms(prefix, sec) {
  $(`#run-${prefix}h`).value = Math.floor(sec / 3600) || '';
  $(`#run-${prefix}m`).value = Math.floor((sec % 3600) / 60) || '';
  $(`#run-${prefix}s`).value = sec % 60 || '';
}

function renderRunChips() {
  $('#run-types').innerHTML = RUN_TYPES.map((t) =>
    `<button type="button" class="chip ${runType === t ? 'on' : ''}" data-type="${t}" aria-pressed="${runType === t}">${t}</button>`
  ).join('');
  $('#run-feel').innerHTML = FEELS.map((f, i) =>
    `<button type="button" class="${runFeel === i + 1 ? 'on' : ''}" data-feel="${i + 1}" aria-pressed="${runFeel === i + 1}" aria-label="Rasa ${i + 1}: ${f}"><b>${i + 1}</b><small>${f}</small></button>`
  ).join('');
}
function updatePace() {
  const km = parseFloat($('#run-km').value);
  const sec = runSec();
  const el = elapsedSec();
  if (km > 0 && sec > 0) {
    $('#run-pace').textContent = fmtPace(sec / km);
    $('#run-speed').textContent = fmtNum(km / (sec / 3600));
  } else {
    $('#run-pace').textContent = '–';
    $('#run-speed').textContent = '–';
  }
  $('#run-rest').textContent = el > sec && sec > 0 ? fmtDur(el - sec) : '–';
  const manual = Number($('#run-kcal').value);
  $('#run-kcal-est').textContent = manual > 0 ? fmtNum(manual, 0) : km > 0 ? fmtNum(estKcal(km), 0) : '–';
  $('#run-weight').textContent = fmtNum(bodyWeight());
}
function resetRunForm() {
  runEdit = null;
  runType = 'Santai';
  runFeel = 0;
  $('#run-date').value = todayIso();
  ['run-km', 'run-h', 'run-m', 'run-s', 'run-eh', 'run-em', 'run-es', 'run-elev', 'run-kcal', 'run-loc', 'run-hr', 'run-notes'].forEach((id) => { $('#' + id).value = ''; });
  $('#run-title').textContent = 'Catat lari';
  $('#run-cancel').hidden = true;
  renderRunChips();
  updatePace();
}
function initRunForm() {
  ['run-km', 'run-h', 'run-m', 'run-s', 'run-eh', 'run-em', 'run-es', 'run-kcal'].forEach((id) => $('#' + id).addEventListener('input', updatePace));
  $('#run-types').addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (b) { runType = b.dataset.type; renderRunChips(); }
  });
  $('#run-feel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-feel]');
    if (b) { const v = Number(b.dataset.feel); runFeel = runFeel === v ? 0 : v; renderRunChips(); }
  });
  $('#run-cancel').addEventListener('click', () => { resetRunForm(); showTab('history'); });
  $('#run-form').addEventListener('submit', saveRun);
}
function saveRun(e) {
  e.preventDefault();
  const km = parseFloat($('#run-km').value);
  if (!(km > 0)) { toast('Isi jarak lari dulu'); $('#run-km').focus(); return; }
  const sec = runSec();
  if (!(sec > 0)) { toast('Isi moving time dulu'); $('#run-m').focus(); return; }
  const el = elapsedSec();
  if (el && el < sec) { toast('Elapsed time tidak boleh lebih kecil dari moving time'); $('#run-em').focus(); return; }
  const kcalIn = Math.round(Number($('#run-kcal').value) || 0);
  const old = runEdit ? db.runs.find((r) => r.id === runEdit) : null;
  const entry = {
    id: runEdit || uid(),
    date: $('#run-date').value || todayIso(),
    km: Math.round(km * 100) / 100,
    sec,
    elapsed: el || sec,
    elev: Math.max(0, Math.round(Number($('#run-elev').value) || 0)),
    kcal: kcalIn > 0 ? kcalIn : estKcal(km),
    kcalManual: kcalIn > 0,
    type: runType,
    feel: runFeel,
    location: $('#run-loc').value.trim(),
    hr: Math.max(0, Number($('#run-hr').value) || 0),
    notes: $('#run-notes').value.trim(),
    created: old ? old.created : Date.now()
  };
  if (old) db.runs = db.runs.map((r) => (r.id === runEdit ? entry : r));
  else db.runs.push(entry);
  if (!save()) return;
  toast(old ? 'Lari diperbarui' : 'Lari tersimpan');
  resetRunForm();
  showTab('home');
}
function editRun(id) {
  const r = db.runs.find((x) => x.id === id);
  if (!r) return;
  runEdit = id;
  runType = r.type || 'Santai';
  runFeel = r.feel || 0;
  $('#run-date').value = r.date;
  $('#run-km').value = r.km;
  setHms('', r.sec);
  if (r.elapsed && r.elapsed > r.sec) setHms('e', r.elapsed); else setHms('e', 0);
  $('#run-elev').value = r.elev || '';
  $('#run-kcal').value = r.kcalManual ? r.kcal : '';
  $('#run-loc').value = r.location || '';
  $('#run-hr').value = r.hr || '';
  $('#run-notes').value = r.notes || '';
  $('#run-title').textContent = 'Edit lari';
  $('#run-cancel').hidden = false;
  renderRunChips();
  updatePace();
  showTab('run');
}

/* =========================================================
   STATS
   ========================================================= */
function activeDates() {
  return new Set([...db.gym, ...db.runs].map((x) => x.date));
}
function streak() {
  const s = activeDates();
  let d = todayIso();
  if (!s.has(d)) d = addDays(d, -1);
  let n = 0;
  while (s.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
function weekData() {
  const ws = weekStartIso();
  const we = addDays(ws, 6);
  const inWeek = (x) => x.date >= ws && x.date <= we;
  const gym = db.gym.filter(inWeek);
  const runs = db.runs.filter(inWeek);
  const km = runs.reduce((a, r) => a + r.km, 0);
  const sec = runs.reduce((a, r) => a + r.sec, 0);
  const elev = runs.reduce((a, r) => a + (r.elev || 0), 0);
  const kcal = runs.reduce((a, r) => a + runKcal(r), 0);
  return { gym, runs, km, sec, elev, kcal };
}
function gymTitle(g) {
  return g.muscles.length ? g.muscles.join(' & ') : 'Sesi gym';
}
function gymMeta(g) {
  const parts = [];
  if (g.exercises.length) parts.push(`${g.exercises.length} latihan`);
  const sets = g.exercises.reduce((a, e) => a + e.sets.length, 0);
  if (sets) parts.push(`${sets} set`);
  if (g.duration) parts.push(`${g.duration} menit`);
  return parts.join(' · ') || 'Tanpa detail';
}
function runMeta(r) {
  const parts = [fmtDur(r.sec), `${fmtPace(r.sec / r.km)}/km`];
  if (r.elev) parts.push(`↑${fmtNum(r.elev, 0)} m`);
  parts.push(`${fmtNum(runKcal(r), 0)} kkal`);
  return parts.join(' · ');
}
function progressSeries(name) {
  const k = name.toLowerCase();
  return db.gym
    .filter((g) => g.exercises.some((e) => e.name.toLowerCase() === k))
    .sort(byDateAsc)
    .map((g) => {
      const ex = g.exercises.find((e) => e.name.toLowerCase() === k);
      return { date: g.date, kg: Math.max(0, ...ex.sets.map((s) => s.kg)), reps: Math.max(0, ...ex.sets.map((s) => s.reps)) };
    })
    .slice(-10);
}
function exercisesWithData() {
  const seen = new Map();
  [...db.gym].sort(byDateDesc).forEach((g) => g.exercises.forEach((e) => {
    const k = e.name.toLowerCase();
    if (!seen.has(k)) seen.set(k, e.name);
  }));
  return [...seen.values()];
}

/* =========================================================
   HOME
   ========================================================= */
let progressEx = null;

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}
function backupDue() {
  if (!db.gym.length && !db.runs.length) return false;
  if (!db.lastBackup) return true;
  return daysBetween(db.lastBackup, todayIso()) >= BACKUP_REMIND_DAYS;
}

function renderHome() {
  const el = $('#tab-home');
  const t = todayIso();
  const st = streak();
  const head = `
    <header class="page-head">
      <div><span class="muted sm">${fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' })}</span><h1>${greeting()}!</h1></div>
      <div class="head-actions">
        ${st ? `<span class="pill">${ICON.flame} ${st} hari</span>` : ''}
        <button class="icon-btn" data-act="theme" aria-label="Ganti tema">${ICON.palette}</button>
      </div>
    </header>`;
  const quick = `<div class="quick"><button class="btn primary accent" data-go="gym">+ Catat gym</button><button class="btn primary accent" data-go="run">+ Catat lari</button></div>`;

  if (!db.gym.length && !db.runs.length) {
    el.innerHTML = head + `
      <div class="card empty">
        <h2>Selamat datang di FitLog</h2>
        <p class="muted">Belum ada catatan. Mulai dengan mencatat latihan gym atau lari pertamamu hari ini. Statistik, grafik, dan rekor akan muncul di sini.</p>
        ${quick}
      </div>
      <div class="card">
        <h2>Tips</h2>
        <p class="sm muted">Tambahkan web ini ke layar utama HP (menu browser → "Tambahkan ke Layar Utama") supaya bisa dibuka seperti aplikasi, bahkan tanpa internet.</p>
      </div>`;
    return;
  }

  const w = weekData();
  const todayGym = db.gym.filter((g) => g.date === t).sort(byDateDesc);
  const todayRuns = db.runs.filter((r) => r.date === t).sort(byDateDesc);
  const todayItems = [
    ...todayGym.map((g) => `<div class="entry"><div class="ic" style="background:${C.gymBlock};color:${C.text}">${ICON.gym}</div><div class="txt"><span class="t">Gym · ${esc(gymTitle(g))}</span><span class="sm muted">${esc(gymMeta(g))}</span></div></div>`),
    ...todayRuns.map((r) => `<div class="entry"><div class="ic" style="background:${C.run}">${ICON.run}</div><div class="txt"><span class="t">Lari · ${fmtNum(r.km, 2)} km</span><span class="sm muted">${runMeta(r)}</span></div></div>`)
  ];

  const goalKm = db.goals.km || 0, goalGym = db.goals.gym || 0;
  const pct = (v, g) => (g ? Math.min(100, Math.round((v / g) * 100)) : 0);
  const goalsCard = `
    <section class="card">
      <div class="section-title"><h2>Target minggu ini</h2><button class="btn link" data-act="edit-goals">Ubah</button></div>
      <div class="goal">
        <div class="goal-top"><span class="muted">Lari</span><span><b>${fmtNum(w.km)}</b> / ${fmtNum(goalKm)} km</span></div>
        <div class="progress" role="progressbar" aria-valuenow="${pct(w.km, goalKm)}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres target lari"><span style="width:${pct(w.km, goalKm)}%;background:${C.run}"></span></div>
      </div>
      <div class="goal">
        <div class="goal-top"><span class="muted">Sesi gym</span><span><b>${w.gym.length}</b> / ${goalGym} sesi</span></div>
        <div class="progress" role="progressbar" aria-valuenow="${pct(w.gym.length, goalGym)}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres target gym"><span style="width:${pct(w.gym.length, goalGym)}%;background:${C.gym}"></span></div>
      </div>
      ${pct(w.km, goalKm) >= 100 && pct(w.gym.length, goalGym) >= 100 ? '<p class="sm accent-t">Mantap, semua target minggu ini tercapai!</p>' : ''}
    </section>`;

  const statsCard = `
    <section class="field">
      <h2>Minggu ini</h2>
      <div class="stats">
        <div class="stat"><span class="k">Sesi gym</span><span class="v accent-t">${w.gym.length}</span></div>
        <div class="stat"><span class="k">Total lari</span><span class="v accent-t">${fmtNum(w.km)} <span class="u">km</span></span></div>
        <div class="stat"><span class="k">Moving time</span><span class="v">${w.sec ? fmtDurShort(w.sec) : '–'}</span></div>
        <div class="stat"><span class="k">Pace rata-rata</span><span class="v">${w.km ? fmtPace(w.sec / w.km) : '–'} <span class="u">/km</span></span></div>
        <div class="stat"><span class="k">Elevation gain</span><span class="v">${fmtNum(w.elev, 0)} <span class="u">m</span></span></div>
        <div class="stat"><span class="k">Kalori lari</span><span class="v">${fmtNum(w.kcal, 0)} <span class="u">kkal</span></span></div>
      </div>
    </section>`;

  // grafik 7 hari
  const days = [];
  for (let i = 6; i >= 0; i--) days.push(addDays(t, -i));
  const kmByDay = days.map((d) => db.runs.filter((r) => r.date === d).reduce((a, r) => a + r.km, 0));
  const gymDays = new Set(db.gym.map((g) => g.date));
  const maxKm = Math.max(1, ...kmByDay);
  const chartCard = `
    <section class="card">
      <div class="section-title"><h2>Km 7 hari terakhir</h2><div class="legend"><span><i class="dot" style="background:${C.gym}"></i>hari gym</span></div></div>
      <div class="bars">
        ${days.map((d, i) => `
          <div class="bar-col">
            <span class="n">${kmByDay[i] ? fmtNum(kmByDay[i]) : '–'}</span>
            <div class="bar ${kmByDay[i] ? '' : 'zero'}" style="height:${kmByDay[i] ? Math.max(6, Math.round((kmByDay[i] / maxKm) * 100)) : 4}px"></div>
            <i class="dot" style="background:${gymDays.has(d) ? C.gym : 'transparent'}"></i>
            <span class="d ${d === t ? 'today' : ''}">${fmtDate(d, { weekday: 'short' }).replace('.', '')}</span>
          </div>`).join('')}
      </div>
    </section>`;

  // otot minggu ini
  const mCount = Object.fromEntries(MUSCLES.map((m) => [m, 0]));
  w.gym.forEach((g) => g.muscles.forEach((m) => { if (m in mCount) mCount[m]++; }));
  const musclesCard = `
    <section class="card">
      <h2>Otot dilatih minggu ini</h2>
      <div class="chips">
        ${MUSCLES.filter((m) => m !== 'Cardio' || mCount[m]).map((m) => `<span class="tag ${mCount[m] ? '' : 'off'}">${m} ×${mCount[m]}</span>`).join('')}
      </div>
      ${MUSCLES.filter((m) => m !== 'Cardio' && !mCount[m]).length ? `<p class="sm muted">Belum dilatih: ${MUSCLES.filter((m) => m !== 'Cardio' && !mCount[m]).join(', ')}</p>` : ''}
    </section>`;

  // progres per latihan
  const exNames = exercisesWithData();
  if (!progressEx || !exNames.some((n) => n.toLowerCase() === progressEx.toLowerCase())) progressEx = exNames[0] || null;
  const progressCard = exNames.length ? `
    <section class="card">
      <h2>Progres beban</h2>
      <select class="input" id="progress-select" aria-label="Pilih latihan">
        ${exNames.map((n) => `<option value="${esc(n)}" ${n === progressEx ? 'selected' : ''}>${esc(n)}</option>`).join('')}
      </select>
      <div id="progress-chart">${lineChart(progressSeries(progressEx))}</div>
    </section>` : '';

  // rekor
  const longest = [...db.runs].sort((a, b) => b.km - a.km)[0];
  const fastest = db.runs.filter((r) => r.km >= 1).sort((a, b) => a.sec / a.km - b.sec / b.km)[0];
  let heavy = null;
  db.gym.forEach((g) => g.exercises.forEach((e) => e.sets.forEach((s) => {
    if (s.kg && (!heavy || s.kg > heavy.kg)) heavy = { kg: s.kg, name: e.name, date: g.date };
  })));
  const recs = [
    longest && ['Lari terjauh', `${fmtNum(longest.km, 2)} km`],
    fastest && ['Pace tercepat', `${fmtPace(fastest.sec / fastest.km)} /km`],
    heavy && ['Beban terberat', `${esc(heavy.name)} · ${fmtNum(heavy.kg)} kg`],
    db.runs.some((r) => r.elev) && ['Elevasi tertinggi', `${fmtNum(Math.max(...db.runs.map((r) => r.elev || 0)), 0)} m`],
    ['Total sesi gym', `${db.gym.length}`],
    ['Total jarak lari', `${fmtNum(db.runs.reduce((a, r) => a + r.km, 0))} km`]
  ].filter(Boolean);
  const recordsCard = `
    <section class="card">
      <h2>Rekor & total</h2>
      ${recs.map(([k, v]) => `<div class="rec"><span class="muted">${k}</span><span>${v}</span></div>`).join('')}
    </section>`;

  const banner = backupDue() ? `
    <div class="banner">
      <p>${db.lastBackup ? `Backup terakhir ${daysBetween(db.lastBackup, t)} hari lalu.` : 'Kamu belum pernah backup data.'} Data hanya tersimpan di browser ini.</p>
      <button class="btn sm" data-act="export">Backup</button>
    </div>` : '';

  el.innerHTML = head + quick + banner + `
    <div class="home-grid">
      <div class="col">
        <section class="card">
          <span class="card-label">Hari ini</span>
          ${todayItems.length ? todayItems.join('<div class="divider"></div>') : '<p class="muted">Belum ada aktivitas hari ini. Yuk gerak!</p>'}
        </section>
        ${goalsCard}
        ${statsCard}
        ${chartCard}
      </div>
      <div class="col">
        ${musclesCard}
        ${progressCard}
        ${recordsCard}
      </div>
    </div>`;

  const ps = $('#progress-select');
  if (ps) ps.addEventListener('change', () => {
    progressEx = ps.value;
    $('#progress-chart').innerHTML = lineChart(progressSeries(progressEx));
  });
}

function lineChart(series) {
  if (!series.length) return '';
  if (series.length < 2) {
    return `<p class="sm muted">Beban maks sejauh ini: <b style="color:var(--text)">${fmtNum(series[0].kg)} kg</b>. Catat latihan ini minimal 2 kali untuk melihat grafiknya.</p>`;
  }
  const W = 320, H = 160, PX = 22, PT = 24, PB = 26;
  const vals = series.map((s) => s.kg);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 5; max += 5; }
  const x = (i) => PX + (i * (W - 2 * PX)) / (series.length - 1);
  const y = (v) => H - PB - ((v - min) / (max - min)) * (H - PT - PB);
  const pts = series.map((s, i) => `${x(i).toFixed(1)},${y(s.kg).toFixed(1)}`).join(' ');
  const first = series[0].kg, last = series[series.length - 1].kg;
  const diff = last - first;
  const diffTxt = diff > 0 ? `<span class="accent-t">naik ${fmtNum(diff)} kg</span>` : diff < 0 ? `<span class="muted">turun ${fmtNum(-diff)} kg</span>` : 'stabil';
  return `
    <svg viewBox="0 0 ${W} ${H}" class="line-chart" role="img" aria-label="Grafik beban maksimal per sesi">
      <line x1="${PX}" y1="${H - PB}" x2="${W - PX}" y2="${H - PB}" stroke="#2A2C2F"/>
      <polyline points="${pts}" fill="none" stroke="${C.accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${series.map((s, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(s.kg).toFixed(1)}" r="4" fill="${C.bg}" stroke="${C.accent}" stroke-width="2"/>
        <text x="${x(i).toFixed(1)}" y="${(y(s.kg) - 9).toFixed(1)}" text-anchor="middle" class="ct">${fmtNum(s.kg)}</text>`).join('')}
      <text x="${PX}" y="${H - 6}" class="ct m">${shortDate(series[0].date)}</text>
      <text x="${W - PX}" y="${H - 6}" text-anchor="end" class="ct m">${shortDate(series[series.length - 1].date)}</text>
    </svg>
    <p class="sm muted">Beban maks ${series.length} sesi terakhir: ${fmtNum(first)} → ${fmtNum(last)} kg (${diffTxt})</p>`;
}

function editGoals() {
  openModal(`
    <h3>Target mingguan</h3>
    <div class="grid2">
      <label class="label">Lari (km)<input class="input" id="g-km" type="number" inputmode="decimal" min="0" step="0.5" value="${esc(db.goals.km)}"></label>
      <label class="label">Sesi gym<input class="input" id="g-gym" type="number" inputmode="numeric" min="0" value="${esc(db.goals.gym)}"></label>
    </div>
    <div class="row-btns"><button class="btn ghost" data-a="no">Batal</button><button class="btn primary accent" data-a="yes">Simpan</button></div>`,
  (b) => {
    $('[data-a=no]', b).onclick = closeModal;
    $('[data-a=yes]', b).onclick = () => {
      db.goals = { km: Math.max(0, Number($('#g-km', b).value) || 0), gym: Math.max(0, Math.round(Number($('#g-gym', b).value) || 0)) };
      save();
      closeModal();
      renderHome();
      toast('Target diperbarui');
    };
  });
}

/* =========================================================
   HISTORY
   ========================================================= */
let histFilter = 'Semua';
let calMonth = todayIso().slice(0, 7);
let selDay = null;

function renderHistory() {
  const el = $('#tab-history');
  const t = todayIso();

  // kalender
  const [cy, cm] = calMonth.split('-').map(Number);
  const first = new Date(cy, cm - 1, 1);
  const daysInMonth = new Date(cy, cm, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const gymSet = new Set(db.gym.map((g) => g.date));
  const runSet = new Set(db.runs.map((r) => r.date));
  const monthLabel = first.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<span class="cal-day blank" aria-hidden="true"></span>';
  let mGym = 0, mKm = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${calMonth}-${pad(d)}`;
    const g = gymSet.has(ds), r = runSet.has(ds);
    cells += `<button class="cal-day ${ds === t ? 'today' : ''} ${ds === selDay ? 'sel' : ''}" data-day="${ds}" aria-label="${fmtDate(ds, { weekday: 'long', day: 'numeric', month: 'long' })}${g ? ', gym' : ''}${r ? ', lari' : ''}" aria-pressed="${ds === selDay}">
      <span>${d}</span><span class="cal-dots">${g ? `<i style="background:${C.gym}"></i>` : ''}${r ? `<i style="background:${C.run}"></i>` : ''}</span></button>`;
  }
  db.gym.forEach((g) => { if (g.date.startsWith(calMonth)) mGym++; });
  db.runs.forEach((r) => { if (r.date.startsWith(calMonth)) mKm += r.km; });

  // daftar
  let items = [
    ...db.gym.map((g) => ({ ...g, kind: 'gym' })),
    ...db.runs.map((r) => ({ ...r, kind: 'run' }))
  ];
  if (histFilter === 'Gym') items = items.filter((i) => i.kind === 'gym');
  if (histFilter === 'Lari') items = items.filter((i) => i.kind === 'run');
  if (selDay) items = items.filter((i) => i.date === selDay);
  items.sort(byDateDesc);

  const groups = [];
  items.forEach((it) => {
    const g = groups[groups.length - 1];
    if (g && g.date === it.date) g.items.push(it); else groups.push({ date: it.date, items: [it] });
  });
  const dateLabel = (d) => {
    const base = fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: d.slice(0, 4) === t.slice(0, 4) ? undefined : 'numeric' });
    if (d === t) return 'Hari ini · ' + base;
    if (d === addDays(t, -1)) return 'Kemarin · ' + base;
    return base;
  };
  const card = (it) => {
    if (it.kind === 'gym') {
      const ex = it.exercises.map((e) => `${e.name} (${setsText(e.sets)})`).join(' · ');
      return `<div class="card hist-item">
        <div class="stripe" style="background:${C.gym}"></div>
        <div class="hist-body">
          <span class="kind gym-t">GYM</span>
          <span class="t">${esc(gymTitle(it))}</span>
          <span class="sm muted">${esc(gymMeta(it))}</span>
          ${ex ? `<span class="x">${esc(ex)}</span>` : ''}
          ${it.notes ? `<span class="x muted">“${esc(it.notes)}”</span>` : ''}
        </div>
        <div class="actions">
          <button class="icon-btn" data-edit-gym="${esc(it.id)}" aria-label="Edit sesi gym">${ICON.edit}</button>
          <button class="icon-btn" data-del-gym="${esc(it.id)}" aria-label="Hapus sesi gym">${ICON.trash}</button>
        </div>
      </div>`;
    }
    const extra = [it.elapsed > it.sec ? `Elapsed ${fmtDur(it.elapsed)}` : '', it.location, it.feel ? `Rasa: ${FEELS[it.feel - 1]}` : '', it.hr ? `${it.hr} bpm` : ''].filter(Boolean).join(' · ');
    return `<div class="card hist-item">
      <div class="stripe" style="background:${C.run}"></div>
      <div class="hist-body">
        <span class="kind accent-t">LARI</span>
        <span class="t">${fmtNum(it.km, 2)} km · ${esc(it.type || 'Lari')}</span>
        <span class="sm muted">${runMeta(it)}</span>
        ${extra ? `<span class="x">${esc(extra)}</span>` : ''}
        ${it.notes ? `<span class="x muted">“${esc(it.notes)}”</span>` : ''}
      </div>
      <div class="actions">
        <button class="icon-btn" data-edit-run="${esc(it.id)}" aria-label="Edit lari">${ICON.edit}</button>
        <button class="icon-btn" data-del-run="${esc(it.id)}" aria-label="Hapus lari">${ICON.trash}</button>
      </div>
    </div>`;
  };

  const listHtml = groups.length
    ? groups.map((g) => `<section class="stack"><h2 class="group-date">${dateLabel(g.date)}</h2>${g.items.map(card).join('')}</section>`).join('')
    : `<div class="card"><p class="muted">${selDay ? 'Tidak ada catatan di tanggal ini.' : 'Belum ada catatan.'}</p>${selDay ? '' : '<div class="quick"><button class="btn primary accent" data-go="gym">+ Catat gym</button><button class="btn primary accent" data-go="run">+ Catat lari</button></div>'}</div>`;

  el.innerHTML = `
    <header class="page-head"><div><h1>Riwayat</h1></div></header>
    <div class="hist-grid">
      <div class="col">
        <div class="seg" role="group" aria-label="Filter">
          ${['Semua', 'Gym', 'Lari'].map((f) => `<button class="${histFilter === f ? 'on' : ''}" data-filter="${f}" aria-pressed="${histFilter === f}">${f}</button>`).join('')}
        </div>
        <section class="card">
          <div class="cal-head">
            <button class="icon-btn" data-cal="-1" aria-label="Bulan sebelumnya">${ICON.left}</button>
            <h2 style="text-transform:capitalize">${monthLabel}</h2>
            <button class="icon-btn" data-cal="1" aria-label="Bulan berikutnya">${ICON.right}</button>
          </div>
          <div class="cal-grid">
            ${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => `<span class="cal-wd">${d}</span>`).join('')}
            ${cells}
          </div>
          <div class="legend"><span><i class="dot" style="background:${C.gym}"></i>${mGym} sesi gym</span><span><i class="dot" style="background:${C.run}"></i>${fmtNum(mKm)} km lari</span></div>
          ${selDay ? `<button class="btn sm" data-act="clear-day">Tampilkan semua tanggal</button>` : '<p class="sm muted">Ketuk tanggal untuk melihat catatan hari itu.</p>'}
        </section>
      </div>
      <div class="col">${listHtml}
        <section class="card">
          <h2>Backup data</h2>
          <p class="sm muted">Data tersimpan di browser ini saja. Ekspor file backup secara rutin, lalu impor kalau pindah HP atau browser.${db.lastBackup ? ` Backup terakhir: ${shortDate(db.lastBackup)}.` : ''}</p>
          <div class="grid2">
            <button class="btn" data-act="export">Ekspor</button>
            <button class="btn" data-act="import">Impor</button>
          </div>
          <button class="btn danger-ghost sm" data-act="wipe">Hapus semua data</button>
        </section>
      </div>
    </div>`;
}

async function deleteEntry(kind, id) {
  const ok = await confirmBox(kind === 'gym' ? 'Hapus sesi gym?' : 'Hapus catatan lari?', 'Catatan ini akan dihapus permanen.');
  if (!ok) return;
  if (kind === 'gym') db.gym = db.gym.filter((g) => g.id !== id);
  else db.runs = db.runs.filter((r) => r.id !== id);
  save();
  renderHistory();
  toast('Catatan dihapus');
}

/* ---------- backup ---------- */
function exportData() {
  const data = { app: 'fitlog', version: 2, exported: new Date().toISOString(), gym: db.gym, runs: db.runs, templates: db.templates, goals: db.goals, profile: db.profile };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fitlog-backup-${todayIso()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  db.lastBackup = todayIso();
  save();
  toast('File backup diunduh');
  if ($('#tab-home').classList.contains('active')) renderHome();
  if ($('#tab-history').classList.contains('active')) renderHistory();
}
function validEntries(arr, kind) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((x) => x && typeof x.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date)).map((x) => {
    if (kind === 'gym') {
      return {
        id: String(x.id || uid()), date: x.date, duration: Number(x.duration) || 0,
        muscles: Array.isArray(x.muscles) ? x.muscles.filter((m) => MUSCLES.includes(m)) : [],
        exercises: Array.isArray(x.exercises) ? x.exercises.filter((e) => e && e.name).map((e) => ({
          name: String(e.name), sets: Array.isArray(e.sets) ? e.sets.map((s) => ({ reps: Number(s.reps) || 0, kg: Number(s.kg) || 0 })) : []
        })) : [],
        notes: String(x.notes || ''), created: Number(x.created) || Date.now()
      };
    }
    return {
      id: String(x.id || uid()), date: x.date, km: Number(x.km) || 0, sec: Number(x.sec) || 0,
      elapsed: Number(x.elapsed) || Number(x.sec) || 0, elev: Number(x.elev) || 0, kcal: Number(x.kcal) || 0, kcalManual: !!x.kcalManual,
      type: RUN_TYPES.includes(x.type) ? x.type : 'Santai', feel: Number(x.feel) || 0,
      location: String(x.location || ''), hr: Number(x.hr) || 0, notes: String(x.notes || ''), created: Number(x.created) || Date.now()
    };
  }).filter((x) => kind === 'gym' || (x.km > 0 && x.sec > 0));
}
function importData(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    let data;
    try { data = JSON.parse(reader.result); } catch (e) { toast('File tidak valid'); return; }
    if (!data || (!Array.isArray(data.gym) && !Array.isArray(data.runs))) { toast('Ini bukan file backup FitLog'); return; }
    const gym = validEntries(data.gym, 'gym');
    const runs = validEntries(data.runs, 'run');
    const ok = await confirmBox('Impor backup?', `Berisi ${gym.length} sesi gym dan ${runs.length} catatan lari. Data yang ada sekarang akan diganti.`, 'Impor');
    if (!ok) return;
    db = {
      ...defaultDb(),
      gym, runs,
      templates: Array.isArray(data.templates) ? data.templates.filter((t) => t && t.name && Array.isArray(t.exercises)) : [],
      goals: { ...defaultDb().goals, ...(data.goals || {}) },
      profile: { ...defaultDb().profile, ...(data.profile || {}) },
      lastBackup: todayIso()
    };
    save();
    refreshDatalist();
    renderTemplateSelect();
    fillCalcInputs();
    calcBuilt = false;
    renderHistory();
    toast('Data berhasil diimpor');
  };
  reader.readAsText(file);
}
async function wipeAll() {
  const ok = await confirmBox('Hapus semua data?', 'Semua catatan gym, lari, template, dan target akan dihapus permanen dari browser ini. Sebaiknya ekspor backup dulu.', 'Hapus semua');
  if (!ok) return;
  db = defaultDb();
  save();
  refreshDatalist();
  resetGymForm();
  resetRunForm();
  fillCalcInputs();
  calcBuilt = false;
  renderHistory();
  toast('Semua data dihapus');
}


/* =========================================================
   KEBUTUHAN KALORI (Mifflin-St Jeor)
   ========================================================= */
const ACT_LABEL = { 1.2: 'jarang olahraga', 1.375: 'aktivitas ringan', 1.55: 'aktivitas sedang', 1.725: 'aktivitas berat', 1.9: 'aktivitas sangat berat' };
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function countUp(el, to, dec = 0) {
  if (!el) return;
  const from = Number(el.dataset.v || 0);
  el.dataset.v = to;
  if (reduceMotion || from === to) { el.textContent = fmtNum(to, dec); return; }
  const t0 = performance.now(), dur = 650;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmtNum(from + (to - from) * e, dec);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function calcNumbers(p) {
  const w = Number(p.weight), h = Number(p.height), a = Number(p.age), act = Number(p.act) || 1.55;
  if (!(w >= 20 && h >= 100 && a >= 10)) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (p.sex === 'f' ? -161 : 5);
  const tdee = bmr * act;
  const bmi = w / Math.pow(h / 100, 2);
  const macro = (kcal, proteinPerKg) => {
    const pG = Math.round(w * proteinPerKg);
    const fG = Math.round((kcal * 0.25) / 9);
    const cG = Math.max(0, Math.round((kcal - pG * 4 - fG * 9) / 4));
    return { p: pG, c: cG, f: fG };
  };
  const diet = Math.round(Math.max(tdee - 500, bmr));
  const keep = Math.round(tdee);
  const bulk = Math.round(tdee + 300);
  return {
    bmr: Math.round(bmr), tdee: keep, bmi,
    ideal: [18.5 * Math.pow(h / 100, 2), 24.9 * Math.pow(h / 100, 2)],
    plans: [
      { id: 'diet', name: 'Diet (cutting)', kcal: diet, note: 'Defisit ±500 kkal · turun ±0,5 kg/minggu', m: macro(diet, 2.0) },
      { id: 'keep', name: 'Maintenance', kcal: keep, note: 'Menjaga berat badan saat ini', m: macro(keep, 1.6) },
      { id: 'bulk', name: 'Bulking (lean bulk)', kcal: bulk, note: 'Surplus ±300 kkal · naik ±0,25–0,5 kg/minggu', m: macro(bulk, 1.8) }
    ]
  };
}
function bmiInfo(b) {
  if (b < 18.5) return { label: 'Kurus', color: C.warn };
  if (b < 25) return { label: 'Normal', color: C.accent };
  if (b < 30) return { label: 'Berlebih', color: C.warn };
  return { label: 'Obesitas', color: C.red };
}

let calcBuilt = false;
function fillCalcInputs() {
  const p = db.profile;
  $('#p-weight').value = p.weight ?? '';
  $('#p-height').value = p.height ?? '';
  $('#p-age').value = p.age ?? '';
  $('#p-act').value = String(p.act || 1.55);
  $$('#p-sex button').forEach((b) => {
    const on = b.dataset.sex === (p.sex || 'm');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
}
function renderCalc() {
  const box = $('#calc-result');
  const n = calcNumbers(db.profile);
  if (!n) {
    calcBuilt = false;
    box.innerHTML = `<div class="card"><p class="muted">Isi berat, tinggi, dan usia untuk melihat kebutuhan kalori harian, BMI, dan 3 rencana: diet, maintenance, dan bulking.</p></div>`;
    return;
  }
  if (!calcBuilt) {
    const C_RING = 2 * Math.PI * 42;
    box.innerHTML = `
      <section class="card tdee-hero">
        <span class="card-label">Kalori harian (TDEE)</span>
        <div class="big-num"><span id="c-tdee">0</span> <small>kkal/hari</small></div>
        <p class="sm muted">BMR <b id="c-bmr" style="color:var(--text)">0</b> kkal × faktor <span id="c-act"></span></p>
        <p class="sm accent-soft" id="c-today"></p>
      </section>
      <section class="card bmi-card">
        <div class="ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="track" cx="50" cy="50" r="42" fill="none" stroke-width="9"/>
            <circle class="val" id="c-ring" cx="50" cy="50" r="42" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C_RING.toFixed(1)}" stroke-dashoffset="${C_RING.toFixed(1)}"/>
          </svg>
          <div class="center"><b id="c-bmi">0</b><span>BMI</span></div>
        </div>
        <div class="stack" style="gap:4px;min-width:0">
          <span class="card-label">Indeks massa tubuh</span>
          <span style="font-weight:700;font-size:18px" id="c-bmi-label"></span>
          <span class="sm muted" id="c-ideal"></span>
        </div>
      </section>
      <h2 style="margin-top:4px">Pilih target kamu</h2>
      ${n.plans.map((pl) => `
        <section class="plan ${pl.id === 'keep' ? 'main' : ''}">
          <div class="plan-top"><span class="name">${pl.name}</span><span class="num"><span id="c-${pl.id}">0</span> <small>kkal</small></span></div>
          <span class="xs muted">${pl.note}</span>
          <div class="macro-bar" aria-hidden="true">
            <span id="c-${pl.id}-pb" style="background:${C.accent};flex-grow:1"></span>
            <span id="c-${pl.id}-cb" style="background:${C.gym};flex-grow:1"></span>
            <span id="c-${pl.id}-fb" style="background:${C.gymBlock};flex-grow:1"></span>
          </div>
          <div class="macro-legend">
            <div><b><span id="c-${pl.id}-p">0</span> g</b>Protein</div>
            <div><b><span id="c-${pl.id}-c">0</span> g</b>Karbo</div>
            <div><b><span id="c-${pl.id}-f">0</span> g</b>Lemak</div>
          </div>
        </section>`).join('')}`;
    calcBuilt = true;
  }
  // update angka dengan animasi hitung
  countUp($('#c-tdee'), n.tdee);
  countUp($('#c-bmr'), n.bmr);
  $('#c-act').textContent = `${String(db.profile.act || 1.55).replace('.', ',')} (${ACT_LABEL[db.profile.act] || 'aktivitas sedang'})`;
  const todayKcal = db.runs.filter((r) => r.date === todayIso()).reduce((a, r) => a + runKcal(r), 0);
  $('#c-today').textContent = todayKcal ? `Hari ini kamu membakar ±${fmtNum(todayKcal, 0)} kkal dari lari. Kebutuhan hari ini sekitar ${fmtNum(n.tdee + todayKcal, 0)} kkal.` : '';
  countUp($('#c-bmi'), n.bmi, 1);
  const info = bmiInfo(n.bmi);
  const ring = $('#c-ring');
  const circ = 2 * Math.PI * 42;
  const pct = Math.min(1, Math.max(0, (n.bmi - 15) / 20));
  requestAnimationFrame(() => {
    ring.style.strokeDashoffset = (circ * (1 - pct)).toFixed(1);
    ring.style.stroke = info.color;
  });
  $('#c-bmi-label').textContent = info.label;
  $('#c-bmi-label').style.color = info.color;
  $('#c-ideal').textContent = `Berat ideal untuk tinggimu: ${fmtNum(n.ideal[0], 0)}–${fmtNum(n.ideal[1], 0)} kg`;
  n.plans.forEach((pl) => {
    countUp($(`#c-${pl.id}`), pl.kcal);
    ['p', 'c', 'f'].forEach((k) => {
      countUp($(`#c-${pl.id}-${k}`), pl.m[k]);
      const kcalPart = pl.m[k] * (k === 'f' ? 9 : 4);
      $(`#c-${pl.id}-${k}b`).style.flexGrow = Math.max(1, kcalPart);
    });
  });
}
function initCalc() {
  fillCalcInputs();
  const saveProfile = () => {
    const num = (id) => { const v = parseFloat($(id).value); return isFinite(v) && v > 0 ? v : null; };
    db.profile = { ...db.profile, weight: num('#p-weight'), height: num('#p-height'), age: num('#p-age'), act: Number($('#p-act').value) };
    save();
    renderCalc();
    updatePace();
  };
  ['#p-weight', '#p-height', '#p-age'].forEach((id) => $(id).addEventListener('input', saveProfile));
  $('#p-act').addEventListener('change', saveProfile);
  $('#p-sex').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sex]');
    if (!b) return;
    db.profile.sex = b.dataset.sex;
    fillCalcInputs();
    saveProfile();
  });
}


/* =========================================================
   TEMA (daftar tema dibaca otomatis dari themes.css)
   ========================================================= */
const THEME_KEY = 'fitlog-theme';
function discoverThemes() {
  const out = [];
  const seen = new Set();
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch (e) { continue; }   // stylesheet luar (Google Fonts) dilewati
    for (const r of rules) {
      if (!r.selectorText) continue;
      const m = r.selectorText.match(/\[data-theme=["']?([\w-]+)["']?\]/);
      if (!m || seen.has(m[1])) continue;
      seen.add(m[1]);
      const g = (k) => r.style.getPropertyValue(k).trim();
      out.push({
        id: m[1],
        name: (g('--theme-name') || m[1]).replace(/^["']|["']$/g, ''),
        swatch: [g('--bg'), g('--card'), g('--steel'), g('--accent')]
      });
    }
  }
  return out;
}
const currentTheme = () => document.documentElement.getAttribute('data-theme') || 'ocean';
function applyTheme(id) {
  document.documentElement.setAttribute('data-theme', id);
  try { localStorage.setItem(THEME_KEY, id); } catch (e) { /* abaikan */ }
  C = readColors();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', C.bg);
  calcBuilt = false;
  const active = $('.tab.active');
  if (active) {
    if (active.id === 'tab-home') renderHome();
    if (active.id === 'tab-history') renderHistory();
    if (active.id === 'tab-calc') renderCalc();
  }
}
function openThemePicker() {
  const themes = discoverThemes();
  const draw = () => {
    const cur = currentTheme();
    openModal(`
      <h3>Pilih tema</h3>
      <div class="theme-grid">
        ${themes.map((t) => `
          <button class="theme-opt ${t.id === cur ? 'on' : ''}" data-theme-id="${esc(t.id)}" aria-pressed="${t.id === cur}">
            <span class="theme-sw">${t.swatch.map((c) => `<span style="background:${esc(c)}"></span>`).join('')}</span>
            <span class="theme-name">${esc(t.name)}${t.id === cur ? ' · aktif' : ''}</span>
          </button>`).join('')}
      </div>
      <p class="xs muted">Tema tersimpan di perangkat ini. Tambah tema baru lewat file themes.css.</p>
      <button class="btn" data-a="close">Selesai</button>`,
    (b) => {
      $('[data-a=close]', b).onclick = closeModal;
      $$('[data-theme-id]', b).forEach((btn) => {
        btn.onclick = () => { applyTheme(btn.dataset.themeId); draw(); };
      });
    });
  };
  draw();
}

/* =========================================================
   GLOBAL EVENTS & INIT
   ========================================================= */
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.tab) return showTab(d.tab);
  if (d.go) return showTab(d.go);
  if (d.filter) { histFilter = d.filter; return renderHistory(); }
  if (d.cal) {
    const [y, m] = calMonth.split('-').map(Number);
    const nd = new Date(y, m - 1 + Number(d.cal), 1);
    calMonth = `${nd.getFullYear()}-${pad(nd.getMonth() + 1)}`;
    return renderHistory();
  }
  if (d.day) { selDay = selDay === d.day ? null : d.day; return renderHistory(); }
  if (d.editGym) return editGym(d.editGym);
  if (d.editRun) return editRun(d.editRun);
  if (d.delGym) return deleteEntry('gym', d.delGym);
  if (d.delRun) return deleteEntry('run', d.delRun);
  switch (d.act) {
    case 'edit-goals': return editGoals();
    case 'theme': return openThemePicker();
    case 'export': return exportData();
    case 'import': return $('#import-file').click();
    case 'wipe': return wipeAll();
    case 'clear-day': selDay = null; return renderHistory();
  }
});

$('#import-file').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (f) importData(f);
  e.target.value = '';
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#modal').hidden) {
    const no = $('#modal-body [data-a=no], #modal-body [data-a=close]');
    if (no) no.click(); else closeModal();
  }
});

function init() {
  initGymForm();
  initRunForm();
  initCalc();
  refreshDatalist();
  resetGymForm();
  resetRunForm();
  renderHome();
}
init();

/* ---------- PWA: bisa dipasang & dibuka offline ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* abaikan */ });
  });
}
