// Моушен-сцена магазина OVERPACK: товары, витрина, корзина, заявка менеджеру. Холст 800×600.
{
const box = document.getElementById("shop");
const GOODS = [["oblako", "Чаша Облако Solo", 7000], ["kolba", "Колба Craft", 7000], ["wings", "Щипцы Wings", 2500], ["shot", "Чаша D Shot", 9000], ["coco", "Уголь CocoTime", 4000], ["kolbay", "Колба Craft", 7000]];
const BUY = [0, 1, 4], money = v => Math.round(v).toLocaleString("ru-RU") + " ₸";
const img = (id, cls) => `<img class="${cls}" src="img/shop/${id}.webp" alt="" width="340" height="340">`;
box.innerHTML = `<div class="sc"><div class="cam">
  <img class="logo" src="img/shop/logo.webp" alt="">
  <div class="win"><div class="url"><i></i><i></i><i></i><span>overpack.kz</span></div>
    <div class="hd"><img src="img/shop/logo.webp" alt=""><div class="cart"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M5 8h14l1 13H4zM8.500 8V6a3.500 3.500 0 0 1 7 0v2"/></svg><b>0</b></div></div>
    ${GOODS.map(([, n, p], i) => `<div class="cd" style="left:${16 + 206 * (i % 3)}px;top:${90 + 182 * (i / 3 | 0)}px"><span>${n}</span><b>${money(p)}</b><i>+</i></div>`).join("")}
    <div class="pn"><h4>Корзина</h4>${BUY.map(i => `<div class="ln">${img(GOODS[i][0], "")}<span>${GOODS[i][1]}<b>${money(GOODS[i][2])}</b></span></div>`).join("")}
      <div class="dl"><span>Бесплатная доставка</span><u><s></s></u></div><div class="tt"><span>Итого</span><b>0 ₸</b></div><div class="ok">Оформить заказ</div></div></div>
  ${GOODS.map(g => img(g[0], "it")).join("")}${BUY.map(i => img(GOODS[i][0], "fly")).join("")}
  <svg class="cur" viewBox="0 0 24 24"><path d="M4 2l16 11-7 1.200L9.500 21z" fill="#0f0f0f" stroke="#fff" stroke-width="1.500"/></svg></div>
  <div class="fill"></div>
  <div class="end"><svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="60" r="52" stroke="#d2320f" stroke-width="9" pathLength="1"/><path d="M37 62l16 16 32-35" stroke="#fff" stroke-width="10" pathLength="1"/></svg>
    <p>Заказ принят</p><div class="msg"><b>Сообщение менеджеру</b><span>Новый заказ: 3 товара на ${money(18000)}</span></div></div></div>`;
const q = s => box.querySelector(s), a = s => [...box.querySelectorAll(s)];
new ResizeObserver(([e]) => { q(".sc").style.transform = `scale(${e.contentRect.width / 800})`; }).observe(box);

const items = a(".it"), flies = a(".fly"), N = items.length;
const at = i => [80 + 16 + 206 * (i % 3) + 98, 70 + 90 + 182 * (i / 3 | 0) + 58]; // центр картинки в карточке
const plus = i => [at(i)[0] + 72, at(i)[1] + 88], CART = [682, 122];
gsap.set([...items, ...flies], { xPercent: -50, yPercent: -50 });
const ring = { a: -90, r: 0, k: 0 }; // k: 0 кольцо, 1 витрина
const place = () => items.forEach((el, i) => {
  const t = (ring.a + i * 360 / N) * Math.PI / 180, depth = Math.sin(t), [cx, cy] = at(i);
  const k = gsap.utils.clamp(0, 1, ring.k * 1.6 - i * .12), e = gsap.parseEase("back.out(1.2)")(k);
  const x = 400 + Math.cos(t) * ring.r * 1.15, y = 300 + depth * ring.r * .72, s = (.62 + depth * .16) * Math.min(1, ring.r / 200);
  gsap.set(el, { x: x + (cx - x) * e, y: y + (cy - y) * e, scale: s + (.35 - s) * e, rotation: (1 - Math.min(1, e)) * Math.cos(t) * 16, zIndex: depth > 0 ? 4 : 2,
    opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }); // возвращаем товары после прошлого круга
});
const tl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: "power3.inOut" } });
const click = (x, y, t) => tl.to(".cur", { x, y, duration: .5 }, t).to(".cur", { scale: .78, duration: .09, ease: "none", yoyo: true, repeat: 1 }, t + .5);
tl.set(".cam", { scale: 1, x: 0, y: 0 }, 0)
  .fromTo(".logo", { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .8, ease: "back.out(1.6)" }, 0)
  .fromTo(ring, { r: 0 }, { r: 225, duration: 1.1, ease: "back.out(1.3)", onUpdate: place }, .15)
  .fromTo(ring, { a: -90 }, { a: 200, duration: 3.3, ease: "power1.inOut", onUpdate: place }, .15)
  // витрина
  .to(".logo", { scale: .3, opacity: 0, duration: .5 }, 2.2)
  .fromTo(".win", { y: 620, rotationX: -35, opacity: 1 }, { y: 0, rotationX: 0, duration: 1, ease: "power4.out" }, 2.3)
  .fromTo(ring, { k: 0 }, { k: 1, duration: 1.4, ease: "none", onUpdate: place }, 2.5)
  .fromTo(a(".cd"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .45, stagger: .07, ease: "power2.out" }, 2.8)
  // камера ближе, курсор собирает заказ
  .to(".cam", { scale: 1.3, x: -60, y: 45, duration: 1.1 }, 4)
  .fromTo(".cur", { x: 860, y: 640, opacity: 1 }, { x: 600, y: 480, duration: .5 }, 3.9);
