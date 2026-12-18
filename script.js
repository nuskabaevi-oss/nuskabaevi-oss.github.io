// ===== КОНТАКТЫ: впишите свои =====
// whatsapp: номер только цифрами, например "77001234567". Пустые поля на сайте не показываются.
const CONTACTS = { whatsapp: "77711860686", telegram: "CoLaEasy", instagram: "cola_ez.overpck", email: "" };

// ===== РОЛИКИ: файлы video/<id>.mp4, video/<id>-loop.mp4, poster/<id>.jpg =====
const REELS = [
  ["apokalipsis", "Апокалипсис в кальянной", "Пиксельный мультфильм для OVERPACK: живые сцены, озвучка, субтитры по словам"],
  ["multik", "Мастер или новичок", "Плоская анимация с персонажами для OVERPACK"],
  ["psiholog", "У психолога", "Пиксельная комедия для OVERPACK"],
  ["sebero", "Новинки Sebero", "Рекламный ролик к новогоднему запуску вкусов"],
  ["shlang", "Что живёт в шланге", "Объясняющая анимация с неоном"],
  ["posledniy", "Последний раз", "Короткая история в пиксель-арте"],
  ["kofe", "Кофе и кальян", "Анимация с героями-органами и шутками"],
  ["box", "Обзор блогер-бокса", "Монтаж съёмки: титры, счётчик предметов, субтитры"],
  ["sponge", "Inside Everything: губка для посуды", "Фрагмент выпуска на английском для YouTube", "wide"],
  ["dekabr", "День Независимости", "Праздничный ролик с видами Казахстана"],
];

{
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const clip = id => `<video data-src="video/${id}-loop.mp4" poster="poster/${id}.jpg" muted loop playsinline preload="none"></video>`;

$("#reels").innerHTML = REELS.slice(1).map(([id, t, d, size = ""]) =>
  `<button class="reel ${size}" data-play="${id}">${clip(id)}<span><b>${t}</b><span>${d}</span></span></button>`).join("");

// Видео грузится и играет, только когда видно на экране
const play = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
  if (!isIntersecting) return v.pause();
  if (!v.src) v.src = v.dataset.src;
  v.play().catch(() => {});
}), { threshold: .1 });
if (!calm) all("video[data-src]").forEach(v => play.observe(v));

// Живые превью сайтов
const fit = new ResizeObserver(es => es.forEach(e => {
  e.target.querySelector("iframe").style.transform = `scale(${e.contentRect.width / 1262})`;
}));
const frames = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.src = e.target.dataset.src;
  frames.unobserve(e.target);
}), { rootMargin: "500px" });
all(".frame").forEach(f => { fit.observe(f); frames.observe(f.querySelector("iframe")); });

// Просмотр ролика
const dlg = $("#player"), pv = dlg.querySelector("video");
document.addEventListener("click", e => {
  const b = e.target.closest("[data-play]");
  if (!b) return;
  const [id, t, d] = REELS.find(r => r[0] === b.dataset.play);
  pv.poster = `poster/${id}.jpg`;
  pv.src = `video/${id}.mp4`;
  $("#ptitle").textContent = t;
  dlg.querySelector("p").textContent = d;
  dlg.showModal();
  pv.play().catch(() => {});
});
dlg.addEventListener("close", () => { pv.pause(); pv.removeAttribute("src"); pv.load(); });
dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest(".btn")) dlg.close(); });

// Переключение ботов
$("#pick").addEventListener("click", e => {
  const b = e.target.dataset.b;
  if (!b) return;
  all("#pick button").forEach(x => x.setAttribute("aria-pressed", x === e.target));
  $("#bot").contentWindow.location.replace(`concepts/telegram.html?b=${b}`);
  $("#full").href = `concepts/telegram.html?b=${b}`;
});

// Заявка
$("#chips").innerHTML = ["Ролик", "Сайт", "Telegram-бот", "Приложение в Telegram", "Программа", "Персонаж или графика"].map((t, i) =>
  `<label><input type="checkbox" id="need${i}" value="${t}"><span>${t}</span></label>`).join("");
// Кнопка услуги отмечает её в заявке
all("[data-need]").forEach(b => b.addEventListener("click", () => {
  $(`#chips [value="${b.dataset.need}"]`).checked = true;
  $("#contact").scrollIntoView();
  $("#about").focus({ preventScroll: true });
}));
$("#brief").addEventListener("submit", e => {
  e.preventDefault();
  const need = all("#chips :checked").map(x => x.value.toLowerCase()).join(", "), about = $("#about").value.trim();
  const text = ["Здравствуйте, Ислам! Пишу с сайта-портфолио.", need && "Нужно: " + need, about && "О проекте: " + about, "Срок: " + $("#when").value.toLowerCase()].filter(Boolean).join("\n");
  open(`https://wa.me/${CONTACTS.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
});
const links = { telegram: ["Telegram", "https://t.me/"], instagram: ["Instagram", "https://instagram.com/"], email: ["Почта", "mailto:"] };
for (const [k, [t, base]] of Object.entries(links)) if (CONTACTS[k]) {
  const a = document.createElement("a");
  a.className = "link"; a.href = base + CONTACTS[k]; a.textContent = t;
  $("#links").append(a);
}
}
