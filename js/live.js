// Papan skor, mode TV, mode malam tahun baru, pengumuman juara.
// Data (rundown, tim, game) diambil dari window.YEP yang diisi js/main.js.
(() => {
  const Y = window.YEP;
  if (!Y) return;
  const { $, esc, store, DAYS, START, NY, END, GAMES } = Y;
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = (n) => String(n).padStart(2, "0");
  // jam WIB (UTC+7) apa pun zona waktu HP-nya
  const wibParts = (t) => {
    const d = new Date(t + 7 * 36e5);
    return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds(), d };
  };
  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jum'at", "Sabtu"];
  const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const durTxt = (ms) => {
    const m = Math.max(0, Math.round(ms / 6e4)),
      d = Math.floor(m / 1440),
      h = Math.floor((m % 1440) / 60),
      r = m % 60;
    return [d && d + " hari", h && h + " jam", (r || (!d && !h)) && r + " mnt"].filter(Boolean).join(" ");
  };

  // ---------- kembang api di canvas overlay ----------
  const FXC = ["#ffd166", "#ff7a45", "#ff6f9c", "#7fe3e0", "#5fb878", "#c6a5ff", "#ffffff"];
  const fireworks = (cv, opt = {}) => {
    const ctx = cv.getContext("2d");
    let W = 0,
      H = 0,
      dpr = 1,
      rockets = [],
      parts = [],
      raf = 0,
      last = 0,
      rate = 0,
      acc = 0;
    const size = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const launch = (x, y) =>
      rockets.push({
        x: x ?? rnd(W * 0.1, W * 0.9),
        y: opt.from ? H * opt.from : H + 10,
        ty: y ?? rnd(H * (opt.top || [0.12, 0.45])[0], H * (opt.top || [0.12, 0.45])[1]),
        vy: -rnd(9, 13),
        c: FXC[(Math.random() * FXC.length) | 0],
      });
    // macam-macam ledakan: peony (bulat penuh), ring (cincin), willow (emas menjuntai), glitter (kelap-kelip), double
    const boom = (x, y, c, type) => {
      const c2 = FXC[(Math.random() * FXC.length) | 0],
        t = type || ["peony", "peony", "ring", "willow", "glitter", "double"][(Math.random() * 6) | 0],
        big = (opt.big || 1) * Math.min(1.4, Math.max(0.7, W / 1000));
      const add = (n, spMin, spMax, col, o = {}) => {
        for (let i = 0; i < n; i++) {
          const a = (Math.PI * 2 * i) / n + rnd(-0.03, 0.03),
            sp = (o.even ? spMax : rnd(spMin, spMax)) * big;
          parts.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 1,
            dec: o.dec ? rnd(o.dec[0], o.dec[1]) : rnd(0.007, 0.014),
            c: typeof col === "function" ? col(i) : col,
            g: o.g ?? 0.05,
            r: o.r ?? 2.2,
            tw: !!o.tw,
          });
        }
      };
      if (t === "ring") add(60, 5, 5, c, { even: true });
      else if (t === "willow") add(80, 1.5, 5.5, "#ffd98a", { dec: [0.004, 0.007], g: 0.07, r: 1.8 });
      else if (t === "glitter") add(90, 1.5, 6, (i) => (i % 2 ? "#ffffff" : c), { tw: true, dec: [0.006, 0.011] });
      else if (t === "double") {
        add(50, 5, 6.5, c);
        add(36, 1.5, 3, c2);
      } else add(80, 2, 6.5, (i) => (i % 3 ? c : c2));
    };

    const frame = (now) => {
      const dt = Math.min(50, now - (last || now));
      last = now;
      const k = dt / 16.7;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      if (rate) {
        acc += dt;
        while (acc > rate) {
          acc -= rate;
          launch();
        }
      }
      rockets = rockets.filter((r) => {
        r.y += r.vy * k;
        ctx.fillStyle = r.c;
        ctx.fillRect(r.x - 1.5, r.y, 3, 16);
        if (r.y <= r.ty) {
          boom(r.x, r.ty, r.c);
          return false;
        }
        return true;
      });
      parts = parts.filter((q) => {
        q.vx *= 0.985;
        q.vy = q.vy * 0.985 + q.g * k;
        q.x += q.vx * k;
        q.y += q.vy * k;
        q.life -= q.dec * k;
        ctx.globalAlpha = Math.max(0, q.life) * (q.tw ? (Math.random() < 0.5 ? 1 : 0.15) : 1);
        ctx.strokeStyle = q.c;
        ctx.lineWidth = q.r * 1.6;
        ctx.beginPath();
        ctx.moveTo(q.x - q.vx * 2.5, q.y - q.vy * 2.5);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
        return q.life > 0;
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    return {
      start() {
        if (RM || raf) return;
        size();
        last = 0;
        raf = requestAnimationFrame(frame);
      },
      stop() {
        cancelAnimationFrame(raf);
        raf = 0;
        rockets = [];
        parts = [];
        ctx.clearRect(0, 0, W, H);
      },
      rate(ms) {
        rate = ms;
      },
      burst(n, gap = 120) {
        for (let i = 0; i < n; i++) setTimeout(() => launch(), i * gap);
      },
      // ledakan langsung di titik tertentu (dipakai pas huruf / layar di-tap)
      pop(x, y, type) {
        if (RM) return;
        boom(x, y, FXC[(Math.random() * FXC.length) | 0], type);
      },
      launch,
      size,
    };
  };

  // ---------- langit berbintang + milky way di belakang overlay ----------
  const starSky = (cv) => {
    const ctx = cv.getContext("2d");
    let W = 0,
      H = 0,
      stars = [],
      shoots = [],
      milky = null,
      raf = 0;
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((W * H) / 2600);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() < 0.08 ? 1.6 + Math.random() : 0.4 + Math.random() * 0.9,
        p: Math.random() * 6.28,
        s: 0.5 + Math.random() * 2,
        c: ["#ffffff", "#fff3c4", "#cfe6ff", "#ffd6e8"][(Math.random() * 4) | 0],
      }));
      // milky way: pita diagonal berisi debu bintang + cahaya lembut, digambar sekali
      milky = document.createElement("canvas");
      milky.width = W;
      milky.height = H;
      const m = milky.getContext("2d");
      m.translate(W / 2, H / 2);
      m.rotate(-0.5);
      const L = Math.hypot(W, H);
      [
        ["rgba(198,165,255,0.10)", 0.22],
        ["rgba(127,227,224,0.07)", 0.12],
        ["rgba(255,214,170,0.10)", 0.06],
      ].forEach(([c, w]) => {
        const g = m.createLinearGradient(0, -H * w, 0, H * w);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, c);
        g.addColorStop(1, "rgba(0,0,0,0)");
        m.fillStyle = g;
        m.fillRect(-L / 2, -H * w, L, H * w * 2);
      });
      for (let i = 0; i < (W * H) / 260; i++) {
        const x = (Math.random() - 0.5) * L,
          y = (Math.random() + Math.random() + Math.random() - 1.5) * H * 0.12;
        m.fillStyle = `rgba(255,255,255,${(Math.random() * 0.5).toFixed(2)})`;
        m.fillRect(x, y, 1, 1);
      }
      // celah debu gelap di tengah pita
      const d = m.createLinearGradient(0, -H * 0.02, 0, H * 0.02);
      d.addColorStop(0, "rgba(3,8,18,0)");
      d.addColorStop(0.5, "rgba(3,8,18,0.35)");
      d.addColorStop(1, "rgba(3,8,18,0)");
      m.fillStyle = d;
      m.fillRect(-L / 2, -H * 0.02, L, H * 0.04);
    };
    const frame = (now) => {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(milky, 0, 0, W, H);
      const t = now / 1000;
      stars.forEach((s) => {
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p));
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 7);
        ctx.fill();
      });
      if (Math.random() < 0.012)
        shoots.push({ x: Math.random() * W, y: Math.random() * H * 0.4, vx: 9 + Math.random() * 6, vy: 4 + Math.random() * 3, l: 1 });
      shoots = shoots.filter((s) => {
        s.x += s.vx;
        s.y += s.vy;
        s.l -= 0.025;
        const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 12, s.y - s.vy * 12);
        g.addColorStop(0, `rgba(255,255,255,${s.l})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = 1;
        ctx.strokeStyle = g;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 12, s.y - s.vy * 12);
        ctx.stroke();
        return s.l > 0;
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    return {
      start() {
        if (raf) return;
        size();
        if (RM) frame(0), cancelAnimationFrame(raf), (raf = 0);
        else raf = requestAnimationFrame(frame);
      },
      stop() {
        cancelAnimationFrame(raf);
        raf = 0;
      },
      size,
    };
  };

  // ---------- overlay umum ----------
  const opened = [];
  const skies = new Map();
  const openOv = (el, fx) => {
    el.hidden = false;
    let sk = skies.get(el);
    if (!sk) {
      const c = document.createElement("canvas");
      c.className = "ovl-sky";
      el.prepend(c);
      sk = starSky(c);
      skies.set(el, sk);
      allFx.push(sk);
    }
    sk.start();
    document.body.classList.add("ov-open");
    requestAnimationFrame(() => el.classList.add("on"));
    fx && fx.start();
    opened.push(el);
  };
  const closeOv = (el, fx) => {
    el.classList.remove("on");
    skies.get(el)?.stop();
    fx && fx.stop();
    el.hidden = true;
    opened.splice(opened.indexOf(el), 1);
    if (!opened.length) document.body.classList.remove("ov-open");
  };
  const allFx = [];
  addEventListener("resize", () => allFx.forEach((f) => f.size()));
  // dipakai js/estafet.js (layar joget)
  window.YEPFx = { fireworks, openOv, closeOv, allFx };

  // ---------- kembang api beneran di header (meluncur dari balik bukit, meledak nyebar) ----------
  {
    const hero = $(".hero"),
      cv = $("#herofx");
    if (hero && cv) {
      const hf = fireworks(cv, { from: 0.62, top: [0.06, 0.34], big: 1.15 });
      allFx.push(hf);
      let on = false;
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !on) {
          on = true;
          hf.start();
          hf.rate(window.YEPMusic?.playing ? 600 : 1100);
          hf.burst(3, 350);
        } else if (!e.isIntersecting && on) {
          on = false;
          hf.stop();
        }
      }).observe(hero);
      // musik nyala = kembang api header makin rame
      addEventListener("yep-music", (e) => {
        if (on) hf.rate(e.detail.playing ? 600 : 1100);
        if (on && e.detail.playing) hf.burst(4, 200);
      });
    }
  }

  // ---------- mode malam tahun baru ----------
  const nyO = $("#nyo"),
    nyFx = fireworks(nyO.querySelector("canvas"));
  allFx.push(nyFx);
  let nyTarget = NY,
    nyClosed = false,
    nyLastN = null,
    nyAuto = false; // 1 menit sesudah 00.00: hitung mundur & mode TV ditutup otomatis (lanjut buka kartu doa)
  const nyTick = (now) => {
    const left = nyTarget - now;
    // tampil otomatis 10 detik sebelum jam 00.00 sampai 10 menit sesudahnya
    const want = !nyClosed && left <= 10000 && left > -10 * 6e4;
    if (want && nyO.hidden) {
      openOv(nyO, nyFx);
      window.YEPMusic?.nyStart(left); // "A Sky Full of Stars": menit 1.07 pas di angka 10, 1.17 pas 00.00
    }
    if (!want && !nyO.hidden && nyTarget === NY && left > 10000) closeOv(nyO, nyFx);
    // momen dulu 1 menit (kembang api, foto-foto), habis itu layar penuh ditutup biar kartu doa kebuka di depan semua
    if (!nyAuto && nyTarget === NY && left <= -6e4 && left > -10 * 6e4) {
      nyAuto = true;
      if (!nyO.hidden) $("#nyx").click();
      if (!tvO.hidden) closeTv();
    }
    if (nyO.hidden) return;
    if (left > 0) {
      const n = Math.ceil(left / 1000);
      nyO.classList.remove("boom");
      nyO.classList.toggle("final", n <= 10);
      if (n !== nyLastN) {
        nyLastN = n;
        const el = $("#nynum");
        el.textContent = n;
        el.classList.remove("tick");
        void el.offsetWidth;
        el.classList.add("tick");
        nyFx.rate(0);
        if (n <= 3) nyFx.launch();
      }
    } else if (!nyO.classList.contains("boom")) {
      nyO.classList.add("boom");
      nyO.classList.remove("final");
      // pecah! ledakan besar di tengah + hujan roket, lalu terus rame
      const W = innerWidth,
        H = innerHeight;
      ["glitter", "peony", "ring", "double", "willow"].forEach((t, i) =>
        setTimeout(() => nyFx.pop(W * (0.2 + i * 0.15), H * (0.22 + (i % 2) * 0.12), t), i * 90),
      );
      nyFx.burst(30, 70);
      nyFx.rate(160);
      setTimeout(() => nyO.classList.contains("boom") && nyFx.rate(260), 6000);
    }
  };
  // huruf "Happy New Year" & angka 2027 dipecah biar bisa dianimasi satu-satu
  {
    let k = 0;
    nyO.querySelectorAll(".ny-s, .ny-y").forEach((el) => {
      const isY = el.classList.contains("ny-y");
      el.setAttribute("aria-label", el.textContent);
      el.innerHTML = el.textContent
        .split(" ")
        .map(
          (w) =>
            `<span class="ny-w" aria-hidden="true">${[...w]
              .map((c) => `<span class="ny-l${isY ? " ny-d" : ""}" style="--k:${k++}">${c}</span>`)
              .join("")}</span>`,
        )
        .join(" ");
    });
  }
  $("#nyx").addEventListener("click", () => {
    if (nyTarget === NY) nyClosed = true; // tutup tes nggak ngeblok hitung mundur asli
    nyTarget = NY;
    closeOv(nyO, nyFx);
    window.YEPMusic?.nyEnd();
  });
  const nyTest = () => {
    nyClosed = false;
    nyLastN = null;
    nyTarget = Date.now() + 10000; // mulai pas di angka 10
    nyO.classList.remove("boom");
    if (nyO.hidden) openOv(nyO, nyFx);
    window.YEPMusic?.nyStart(nyTarget - Date.now());
  };
  if (/[?&]ny\b/.test(location.search)) setTimeout(nyTest, 600);

  // ---------- mode TV ----------
  const tvO = $("#tvo"),
    tvFx = fireworks(tvO.querySelector("canvas"));
  allFx.push(tvFx);
  const EVS = DAYS.flatMap((D) => D.ev.map((e) => ({ n: e[2], tag: e[3], s: e.s, f: e.f, day: D.n, open: !!e[5] })));
  const fmtT = (t) => {
    const p = wibParts(t);
    return pad(p.h) + "." + pad(p.m);
  };
  const tvTick = (now) => {
    const p = wibParts(now);
    $("#tvclock").innerHTML = `${pad(p.h)}.${pad(p.m)}<small>${pad(p.s)}</small>`;
    $("#tvdate").textContent = `${HARI[p.d.getUTCDay()]}, ${p.d.getUTCDate()} ${BLN[p.d.getUTCMonth()]} ${p.d.getUTCFullYear()} · WIB`;
    const cur = EVS.find((e) => now >= e.s && now < e.f),
      nxt = EVS.find((e) => e.s > now);
    if (now < START) {
      $("#tvnowl").textContent = "Menuju keberangkatan";
      $("#tvnow").textContent = durTxt(START - now);
      $("#tvnowt").textContent = "Kamis, 31 Des 2026 · 12.00 WIB";
      // progres menuju hari H, dihitung dari 1 Des 00.00 WIB
      const D1 = Date.UTC(2026, 10, 30, 17);
      $("#tvbar").style.width = Math.max(0, Math.min(1, (now - D1) / (START - D1))) * 100 + "%";
    } else if (cur) {
      $("#tvnowl").textContent = "Sekarang · " + cur.day;
      $("#tvnow").textContent = cur.n;
      $("#tvnowt").textContent = (cur.open ? `Mulai ${fmtT(cur.s)} · sampai selesai` : `${fmtT(cur.s)}–${fmtT(cur.f)} · sisa ${durTxt(cur.f - now)}`) + (cur.tag ? " · " + cur.tag : "");
      $("#tvbar").style.width = ((now - cur.s) / (cur.f - cur.s)) * 100 + "%";
    } else {
      $("#tvnowl").textContent = now >= END ? "Udahan" : "Sekarang";
      $("#tvnow").textContent = now >= END ? "Sampai jumpa tahun depan! 👋" : "Waktu bebas";
      $("#tvnowt").textContent = "";
      $("#tvbar").style.width = "0%";
    }
    // next up: acara berikutnya + hitung mundur (sebelum berangkat: acara setelah keberangkatan)
    const up = EVS.filter((e) => e.s > Math.max(now, START)),
      n = up[0],
      nx = $("#tvnext");
    if (n) {
      const left = n.s - now,
        soon = left <= 5 * 6e4;
      nx.classList.toggle("soon", soon);
      nx.classList.toggle("near", !soon && left <= 30 * 6e4);
      $("#tvnxl").textContent = soon ? "🔥 Siap-siap!" : left > 864e5 ? "Next up" : "Next up · " + n.day;
      $("#tvnxt").textContent = fmtT(n.s);
      $("#tvnxn").textContent = n.n;
      const q = wibParts(n.s);
      $("#tvnxc").textContent =
        left > 864e5 ? `${HARI[q.d.getUTCDay()]}, ${q.d.getUTCDate()} ${BLN[q.d.getUTCMonth()]}` : left < 6e4 ? "mulai sekarang!" : "dalam " + durTxt(left);
      $("#tvnxa").textContent = up[1] ? "Habis itu: " + fmtT(up[1].s) + " " + up[1].n : n.tag || "";
    } else {
      nx.classList.remove("soon", "near");
      $("#tvnxl").textContent = "Next up";
      $("#tvnxt").textContent = "🎉";
      $("#tvnxn").textContent = "Udah semua!";
      $("#tvnxc").textContent = "Makasih udah dateng";
      $("#tvnxa").textContent = "";
    }
    if (now - wxAt > 15 * 6e4) loadWx(now);
  };
  // cuaca live Megamendung (Open-Meteo, tanpa API key)
  const WXC = [
    [[0], "☀️", "🌙", "Cerah"],
    [[1], "🌤️", "🌙", "Cerah berawan"],
    [[2], "⛅", "☁️", "Berawan"],
    [[3], "☁️", "☁️", "Mendung"],
    [[45, 48], "🌫️", "🌫️", "Berkabut"],
    [[51, 53, 55, 56, 57], "🌦️", "🌧️", "Gerimis"],
    [[61, 63, 80, 81], "🌧️", "🌧️", "Hujan"],
    [[65, 66, 67, 82], "🌧️", "🌧️", "Hujan deras"],
    [[95, 96, 99], "⛈️", "⛈️", "Hujan petir"],
  ];
  let wxAt = 0;
  const loadWx = (now) => {
    wxAt = now;
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=-6.6667&longitude=106.9167&current=temperature_2m,apparent_temperature,weather_code,is_day&hourly=temperature_2m,precipitation_probability&timezone=Asia%2FJakarta&forecast_days=2",
    )
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((w) => {
        const c = w.current,
          k = WXC.find((x) => x[0].includes(c.weather_code)) || WXC[2],
          h = w.hourly,
          i = Math.max(0, h.time.indexOf(c.time.slice(0, 13) + ":00")),
          rain = Math.max(...h.precipitation_probability.slice(i, i + 3)),
          cold = Math.round(Math.min(...h.temperature_2m.slice(i, i + 12)));
        $("#tvwi").textContent = c.is_day ? k[1] : k[2];
        $("#tvwt").textContent = Math.round(c.temperature_2m) + "°";
        $("#tvwd").textContent = `${k[3]} · terasa ${Math.round(c.apparent_temperature)}°`;
        $("#tvwx2").textContent = `☔ ${rain}% 3 jam ke depan · 🥶 ${cold}° paling dingin`;
        $("#tvwx").classList.toggle("wet", rain >= 50);
      })
      .catch(() => {
        wxAt = now - 13 * 6e4; // coba lagi 2 menit lagi
        $("#tvwd").textContent = "Cuaca belum bisa dimuat";
      });
  };
  const openTv = () => {
    openOv(tvO, tvFx);
    window.YEPMusic?.tvEnter(); // mode TV: musik latar berhenti
    tvFx.rate(4200);
    tvTick(Date.now());
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {});
  };
  const closeTv = () => {
    closeOv(tvO, tvFx);
    window.YEPMusic?.tvExit();
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  };
  // kunci mode TV: perlu password host (yang disimpen cuma SHA-256-nya), sekali kebuka diinget di perangkat itu
  const TV_H = "c985e2968a82a2c1244e8cda68c15c1f2c5e39afd6aaa860eeaac7553b70938e",
    TV_K = "yep-tv-open";
  const tvPw = $("#tvpw");
  const closeTvPw = () => (tvPw.close ? tvPw.close() : tvPw.removeAttribute("open"));
  $("#tvbtn").addEventListener("click", () => {
    if (store.get(TV_K, "") === TV_H) return openTv();
    $("#tvpwi").value = "";
    $("#tvpwerr").hidden = true;
    tvPw.showModal ? tvPw.showModal() : tvPw.setAttribute("open", "");
    setTimeout(() => $("#tvpwi").focus(), 50);
  });
  $("#tvpwx").addEventListener("click", closeTvPw);
  tvPw.addEventListener("click", (e) => e.target === tvPw && closeTvPw());
  $("#tvpwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = false;
    try {
      const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode($("#tvpwi").value.trim()));
      ok = [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("") === TV_H;
    } catch (err) {}
    if (!ok) {
      $("#tvpwerr").hidden = false;
      const f = $("#tvpwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#tvpwi").select();
    }
    store.set(TV_K, TV_H);
    closeTvPw();
    openTv();
  });
  $("#tvlock").addEventListener("click", () => {
    store.set(TV_K, "");
    closeTv();
  });
  $("#tvx").addEventListener("click", closeTv);
  $("#tvtest").addEventListener("click", nyTest);
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && !tvO.hidden) closeTv();
  });

  // Esc menutup overlay paling atas
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !opened.length) return;
    const top = opened[opened.length - 1];
    if (top === tvO) closeTv();
    else if (top === nyO) $("#nyx").click();
  });

  // satu timer buat semuanya
  const loop = () => {
    const now = Date.now();
    nyTick(now);
    if (!tvO.hidden) tvTick(now);
  };
  loop();
  setInterval(loop, 250);
})();
