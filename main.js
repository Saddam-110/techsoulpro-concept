// TechsoulPRO concept: Lenis smooth scroll + GSAP ScrollTrigger + Vanilla-Tilt + Web Audio
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover)").matches;

// Smooth scroll synced with ScrollTrigger
if (!reduce && window.Lenis) {
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => { const el = document.querySelector(a.getAttribute("href")); if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -70 }); } })
  );
}

// Cursor glow + card spotlight
const glow = document.querySelector(".cursor-glow");
if (fine) {
  const gx = gsap.quickTo(glow, "left", { duration: 0.6, ease: "power3" });
  const gy = gsap.quickTo(glow, "top", { duration: 0.6, ease: "power3" });
  addEventListener("pointermove", (e) => { gx(e.clientX); gy(e.clientY); });
  document.querySelectorAll(".card").forEach((c) =>
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px");
      c.style.setProperty("--my", e.clientY - r.top + "px");
    })
  );
  // Magnetic buttons
  document.querySelectorAll(".magnetic").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4 });
    });
    b.addEventListener("pointerleave", () => gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, .4)" }));
  });
  if (window.VanillaTilt) VanillaTilt.init(document.querySelectorAll(".tilt"), { max: 6, speed: 500, glare: true, "max-glare": 0.08 });
}

// Split headings into characters (words kept together)
document.querySelectorAll(".split").forEach((el) => {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (/^\s+$/.test(w) || !w) { frag.append(w); return; }
          const wd = document.createElement("span"); wd.className = "wd";
          [...w].forEach((ch) => { const s = document.createElement("span"); s.className = "ch"; s.textContent = ch; wd.append(s); });
          frag.append(wd);
        });
        n.replaceWith(frag);
      } else walk(n);
    });
  };
  walk(el);
  // gradient text must sit on each char for background-clip to work
  el.querySelectorAll(".grad .ch").forEach((c) => c.classList.add("grad"));
});

if (!reduce) {
  // Hero intro
  gsap.to(".loader", { autoAlpha: 0, duration: 0.6, delay: 0.9, ease: "power2.inOut" });
  gsap.timeline({ delay: 1.1, defaults: { ease: "power4.out" } })
    .from(".hero .pill", { y: 20, autoAlpha: 0, duration: 0.8 })
    .from(".hero h1 .ch", { yPercent: 120, rotate: 8, autoAlpha: 0, duration: 0.9, stagger: 0.018 }, "-=0.4")
    .from(".hero .sub, .hero .cta-row, .hero .fine", { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, "-=0.6")
    .from(".hero-orb", { scale: 0.6, autoAlpha: 0, duration: 1.6, ease: "expo.out" }, 0.2);

  // Generic reveals
  gsap.utils.toArray(".reveal, .eyebrow").forEach((el) =>
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } })
  );
  ScrollTrigger.batch(".card, .plan, .founder, .ben, .st, .qa, .sec-grid > div", {
    start: "top 90%", once: true,
    onEnter: (b) => gsap.fromTo(b, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.1, duration: 0.9, ease: "power3.out" }),
  });
  gsap.set(".card, .plan, .founder, .ben, .st, .qa, .sec-grid > div", { autoAlpha: 0 });

  // Count-up stats
  document.querySelectorAll("[data-count]").forEach((el) => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.count, duration: 1.6, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%" }, onUpdate: () => (el.textContent = Math.round(o.v)) });
  });

  // Final CTA heading
  gsap.from(".final h2 .ch", { yPercent: 100, autoAlpha: 0, stagger: 0.015, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: ".final", start: "top 70%" } });
} else {
  document.querySelector(".loader").remove();
  document.querySelectorAll("[data-count]").forEach((el) => (el.textContent = el.dataset.count));
}

