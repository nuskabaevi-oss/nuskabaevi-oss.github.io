// Моушен-сцена WestPos: приёмка телефоном, касса, отчёт хозяину. Холст 800×600, экраны настоящие, данные примерные.
{
const box = document.getElementById("westpos-scene");
const bars = [5, 2, 3, 7, 2, 4, 2, 6, 3, 2, 5, 2, 7, 3, 2, 4, 6, 2, 3, 5];
const code = bars.map(w => `<i style="width:${w}px"></i>`).join("");
const im = n => `<img src="img/westpos/${n}.webp" alt="" loading="lazy">`;
box.innerHTML = `<div class="sc">
  <div class="wl"><div class="bc">${code}</div><b>WestPos</b><u></u></div>
  <p class="cap c1">Товар принят телефоном</p><p class="cap c2">Чек пробит на кассе</p><p class="cap c3">Выручка видна из дома</p>
  <div class="tag"><div class="bc">${code}</div><span>Молоко 2,5%, 1 л</span><u></u></div><div class="plus">+24 шт</div>
  <div class="ph">${im("priemka")}</div>
  <div class="wn kassa">${im("kassa")}<div class="hide"></div><div class="sum"></div><div class="tap"></div></div>
  <div class="wn rep">${im("otchet")}</div></div>`;
const q = s => box.querySelector(s), a = s => [...box.querySelectorAll(s)];
new ResizeObserver(([e]) => { q(".sc").style.transform = `scale(${e.contentRect.width / 800})`; }).observe(box);
const K = 640 / 1888, SUMS = [0, 360, 980, 2430, 3120, 4820], n = { v: 0 };
// строки чека открываются по одной, сумма считается вместе с ними
const rows = () => {
  const i = Math.floor(n.v), top = (247 + 76.5 * Math.min(5, n.v)) * K;
  q(".hide").style.top = top + "px"; q(".hide").style.height = 780 * K - top + "px";
  q(".sum").textContent = Math.round(SUMS[i] + ((SUMS[i + 1] ?? SUMS[i]) - SUMS[i]) * (n.v - i)).toLocaleString("ru-RU") + " ₸";
};
const cap = (tl, s, from, to) => tl.fromTo(s, { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: "power3.out" }, from).to(s, { y: -40, opacity: 0, duration: .35, ease: "power2.in" }, to);
const tl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: "power3.inOut" } });
tl.fromTo(a(".wl .bc i"), { scaleY: 0 }, { scaleY: 1, duration: .5, stagger: .025, ease: "back.out(1.6)" }, 0)
  .fromTo(".wl u", { x: -20, opacity: 1 }, { x: 330, duration: .7, ease: "power1.inOut" }, .6).to(".wl u", { opacity: 0, duration: .1 }, 1.3)
  .fromTo(".wl b", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: .7, ease: "power2.inOut" }, .7)
  .fromTo(".wl", { scale: 1, opacity: 1 }, { scale: .7, opacity: 0, duration: .45, ease: "power2.in" }, 2);
// приёмка
cap(tl, ".c1", 2.4, 5.4);
tl.fromTo(".ph", { y: 620, rotation: 8, x: 0 }, { y: 0, rotation: 0, duration: .9, ease: "power4.out" }, 2.3)
  .fromTo(".tag", { x: -400, rotation: -14 }, { x: 0, rotation: -5, duration: .7, ease: "back.out(1.3)" }, 2.6)
  .fromTo(".tag u", { y: 0, opacity: 0 }, { y: 96, opacity: 1, duration: .45, yoyo: true, repeat: 1, ease: "sine.inOut" }, 3.3).to(".tag u", { opacity: 0, duration: .1 }, 4.2)
  .fromTo(".plus", { x: 0, y: 0, scale: 0, opacity: 1 }, { scale: 1, duration: .3, ease: "back.out(2)" }, 4.15)
  .to(".plus", { x: 270, y: -20, duration: .6, ease: "power2.inOut" }, 4.5).to(".plus", { scale: .2, opacity: 0, duration: .25, ease: "power2.in" }, 4.95)
  .fromTo(".ph img", { scale: 1 }, { scale: 1.05, duration: .14, yoyo: true, repeat: 1, ease: "none" }, 5.05)
  .to(".tag", { x: -400, rotation: -14, duration: .5, ease: "power3.in" }, 5.2).to(".ph", { x: 640, rotation: 10, duration: .6, ease: "power3.in" }, 5.4);
// касса
cap(tl, ".c2", 5.9, 9.6);
tl.fromTo(".kassa", { x: -800, y: 0, scale: 1.12, opacity: 1 }, { x: 0, duration: .8, ease: "power4.out" }, 5.8)
  .fromTo(n, { v: 0 }, { v: 1, duration: .28, ease: "power2.out", onUpdate: rows }, 6.6);
for (let i = 1; i < 5; i++) tl.to(n, { v: i + 1, duration: .28, ease: "power2.out", onUpdate: rows }, 6.6 + i * .42);
tl.fromTo(".tap", { opacity: 0 }, { opacity: .55, duration: .13, yoyo: true, repeat: 1, ease: "none" }, 9)
  .to(".kassa", { scale: .9, y: 60, opacity: 0, duration: .6, ease: "power2.in" }, 9.4);
// отчёт
cap(tl, ".c3", 9.9, 13.6);
tl.fromTo(".rep", { y: 600, scale: 1.12 }, { y: 0, duration: .9, ease: "power4.out" }, 9.8)
  .fromTo(".rep img", { scale: 1 }, { scale: 1.55, duration: 1.3 }, 11).to(".rep img", { scale: 1, duration: .8 }, 12.7)
  .to(".rep", { y: 600, duration: .6, ease: "power3.in" }, 13.6);
box.tl = tl; rows();
if (matchMedia("(prefers-reduced-motion:reduce)").matches) tl.seek(9.2, false);
else new IntersectionObserver(([e]) => e.isIntersecting ? tl.play() : tl.pause(), { threshold: .2 }).observe(box);
}
