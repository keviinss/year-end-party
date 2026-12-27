// FMVP (Finalis MVP): poin 4 game dijumlahin, total tertinggi dapet Rp200.000.
// Poin diambil langsung dari tiap game (window.YEPScores, diisi kuis.js / eja.js / tebak.js / estafet.js),
// jadi angkanya persis sama kayak klasemen masing-masing game. Klasemen di sini live (dicek tiap detik).
// Biar adil: pemenang (termasuk undian kalau seri) ditentuin & DISIMPEN dulu, baru animasinya jalan.
(() => {
  const Y = window.YEP,
    FX = window.YEPFx;
  if (!Y || !FX || !document.getElementById("fm")) return;
  const { $, esc, store, face, NCOL } = Y;
  const PEOPLE = Y.PEOPLE.slice(),
    idx = (n) => PEOPLE.indexOf(n),
    KEY = "yep-fmvp",
    OPEN_K = "yep-fmvp-open",
    LOCK_H = "c985e2968a82a2c1244e8cda68c15c1f2c5e39afd6aaa860eeaac7553b70938e",
    PRIZE = "Rp200.000",
    RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GAMES = [
    { id: "kz", n: "Siapa Pintar", s: "Siapa Pintar", e: "🧠" },
    { id: "ej", n: "Spelling kata", s: "Spelling", e: "🔤" },
    { id: "tl", n: "Tebak lagu", s: "Tebak lagu", e: "🎵" },
    { id: "es", n: "Estafet sedotan", s: "Estafet", e: "🥤" },
  ];
  // lagu pas FMVP diumumin
  const SONG = { id: "04854XqcfCY", at: 0, t: "We Are The Champions", a: "Queen" };

  // angka acak adil (crypto, tanpa bias) buat undian kalau seri
  const rnd = (n) => {
    if (!window.crypto?.getRandomValues) return (Math.random() * n) | 0;
    const a = new Uint32Array(1),
      lim = Math.floor(0x100000000 / n) * n;
    do crypto.getRandomValues(a);
    while (a[0] >= lim);
    return a[0] % n;
  };
  const av = (n, cls = "") => `<span class="av ${cls} col-${idx(n) % NCOL}">${face(idx(n))}</span>`;
  const num = (v) => (Number.isFinite(v) ? Math.round(v) : 0);
  const sgn = (v) => (v > 0 ? `+${v}` : `${v}`);

  // ---------- hitung ----------
  // status & poin tiap game saat ini. Game yang modulnya nggak ada / error = belum mulai, 0 poin
  const games = () =>
    GAMES.map((g) => {
      let s = null;
      try {
        s = window.YEPScores?.[g.id]?.() || null;
      } catch (e) {
        s = null;
      }
      const pt = {};
      PEOPLE.forEach((p) => (pt[p] = num(s?.pt?.[p])));
      return { ...g, ready: s ? s.ready !== false : true, state: s?.state || "idle", info: s?.info || "Belum mulai", pt };
    });
  // klasemen: total = jumlah poin semua game apa adanya. Urutan: total, lalu urutan daftar peserta
  const table = (gs) =>
    PEOPLE.map((p) => {
      const v = gs.map((g) => g.pt[p]);
      return { p, v, t: v.reduce((a, b) => a + b, 0) };
    }).sort((a, b) => b.t - a.t || idx(a.p) - idx(b.p));

  // hasil tersimpan wajib konsisten: 11 orang beda-beda, total = jumlah 4 game, pemenang = total tertinggi,
  // daftar seri = persis semua yang totalnya tertinggi. Kalau nggak (data rusak / diutak-atik) = dibuang
  const okRes = (r) => {
    try {
      if (!r || typeof r !== "object" || !Number.isFinite(r.at)) return false;
      if (!Array.isArray(r.games) || r.games.length !== GAMES.length || !r.games.every((g) => g && ["idle", "run", "done"].includes(g.state) && typeof g.info === "string")) return false;
      if (!Array.isArray(r.rows) || r.rows.length !== PEOPLE.length || new Set(r.rows.map((x) => x && x.p)).size !== PEOPLE.length) return false;
      const okRow = (x) =>
        PEOPLE.includes(x.p) && Array.isArray(x.v) && x.v.length === GAMES.length && x.v.every(Number.isInteger) && x.v.reduce((a, b) => a + b, 0) === x.t;
      if (!r.rows.every(okRow)) return false;
      const top = Math.max(...r.rows.map((x) => x.t)),
        tops = r.rows.filter((x) => x.t === top).map((x) => x.p);
      return (
        Array.isArray(r.tied) && r.tied.length === tops.length && tops.every((p) => r.tied.includes(p)) && tops.includes(r.win)
      );
    } catch (e) {
      return false;
    }
  };
  const load = () => {
    const v = store.get(KEY, null),
      o = v && typeof v === "object" ? v : {};
    return { res: okRes(o.res) ? o.res : null, n: Number.isInteger(o.n) && o.n >= 0 ? o.n : 0 };
  };
  let st = load();
  const save = () => store.set(KEY, st);

  // ---------- klasemen live ----------
  let open = store.get(OPEN_K, "") === LOCK_H,
    lastSig = "",
    prevT = {};
  $("#fmgh").innerHTML = GAMES.map((g) => `<span title="${g.n}">${g.e}</span>`).join("");
  const render = (force) => {
    const gs = games(),
      rows = table(gs),
      sig = JSON.stringify([gs.map((g) => [g.state, g.info, g.ready, g.pt]), !!st.res, st.n, open]);
    if (sig === lastSig && !force) return;
    lastSig = sig;
    const top = rows[0].t,
      any = rows.some((r) => r.v.some((x) => x !== 0)),
      nDone = gs.filter((g) => g.state === "done").length;
    // status 4 game
    $("#fmgames").innerHTML = gs
      .map((g) => {
        const [a, b] = (g.info.match(/(\d+) \/ (\d+)/) || []).slice(1).map(Number),
          pct = g.state === "done" ? 100 : g.state === "idle" ? 0 : b ? Math.round((a / b) * 100) : 0;
        return `<div class="fm-g ${g.state}${g.ready ? "" : " nr"}">
          <span class="fm-ge">${g.e}</span>
          <div><b>${g.n}</b><small>${g.ready ? (g.state === "done" ? "✓ Selesai" : g.state === "run" ? `🔴 ${esc(g.info)}` : "Belum mulai") : "⚠️ Bank soal belum kebuka di laptop ini"}</small></div>
          <i style="--p:${pct}%"></i>
        </div>`;
      })
      .join("");
    // FLIP: catat posisi lama tiap baris biar pas urutan berubah barisnya geser halus
    const box = $("#fmboard"),
      old = {};
    box.querySelectorAll("li[data-n]").forEach((li) => (old[li.dataset.n] = li.getBoundingClientRect().top));
    let rank = 0,
      prev = null;
    box.innerHTML = rows
      .map((r, i) => {
        if (r.t !== prev) rank = i + 1;
        prev = r.t;
        const lead = any && r.t === top,
          up = prevT[r.p] != null && r.t !== prevT[r.p] ? r.t - prevT[r.p] : 0,
          w = top > 0 ? Math.max(0, (r.t / top) * 100) : 0;
        return `<li data-n="${esc(r.p)}" class="${lead ? "fm-lead" : ""}" style="--w:${w}%">
          <span class="fm-rk">${lead ? "👑" : rank}</span>
          ${av(r.p)}
          <span class="fm-nm">${esc(r.p)}</span>
          <span class="fm-v">${r.v.map((x, k) => `<span class="${x < 0 ? "neg" : x > 0 ? "pos" : ""}" title="${GAMES[k].n}: ${x} poin"><i>${GAMES[k].e}</i>${x}</span>`).join("")}</span>
          <b class="fm-t">${r.t}${up ? `<em class="${up > 0 ? "u" : "d"}">${sgn(up)}</em>` : ""}</b>
          <span class="fm-bar"></span>
        </li>`;
      })
      .join("");
    if (!RM)
      box.querySelectorAll("li[data-n]").forEach((li) => {
        const o = old[li.dataset.n];
        if (o == null) return;
        const d = o - li.getBoundingClientRect().top;
        if (Math.abs(d) < 1) return;
        li.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.8,.3,1)" });
      });
    prevT = Object.fromEntries(rows.map((r) => [r.p, r.t]));
    // banner hasil yang udah dikunci
    const res = st.res;
    $("#fmbanner").hidden = !res;
    if (res) {
      const w = res.rows.find((x) => x.p === res.win);
      $("#fmbanner").innerHTML = `${av(res.win)}<div><small>👑 FMVP ${st.n > 1 ? `· dihitung ke-${st.n}` : ""}</small><b>${esc(res.win)}</b><span>${w.t} poin · ${res.games.filter((g) => g.state === "done").length}/4 game selesai pas dihitung</span></div><em>💰 ${PRIZE}</em>`;
    }
    $("#fmgo").textContent = res ? "👑 Lihat FMVP" : "👑 Cari FMVP";
    $("#fmreset").hidden = !res || !open;
    $("#fmrelock").hidden = !open;
    $("#fmmsg").textContent = res
      ? `Hasil FMVP udah dikunci (${new Date(res.at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}). Klasemen di atas tetap live; kalau mau pakai poin terbaru, host tekan ↺ Hitung ulang.`
      : !any
        ? "Belum ada poin. Klasemen ini otomatis ke-update begitu game mulai jalan 🔴"
        : `${nDone}/4 game selesai · klasemen live, tiap poin berubah langsung ikut ke-update.`;
  };
  setInterval(render, 1000);
  addEventListener("storage", (e) => {
    if (e.key === KEY || e.key === null) st = load();
    if (e.key === OPEN_K || e.key === null) open = store.get(OPEN_K, "") === LOCK_H;
    render(true);
  });

  // ---------- dialog ----------
  const dlg = (d, on) => (on ? (d.showModal ? d.showModal() : d.setAttribute("open", "")) : d.close ? d.close() : d.removeAttribute("open"));
  const sha = async (t) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  let afterPw = null;
  const needPw = (then) => {
    if (open) return then();
    afterPw = then;
    $("#fmpwi").value = "";
    $("#fmpwerr").hidden = true;
    dlg($("#fmpw"), true);
    setTimeout(() => $("#fmpwi").focus(), 50);
  };
  $("#fmpwx").addEventListener("click", () => dlg($("#fmpw"), false));
  $("#fmpwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = false;
    try {
      ok = (await sha($("#fmpwi").value.trim())) === LOCK_H;
    } catch (err) {}
    if (!ok) {
      $("#fmpwerr").hidden = false;
      const f = $("#fmpwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#fmpwi").select();
    }
    open = true;
    store.set(OPEN_K, LOCK_H);
    dlg($("#fmpw"), false);
    render(true);
    const f = afterPw;
    afterPw = null;
    f && f();
  });
  $("#fmrelock").addEventListener("click", () => {
    open = false;
    store.set(OPEN_K, "");
    render(true);
  });
  $("#fmrulesbtn").addEventListener("click", () => dlg($("#fmrules"), true));
  $("#fmrulesx").addEventListener("click", () => dlg($("#fmrules"), false));

  // konfirmasi sebelum ngitung: kasih tau game mana yang belum selesai
  let askOk = null;
  const ask = (title, body, okTxt, then) => {
    $("#fmaskt").textContent = title;
    $("#fmaskb").innerHTML = body;
    $("#fmaskok").textContent = okTxt;
    $("#fmaskok").hidden = !then;
    $("#fmaskno").textContent = then ? "⏳ Selesaikan game dulu" : "Oke";
    askOk = then;
    dlg($("#fmask"), true);
  };
  $("#fmaskno").addEventListener("click", () => dlg($("#fmask"), false));
  $("#fmaskok").addEventListener("click", () => {
    dlg($("#fmask"), false);
    const f = askOk;
    askOk = null;
    f && f();
  });
  const gameList = (gs) =>
    `<ul class="fm-asl">${gs
      .map((g) => `<li class="${g.state}"><span>${g.e}</span><b>${g.n}</b><em>${g.state === "done" ? "✓ Selesai" : g.state === "run" ? `⏳ Belum selesai · ${esc(g.info)}` : "✗ Belum mulai (0 poin)"}</em></li>`)
      .join("")}</ul>`;
  const tryAnnounce = (redo) => {
    const run = () => announce(redo);
    const gs = games(),
      bad = gs.filter((g) => !g.ready && g.state !== "idle");
    if (bad.length)
      return ask(
        "⚠️ Poin belum bisa dihitung",
        `<p class="fm-askp"><b>${bad.map((g) => g.n).join(", ")}</b>: bank soalnya belum kebuka di laptop ini, jadi poinnya belum kebaca. Buka dulu game-nya (masukin password bank soal), baru hitung FMVP.</p>`,
        "",
        null,
      );
    const rows = table(gs);
    if (!rows.some((r) => r.v.some((x) => x !== 0))) return ask("🤔 Belum ada poin", `<p class="fm-askp">Semua game masih 0 poin. Main dulu minimal 1 game ya.</p>`, "", null);
    const left = gs.filter((g) => g.state !== "done");
    if (left.length)
      return ask(
        `⚠️ ${left.length} game belum selesai`,
        `${gameList(gs)}<p class="fm-askp">Kalau dihitung <b>sekarang</b>, poin game yang belum selesai dipakai <b>apa adanya</b> (yang belum mulai = 0) &amp; hasilnya langsung <b>dikunci</b>. Mau hitung sekarang atau selesaiin semua game dulu?</p>`,
        "👑 Tetap hitung sekarang",
        run,
      );
    ask("👑 Umumkan FMVP?", `${gameList(gs)}<p class="fm-askp">Semua game selesai ✓. Pemenangnya langsung dihitung &amp; <b>dikunci</b>, terus diumumin di layar.</p>`, "👑 Hitung & umumkan", run);
  };
  // hitung & KUNCI dulu, baru animasi
  const announce = (redo) => {
    // baca ulang dulu: kalau tab lain udah ngitung, pakai hasil itu (jangan diundi 2x)
    const cur = load();
    if (!redo && cur.res) {
      st = cur;
      render(true);
      return show(false);
    }
    st.n = Math.max(st.n, cur.n);
    const gs = games(),
      rows = table(gs),
      top = rows[0].t,
      tied = rows.filter((r) => r.t === top).map((r) => r.p),
      win = tied.length > 1 ? tied[rnd(tied.length)] : tied[0];
    st.n += 1;
    st.res = {
      at: Date.now(),
      games: gs.map((g) => ({ id: g.id, state: g.state, info: g.info })),
      rows,
      tied,
      win,
    };
    save();
    render(true);
    show(true);
  };
  $("#fmgo").addEventListener("click", () => (st.res ? show(false) : needPw(() => tryAnnounce(false))));
  let resetT = 0;
  $("#fmreset").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!st.res || !open) return;
    if (!b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = "Yakin? Pemenang lama diganti";
      clearTimeout(resetT);
      resetT = setTimeout(() => {
        b.classList.remove("sure");
        b.textContent = "↺ Hitung ulang";
      }, 2500);
      return;
    }
    clearTimeout(resetT);
    b.classList.remove("sure");
    b.textContent = "↺ Hitung ulang";
    tryAnnounce(true);
  });

  // ---------- layar pengumuman ----------
  const O = $("#fmo"),
    fx = FX.fireworks(O.querySelector("canvas"));
  FX.allFx.push(fx);
  const M = () => window.YEPMusic;
  let T = [];
  const later = (f, ms) => T.push(setTimeout(f, RM ? 0 : ms));
  const clearT = () => {
    T.forEach(clearTimeout);
    T = [];
  };
  const lbl = (t, sub = "") => {
    $("#fmlbl").innerHTML = esc(t).replace(/\p{Extended_Pictographic}️?/gu, '<span class="fm-emo">$&</span>');
    $("#fmsub").innerHTML = sub;
    $("#fmlbl").classList.remove("pop");
    void $("#fmlbl").offsetWidth;
    $("#fmlbl").classList.add("pop");
  };
  // fresh = barusan dihitung: kartu semua orang -> sorotan jalan dari nama ke nama -> berhenti di FMVP -> kartu juara
  const show = (fresh) => {
    const res = st.res;
    if (!res) return;
    clearT();
    O.classList.remove("won", "spin");
    FX.openOv(O, fx);
    fx.rate(0);
    M()?.jogetStart(null, SONG);
    if (!fresh || RM) return reveal(res, fresh);
    const grid = PEOPLE.slice(); // urutan daftar peserta (bukan urutan poin, biar deg-degan)
    $("#fmstage").innerHTML = `<div class="fm-grid">${grid
      .map((p, i) => `<div class="fm-c" data-n="${esc(p)}" style="--i:${i}">${av(p)}<b>${esc(p)}</b><small>??? poin</small></div>`)
      .join("")}<span class="fm-spot" aria-hidden="true"></span></div>`;
    lbl("👑 MENCARI FMVP…", `Poin ${res.games.filter((g) => g.state !== "idle").length} game dijumlahin buat ${PEOPLE.length} orang`);
    later(() => spin(res), 2600);
  };
  const spin = (res) => {
    const cells = [...$("#fmstage").querySelectorAll(".fm-c")],
      spot = $("#fmstage .fm-spot"),
      tie = res.tied.length > 1,
      pool = tie ? cells.filter((c) => res.tied.includes(c.dataset.n)) : cells,
      wi = pool.findIndex((c) => c.dataset.n === res.win);
    O.classList.add("spin");
    if (tie) {
      const top = res.rows[0].t;
      cells.forEach((c) => c.classList.toggle("out", !res.tied.includes(c.dataset.n)));
      pool.forEach((c) => (c.querySelector("small").textContent = `${top} poin`));
      lbl("😱 SERI DI PUNCAK!", `<b>${res.tied.map(esc).join(", ")}</b> sama-sama <b>${top} poin</b> · diundi 🎲`);
    } else lbl("🔦 SIAPA FMVP-NYA?", "Sorotan jalan… berhentinya di total poin paling tinggi");
    // sorotan pasti berhenti di pemenang: jumlah langkah = putaran penuh + posisi pemenang
    const laps = tie ? Math.max(5, Math.ceil(24 / pool.length)) : 3,
      total = pool.length * laps + wi + 1;
    let k = 0;
    const move = (c, dur) => {
      cells.forEach((x) => x.classList.remove("hl"));
      c.classList.add("hl");
      spot.style.transition = `transform ${dur}ms cubic-bezier(.3,.7,.3,1), width ${dur}ms, height ${dur}ms`;
      spot.style.width = c.offsetWidth + "px";
      spot.style.height = c.offsetHeight + "px";
      spot.style.transform = `translate(${c.offsetLeft}px, ${c.offsetTop}px)`;
      spot.classList.add("on");
    };
    const step = () => {
      const left = total - k,
        dur = 70 + Math.max(0, 14 - left) ** 2 * 3.2;
      move(pool[k % pool.length], Math.min(dur, 420));
      k++;
      if (k < total) return later(step, dur);
      // berhenti
      later(() => {
        const c = pool[wi];
        c.classList.add("got");
        cells.forEach((x) => x !== c && x.classList.add("out"));
        fx.burst(4);
        lbl("👑 KETEMU!", "");
        later(() => reveal(res, true), 1500);
      }, 500);
    };
    step();
  };
  const reveal = (res, fresh) => {
    clearT();
    O.classList.remove("spin");
    O.classList.add("won");
    const w = res.rows.find((x) => x.p === res.win),
      others = res.rows.filter((x) => x.p !== res.win),
      gsUsed = res.games;
    let rank = 1,
      prev = w.t;
    const rk = others
      .map((r, i) => {
        if (r.t !== prev) rank = i + 2;
        prev = r.t;
        return `<li style="--i:${i}"><i>${rank}</i>${av(r.p)}<b>${esc(r.p)}</b><em>${r.t}</em></li>`;
      })
      .join("");
    lbl("👑 FMVP 2026 👑", "");
    $("#fmstage").innerHTML = `<div class="fm-win">
        <div class="fm-wcard">
          <span class="fm-rays" aria-hidden="true"></span>
          <span class="fm-crown" aria-hidden="true">👑</span>
          ${av(w.p, "fm-wav")}
          <small>Finalis MVP</small>
          <h2 class="fm-wn">${esc(w.p)}</h2>
          <div class="fm-wt"><b data-to="${w.t}">${fresh && !RM ? 0 : w.t}</b> <span>total poin</span></div>
          <div class="fm-brk">${GAMES.map((g, k) => `<span class="${gsUsed[k].state}" style="--i:${k}"><i>${g.e}</i><small>${g.s}</small><b>${w.v[k]}</b></span>`).join("")}</div>
          <div class="fm-prize"><span>💰</span><b>${PRIZE}</b></div>
          ${res.tied.length > 1 ? `<p class="fm-tie">🎲 Seri ${w.t} poin sama ${res.tied.filter((p) => p !== w.p).map(esc).join(", ")}, menang undian</p>` : ""}
        </div>
        <div class="fm-side">
          <h4>Klasemen lengkap</h4>
          <ol class="fm-rkl">${rk}</ol>
          <p class="fm-asof">Dihitung ${new Date(res.at).toLocaleString("id-ID", { weekday: "short", hour: "2-digit", minute: "2-digit" })} · ${gsUsed
            .map((g, k) => `${GAMES[k].e} ${g.state === "done" ? "✓" : g.state === "run" ? "⏳" : "✗"}`)
            .join(" ")}${st.n > 1 ? ` · dihitung ke-${st.n}` : ""}</p>
        </div>
      </div>`;
    fx.rate(900);
    fx.burst(8);
    // angka total naik dari 0
    const b = $("#fmstage .fm-wt b");
    if (fresh && !RM) {
      const to = w.t,
        t0 = performance.now(),
        dur = 1600;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        b.textContent = Math.round(to * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      later(() => fx.burst(10), 1700);
    }
  };
  addEventListener("resize", () => {
    const c = $("#fmstage .fm-c.got") || $("#fmstage .fm-c.hl"),
      spot = $("#fmstage .fm-spot");
    if (!c || !spot) return;
    spot.style.transition = "none";
    spot.style.width = c.offsetWidth + "px";
    spot.style.height = c.offsetHeight + "px";
    spot.style.transform = `translate(${c.offsetLeft}px, ${c.offsetTop}px)`;
  });
  const close = () => {
    clearT();
    M()?.jogetEnd();
    FX.closeOv(O, fx);
  };
  $("#fmx").addEventListener("click", close);
  addEventListener("keydown", (e) => e.key === "Escape" && !O.hidden && close());
  // kartu juara: klik = kembang api lagi
  $("#fmstage").addEventListener("click", (e) => {
    const c = e.target.closest(".fm-wcard");
    if (!c) return;
    const r = c.getBoundingClientRect();
    Y.burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 24, 120);
    fx.burst(3);
  });

  render(true);
})();