// Story: pinned call that plays out as you scroll
(function story() {
  const beats = document.querySelectorAll(".beat");
  const msgs = gsap.utils.toArray(".phone .msg, .phone .tool");
  const syncs = gsap.utils.toArray(".sync-row");
  const timer = document.querySelector(".timer");
  const setBeat = (i) => beats.forEach((b, j) => b.classList.toggle("active", j === i));
  if (reduce) return;
  gsap.set([...msgs, ...syncs], { autoAlpha: 0, y: 20 });
  const clock = { s: 0 };
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: ".story", start: "top top", end: "+=2400", pin: ".story-inner", scrub: 0.8,
      onUpdate: (st) => setBeat(Math.min(3, Math.floor(st.progress * 4))),
    },
  });
  tl.to(clock, { s: 42, duration: 10, ease: "none", onUpdate: () => (timer.textContent = "00:" + String(Math.round(clock.s)).padStart(2, "0")) }, 0)
    .to(".ring-wrap", { height: 0, padding: 0, autoAlpha: 0, duration: 1.2 }, 1.6)
    .to(msgs[0], { autoAlpha: 1, y: 0, duration: 0.8 }, 2.6)
    .to(msgs[1], { autoAlpha: 1, y: 0, duration: 0.8 }, 3.6)
    .to(msgs[2], { autoAlpha: 1, y: 0, duration: 0.8 }, 4.8)
    .to(msgs[3], { autoAlpha: 1, y: 0, duration: 0.8, ease: "back.out(2)" }, 5.6)
    .to(msgs[4], { autoAlpha: 1, y: 0, duration: 0.8 }, 6.6)
    .to(".chat", { autoAlpha: 0.35, duration: 0.6 }, 7.8)
    .to(syncs, { autoAlpha: 1, y: 0, stagger: 0.4, duration: 0.6 }, 7.8);
})();

// Industries tabs (copy taken from the live site and templates)
const industries = [
  ["Dental Clinics", "Book appointments, answer FAQs and follow up with patients, without missing a single call.", "Do you take Delta Dental?", "Yes, we accept Delta Dental. Would you like to book a checkup?"],
  ["Healthcare & Hospitals", "Route callers to the right department, book visits and answer timing questions day and night.", "Is the clinic open on Saturday?", "Yes, Saturday 9am to 2pm. Shall I book you a slot?"],
  ["Restaurants", "Take reservations and answer menu, timing and location questions during the dinner rush.", "Can I get a table for four tonight?", "I have 7:30 or 8:15 tonight. Which one should I book?"],
  ["Real Estate", "Qualify buyers and renters, capture budgets and book viewings while your agents are busy.", "Is the 2-bedroom still available?", "It is. What's your budget, and would Saturday work for a viewing?"],
  ["Home Services", "Capture urgent jobs after hours and book estimates for plumbing, HVAC, roofing and more.", "My AC stopped working, can someone come today?", "I'm sorry to hear that. I can book a technician for 4pm today. What's your address?"],
];
const tabs = document.querySelectorAll(".tab");
function showInd(i) {
  const [t, d, q, a] = industries[i];
  tabs.forEach((b, j) => b.classList.toggle("active", i === j));
  const els = ["#ind-title", "#ind-text", "#ind-q", "#ind-a"].map((s) => document.querySelector(s));
  gsap.to(els, { autoAlpha: 0, y: 10, duration: 0.2, stagger: 0.03, onComplete: () => {
    [t, d, q, a].forEach((v, k) => (els[k].textContent = v));
    gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.08 });
  } });
}
tabs.forEach((b) => b.addEventListener("click", () => showInd(+b.dataset.i)));
showInd(0);

// Missed-call calculator
const $ = (id) => document.getElementById(id);
const lost = { v: 0 };
function calc() {
  const calls = +$("calls").value, miss = +$("miss").value, val = +$("val").value, book = +$("book").value;
  $("o-calls").textContent = calls; $("o-miss").textContent = miss + "%"; $("o-val").textContent = "$" + val; $("o-book").textContent = book + "%";
  const missed = Math.round(calls * 30 * miss / 100);
  const lostCust = Math.round(missed * book / 100);
  const minutes = calls * 30 * 2;
  $("r-missed").textContent = missed.toLocaleString();
  $("r-lost").textContent = lostCust.toLocaleString();
  $("r-plan").textContent = minutes <= 500 ? "Starter $99/mo" : minutes <= 2000 ? "Pro $299/mo" : "Enterprise";
  gsap.to(lost, { v: lostCust * val, duration: 0.6, ease: "power2.out", onUpdate: () => ($("lost").textContent = Math.round(lost.v).toLocaleString()) });
}
["calls", "miss", "val", "book"].forEach((id) => $(id).addEventListener("input", calc));
calc();

