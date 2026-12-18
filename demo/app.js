"use strict";
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("gbs." + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("gbs." + k, JSON.stringify(v)); } catch { /* настройки не сохранятся */ } },
};

// ---------- Элементы и форматы ----------
function h(tag, props = {}, ...kids) {
  const svg = ["svg", "rect", "line", "text"].includes(tag);
  const el = svg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style") el.style.cssText = v;
    else el.setAttribute(k === "cls" ? "class" : k, v === true ? "" : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return el;
}
const nf = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const num = v => nf.format(Math.round(v) || 0);
const money = v => num(v) + " ₸";
const qty = v => nf1.format(v || 0);
const pct = v => nf1.format(v * 100) + "%";
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5) + 1;
const ru = s => s.slice(8, 10) + "." + s.slice(5, 7) + "." + s.slice(0, 4);
const ruTime = t => ru(t) + " " + t.slice(11, 16);
const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const weekday = s => (parse(s.slice(0, 10)).getDay() + 6) % 7;
const key = s => s.trim().toLocaleLowerCase("ru");
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const empty = (text = "За этот период данных нет") => h("p", { cls: "empty" }, text);

// ---------- Подсказка ----------
function tip(el, text) {
  el.setAttribute("tabindex", "0");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", text.replace(/\n/g, ", "));
  const show = (x, y) => {
    const t = $("tip");
    t.textContent = text;
    t.hidden = false;
    t.style.left = Math.max(4, Math.min(x + 12, innerWidth - t.offsetWidth - 8)) + "px";
    t.style.top = Math.max(4, y - t.offsetHeight - 10) + "px";
  };
  el.addEventListener("pointermove", e => show(e.clientX, e.clientY));
  el.addEventListener("focus", () => { const r = el.getBoundingClientRect(); show(r.left + r.width / 2, r.top); });
  for (const e of ["pointerleave", "blur"]) el.addEventListener(e, () => { $("tip").hidden = true; });
  return el;
}