BUY.forEach((g, n) => {
  const t = 4.5 + n * 1.05, [x, y] = plus(g), [ix, iy] = at(g);
  click(x, y, t);
  tl.fromTo(a(".cd i")[g], { scale: 1 }, { scale: 1.35, duration: .12, yoyo: true, repeat: 1, ease: "none" }, t + .5)
    .fromTo(flies[n], { x: ix, y: iy, scale: .35, opacity: 0, rotation: 0 }, { opacity: 1, duration: .05, ease: "none" }, t + .55)
    .to(flies[n], { x: CART[0], duration: .62, ease: "power1.in" }, t + .6)
    .to(flies[n], { y: CART[1], rotation: 200, duration: .62, ease: "back.in(1.7)" }, t + .6)
    .to(flies[n], { scale: .48, duration: .3, ease: "power2.out" }, t + .6)
    .to(flies[n], { scale: .08, opacity: 0, duration: .25, ease: "power2.in" }, t + .97)
    .set(".cart b", { textContent: n + 1 }, t + 1.2)
    .fromTo(".cart", { scale: 1 }, { scale: 1.4, duration: .13, yoyo: true, repeat: 1, ease: "power2.out" }, t + 1.2);
});
tl.to(".cam", { x: -120, y: 0, duration: .9 }, 8)
  .fromTo(".pn", { xPercent: 101 }, { xPercent: 0, duration: .65, ease: "power4.out" }, 8)
  // средняя колонка уходит под корзину, правая скрывается
  .fromTo([items[1], items[4]], { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 43% 0% 0%)", duration: .25, ease: "none" }, 8.12)
  .to([items[2], items[5]], { opacity: 0, duration: .12 }, 8)
  .to(items, { opacity: 0, duration: .01 }, 10.6)
  .fromTo(a(".ln"), { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: .4, stagger: .12, ease: "power2.out" }, 8.3)
  .fromTo(".dl s", { scaleX: 0 }, { scaleX: 1, duration: .9, ease: "power2.out" }, 8.7);
const total = { v: 0 }, show = () => { q(".tt b").textContent = money(total.v); };
tl.fromTo(total, { v: 0 }, { v: 18000, duration: .9, ease: "power2.out", onUpdate: show }, 8.6);
click(590, 498, 9.3);
tl.fromTo(".ok", { scale: 1 }, { scale: .94, duration: .1, yoyo: true, repeat: 1, ease: "none" }, 9.8)
  .set(".cur", { opacity: 0 }, 10.02)
  .fromTo(".fill", { clipPath: "circle(0% at 82% 88%)" }, { clipPath: "circle(150% at 82% 88%)", duration: .8 }, 9.95)
  .fromTo(".end", { opacity: 0 }, { opacity: 1, duration: .01 }, 10.5)
  .fromTo(".end circle", { strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .6 }, 10.5)
  .fromTo(".end path", { strokeDasharray: "1 1", strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: .35, ease: "power2.out" }, 10.95)
  .fromTo(".end p", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: "power3.out" }, 10.9)
  .fromTo(".msg", { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: "back.out(1.5)" }, 11.5)
  .to(".end", { y: -50, opacity: 0, duration: .45, ease: "power2.in" }, 14)
  .set([".win"], { opacity: 0 }, 14)
  .set(".cam", { scale: 1, x: 0, y: 0 }, 14)
  .to(".fill", { clipPath: "circle(0% at 50% 50%)", duration: .6 }, 14.3);
// в начале каждого круга сцена чистая
tl.set(items, { opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }, 0).set(".cart b", { textContent: 0 }, 0).set(".pn", { xPercent: 101 }, 0).set(".win", { y: 620 }, 0).set(".end", { y: 0, opacity: 0 }, 0).set(".cur", { x: 860, y: 640 }, 0).set(flies, { opacity: 0, zIndex: 7 }, 0);
box.tl = tl;
if (matchMedia("(prefers-reduced-motion:reduce)").matches) tl.seek(3.95);
else new IntersectionObserver(([e]) => e.isIntersecting ? tl.play() : tl.pause(), { threshold: .2 }).observe(box);
}