// Real Sara call + audio-reactive orb and waveform
const audio = $("sara-audio"), btn = $("play-sara"), bars = document.querySelectorAll(".wave i"), state = $("orb-state");
let ctx, analyser, data;
btn.addEventListener("click", async () => {
  if (!ctx) {
    ctx = new AudioContext();
    analyser = ctx.createAnalyser(); analyser.fftSize = 64;
    ctx.createMediaElementSource(audio).connect(analyser); analyser.connect(ctx.destination);
    data = new Uint8Array(analyser.frequencyBinCount);
  }
  if (audio.paused) { await ctx.resume(); audio.play(); } else audio.pause();
});
audio.addEventListener("play", () => { btn.querySelector(".play-ico").textContent = "❚❚"; btn.querySelector(".play-label").textContent = "Pause call"; state.textContent = "Sara · on a call"; });
audio.addEventListener("pause", () => { btn.querySelector(".play-ico").textContent = "▶"; btn.querySelector(".play-label").textContent = "Hear a real call"; state.textContent = "Sara · listening"; });
(function meter() {
  requestAnimationFrame(meter);
  if (!analyser || audio.paused) { window.saraLevel = 0; bars.forEach((b) => (b.style.height = "4px")); return; }
  analyser.getByteFrequencyData(data);
  let sum = 0;
  bars.forEach((b, i) => { const v = data[i + 2] / 255; sum += v; b.style.height = 4 + v * 22 + "px"; });
  window.saraLevel = Math.min(1, (sum / bars.length) * 1.4);
})();

// Final CTA: drifting dot field (plain canvas)
(function dots() {
  const c = $("final-dots"), g = c.getContext("2d");
  let w, h, pts;
  const init = () => {
    w = c.width = c.offsetWidth; h = c.height = c.offsetHeight;
    pts = Array.from({ length: Math.round(w * h / 9000) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3 }));
  };
  init(); addEventListener("resize", init);
  let on = false; new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(c);
  (function draw() {
    requestAnimationFrame(draw);
    if (!on) return;
    g.clearRect(0, 0, w, h);
    for (const p of pts) {
      p.x = (p.x + p.vx + w) % w; p.y = (p.y + p.vy + h) % h;
      g.fillStyle = "rgba(47,198,255,.6)"; g.fillRect(p.x, p.y, 1.6, 1.6);
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
      if (d < 9000) { g.strokeStyle = `rgba(47,198,255,${0.12 * (1 - d / 9000)})`; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    }
  })();
})();

// ===== v2 =====
// Feature explorer: auto-advancing tabs with progress bar
(function explorer() {
  const list = document.querySelector(".ex-list"), F = window.TSP_FEATURES;
  const P = ["#ex-p", "#ex-h", "#ex-w"].map((q) => document.querySelector(q));
  const cols = document.querySelectorAll(".ex-col");
  let cur = 0, bar;
  F.forEach((f, i) => {
    const b = document.createElement("button");
    b.className = "ex-btn"; b.setAttribute("role", "tab"); b.innerHTML = f[0] + '<span class="bar"></span>';
    b.onclick = () => show(i, true);
    list.append(b);
  });
  const btns = list.querySelectorAll(".ex-btn");
  function show(i, user) {
    cur = i;
    btns.forEach((b, j) => b.classList.toggle("active", j === i));
    gsap.fromTo(cols, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12, duration: 0.5, ease: "power3.out" });
    P.forEach((el, k) => (el.textContent = F[i][k + 1]));
    if (bar) bar.kill();
    gsap.set(".ex-btn .bar", { scaleX: 0 });
    if (reduce) return;
    bar = gsap.fromTo(btns[i].querySelector(".bar"), { scaleX: 0 }, { scaleX: 1, duration: user ? 12 : 7, ease: "none", paused: !inView, onComplete: () => show((cur + 1) % F.length) });
  }
  let inView = false;
  ScrollTrigger.create({ trigger: ".explorer", start: "top 70%", end: "bottom 30%", onToggle: (st) => { inView = st.isActive; if (bar) st.isActive ? bar.play() : bar.pause(); } });
  show(0);
})();

