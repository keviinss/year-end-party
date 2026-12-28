// FMVP (Finalis MVP): tiap game poinnya diubah jadi POIN PERINGKAT (juara 1 = 11, peringkat 2 = 10, ... terakhir = 1),
// poin peringkat 4 game dijumlahin, total tertinggi dapet Rp200.000. Jadi bobot tiap game sama
// (Siapa Pintar yang poinnya gede nggak mendominasi) & poin minus nggak bikin tenggelam (yang dipakai urutannya).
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
    SEC_K = "yep-fmvp-secret",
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
  const N = PEOPLE.length; // juara 1 dapet N poin peringkat (11), terakhir 1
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
      // out = yang nggak ikut main game ini (cuma Siapa Pintar yang bisa: nggak join dari HP)
      const who = Array.isArray(s?.who) ? s.who : null;
      const out = who ? PEOPLE.filter((p) => !who.includes(p)) : [];
      return { ...g, ready: s ? s.ready !== false : true, state: s?.state || "idle", info: s?.info || "Belum mulai", pt, out };
    });
  // poin peringkat 1 game: urut dari poin game itu (minus juga cuma diurutin). Seri = sama-sama dapet peringkat
  // paling atas di antara mereka, yang di bawahnya lompat (kayak klasemen olahraga). Yang nggak ikut main =
  // peringkat paling bawah. Game yang belum mulai = 0 semua
  const rankPts = (g) => {
    const rp = {};
    // belum mulai, atau poinnya belum kebaca (bank soal Siapa Pintar belum kebuka di laptop ini) = 0 semua
    if (g.state === "idle" || g.ready === false) {
      PEOPLE.forEach((p) => (rp[p] = 0));
      return rp;
    }
    const inn = PEOPLE.filter((p) => !g.out.includes(p));
    if (!inn.length) {
      PEOPLE.forEach((p) => (rp[p] = 0)); // nggak ada yang ikut main
      return rp;
    }
    PEOPLE.forEach((p) => {
      const rank = g.out.includes(p) ? inn.length + 1 : 1 + inn.filter((q) => g.pt[q] > g.pt[p]).length;
      rp[p] = N + 1 - rank;
    });
    return rp;
  };
  // juara 1 tiap game = poin tertinggi di game itu (seri di puncak = juara 1 semua).
  // Game yang belum mulai / semua masih 0 poin = belum ada juaranya
  const champsOf = (rows, gs) =>
    GAMES.map((g, k) => {
      if (gs[k].state === "idle") return [];
      const inn = rows.filter((r) => !gs[k].out.includes(r.p));
      if (!inn.length) return [];
      const m = Math.max(...inn.map((r) => r.v[k]));
      return m > 0 ? inn.filter((r) => r.v[k] === m).map((r) => r.p) : [];
    });
  const withJ = (rows, gs) => {
    const ch = champsOf(rows, gs);
    return rows.map((r) => ({ ...r, j: ch.filter((c) => c.includes(r.p)).length }));
  };
  // urutan: total poin -> paling sering juara 1 -> poin Siapa Pintar -> urutan daftar peserta (cuma buat tampilan)
  const cmp = (a, b) => b.t - a.t || b.j - a.j || b.v[0] - a.v[0] || idx(a.p) - idx(b.p);
  const same = (a, b) => a.t === b.t && a.j === b.j && a.v[0] === b.v[0];
  // klasemen: v = poin asli tiap game, r = poin peringkat tiap game, total = jumlah poin peringkat
  const table = (gs) => {
    const rp = gs.map(rankPts);
    return withJ(
      PEOPLE.map((p) => {
        const r = rp.map((x) => x[p]);
        return { p, v: gs.map((g) => g.pt[p]), r, t: r.reduce((a, b) => a + b, 0) };
      }),
      gs,
    ).sort(cmp);
  };
  // siapa FMVP: total tertinggi. Kalau seri: 1) paling sering juara 1 game, 2) poin Siapa Pintar, 3) baru diundi
  const decide = (rows) => {
    const r = rows.slice().sort(cmp),
      tot = r.filter((x) => x.t === r[0].t),
      names = (a) => a.map((x) => x.p);
    if (tot.length === 1) return { how: "total", tot: names(tot), j: null, kz: null, pool: names(tot) };
    const mj = Math.max(...tot.map((x) => x.j)),
      pj = tot.filter((x) => x.j === mj);
    if (pj.length === 1) return { how: "juara", tot: names(tot), j: names(pj), kz: null, pool: names(pj) };
    const mk = Math.max(...pj.map((x) => x.v[0])),
      pk = pj.filter((x) => x.v[0] === mk);
    return { how: pk.length === 1 ? "kz" : "undian", tot: names(tot), j: names(pj), kz: names(pk), pool: names(pk) };
  };

  // hasil tersimpan wajib konsisten: 11 orang beda-beda, total = jumlah 4 game, pemenang = total tertinggi,
  // daftar seri = persis semua yang totalnya tertinggi. Kalau nggak (data rusak / diutak-atik) = dibuang
  const okRes = (r) => {
    try {
      if (!r || typeof r !== "object" || !Number.isFinite(r.at)) return false;
      const okOut = (o) => Array.isArray(o) && o.every((p) => PEOPLE.includes(p)) && new Set(o).size === o.length;
      if (!Array.isArray(r.games) || r.games.length !== GAMES.length || !r.games.every((g) => g && ["idle", "run", "done"].includes(g.state) && typeof g.info === "string" && okOut(g.out)))
        return false;
      if (!Array.isArray(r.rows) || r.rows.length !== PEOPLE.length || new Set(r.rows.map((x) => x && x.p)).size !== PEOPLE.length) return false;
      const okRow = (x) =>
        PEOPLE.includes(x.p) &&
        [x.v, x.r].every((a) => Array.isArray(a) && a.length === GAMES.length && a.every(Number.isInteger)) &&
        x.r.reduce((a, b) => a + b, 0) === x.t;
      if (!r.rows.every(okRow)) return false;
      // poin peringkat, jumlah juara 1 & penentu seri dihitung ulang dari poin asli, harus sama persis
      const gs2 = r.games.map((g, k) => ({ state: g.state, out: g.out, pt: Object.fromEntries(r.rows.map((x) => [x.p, x.v[k]])) })),
        rp = gs2.map(rankPts);
      if (!r.rows.every((x) => x.r.every((v, k) => v === rp[k][x.p]))) return false;
      const re = withJ(r.rows.map(({ p, v, r: rr, t }) => ({ p, v, r: rr, t })), gs2);
      if (!re.every((x, i) => r.rows[i].j === x.j)) return false;
      const d = decide(re),
        eq = (a, b) => (a === null ? b === null : Array.isArray(b) && a.length === b.length && a.every((p) => b.includes(p)));
      const tb = r.tb || {};
      return tb.how === d.how && eq(d.tot, tb.tot) && eq(d.j, tb.j) && eq(d.kz, tb.kz) && eq(d.pool, r.tied) && d.pool.includes(r.win);
    } catch (e) {
      return false;
    }
  };
  const load = () => {
    const v = store.get(KEY, null),
      o = v && typeof v === "object" ? v : {};
    const res = okRes(o.res) ? o.res : null;
    // n = udah dihitung berapa kali, cuma berarti kalau ada hasilnya (hasil dibuang = mulai dari 0 lagi)
    return { res, n: res && Number.isInteger(o.n) && o.n >= 1 ? o.n : 0 };
  };
  let st = load();
  const save = () => store.set(KEY, st);
  // hasil yang tersimpan nggak valid (format lama / rusak) = dibersihin juga dari penyimpanan, biar nggak nyangkut di tempat lain
  if (store.get(KEY, null)?.res && !st.res) save();
  // buat Mode TV (js/live.js): pemenang yang udah dicek valid, bukan baca mentah dari penyimpanan
  window.YEPFmvp = { win: () => load().res?.win || null };

  // ---------- klasemen live ----------
  let open = store.get(OPEN_K, "") === LOCK_H,
    secret = store.get(SEC_K, true) !== false, // mode rahasia: total & urutan disembunyiin sampai FMVP diumumin
    lastSig = "",
    prevT = {};
  $("#fmgh").innerHTML = GAMES.map((g) => `<span title="${g.n}">${g.e}</span>`).join("");
  const render = (force) => {
    const gs = games(),
      rows = table(gs),
      sig = JSON.stringify([gs.map((g) => [g.state, g.info, g.ready, g.pt, g.out]), !!st.res, st.n, open, secret]);
    if (sig === lastSig && !force) return;
    lastSig = sig;
    const any = rows.some((r) => r.v.some((x) => x !== 0)),
      nDone = gs.filter((g) => g.state === "done").length,
      hide = secret && !st.res,
      top = rows[0].t,
      vis = hide ? rows.slice().sort((a, b) => idx(a.p) - idx(b.p)) : rows;
    $("#fm").classList.toggle("secret", hide);
    $("#fmth").textContent = hide ? "Total 🔒" : "Total";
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
    box.innerHTML = vis
      .map((r, i) => {
        if (!prev || !same(r, prev)) rank = i + 1;
        prev = r;
        const lead = !hide && any && same(r, rows[0]),
          up = !hide && prevT[r.p] != null && r.t !== prevT[r.p] ? r.t - prevT[r.p] : 0,
          w = !hide && top > 0 ? Math.max(0, (r.t / top) * 100) : 0;
        return `<li data-n="${esc(r.p)}" class="${lead ? "fm-lead" : ""}" style="--w:${w}%">
          <span class="fm-rk">${hide ? "?" : lead ? "👑" : rank}</span>
          ${av(r.p)}
          <span class="fm-nm">${esc(r.p)}${!hide && r.j ? `<small class="fm-j" title="Juara 1 di ${r.j} game">🥇${r.j > 1 ? `×${r.j}` : ""}</small>` : ""}</span>
          <span class="fm-v">${r.v
            .map((x, k) =>
              // mode rahasia: poin per game juga ditutup (kalau kelihatan, totalnya tinggal dijumlah sendiri)
              hide
                ? `<span title="${GAMES[k].n}: rahasia"><i>${GAMES[k].e}</i><b>?</b></span>`
                : gs[k].state === "idle"
                  ? `<span class="idle" title="${GAMES[k].n}: belum mulai"><i>${GAMES[k].e}</i><b>–</b></span>`
                  : !gs[k].ready
                    ? `<span class="idle" title="${GAMES[k].n}: poin belum kebaca (bank soal belum kebuka di laptop ini)"><i>${GAMES[k].e}</i><b>⚠️</b></span>`
                  : `<span class="${r.r[k] === N ? "top" : ""}${x < 0 ? " neg" : ""}" title="${GAMES[k].n}: ${gs[k].out.includes(r.p) ? "nggak ikut main" : `${x} poin`} · peringkat ${N + 1 - r.r[k]} → ${r.r[k]} poin FMVP"><i>${GAMES[k].e}</i><b>${r.r[k]}</b><small>${gs[k].out.includes(r.p) ? "absen" : x}</small></span>`,
            )
            .join("")}</span>
          <b class="fm-t">${hide ? "???" : r.t}${up ? `<em class="${up > 0 ? "u" : "d"}">${sgn(up)}</em>` : ""}</b>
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
      $("#fmbanner").innerHTML = `${av(res.win)}<div><small>👑 FMVP ${st.n > 1 ? `· dihitung ke-${st.n}` : ""}</small><b>${esc(res.win)}</b><span>${w.t} poin FMVP · ${res.games.filter((g) => g.state === "done").length}/4 game selesai pas dihitung</span></div><em>💰 ${PRIZE}</em>`;
    }
    $("#fmgo").textContent = res ? "👑 Lihat FMVP" : "👑 Cari FMVP";
    $("#fmreset").hidden = !res;
    $("#fmclear").hidden = !res;
    $("#fmrelock").hidden = !open;
    $("#fmsecret").hidden = !open || !!res;
    $("#fmsecret").textContent = secret ? "👁 Tampilkan total" : "🙈 Rahasiakan total";
    $("#fmmsg").textContent = res
      ? `Hasil FMVP udah dikunci (${new Date(res.at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}). Klasemen di atas tetap live; kalau mau pakai poin terbaru, host tekan ↺ Hitung ulang.`
      : hide
        ? `🙈 Mode rahasia: poin, total & urutan disembunyiin biar nggak ketauan duluan, kebuka pas FMVP diumumin. ${nDone}/4 game selesai.`
        : !any
          ? "Belum ada poin. Klasemen ini otomatis ke-update begitu game mulai jalan 🔴"
          : `${nDone}/4 game selesai · klasemen live, tiap poin berubah langsung ikut ke-update. 🥇 = juara 1 di game itu.`;
  };
  setInterval(render, 1000);
  addEventListener("storage", (e) => {
    if (e.key === KEY || e.key === null) st = load();
    if (e.key === OPEN_K || e.key === null) open = store.get(OPEN_K, "") === LOCK_H;
    if (e.key === SEC_K || e.key === null) secret = store.get(SEC_K, true) !== false;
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
  $("#fmsecret").addEventListener("click", () =>
    needPw(() => {
      secret = !secret;
      store.set(SEC_K, secret);
      render(true);
    }),
  );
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
    const old = redo && st.res ? st.res.rows.find((x) => x.p === st.res.win) : null,
      oldNote = old
        ? `<p class="fm-askp fm-redo">↺ <b>Hitung ulang:</b> hasil lama (<b>${esc(old.p)}</b>, ${old.t} poin FMVP) bakal <b>diganti</b> sama hasil baru dari poin sekarang. Kalau batal, hasil lama tetap.</p>`
        : "";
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
    if (!rows.some((r) => r.v.some((x) => x !== 0)))
      return ask("🤔 Belum ada poin", `<p class="fm-askp">Semua game masih 0 poin. Main dulu minimal 1 game ya.${redo ? " Hasil FMVP lama tetap dipakai." : ""}</p>`, "", null);
    const left = gs.filter((g) => g.state !== "done");
    if (left.length)
      return ask(
        `⚠️ ${left.length} game belum selesai`,
        `${oldNote}${gameList(gs)}<p class="fm-askp">Kalau dihitung <b>sekarang</b>, poin game yang belum selesai dipakai <b>apa adanya</b> (yang belum mulai = 0) &amp; hasilnya langsung <b>dikunci</b>. Mau hitung sekarang atau selesaiin semua game dulu?</p>`,
        "👑 Tetap hitung sekarang",
        run,
      );
    ask(redo ? "↺ Hitung ulang FMVP?" : "👑 Umumkan FMVP?", `${oldNote}${gameList(gs)}<p class="fm-askp">Semua game selesai ✓. Pemenangnya langsung dihitung &amp; <b>dikunci</b>, terus diumumin di layar.</p>`, redo ? "↺ Hitung ulang sekarang" : "👑 Hitung & umumkan", run);
    $("#fmaskno").textContent = "Batal";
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
      d = decide(rows),
      win = d.pool.length > 1 ? d.pool[rnd(d.pool.length)] : d.pool[0];
    st.n += 1;
    st.res = {
      at: Date.now(),
      games: gs.map((g) => ({ id: g.id, state: g.state, info: g.info, out: g.out })),
      rows,
      tb: { how: d.how, tot: d.tot, j: d.j, kz: d.kz },
      tied: d.pool,
      win,
    };
    save();
    render(true);
    show(true);
  };
  $("#fmgo").addEventListener("click", () => (st.res ? show(false) : needPw(() => tryAnnounce(false))));
  $("#fmreset").addEventListener("click", () => st.res && needPw(() => st.res && tryAnnounce(true)));
  // reset: hapus pemenang & hitungan, FMVP balik ke awal (poin di tiap game nggak disentuh)
  $("#fmclear").addEventListener("click", () =>
    needPw(() => {
      const res = st.res;
      if (!res) return;
      const w = res.rows.find((x) => x.p === res.win);
      ask(
        "🗑 Reset FMVP?",
        `<p class="fm-askp fm-redo">Pemenang FMVP sekarang (<b>${esc(w.p)}</b>, ${w.t} poin FMVP${st.n > 1 ? `, dihitung ke-${st.n}` : ""}) bakal <b>dihapus</b> &amp; FMVP balik ke awal (belum ada pemenang).</p><p class="fm-askp">Poin di tiap game <b>nggak</b> ikut kehapus, klasemen tetap ngambil poin live dari game. Buat nolin poin, reset di game-nya masing-masing.</p>`,
        "🗑 Ya, reset",
        () => {
          st = { res: null, n: 0 };
          save();
          render(true);
        },
      );
      $("#fmaskno").textContent = "Batal";
    }),
  );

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
    lbl("👑 MENCARI FMVP…", `Poin peringkat ${res.games.filter((g) => g.state !== "idle").length} game dijumlahin buat ${PEOPLE.length} orang`);
    later(() => spin(res), 2600);
  };
  const spin = (res) => {
    const cells = [...$("#fmstage").querySelectorAll(".fm-c")],
      spot = $("#fmstage .fm-spot"),
      tb = res.tb,
      byP = Object.fromEntries(res.rows.map((r) => [r.p, r])),
      cell = (n) => cells.find((c) => c.dataset.n === n),
      dim = (keep) => cells.forEach((c) => c.classList.toggle("out", !keep.includes(c.dataset.n))),
      small = (names, f) => names.forEach((n) => (cell(n).querySelector("small").textContent = f(byP[n]))),
      list = (a) => a.map(esc).join(", ");
    O.classList.add("spin");
    const move = (c, dur) => {
      cells.forEach((x) => x.classList.remove("hl"));
      c.classList.add("hl");
      spot.style.transition = `transform ${dur}ms cubic-bezier(.3,.7,.3,1), width ${dur}ms, height ${dur}ms`;
      spot.style.width = c.offsetWidth + "px";
      spot.style.height = c.offsetHeight + "px";
      spot.style.transform = `translate(${c.offsetLeft}px, ${c.offsetTop}px)`;
      spot.classList.add("on");
    };
    const got = () => {
      const c = cell(res.win);
      move(c, 300);
      c.classList.add("got");
      cells.forEach((x) => x !== c && x.classList.add("out"));
      fx.burst(4);
      lbl("👑 KETEMU!", "");
      later(() => reveal(res, true), 1500);
    };
    // sorotan jalan muter di `names` & pasti berhenti di pemenang: langkah = putaran penuh + posisi pemenang
    const roll = (names, laps) => {
      const pool = names.map(cell),
        wi = names.indexOf(res.win),
        total = pool.length * laps + wi + 1;
      let k = 0;
      const step = () => {
        const left = total - k,
          dur = 70 + Math.max(0, 14 - left) ** 2 * 3.2;
        move(pool[k % pool.length], Math.min(dur, 420));
        k++;
        if (k < total) return later(step, dur);
        later(got, 500);
      };
      step();
    };
    if (tb.how === "total") {
      lbl("🔦 SIAPA FMVP-NYA?", "Sorotan jalan… berhentinya di total poin FMVP paling tinggi");
      return roll(PEOPLE.filter((p) => cell(p)), 3);
    }
    // seri di puncak: tunjukin penentunya satu-satu
    const top = byP[tb.tot[0]].t,
      ord = (a) => PEOPLE.filter((p) => a.includes(p)),
      SEG = 3200;
    dim(tb.tot);
    small(tb.tot, (r) => `${r.t} poin`);
    lbl("😱 SERI DI PUNCAK!", `<b>${list(ord(tb.tot))}</b> sama-sama <b>${top} poin FMVP</b>`);
    let t = SEG;
    const stage = (f) => {
      later(f, t);
      t += SEG;
    };
    stage(() => {
      small(tb.tot, (r) => `🥇 ${r.j}× juara 1`);
      lbl("🥇 PENENTU 1", "Siapa yang paling sering <b>juara 1</b> di game?");
      later(() => dim(tb.j || tb.pool), 1600);
    });
    if (tb.how === "juara") return stage(got);
    stage(() => {
      small(tb.j, (r) => `🧠 ${r.v[0]} poin`);
      lbl("🧠 PENENTU 2", `${tb.j.length < tb.tot.length ? "Masih seri! " : "Juara 1-nya sama banyak! "}Lihat poin <b>Siapa Pintar</b>`);
      later(() => dim(tb.kz), 1600);
    });
    if (tb.how === "kz") return stage(got);
    stage(() => {
      lbl("🎲 MASIH SERI, DIUNDI!", `<b>${list(ord(res.tied))}</b> sama semua · acakan adil`);
      roll(ord(res.tied), Math.max(5, Math.ceil(24 / res.tied.length)));
    });
  };
  const reveal = (res, fresh) => {
    clearT();
    O.classList.remove("spin");
    O.classList.add("won");
    const w = res.rows.find((x) => x.p === res.win),
      others = res.rows.filter((x) => x.p !== res.win),
      gsUsed = res.games;
    let rank = 1,
      prev = null;
    const rk = others
      .map((r, i) => {
        if (!prev || !same(r, prev)) rank = i + 2;
        prev = r;
        return `<li style="--i:${i}"><i>${rank}</i>${av(r.p)}<b>${esc(r.p)}${r.j ? `<small class="fm-j">🥇${r.j > 1 ? `×${r.j}` : ""}</small>` : ""}</b><em>${r.t}</em></li>`;
      })
      .join("");
    const tb = res.tb,
      lawan = tb.tot.filter((p) => p !== w.p).map(esc).join(", "),
      tieNote =
        tb.how === "juara"
          ? `🥇 Seri ${w.t} poin sama ${lawan}, menang karena paling sering juara 1 (${w.j}×)`
          : tb.how === "kz"
            ? `🧠 Seri ${w.t} poin sama ${lawan}${tb.j.length === tb.tot.length ? ` &amp; juara 1-nya sama banyak` : ""}, menang di poin Siapa Pintar (${w.v[0]})`
            : tb.how === "undian"
              ? `🎲 Seri ${w.t} poin sama ${lawan}, juara 1 &amp; poin Siapa Pintar juga sama, menang undian`
              : "";
    lbl("👑 FMVP 2026 👑", "");
    $("#fmstage").innerHTML = `<div class="fm-win">
        <div class="fm-wcard">
          <span class="fm-rays" aria-hidden="true"></span>
          <span class="fm-crown" aria-hidden="true">👑</span>
          ${av(w.p, "fm-wav")}
          <small>Finalis MVP</small>
          <h2 class="fm-wn">${esc(w.p)}</h2>
          <div class="fm-wt"><b data-to="${w.t}">${fresh && !RM ? 0 : w.t}</b> <span>poin FMVP</span></div>
          <div class="fm-brk">${GAMES.map((g, k) => `<span class="${gsUsed[k].state}" style="--i:${k}" title="${g.n}: ${w.v[k]} poin · peringkat ${N + 1 - w.r[k]}"><i>${g.e}</i><small>${g.s}</small><b>${w.r[k]}</b><small>${gsUsed[k].state === "idle" ? "belum main" : (gsUsed[k].out || []).includes(w.p) ? "absen" : `${w.v[k]} poin`}</small></span>`).join("")}</div>
          <div class="fm-prize"><span>💰</span><b>${PRIZE}</b></div>
          ${tieNote ? `<p class="fm-tie">${tieNote}</p>` : ""}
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
