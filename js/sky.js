// Langit animasi di belakang seluruh halaman: bintang berlapis (parallax scroll),
// milky way, aurora, bintang jatuh, dan kembang api. Warna langit berubah sesuai posisi scroll.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas");
  cv.id = "skybg";
  cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const ctx = cv.getContext("2d");

  const FX = ["#ffd166", "#ff7a45", "#ff6f9c", "#7fe3e0", "#5fb878", "#c6a5ff"];
  // warna langit menurut posisi di halaman (0 = paling atas, 1 = paling bawah):
  // hijau malam -> toska -> biru -> ungu -> merah bara di footer
  const SKY = [
    [0, "#0c231d"],
    [0.06, "#0c231d"],
    [0.28, "#0c2228"],
    [0.5, "#111c36"],
    [0.71, "#1f1838"],
    [0.89, "#2e1729"],
    [1, "#3d1a17"],
  ];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
  };
  // langit header (atas ke bawah) sama seperti gradasi header yang lama
  const HERO = [
    [0, "#071510"],
    [0.45, "#0f2e3a"],
    [0.7, "#1d4a45"],
    [1, "#0c231d"],
  ];
  let heroH = 0;
  const at = (stops, p) => {
    p = Math.max(0, Math.min(1, p));
    let i = 0;
    while (i < stops.length - 2 && p > stops[i + 1][0]) i++;
    const [p0, c0] = stops[i], [p1, c1] = stops[i + 1];
    const t = (p - p0) / (p1 - p0 || 1);
    return mix(c0, c1, t * t * (3 - 2 * t));
  };
  // warna langit di titik y (piksel dari atas halaman)
  const skyY = (y, doc) =>
    y < heroH ? at(HERO, y / heroH) : at(SKY, (y - heroH) / Math.max(1, doc - heroH));

  let W = 0, H = 0, D = 1, stars = [], milky = null;
  let rockets = [], parts = [], shoots = [];
  let lastY = scrollY, vel = 0, last = performance.now();
  let nextFw = last + 1500, nextSh = last + 2500;

  // milky way digambar sekali ke canvas terpisah, lalu tinggal ditempel tiap frame
  const makeMilky = () => {
    const h = H * 1.6, c = document.createElement("canvas");
    c.width = W * D; c.height = h * D;
    const g = c.getContext("2d");
    g.scale(D, D);
    const along = (t) => [-0.1 * W + t * 1.2 * W, 0.12 * h + t * 0.76 * h];
    const tints = ["198,165,255", "127,227,224", "255,209,102", "255,111,156"];
    for (let i = 0; i < 80; i++) {
      const [x, y0] = along(Math.random()), y = y0 + rnd(-1, 1) * h * 0.07, r = rnd(60, 190);
      const grd = g.createRadialGradient(x, y, 0, x, y, r), col = tints[i % 4];
      grd.addColorStop(0, `rgba(${col},${rnd(0.04, 0.09)})`);
      grd.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const n = Math.min(2600, (W * h) / 320);
    for (let i = 0; i < n; i++) {
      const [x, y0] = along(Math.random());
      const off = (Math.random() + Math.random() + Math.random() - 1.5) * h * 0.11;
      g.fillStyle = `rgba(255,248,230,${rnd(0.18, 0.7)})`;
      const s = rnd(0.5, 1.4);
      g.fillRect(x, y0 + off, s, s);
    }
    return c;
  };

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    // di HP tinggi layar berubah saat address bar sembunyi: jangan bikin ulang semuanya
    const rebuild = w !== W || Math.abs(h - H) > 160 || !milky;
    W = w; H = h; D = Math.min(devicePixelRatio || 1, 2);
    heroH = document.querySelector(".hero")?.offsetHeight || 0;
    cv.width = W * D; cv.height = H * D;
    ctx.setTransform(D, 0, 0, D, 0, 0);
    if (rebuild) {
      const n = Math.min(380, Math.round((W * H) / 4200));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        z: [0.15, 0.35, 0.7][(Math.random() * 3) | 0],
        r: rnd(0.4, 1.5), p: Math.random() * 6.28, s: rnd(0.6, 2),
        c: Math.random() < 0.12 ? FX[(Math.random() * FX.length) | 0] : "#fffaf0",
      }));
      milky = makeMilky();
    }
    if (still) draw(performance.now(), 0);
  };

  const launch = (x, y) => rockets.push({ x, y: H + 10, tx: x, ty: y, vy: -rnd(9, 12) });
  const explode = (x, y) => {
    const n = 46, col = FX[(Math.random() * FX.length) | 0], col2 = FX[(Math.random() * FX.length) | 0];
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n, sp = rnd(1.5, 4.2);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: rnd(0.008, 0.016), c: i % 3 ? col : col2 });
    }
  };

  const draw = (now, dt) => {
    // gradasi diambil dari posisi asli di halaman, jadi nyambung mulus waktu di-scroll
    const sy = scrollY, doc = Math.max(H, document.documentElement.scrollHeight);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, skyY(sy + (i / 12) * H, doc));
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // milky way, geser pelan saat scroll
    const mh = milky.height / D, off = -((sy * 0.06) % mh);
    ctx.drawImage(milky, 0, off, W, mh);
    ctx.drawImage(milky, 0, off + mh, W, mh);

    // aurora: dua pita tipis yang bergelombang
    const tm = now / 1000;
    ctx.globalCompositeOperation = "lighter";
    [["95,184,120", 0.07, 0], ["127,227,224", 0.05, 2]].forEach(([c, a, ph]) => {
      ctx.beginPath();
      const base = H * 0.22 - ((sy * 0.1) % (H * 1.4)) + (ph ? 60 : 0);
      for (let x = -20; x <= W + 20; x += 40) {
        const y = base + Math.sin(x / 220 + tm * 0.35 + ph) * 40 + Math.sin(x / 90 + tm * 0.6) * 12;
        x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${c},${a})`;
      ctx.lineWidth = 70;
      ctx.stroke();
      ctx.lineWidth = 24;
      ctx.strokeStyle = `rgba(${c},${a * 1.4})`;
      ctx.stroke();
    });

    // bintang: lapisan dekat bergerak lebih cepat, memanjang kalau scroll cepat
    ctx.globalCompositeOperation = "source-over";
    for (const s of stars) {
      const y = (((s.y - sy * s.z * 0.25) % H) + H) % H;
      ctx.globalAlpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(tm * s.s + s.p));
      ctx.fillStyle = s.c;
      const streak = Math.min(36, Math.abs(vel) * s.z * 1.4);
      if (streak > 1.5) ctx.fillRect(s.x - s.r / 2, vel > 0 ? y : y - streak, s.r, streak);
      else { ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, 6.283); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    if (still) return;

    const k = dt / 16.7;
    // bintang jatuh
    ctx.globalCompositeOperation = "lighter";
    shoots = shoots.filter((s) => {
      s.x += s.vx * k; s.y += s.vy * k; s.life -= 0.02 * k;
      const gr = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 14, s.y - s.vy * 14);
      gr.addColorStop(0, `rgba(255,255,255,${Math.max(0, s.life)})`);
      gr.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = gr; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 14, s.y - s.vy * 14); ctx.stroke();
      return s.life > 0;
    });
    // roket kembang api
    rockets = rockets.filter((r) => {
      r.y += r.vy * k;
      ctx.fillStyle = "rgba(255,209,102,.9)";
      ctx.fillRect(r.x - 1.5, r.y, 3, 14);
      if (r.y <= r.ty) { explode(r.x, r.ty); return false; }
      return true;
    });
    // percikan
    parts = parts.filter((q) => {
      q.vx *= 0.985; q.vy = q.vy * 0.985 + 0.045 * k;
      q.x += q.vx * k; q.y += q.vy * k; q.life -= q.decay * k;
      ctx.globalAlpha = Math.max(0, q.life);
      ctx.fillStyle = q.c;
      ctx.beginPath(); ctx.arc(q.x, q.y, 2.2 * q.life + 0.6, 0, 6.283); ctx.fill();
      return q.life > 0;
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    if (now > nextFw) { launch(rnd(0.1, 0.9) * W, rnd(0.12, 0.45) * H); nextFw = now + rnd(2500, 5500); }
    if (now > nextSh) {
      const a = rnd(0.3, 0.6), sp = rnd(9, 13);
      shoots.push({ x: rnd(0.3, 1) * W, y: rnd(0, 0.4) * H, vx: -Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
      nextSh = now + rnd(3500, 8000);
    }
  };

  const loop = (now) => {
    const dt = Math.min(50, now - last);
    last = now;
    vel += (scrollY - lastY - vel) * 0.2;
    lastY = scrollY;
    draw(now, dt);
    requestAnimationFrame(loop);
  };

  addEventListener("resize", resize);
  resize();
  if (still) addEventListener("scroll", () => draw(performance.now(), 0), { passive: true });
  else requestAnimationFrame(loop);

  // tap area kosong buat luncurin kembang api (header & footer punya kembang api sendiri)
  const SKIP = "a,button,input,label,select,textarea,dialog,.ovl,.hero,.foot,.panel,.route,.day,.g,.p,.team,.check,.ben li,.wheelbox,svg";
  document.addEventListener("click", (e) => {
    if (still || e.target.closest(SKIP)) return;
    rockets.push({ x: e.clientX, y: H + 10, tx: e.clientX, ty: e.clientY, vy: -12 });
  });
})();