// Speed-to-lead demo (visual only, nothing is sent)
(function s2l() {
  const form = document.getElementById("lead-form"), cb = document.getElementById("callback");
  const time = cb.querySelector(".cb-time"), status = cb.querySelector(".cb-status"), who = cb.querySelector(".cb-who"), steps = cb.querySelectorAll(".cb-steps span");
  let tl;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("lf-name").value.trim() || "your lead";
    who.textContent = "Calling " + name + "…";
    steps.forEach((s) => s.classList.remove("on"));
    const t = { s: 0 };
    tl = gsap.timeline()
      .to(form, { autoAlpha: 0, scale: 0.95, duration: 0.4 })
      .fromTo(cb, { autoAlpha: 0, scale: 1.05 }, { autoAlpha: 1, scale: 1, duration: 0.5 })
      .call(() => (status.textContent = "Lead received · agent dialing"))
      .to(t, { s: 38, duration: 2.6, ease: "power1.in", onUpdate: () => (time.textContent = "0:" + String(Math.round(t.s)).padStart(2, "0")) })
      .call(() => { status.textContent = "Connected in 38 seconds"; steps[0].classList.add("on"); })
      .call(() => { steps[1].classList.add("on"); who.textContent = "Qualifying " + name + "…"; }, null, "+=0.9")
      .call(() => { steps[2].classList.add("on"); who.textContent = name + " booked for Thursday 3pm"; }, null, "+=1.1");
  });
  document.getElementById("cb-reset").onclick = () => { if (tl) tl.kill(); gsap.to(cb, { autoAlpha: 0, duration: 0.3 }); gsap.to(form, { autoAlpha: 1, scale: 1, duration: 0.4 }); };
})();

// Setup line draws with scroll, shield tick draws in
if (!reduce) {
  gsap.to(".steps-line line", { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: ".steps", start: "top 75%", end: "bottom 60%", scrub: 1 } });
  gsap.to(".shield .tick", { strokeDashoffset: 0, duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: ".security", start: "top 70%" } });
  gsap.from(".num-chips span", { y: 20, autoAlpha: 0, stagger: 0.08, duration: 0.6, scrollTrigger: { trigger: ".numbers", start: "top 85%" } });
} else {
  gsap.set(".steps-line line, .shield .tick", { strokeDashoffset: 0 });
}

// FAQ accordion (real answers from the live site)
(function faq() {
  const box = document.querySelector(".faq-list");
  window.TSP_FAQ.forEach(([q, a]) => {
    const d = document.createElement("div");
    d.className = "qa";
    d.innerHTML = `<button aria-expanded="false"><span>${q}</span><i>+</i></button><div class="ans"><p>${a}</p></div>`;
    const btn = d.querySelector("button"), ans = d.querySelector(".ans");
    btn.onclick = () => {
      const open = !d.classList.contains("open");
      box.querySelectorAll(".qa.open").forEach((o) => { if (o !== d) { o.classList.remove("open"); o.querySelector("button").setAttribute("aria-expanded", "false"); gsap.to(o.querySelector(".ans"), { height: 0, duration: 0.35 }); } });
      d.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open);
      gsap.to(ans, { height: open ? "auto" : 0, duration: 0.4, ease: "power2.out", onComplete: () => ScrollTrigger.refresh() });
    };
    box.append(d);
  });
  if (!reduce) gsap.set(".qa", { autoAlpha: 0 });
  ScrollTrigger.batch(".qa", { start: "top 92%", once: true, onEnter: (b) => gsap.fromTo(b, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.5 }) });
  ScrollTrigger.refresh();
})();