// ---------- Графики ----------
function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 6, 8, 10].find(m => m * p >= v) * p;
}
const short = v => Math.abs(v) >= 1e6 ? nf1.format(v / 1e6) + " млн" : Math.abs(v) >= 1e3 ? nf1.format(v / 1e3) + " тыс." : num(v);
function columns(rows) {
  if (!rows.some(r => r.value)) return empty();
  const box = h("div", { style: "min-height:230px" });
  const draw = () => {
    const W = box.clientWidth || 600, H = 230, L = 62, B = 24, T = 8;
    const max = niceMax(Math.max(...rows.map(r => r.value))), low = Math.min(...rows.map(r => r.value));
    const min = low < 0 ? -niceMax(-low) : 0;
    const y = v => T + (max - v) / (max - min) * (H - T - B), step = (W - L) / rows.length;
    const w = Math.max(1, Math.min(36, step - 2)), every = Math.ceil(rows.length * 48 / (W - L));
    const svg = h("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "group", "aria-label": "Столбчатая диаграмма" });
    for (const v of [min, 0, max / 4, max / 2, max * 3 / 4, max].filter((v, i) => i || v))
      svg.append(h("line", { x1: L, x2: W, y1: y(v), y2: y(v), cls: v ? "grid-line" : "axis" }),
        h("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, short(v)));
    rows.forEach((r, i) => {
      const x = L + i * step + (step - w) / 2, height = Math.abs(y(r.value) - y(0));
      svg.append(tip(h("rect", { x: L + i * step, y: T, width: step, height: H - T - B, cls: "hit" }), r.tip),
        h("rect", { x, y: y(Math.max(0, r.value)), width: w, height, rx: Math.min(4, w / 2, height / 2), cls: "col", "pointer-events": "none" }));
      if (i % every === 0) svg.append(h("text", { x: x + w / 2, y: H - 6, "text-anchor": "middle" }, r.label));
    });
    box.replaceChildren(svg);
  };
  let last = 0;
  new ResizeObserver(() => { if (box.clientWidth && box.clientWidth !== last) { last = box.clientWidth; draw(); } }).observe(box);
  return box;
}
function bars(rows) {
  rows = rows.filter(r => r.value > 0);
  if (!rows.length) return empty();
  const max = Math.max(...rows.map(r => r.value));
  return h("div", {}, rows.map(r => tip(h("div", { cls: "hbar" }, h("span", {}, r.label),
    h("i", { style: `width:${r.value / max * 100}%` }), h("span", { cls: "num" }, money(r.value))),
  r.tip || `${r.label}\n${money(r.value)}`)));
}

// ---------- Таблица ----------
// Колонка: t заголовок, f значение, fmt вид, num число, cell свой элемент, total итог
function table(name, rows, cols, { sort = null, search = null } = {}) {
  let by = sort, shown = 100, query = "";
  const wrap = h("div", { cls: "scroll" });
  const more = h("button", { onclick: () => { shown += 200; draw(); } }, "Показать ещё");
  const pick = () => {
    const q = key(query), list = q ? rows.filter(r => key(search(r)).includes(q)) : [...rows];
    if (by) {
      const f = cols[by.i].f;
      list.sort((a, b) => {
        const x = f(a), y = f(b);
        if (x == null || y == null) return (x == null) - (y == null); // пустые всегда внизу
        return by.d * (typeof x === "string" ? x.localeCompare(y, "ru") : x - y);
      });
    }
    return list;
  };
  const view = (c, v) => v == null ? "—" : c.fmt ? c.fmt(v) : v;
  const sortBy = (c, i) => { by = { i, d: by?.i === i ? -by.d : c.num ? -1 : 1 }; draw(); };
  const arrow = i => by?.i !== i ? "" : by.d > 0 ? " ↑" : " ↓";
  const draw = () => {
    const list = pick();
    more.hidden = list.length <= shown;
    if (!list.length) return wrap.replaceChildren(empty(query ? "Ничего не найдено" : undefined));
    wrap.replaceChildren(h("table", {},
      h("thead", {}, h("tr", {}, cols.map((c, i) => h("th", { cls: c.num && "num", "aria-sort": by?.i === i && (by.d > 0 ? "ascending" : "descending") },
        h("button", { onclick: () => sortBy(c, i) }, c.t + arrow(i)))))),
      h("tbody", {}, list.slice(0, shown).map(r => h("tr", {}, cols.map(c =>
        h("td", { cls: c.num && "num" }, c.cell ? c.cell(r) : view(c, c.f(r))))))),
      cols.some(c => c.total) && h("tfoot", {}, h("tr", {}, cols.map((c, i) =>
        h("td", { cls: c.num && "num" }, c.total ? view(c, sum(list, r => c.f(r) || 0)) : i ? "" : "Итого"))))));
  };
  const csv = () => {
    const cell = v => {
      let s = v == null ? "" : typeof v === "number" ? String(Math.round(v * 1000) / 1000).replace(".", ",") : String(v);
      if (typeof v === "string" && /^[=+\-@\t]/.test(s)) s = "'" + s; // чтобы Excel не выполнил текст как формулу
      return `"${s.replace(/"/g, '""')}"`;
    };
    const body = [cols.map(c => cell(c.t)), ...pick().map(r => cols.map(c => cell(c.f(r))))].map(r => r.join(";")).join("\r\n");
    save(new Blob(["﻿" + body], { type: "text/csv" }), `${name} ${S.start} - ${S.end}.csv`);
  };
  draw();
  return h("div", {}, h("div", { cls: "head" },
    search && h("input", { type: "search", placeholder: "Поиск", "aria-label": "Поиск по таблице", oninput: e => { query = e.target.value; draw(); } }),
    h("button", { onclick: csv }, "Скачать таблицу")), wrap, more);
}
function save(blob, name) {
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const card = (title, body, ...extra) => h("section", { cls: "card" }, h("div", { cls: "head" }, h("h2", {}, title), extra), body);
const tile = (name, value, note) => h("div", { cls: "card tile" }, h("div", { cls: "muted" }, name), h("div", { cls: "v" }, value), note);
const rowsOf = rows => h("table", {}, h("tbody", {}, rows.map(r => h("tr", {}, r.map((c, i) => h("td", { cls: i === r.length - 1 && "num" }, c))))));
const note = text => h("p", { cls: "muted" }, text);

// ---------- Состояние и данные ----------
const PRESETS = {
  today: ["Сегодня", t => [t, t]],
  yesterday: ["Вчера", t => [addDays(t, -1), addDays(t, -1)]],
  d7: ["Последние 7 дней", t => [addDays(t, -6), t]],
  d30: ["Последние 30 дней", t => [addDays(t, -29), t]],
  d90: ["Последние 90 дней", t => [addDays(t, -89), t]],
  month: ["Этот месяц", t => [t.slice(0, 8) + "01", t]],
  prev: ["Прошлый месяц", t => { const e = addDays(t.slice(0, 8) + "01", -1); return [e.slice(0, 8) + "01", e]; }],
  year: ["Последние 365 дней", t => [addDays(t, -364), t]],
  custom: ["Свой период", null],
};
const S = {
  preset: store.get("preset", "d30"), start: "", end: "", noDeposit: store.get("noDeposit", false), step: "auto",
  chosen: store.get("overview", ["days", "goods", "pay", "time", "debts", "stock"]),
  sales: null, goods: null, buys: null, setup: false, req: 0,
};
if (!PRESETS[S.preset]?.[1]) S.preset = "d30";

async function call(path, options) {
  let r;
  try { r = await fetch(path, options); } catch { throw new Error("Сайт не отвечает. Проверьте, что окно запуска сайта открыто."); }
  if (!r.ok) {
    const e = new Error((await r.json().catch(() => ({}))).error || "Ошибка " + r.status);
    e.status = r.status;
    throw e;
  }
  return r;
}
const post = (path, body) => call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const isDeposit = x => key(x.name).includes("залог");
function slice(from, to, until) {
  const out = [];
  for (const d of S.sales.docs) {
    const day = d.t.slice(0, 10);
    if (day < from || day > to || (until && d.t > until)) continue;
    const lines = S.noDeposit ? d.lines.filter(l => !isDeposit(l)) : d.lines;
    if (lines.length) out.push({ ...d, lines, total: sum(lines, l => l.sum) - d.checkDisc });
  }
  return out;
}
function totals(docs) {
  const s = docs.filter(d => !d.ret), sales = sum(s, d => d.total), net = sum(docs, d => d.total);
  return { n: s.length, sales, net, ret: net - sales, avg: s.length ? sales / s.length : 0,
    items: s.length ? sum(s, d => sum(d.lines, l => l.qty)) / s.length : 0 };
}
function groupLines(docs, field) {
  const m = new Map();
  for (const d of docs) for (const l of d.lines) {
    const k = key(l[field]), g = m.get(k) || { name: l[field], group: l.group, qty: 0, sum: 0, checks: new Set() };
    g.qty += l.qty;
    g.sum += l.sum;
    if (!d.ret) g.checks.add(d.id);
    m.set(k, g);
  }
  const all = sum([...m.values()], g => g.sum);
  let run = 0;
  return [...m.values()].sort((a, b) => b.sum - a.sum).map(g => {
    const abc = run < all * .8 ? "A" : run < all * .95 ? "B" : "C";
    run += g.sum;
    return { ...g, checks: g.checks.size, share: all ? g.sum / all : 0, abc };
  });
}
function periodRows(docs) {
  const n = daysBetween(S.start, S.end), step = S.step !== "auto" ? S.step : n <= 45 ? "day" : n <= 190 ? "week" : "month";
  const bucket = day => step === "day" ? day : step === "week" ? addDays(day, -weekday(day)) : day.slice(0, 7) + "-01";
  const m = new Map();
  for (let d = S.start; d <= S.end; d = addDays(d, 1)) if (!m.has(bucket(d))) m.set(bucket(d), []);
  for (const d of docs) m.get(bucket(d.t.slice(0, 10))).push(d);
  const name = k => step === "day" ? `${ru(k)}, ${WD[weekday(k)]}` : step === "week" ? "Неделя с " + ru(k)
    : parse(k).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
  return [...m].map(([k, ds]) => ({ k, name: name(k), label: step === "month" ? k.slice(5, 7) + "." + k.slice(2, 4) : ru(k).slice(0, 5), ...totals(ds) }));
}
function payments(docs) {
  const m = new Map();
  for (const d of docs) for (const p of d.pays) {
    if (!p.sum) continue;
    const g = m.get(key(p.method)) || { name: p.method, sum: 0, n: 0 };
    g.sum += p.sum;
    g.n++;
    m.set(key(p.method), g);
  }
  const rows = [...m.values()].sort((a, b) => b.sum - a.sum), all = sum(rows, r => r.sum);
  return rows.map(r => ({ ...r, share: all ? r.sum / all : 0 }));
}
const debts = docs => docs.filter(d => !d.ret && d.due >= 1);
function stockRows(docs) {
  const days = daysBetween(S.start, S.end), sold = new Map(groupLines(docs, "name").map(g => [key(g.name), g.qty])), m = new Map();
  for (const g of S.goods.goods) {
    const r = m.get(key(g.name));
    if (r) { r.qty += g.qty; r.value += g.qty * g.price; } else m.set(key(g.name), { ...g, value: g.qty * g.price });
  }
  const state = (g, s, left) => g.qty <= 0 ? (s > 0 ? "Закончился" : "Нет в наличии") : left == null ? "Не продавался"
    : left < 7 ? "Меньше недели" : left < 14 ? "Меньше 2 недель" : "Хватает";
  return [...m.values()].filter(g => !(S.noDeposit && isDeposit(g))).map(g => {
    const s = sold.get(key(g.name)) || 0, left = s > 0 ? Math.max(0, g.qty) / (s / days) : null;
    return { ...g, sold: s, left, state: state(g, s, left) };
  });
}
const buyDocs = () => S.buys.docs.filter(b => b.t.slice(0, 10) >= S.start && b.t.slice(0, 10) <= S.end)
  .map(b => ({ ...b, cost: sum(b.lines, l => l.qty * l.buy), noPrice: b.lines.filter(l => !l.buy).length })).reverse();
function margin(docs) {
  const cost = new Map(); // документы идут по дате, поэтому остаётся последняя цена
  for (const d of S.buys.docs) for (const l of d.lines) if (l.buy > 0) cost.set(key(l.name), l.buy);
  const all = groupLines(docs, "name").filter(g => !isDeposit(g));
  const rows = all.filter(g => cost.has(key(g.name))).map(g => {
    const c = cost.get(key(g.name)), profit = g.sum - c * g.qty;
    return { ...g, cost: c, profit, rate: g.sum ? profit / g.sum : null };
  }).sort((a, b) => b.profit - a.profit);
  const revenue = sum(rows, r => r.sum), total = sum(all, r => r.sum);
  return { rows, revenue, profit: sum(rows, r => r.profit), cover: total ? revenue / total : 0 };
}

// ---------- Части отчётов ----------
const chartRows = rows => rows.map(r => ({ label: r.label, value: r.net, tip: `${r.name}\n${money(r.net)}\nЧеков: ${r.n}` }));
const topBars = (rows, n) => bars(rows.slice(0, n).map(g => ({ label: g.name, value: g.sum, tip: `${g.name}\n${money(g.sum)}, ${pct(g.share)}\n${qty(g.qty)} шт.` })));
const goodsCols = goods => [
  { t: goods ? "Товар" : "Категория", f: r => r.name }, goods && { t: "Категория", f: r => r.group },
  { t: "Количество", f: r => r.qty, fmt: qty, num: 1 }, { t: "Чеков", f: r => r.checks, fmt: num, num: 1 },
  { t: "Выручка", f: r => r.sum, fmt: money, num: 1, total: 1 }, { t: "Доля", f: r => r.share, fmt: pct, num: 1 },
  goods && { t: "Группа ABC", f: r => r.abc }].filter(Boolean);
const payText = d => [...new Set(d.pays.filter(p => p.sum).map(p => p.method))].join(", ") || "Нет оплаты";
const firstGood = d => d.lines[0].name + (d.lines.length > 1 ? ` и ещё ${d.lines.length - 1}` : "");
const lineList = lines => h("ul", {}, lines.map(l => h("li", {}, `${l.name}: ${qty(Math.abs(l.qty))} × ${money(l.price)}` + (l.disc ? `, скидка ${qty(l.disc)}` : ""))));
const COL = {
  date: { t: "Дата", f: d => d.t, fmt: ruTime },
  kind: { t: "Тип", f: d => d.ret ? "Возврат" : "Продажа" },
  goods: { t: "Товары", f: d => d.lines.map(l => `${l.name} × ${qty(Math.abs(l.qty))}`).join("; "),
    cell: d => h("details", {}, h("summary", {}, firstGood(d)), lineList(d.lines)) },
  pay: { t: "Оплата", f: payText },
  total: { t: "Сумма", f: d => d.total, fmt: money, num: 1, total: 1 },
  due: { t: "Не оплачено", f: d => d.due, fmt: money, num: 1, total: 1 },
};
const checkTable = (name, docs, cols) => table(name, docs, cols.map(c => COL[c]), { sort: { i: 0, d: -1 },
  search: d => `${COL.goods.f(d)} ${payText(d)} ${ruTime(d.t)} ${COL.kind.f(d)}` });
const checkList = (docs, value = d => d.total) => docs.length ? rowsOf(docs.slice(-8).reverse().map(d => [ruTime(d.t), firstGood(d), money(value(d))])) : empty();
const marginNote = m => note(`Оценка по последней закупочной цене из прихода за год. Закупка известна для товаров, которые дают ${pct(m.cover)} выручки. Аренда, зарплаты и налоги не вычтены.`);

function heat(docs) {
  const cells = WD.map(() => Array.from({ length: 24 }, () => ({ n: 0, s: 0 })));
  for (const d of docs) if (!d.ret) { const c = cells[weekday(d.t)][+d.t.slice(11, 13)]; c.n++; c.s += d.total; }
  const used = [...Array(24).keys()].filter(x => cells.some(r => r[x].n));
  if (!used.length) return empty();
  const hours = [...Array(24).keys()].slice(used[0], used.at(-1) + 1), max = Math.max(...cells.flat().map(c => c.s));
  return h("div", {}, h("div", { cls: "scroll" },
    h("div", { cls: "heat", style: `grid-template-columns:32px repeat(${hours.length},minmax(18px,1fr))` },
      h("span"), hours.map(x => h("span", {}, String(x))),
      WD.map((w, i) => [h("span", {}, w), hours.map(x => {
        const c = cells[i][x], level = c.s > 0 ? Math.max(1, Math.ceil(c.s / max * 6)) : 0;
        return tip(h("div", { style: `background:var(--h${level})` }), `${w}, ${x}:00–${x + 1}:00\n${money(c.s)}\nЧеков: ${c.n}`);
      })]))), note("Чем сильнее ячейка отличается от фона, тем больше продажи в этот час."));
}

// ---------- Отчёты ----------
// need: какие данные догрузить, mini: карточка на обзоре, full: отдельная страница
const REPORTS = {
  days: { t: "Выручка по дням", mini: d => columns(chartRows(periodRows(d))), full: d => {
    const rows = periodRows(d), steps = [["auto", "Авто"], ["day", "По дням"], ["week", "По неделям"], ["month", "По месяцам"]];
    return [
      card("Выручка за вычетом возвратов", columns(chartRows(rows)), h("select", { "aria-label": "Группировка", onchange: e => { S.step = e.target.value; render(); } },
        steps.map(([v, t]) => h("option", { value: v, selected: S.step === v }, t)))),
      card("Таблица", table("Выручка", rows, [
        { t: "Период", f: r => r.k, cell: r => r.name }, { t: "Чеков", f: r => r.n, fmt: num, num: 1, total: 1 },
        { t: "Продажи", f: r => r.sales, fmt: money, num: 1, total: 1 }, { t: "Возвраты", f: r => r.ret, fmt: money, num: 1, total: 1 },
        { t: "Выручка", f: r => r.net, fmt: money, num: 1, total: 1 }, { t: "Средний чек", f: r => r.avg, fmt: money, num: 1 }], { sort: { i: 0, d: -1 } }))];
  } },
  goods: { t: "Товары", mini: d => topBars(groupLines(d, "name"), 8), full: d => {
    const r = groupLines(d, "name");
    return [card("15 товаров с наибольшей выручкой", topBars(r, 15)),
      card("Все проданные товары", h("div", { cls: "stack" }, note("ABC: товары A дают первые 80% выручки, B следующие 15%, C последние 5%."),
        table("Товары", r, goodsCols(true), { search: g => g.name + " " + g.group })))];
  } },
  groups: { t: "Категории", mini: d => topBars(groupLines(d, "group"), 8), full: d => {
    const r = groupLines(d, "group");
    return [card("15 категорий с наибольшей выручкой", topBars(r, 15)), card("Все категории", table("Категории", r, goodsCols(false), { search: g => g.name }))];
  } },
  pay: { t: "Способы оплаты", mini: d => bars(payments(d).map(r => ({ label: r.name, value: r.sum, tip: `${r.name}\n${money(r.sum)}, ${pct(r.share)}\nПлатежей: ${r.n}` }))),
    full: d => [card("Получено за вычетом возвратов", REPORTS.pay.mini(d)), card("Таблица", h("div", { cls: "stack" },
      S.noDeposit && note("Если в чеке есть и залог, и товары, оплата показана целиком: API не делит её по товарам."),
      table("Оплата", payments(d), [{ t: "Способ", f: r => r.name }, { t: "Платежей", f: r => r.n, fmt: num, num: 1, total: 1 },
        { t: "Сумма", f: r => r.sum, fmt: money, num: 1, total: 1 }, { t: "Доля", f: r => r.share, fmt: pct, num: 1 }])))] },
  time: { t: "Часы и дни недели", mini: heat, full: d => {
    const s = d.filter(x => !x.ret), one = (name, f) => ({ name, ...totals(s.filter(f)) });
    const cols = t => [{ t, f: r => r.name }, { t: "Чеков", f: r => r.n, fmt: num, num: 1, total: 1 },
      { t: "Продажи", f: r => r.sales, fmt: money, num: 1, total: 1 }, { t: "Средний чек", f: r => r.avg, fmt: money, num: 1 }];
    const hours = [...Array(24).keys()].map(x => one(String(x).padStart(2, "0") + ":00", y => +y.t.slice(11, 13) === x)).filter(r => r.n);
    return [card("Когда покупают", heat(d)), h("div", { cls: "grid" },
      card("По дням недели", table("Дни недели", WD.map((w, i) => one(w, x => weekday(x.t) === i)), cols("День"))),
      card("По часам", table("Часы", hours, cols("Час"))))];
  } },
  checks: { t: "Чеки", mini: d => checkList(d.filter(x => !x.ret)), full: d => [card("Все чеки и возвраты", checkTable("Чеки", d, ["date", "kind", "goods", "pay", "total"]))] },
  debts: { t: "Не оплачены полностью", mini: d => {
    const r = debts(d);
    return r.length ? h("div", {}, note(`Чеков: ${r.length}, не оплачено ${money(sum(r, x => x.due))}`), checkList(r, x => x.due)) : empty("Все чеки оплачены");
  }, full: d => [card("Чеки, где оплачено меньше суммы", h("div", { cls: "stack" },
    note("Обычно это продажа в долг. Клиента API не передаёт, его можно найти в кассовой программе по дате и времени чека."),
    checkTable("Не оплачены", debts(d), ["date", "goods", "pay", "total", "due"])))] },
  returns: { t: "Возвраты", mini: d => { const r = d.filter(x => x.ret); return r.length ? checkList(r) : empty("Возвратов не было"); },
    full: d => [card("Возвраты", checkTable("Возвраты", d.filter(x => x.ret), ["date", "goods", "pay", "total"]))] },
  stock: { t: "Остатки", need: "goods", mini: d => {
    const r = stockRows(d).filter(x => x.sold > 0 && x.left < 14).sort((a, b) => a.left - b.left || b.sold - a.sold);
    return r.length ? h("div", {}, note(`Хватит меньше чем на 2 недели, товаров: ${r.length}`),
      rowsOf(r.slice(0, 8).map(x => [x.name, qty(x.qty) + " шт.", x.qty <= 0 ? "закончился" : "дней: " + num(x.left)]))) : empty("Товаров, которые скоро закончатся, нет");
  }, full: d => [card("Остатки на сейчас", h("div", { cls: "stack" }, note("«Хватит на дней» считается по средним продажам за выбранный период."),
    table("Остатки", stockRows(d), [
      { t: "Товар", f: r => r.name }, { t: "Категория", f: r => r.group }, { t: "Остаток", f: r => r.qty, fmt: qty, num: 1 },
      { t: "Продано за период", f: r => r.sold, fmt: qty, num: 1 }, { t: "Хватит на дней", f: r => r.left, fmt: num, num: 1 }, { t: "Состояние", f: r => r.state },
      { t: "Цена", f: r => r.price, fmt: money, num: 1 }, { t: "Остаток по цене продажи", f: r => Math.max(0, r.value), fmt: money, num: 1, total: 1 }],
    { sort: { i: 4, d: 1 }, search: r => `${r.name} ${r.group} ${r.state} ${r.barcode}` })))] },
  buys: { t: "Приход товара", need: "buys", mini: () => {
    const r = buyDocs();
    return r.length ? rowsOf(r.slice(0, 8).map(b => [ruTime(b.t), "Позиций: " + b.lines.length, money(b.cost)])) : empty("Прихода не было");
  }, full: () => [card("Приход за период", table("Приход", buyDocs(), [
    { t: "Дата", f: b => b.t, fmt: ruTime },
    { t: "Товары", f: b => b.lines.map(l => `${l.name} × ${qty(l.qty)}`).join("; "), cell: b => h("details", {}, h("summary", {}, "Позиций: " + b.lines.length),
      h("ul", {}, b.lines.map(l => h("li", {}, `${l.name}: ${qty(l.qty)} шт., закупка ${l.buy ? money(l.buy) : "не указана"}`)))) },
    { t: "Сумма закупки", f: b => b.cost, fmt: money, num: 1, total: 1 }, { t: "Позиций без закупочной цены", f: b => b.noPrice, fmt: num, num: 1 }], { sort: { i: 0, d: -1 } }))] },
  margin: { t: "Прибыль (оценка)", need: "buys", mini: d => {
    const m = margin(d);
    return m.rows.length ? h("div", {}, marginNote(m), bars(m.rows.slice(0, 6).map(r => ({ label: r.name, value: r.profit })))) : empty("В приходе нет закупочных цен на проданные товары");
  }, full: d => {
    const m = margin(d);
    return [h("div", { cls: "tiles" }, tile("Прибыль до расходов", money(m.profit)), tile("Доля прибыли в выручке", m.revenue ? pct(m.profit / m.revenue) : "—"), tile("Охвачено выручки", pct(m.cover))),
      card("По товарам", h("div", { cls: "stack" }, marginNote(m), table("Прибыль", m.rows, [
        { t: "Товар", f: r => r.name }, { t: "Количество", f: r => r.qty, fmt: qty, num: 1 }, { t: "Закупка за шт.", f: r => r.cost, fmt: money, num: 1 },
        { t: "Выручка", f: r => r.sum, fmt: money, num: 1, total: 1 }, { t: "Прибыль", f: r => r.profit, fmt: money, num: 1, total: 1 },
        { t: "Доля прибыли", f: r => r.rate, fmt: pct, num: 1 }], { search: r => r.name })))];
  } },
};

// ---------- Страницы ----------
function previous() {
  const n = daysBetween(S.start, S.end), from = addDays(S.start, -n), now = new Date(), live = S.end === iso(now);
  if (from < addDays(iso(now), -365)) return null;
  // Если сегодняшний день ещё идёт, сравниваем с тем же временем прошлого периода
  return { from, to: addDays(S.start, -1), live, until: live ? addDays(S.end, -n) + "T" + now.toTimeString().slice(0, 8) : null };
}
function kpis(docs) {
  const a = totals(docs), p = previous(), b = p && totals(slice(p.from, p.to, p.until)), un = debts(docs);
  const delta = f => {
    if (!b) return null;
    if (!b[f]) return h("div", { cls: "muted" }, "Сравнить не с чем");
    const c = a[f] / b[f] - 1;
    return h("div", { cls: c >= 0 ? "up" : "down" }, `${c >= 0 ? "▲" : "▼"} ${pct(Math.abs(c))}`);
  };
  return [h("div", { cls: "tiles" },
    tile("Выручка", money(a.net), delta("net")), tile("Чеков", num(a.n), delta("n")), tile("Средний чек", money(a.avg), delta("avg")),
    tile("Товаров в чеке", qty(a.items), delta("items")), tile("Возвраты", money(Math.abs(a.ret))),
    tile("Не оплачено", money(sum(un, d => d.due)), h("div", { cls: "muted" }, "Чеков: " + un.length))),
  p && note(`▲▼ Сравнение с периодом ${ru(p.from)}${p.from < p.to ? " – " + ru(p.to) : ""}${p.live ? ", последний день до этого же времени" : ""}.`)];
}
function overview(docs) {
  const pick = (id, on) => {
    S.chosen = Object.keys(REPORTS).filter(x => x === id ? on : S.chosen.includes(x));
    store.set("overview", S.chosen);
    if ([...needs()].some(n => !S[n])) load(); else render();
  };
  return [kpis(docs),
    h("div", {}, h("button", { "aria-expanded": String(S.setup), onclick: () => { S.setup = !S.setup; render(); } }, S.setup ? "Готово" : "Выбрать отчёты")),
    S.setup && card("Какие отчёты показывать на обзоре", h("div", { cls: "choices" }, Object.entries(REPORTS).map(([id, r]) =>
      h("label", { cls: "check" }, h("input", { type: "checkbox", checked: S.chosen.includes(id), onchange: e => pick(id, e.target.checked) }), r.t)))),
    S.chosen.length ? h("div", { cls: "grid" }, S.chosen.filter(id => REPORTS[id]).map(id =>
      card(REPORTS[id].t, REPORTS[id].mini(docs), h("a", { href: "#" + id, "aria-label": "Подробнее: " + REPORTS[id].t }, "Подробнее"))))
      : empty("Отчёты не выбраны. Нажмите «Выбрать отчёты».")];
}
const page = () => Object.hasOwn(REPORTS, location.hash.slice(1)) ? location.hash.slice(1) : "overview";
const needs = () => new Set((page() === "overview" ? S.chosen : [page()]).map(i => REPORTS[i]?.need).filter(Boolean));

function render() {
  const p = page(), title = p === "overview" ? "Обзор" : REPORTS[p].t;
  $("title").textContent = title;
  document.title = title + " · Кабинет продаж";
  $("nav").replaceChildren(h("b", {}, "Магазин «Пример»"), ...[["overview", "Обзор"], ...Object.entries(REPORTS).map(([i, r]) => [i, r.t])]
    .map(([i, t]) => h("a", { href: "#" + i, "aria-current": i === p && "page" }, t)));
  if (!S.sales || [...needs()].some(n => !S[n])) return;
  const docs = slice(S.start, S.end);
  $("tip").hidden = true;
  $("page").replaceChildren(h("div", { cls: "stack" }, p === "overview" ? overview(docs) : REPORTS[p].full(docs)));
  $("updated").textContent = "Обновлено в " + S.sales.loadedAt.slice(11, 16);
}
function fail(e) {
  if (e.status === 401) return showLogin();
  $("error").textContent = e.message;
  $("error").hidden = false;
}
async function load(fresh = false) {
  const id = ++S.req, f = fresh ? "&fresh=1" : "";
  $("page").classList.add("loading");
  $("refresh").disabled = true;
  if (!S.sales) $("page").replaceChildren(empty("Загружаю данные …"));
  try {
    const jobs = { sales: `/api/sales?start=${previous()?.from || S.start}&end=${S.end}${f}` };
    for (const n of needs()) if (!S[n] || fresh) jobs[n] = `/api/${n}?${f}`;
    const got = await Promise.all(Object.entries(jobs).map(async ([k, url]) => [k, await (await call(url)).json()]));
    if (id !== S.req) return;
    Object.assign(S, Object.fromEntries(got));
    $("error").hidden = true;
    render();
  } catch (e) {
    if (id === S.req) fail(e);
  } finally {
    if (id === S.req) ready();
  }
}
function ready() { $("page").classList.remove("loading"); $("refresh").disabled = false; }
function setPreset(p) {
  const t = iso(new Date());
  S.preset = p;
  if (PRESETS[p][1]) { [S.start, S.end] = PRESETS[p][1](t); store.set("preset", p); }
  $("preset").value = p;
  for (const i of ["start", "end"]) { $(i).value = S[i]; $(i).min = addDays(t, -365); $(i).max = t; }
}
function showLogin() {
  S.req++;
  S.sales = S.goods = S.buys = null;
  ready();
  $("page").replaceChildren();
  $("app").hidden = true;
  $("login").hidden = false;
  $("loginForm").password.focus();
}
function showApp() {
  $("login").hidden = true;
  $("app").hidden = false;
  render();
  load();
}

$("preset").append(...Object.entries(PRESETS).map(([v, [t]]) => h("option", { value: v }, t)));
$("preset").onchange = e => { setPreset(e.target.value); if (PRESETS[S.preset][1]) load(); };
for (const i of ["start", "end"]) $(i).onchange = () => {
  const a = $("start").value, b = $("end").value, t = iso(new Date());
  if (!a || !b) return;
  if (a > b || b > t || a < addDays(t, -365)) return fail(new Error("Проверьте даты: начало не позже конца, не раньше чем год назад и не позже сегодня."));
  S.start = a;
  S.end = b;
  setPreset("custom");
  load();
};
$("noDeposit").checked = S.noDeposit;
$("noDeposit").onchange = e => { S.noDeposit = e.target.checked; store.set("noDeposit", S.noDeposit); render(); };
$("refresh").onclick = () => load(true);
$("export").onclick = async e => {
  const b = e.currentTarget;
  b.disabled = true;
  try {
    save(await (await call(`/api/export?start=${S.start}&end=${S.end}`)).blob(), `Продажи GBS ${ru(S.start)}-${ru(S.end)}.xlsx`);
    $("error").hidden = true;
  } catch (x) { fail(x); } finally { b.disabled = false; }
};
$("logout").onclick = async () => { try { await post("/api/logout", {}); showLogin(); } catch (e) { fail(e); } };
$("loginForm").onsubmit = async e => {
  e.preventDefault();
  const f = e.target, b = f.querySelector("button");
  b.disabled = true;
  $("loginError").hidden = true;
  try {
    await post("/api/login", { login: f.login.value, password: f.password.value });
    showApp();
  } catch (x) {
    $("loginError").textContent = x.message;
    $("loginError").hidden = false;
  } finally { f.password.value = ""; b.disabled = false; }
};
addEventListener("hashchange", () => {
  render();
  if ([...needs()].some(n => !S[n])) load();
  scrollTo(0, 0);
});
setInterval(() => {
  // Не перерисовываем страницу, пока человек ищет в таблице или раскрыл чек
  const busy = document.activeElement?.matches("input") || document.querySelector("#page details[open]");
  if ($("app").hidden || document.hidden || busy) return;
  if (PRESETS[S.preset][1]) setPreset(S.preset);
  if (S.end === iso(new Date())) load(true);
}, 5 * 60e3);
setPreset(S.preset);
showApp();
