// Siapa Pintar: kuis 50 soal campur kategori, semua main sendiri-sendiri, jawab A/B/C/D dari HP (kuis.html).
// Gampang +1, sedang +2, susah +4, salah -1, nggak jawab 0. Poin terbanyak juara (dapet Rp50.000), paling bawah kena hukuman dandan + story IG.
// Monitor ini wasitnya: ngirim soal, nunggu semua HP siap, buka soal serentak, nutup pas waktu habis, ngitung poin.
// Anti curang:
// - bank soal terenkripsi (js/kuis-data.js), cuma kebuka pakai password host -> jawaban nggak bisa diintip dari source
// - HP cuma dapet teks soal & pilihan, kunci jawabannya baru dikirim setelah waktu habis
// - urutan A/B/C/D beda di tiap HP (nggak bisa nyontek "B" tetangga)
// - HP pindah tab / aplikasi: semua dibekukan + jawaban dia buat soal itu hangus
(() => {
  const Y = window.YEP;
  if (!Y || !document.getElementById("kz")) return;
  const { $, esc, store, face, NCOL } = Y;
  const PEOPLE = Y.PEOPLE.slice();
  const idx = (n) => PEOPLE.indexOf(n);
  const KEY = "yep-kuis",
    PLAY = 50,
    MIX = { 1: 17, 2: 17, 3: 16 }, // jumlah soal per level tiap game
    LV = { 1: { n: "Gampang", p: 1, c: "e" }, 2: { n: "Sedang", p: 2, c: "m" }, 3: { n: "Susah", p: 4, c: "h" } },
    WRONG = -1,
    STREAK = 5, // bener beruntun segini -> nama nyala merah + api di klasemen
    REVEAL_MS = 5000, // lama jawaban + poin ditampilin sebelum soal berikutnya jalan sendiri
    SECS = 10, // waktu jawab tiap soal (detik), sama buat semua
    BREAK_AT = 25, // habis soal ke-25: coffee break
    BREAK_MS = 15 * 60000; // 15 menit, lanjut sendiri pas waktunya habis (atau host tekan "Lanjut sekarang")
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // angka acak adil (crypto, tanpa bias)
  const rnd = (n) => {
    if (!window.crypto?.getRandomValues) return (Math.random() * n) | 0;
    const a = new Uint32Array(1),
      lim = Math.floor(0x100000000 / n) * n;
    do crypto.getRandomValues(a);
    while (a[0] >= lim);
    return a[0] % n;
  };
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const clamp = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)));

  // ---------- bank soal (terenkripsi) ----------
  const E = window.YEP_KUIS;
  let BANK = null; // [kategori, level, soal, [benar, salah, salah, salah], gambar?]
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const toB64 = (u) => btoa(String.fromCharCode(...u));
  const keyFrom = async (pw) => {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: b64(E.salt), iterations: E.it }, base, 256));
  };
  const openBank = async (raw) => {
    const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(E.iv) }, k, b64(E.ct))));
    if (!d || !Array.isArray(d.q) || d.q.length < PLAY) throw new Error("bank");
    return d.q;
  };
  const KK = "yep-kz-key";

  // ---------- state ----------
  const PRIZE = "Hadiah uang tunai Rp50.000 💸";
  const RULES = [
    "<i>👗</i><span>Pakai <b>daster, kerudung &amp; lipstik</b> di bibir sampai <b>game #4 selesai</b></span>",
    "<i>📱</i><span>Wajib <b>story IG</b>: video sambil bilang <q>Aku kalah game Siapa Pintar</q></span>",
    "<i>🚫</i><span><b>Bukan Close Friends</b> &amp; <b>nggak boleh dihapus</b>, biarin hilang sendiri 24 jam</span>",
  ];
  const blank = () => ({ gid: "", ids: [], perm: [], cur: -1, ph: "lobby", players: [], ans: [], secs: SECS, champ: null, final: null, hold: false, rem: 0, seen: false, go: 0, end: 0 });
  let st = Object.assign(blank(), store.get(KEY, {}) || {});
  st.secs = SECS;
  const save = () => store.set(KEY, st);

  // pilih 50 soal: 17 gampang, 17 sedang, 16 susah, diacak; kategori yang sama nggak nempel berurutan (kalau bisa)
  const deal = () => {
    const by = { 1: [], 2: [], 3: [] };
    BANK.forEach((q, i) => by[q[1]] && by[q[1]].push(i));
    let pick = [];
    for (const l of [1, 2, 3]) pick = pick.concat(shuffle(by[l]).slice(0, MIX[l]));
    let best = null,
      bs = Infinity;
    for (let t = 0; t < 60; t++) {
      const o = shuffle(pick);
      let s = 0;
      for (let i = 1; i < o.length; i++) if (BANK[o[i]][0] === BANK[o[i - 1]][0]) s++;
      if (s < bs) {
        bs = s;
        best = o;
      }
      if (!s) break;
    }
    return best;
  };
  const Q = (i) => BANK && BANK[st.ids[i]];
  const opts = (i) => st.perm[i].map((k) => Q(i)[3][k]); // urutan pilihan versi monitor
  const correct = (i) => st.perm[i].indexOf(0); // posisi jawaban bener di urutan itu
  const lvPts = (i) => LV[Q(i)[1]].p;
  const revealed = () => (st.ph === "reveal" || st.ph === "done" || st.ph === "break" ? st.cur + 1 : Math.max(0, st.cur));
  const delta = (i, p) => {
    const a = (st.ans[i] || {})[p];
    if (a == null || a === "v") return 0;
    return a === correct(i) ? lvPts(i) : WRONG;
  };
  const points = () => {
    const pt = Object.fromEntries(st.players.map((p) => [p, 0]));
    if (!BANK) return pt;
    for (let i = 0; i < revealed(); i++) st.players.forEach((p) => (pt[p] += delta(i, p)));
    return pt;
  };
  // buat FMVP (js/fmvp.js): poin persis sama kayak klasemen game ini. ready = bank soal udah kebuka
  // (tanpa bank soal poinnya belum bisa dihitung, FMVP nolak ngitung game ini)
  (window.YEPScores ||= {}).kz = () => ({
    ready: !!BANK || st.ph === "lobby",
    pt: points(),
    who: st.players.slice(), // yang nggak join = nggak ikut main (peringkat paling bawah di FMVP)
    state: st.ph === "lobby" ? "idle" : st.ph === "done" ? "done" : "run",
    info: st.ph === "lobby" ? "Belum mulai" : st.ph === "done" ? "Selesai" : `Soal ${Math.min(PLAY, revealed())} / ${PLAY}`,
  });
  // streak: berapa soal terakhir dijawab bener beruntun (salah / nggak jawab / hangus = putus)
  const streakAt = (n, p) => {
    let k = 0;
    for (let i = n - 1; i >= 0 && delta(i, p) > 0; i--) k++;
    return k;
  };
  const streaks = () => (BANK ? Object.fromEntries(st.players.map((p) => [p, streakAt(revealed(), p)])) : {});
  const fire = (k) => (k >= STREAK ? `<span class="kz-fire" title="${k}x bener beruntun">🔥${k}</span>` : "");
  // paling bawah (buat layar hukuman, format sama kayak estafet). Juara 1 nggak mungkin kena hukuman
  const bottom = () => {
    const pt = points(),
      asc = st.players.filter((p) => p !== st.champ).sort((x, y) => pt[x] - pt[y]),
      cut = pt[asc[0]],
      sure = asc.filter((p) => pt[p] < cut),
      tied = asc.filter((p) => pt[p] === cut);
    return { pt, cut, sure, tied, need: 1 - sure.length };
  };

  // ---------- jalannya soal ----------
  let ready = new Set(), // HP yang udah nerima soal ini & siap
    away = new Map(), // nama -> sejak kapan keluar dari kuis (pindah tab / aplikasi)
    goAt = 0,
    endAt = 0,
    forgiven = new Set(), // yang dimaafin host ("lanjut aja tanpa nunggu") buat soal ini
    waitAt = 0,
    revAt = 0,
    lastMove = null;
  // monitor di-refresh pas soal lagi jalan: lanjut dengan jam yang sama (jawaban yang udah masuk tetap)
  if (st.ph === "go") {
    goAt = st.go || 0;
    endAt = st.end || 0;
    if (!endAt) st.ph = "wait";
  }
  // di-refresh pas jawaban lagi ditampilin: tampilin lagi penuh (jangan langsung lompat ke soal berikutnya)
  if (st.ph === "reveal") revAt = Date.now();
  const lagMax = () =>
    Math.max(0, ...st.players.filter((p) => online(p) && owner[p].hi >= 0 && Date.now() - (owner[p].pt || 0) < 90000).map((p) => owner[p].hi / 2));
  const goMs = () => clamp(lagMax() + 900, 1500, 3500); // jeda sebelum soal kebuka serentak
  const graceMs = () => clamp(lagMax() + 500, 700, 2500); // jawaban yang lagi di jalan masih diterima
  const awayNow = () => [...away.keys()].filter((p) => st.players.includes(p) && online(p));
  const frozen = () => (st.ph === "wait" || st.ph === "go") && awayNow().length > 0;
  // monitor baru nyala / di-refresh: kasih waktu semua HP lapor dulu sebelum mutusin "semua siap / semua udah jawab"
  let connAt = 0;
  const settled = () => connAt && Date.now() - connAt > 4000;
  const need = () => st.players.filter((p) => online(p));
  const answered = () => Object.keys(st.ans[st.cur] || {}).filter((p) => st.ans[st.cur][p] !== "v");

  const startGame = () => {
    const pl = PEOPLE.filter((p) => owner[p] && online(p));
    if (!BANK || !pl.length) return;
    const ids = deal();
    st = {
      ...blank(),
      gid: Math.random().toString(36).slice(2, 8),
      ids,
      perm: ids.map(() => shuffle([0, 1, 2, 3])),
      players: pl,
      hold: st.hold,
    };
    st.cur = 0;
    toWait();
  };
  const toWait = () => {
    st.ph = "wait";
    st.ans[st.cur] = st.ans[st.cur] || {};
    ready = new Set();
    forgiven = new Set();
    goAt = endAt = st.rem = 0;
    st.seen = false;
    waitAt = Date.now();
    save();
    pub();
    render();
  };
  const openQ = (rem) => {
    st.ph = "go";
    goAt = Date.now() + goMs();
    endAt = goAt + (rem || st.secs * 1000);
    st.rem = 0;
    st.go = goAt;
    st.end = endAt;
    save();
    pub();
    render();
    beep(660, 0.08);
  };
  const reveal = () => {
    if (st.ph !== "go") return;
    st.ph = "reveal";
    revAt = Date.now();
    lastMove = Object.fromEntries(st.players.map((p) => [p, delta(st.cur, p)]));
    save();
    pub();
    render(true);
    beep(880, 0.12);
  };
  const next = () => {
    // setengah jalan: coffee break dulu (sekali aja per game)
    if (st.cur + 1 === BREAK_AT && !st.brkDone && st.cur + 1 < PLAY) {
      st.ph = "break";
      st.brk = Date.now() + BREAK_MS;
      save();
      pub();
      return render();
    }
    if (st.cur + 1 >= PLAY) {
      st.ph = "done";
      save();
      pub();
      return render();
    }
    st.cur++;
    toWait();
  };
  const endBreak = () => {
    if (st.ph !== "break") return;
    st.brkDone = true;
    st.brk = 0;
    st.cur++;
    toWait();
  };
  // detak monitor: buka soal kalau semua siap, tutup pas waktu habis, lanjut otomatis
  setInterval(() => {
    if (!open || !BANK) return;
    const now = Date.now();
    if (st.ph === "wait" && !frozen()) {
      const n = need();
      if (now - waitAt > 1200 && settled() && n.length && n.every((p) => ready.has(p))) openQ(st.rem);
    } else if (st.ph === "go" && !frozen()) {
      if (!st.seen && now >= goAt) {
        st.seen = true;
        save();
      }
      const left = st.players.filter((p) => online(p) && (st.ans[st.cur] || {})[p] == null);
      // waktu habis (+ toleransi sinyal) / semua udah jawab
      // (habis monitor di-refresh, HP belum lapor online: jangan dianggap "semua udah jawab")
      if (now >= endAt + graceMs() || (now >= goAt && !left.length && need().length && settled())) reveal();
    } else if (st.ph === "reveal" && !st.hold && now - revAt >= REVEAL_MS) next();
    else if (st.ph === "break" && now >= st.brk) endBreak();
    // coffee break: musik latar nyala sendiri, selesai break balik kayak semula
    const M = window.YEPMusic;
    if (M) {
      if (st.ph === "break") !M.breakOn("kuis") && M.breakStart("kuis");
      else if (M.breakOn("kuis")) M.breakEnd("kuis");
    }
    tickUI();
  }, 100);

  // HP pindah tab / aplikasi: semua dibekukan, jawaban dia buat soal ini hangus
  const goAway = (p) => {
    if (away.has(p)) return;
    away.set(p, Date.now());
    if (st.ph === "go" || st.ph === "wait") {
      // jawaban hangus kalau soalnya udah sempet kebuka (bukan pas masih "siap-siap" / hitung mundur)
      if (st.ph === "go" && Date.now() >= goAt - 300) st.seen = true;
      if (st.seen && (st.ans[st.cur] || {})[p] == null) {
        st.ans[st.cur] = st.ans[st.cur] || {};
        st.ans[st.cur][p] = "v";
      }
      if (st.ph === "go") {
        // waktu yang tersisa disimpen, nanti dilanjut dari situ
        st.rem = Math.max(1500, Math.min(st.secs * 1000, endAt - Math.max(Date.now(), goAt)));
        st.ph = "wait";
      }
      save();
      beep(300, 0.3, 0.3);
    }
    pub();
    render();
  };
  const comeBack = (p) => {
    if (!away.delete(p)) return;
    if (st.ph === "wait") {
      ready.delete(p);
      waitAt = Date.now() - 600;
    }
    pub();
    render();
  };

  // ---------- render ----------
  const av = (n) => `<span class="av col-${idx(n) % NCOL}">${face(idx(n))}</span>`;
  const sgn = (v) => (v > 0 ? "+" + v : String(v));
  const tagLv = (i) => `<span class="kz-lv ${LV[Q(i)[1]].c}">${LV[Q(i)[1]].n} · +${lvPts(i)}</span>`;
  const head = (i) => `<div class="kz-meta"><span class="kz-no">Soal ${i + 1}/${PLAY}</span><span class="kz-cat">${esc(Q(i)[0])}</span>${tagLv(i)}</div>`;
  const qBody = (i, rev) => {
    const q = Q(i),
      c = correct(i);
    return `${q[4] ? `<div class="kz-img">${esc(q[4])}</div>` : ""}<h2 class="kz-q">${esc(q[2])}</h2>
      <ol class="kz-opts">${opts(i)
        .map((o, k) => `<li class="${rev ? (k === c ? "ok" : "no") : ""}">${esc(o)}${rev && k === c ? " ✓" : ""}</li>`)
        .join("")}</ol>`;
  };
  let rankOrder = [];
  const drawRank = (anim) => {
    const pt = points(),
      list = st.players.length ? st.players : PEOPLE.filter((p) => owner[p]),
      desc = list.slice().sort((a, b) => (pt[b] || 0) - (pt[a] || 0) || idx(a) - idx(b)),
      any = revealed() > 0,
      top = any && desc.length ? pt[desc[0]] : null,
      low = any && desc.length ? pt[desc[desc.length - 1]] : null,
      ul = $("#kzrank"),
      before = {};
    // FLIP: posisi lama dicatat, habis digambar ulang meluncur ke posisi baru (kejar-kejaran naik turun)
    ul.querySelectorAll("li[data-n]").forEach((li) => (before[li.dataset.n] = li.getBoundingClientRect().top));
    const got = new Set(st.ph === "go" || st.ph === "wait" ? answered() : []),
      gone = new Set(awayNow()),
      sk = streaks();
    ul.innerHTML = desc
      .map((p) => {
        const d = st.ph === "reveal" && lastMove ? lastMove[p] : null,
          champ = st.champ === p,
          fin = st.final && st.final.includes(p);
        return `<li data-n="${esc(p)}" class="${any && pt[p] === top ? "top" : ""}${any && desc.length > 1 && pt[p] === low ? " hot" : ""}${champ ? " champ" : ""}${fin ? " out" : ""}${sk[p] >= STREAK ? " streak" : ""}">${av(p)}<span class="est-nm">${esc(p)}${fire(sk[p])}${gone.has(p) ? " 🚪" : got.has(p) ? " ✓" : !online(p) && owner[p] ? " 📵" : ""}</span>${d != null && d !== 0 ? `<span class="kz-d ${d > 0 ? "up" : "down"}">${sgn(d)}</span>` : "<span></span>"}<b class="est-pt">${pt[p] || 0}</b><span>${champ ? "🏆" : fin ? "💄" : ""}</span></li>`;
      })
      .join("");
    if (anim && !RM)
      ul.querySelectorAll("li[data-n]").forEach((li) => {
        const b = before[li.dataset.n];
        if (b == null) return;
        const dy = b - li.getBoundingClientRect().top;
        if (!dy) return;
        li.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.3,1.3,.5,1)" });
      });
    rankOrder = desc;
  };
  const render = (anim) => {
    const s = $("#kzstage");
    $("#kzprog").textContent =
      st.ph === "lobby" ? "Belum mulai" : st.ph === "done" ? "Selesai ✓" : st.ph === "break" ? "☕ Coffee break" : `Soal ${st.cur + 1} / ${PLAY}`;
    $("#kzgo").disabled = !st.champ || st.players.length < 2;
    $("#kzgo").title = !st.champ ? "Umumkan juara dulu, baru yang kalah" : "";
    $("#kzchamp").disabled = st.ph === "lobby" || !st.players.length;
    $("#kzchamp").title = st.ph !== "done" && st.ph !== "lobby" ? "Bisa sebelum soal habis: kuis disetop di sini, poin dihitung dari soal yang udah kebuka jawabannya" : "";
    $("#kzhold").textContent = st.hold ? "▶ Lanjut otomatis" : "⏸ Tahan di soal ini";
    $("#kzhold").disabled = st.ph === "lobby" || st.ph === "done";
    $("#kzreset").disabled = st.ph === "lobby";
    drawRank(anim);
    if (!BANK) {
      s.innerHTML = `<div class="kz-big">🔒 Soal masih terkunci</div>`;
      return;
    }
    if (st.ph === "lobby") {
      const pl = PEOPLE.filter((p) => owner[p] && online(p));
      s.innerHTML = `<div class="kz-lobby">
          <b class="kz-big">🧠 Siapa Pintar?</b>
          <p>${PLAY} soal campur kategori · ⏱ ${SECS} detik per soal · gampang <b>+1</b> · sedang <b>+2</b> · susah <b>+4</b> · salah <b>−1</b></p>
          <p class="kz-in">${pl.length ? `${pl.length} pemain udah masuk: ${pl.map((p) => `<span class="kz-chip">${av(p)}${esc(p)}</span>`).join("")}` : "Belum ada HP yang masuk. Nyalain room di bawah, terus semua scan QR-nya."}</p>
          <button type="button" class="btn" id="kzstart"${pl.length && mqs.length ? "" : " disabled"}>▶ Mulai kuis (${pl.length} pemain)</button>
        </div>`;
      return;
    }
    if (st.ph === "done") {
      const pt = points(),
        desc = st.players.slice().sort((a, b) => pt[b] - pt[a]);
      s.innerHTML = `<div class="kz-lobby"><b class="kz-big">🎉 Kuis selesai!</b>
        ${st.champ ? `<div class="kz-champ">${av(st.champ)}<b>${esc(st.champ)}</b><small>Juara 1 · ${pt[st.champ]} poin 🏆</small><em class="kz-prize">${PRIZE}</em></div>` : `<p>Poin tertinggi: <b>${desc.filter((p) => pt[p] === pt[desc[0]]).map(esc).join(", ")}</b> (${pt[desc[0]]} poin). Tekan <b>🏆 Umumkan juara</b>.</p>`}
        </div>`;
      return;
    }
    if (st.ph === "break") {
      s.innerHTML = `<div class="kz-lobby kz-brk"><b class="kz-big">☕ Coffee Break</b>
        <p>Udah setengah jalan (${st.cur + 1}/${PLAY} soal)! Istirahat dulu, ambil minum / ke toilet.</p>
        <div class="kz-brkt" id="kzbrkt"></div>
        <p class="kz-brkn">Soal ${st.cur + 2} lanjut otomatis pas waktunya habis.</p>
        <div class="acts"><button type="button" class="btn" id="kzbrkgo">▶ Lanjut sekarang</button><button type="button" class="btn ghost" id="kzbrk5">+5 menit</button></div>
      </div>`;
      return tickUI();
    }
    const i = st.cur;
    if (st.ph === "wait") {
      const n = need(),
        miss = n.filter((p) => !ready.has(p));
      s.innerHTML = `${head(i)}<div class="kz-wait"><b class="kz-big">Siap-siap… 🤔</b>
        <p>${miss.length ? `Nunggu HP siap (${n.length - miss.length}/${n.length}): ${miss.map(esc).join(", ")}` : "Semua HP siap!"}</p>
        ${Date.now() - waitAt > 5000 && miss.length ? `<button type="button" class="btn ghost" id="kzforce">Mulai aja tanpa nunggu</button>` : ""}</div>`;
    } else if (st.ph === "go") {
      s.innerHTML = `${head(i)}<div class="kz-go"><div class="kz-pre" id="kzpre"></div><div class="kz-body" id="kzbody" hidden>${qBody(i, false)}</div>
        <div class="kz-timer"><i id="kzbar"></i></div><div class="kz-sec-left" id="kzleft"></div></div>`;
    } else if (st.ph === "reveal") {
      const res = st.players.map((p) => [p, (st.ans[i] || {})[p], delta(i, p)]),
        sNow = (p) => streakAt(i + 1, p),
        hot = st.players.filter((p) => sNow(p) >= STREAK).sort((a, b) => sNow(b) - sNow(a)),
        broke = st.players.filter((p) => sNow(p) === 0 && streakAt(i, p) >= STREAK);
      s.innerHTML = `${head(i)}<div class="kz-body">${qBody(i, true)}</div>
        <div class="kz-res">${res
          .map(([p, a, d]) => `<span class="kz-r ${a === "v" ? "v" : a == null ? "n" : d > 0 ? "y" : "x"}">${av(p)}${esc(p)}${fire(sNow(p))} <b>${a === "v" ? "🚪 0" : a == null ? "0" : sgn(d)}</b></span>`)
          .join("")}</div>
        ${hot.length || broke.length ? `<p class="kz-onfire">${hot.map((p) => `🔥 <b>${esc(p)}</b> ${sNow(p) === STREAK ? "ON FIRE!" : "masih nyala!"} ${sNow(p)}x bener beruntun`).concat(broke.map((p) => `💔 Streak <b>${esc(p)}</b> putus di ${streakAt(i, p)}`)).join(" · ")}</p>` : ""}
        <p class="kz-nx" id="kznx"></p>`;
    }
    if (frozen()) {
      const who = awayNow();
      s.insertAdjacentHTML(
        "beforeend",
        `<div class="kz-freeze"><b>🚨 ${who.map(esc).join(" & ")} keluar dari kuis!</b><span>Lagi buka tab / aplikasi lain… nyontek ya? 👀<br>Semua HP dibekukan sampai ${who.length > 1 ? "mereka" : esc(who[0])} balik.${voidTxt(who)}</span><button type="button" class="btn ghost" id="kzunfreeze">Lanjut aja tanpa nunggu</button></div>`,
      );
    }
    tickUI();
  };
  const voidTxt = (who) => {
    const v = who.filter((p) => (st.ans[st.cur] || {})[p] === "v");
    return v.length ? ` Jawaban ${v.map(esc).join(" & ")} di soal ini hangus.` : "";
  };
  // bagian yang gerak tiap 100 ms (timer, hitung mundur)
  let lastWaitDraw = 0;
  const clock = (ms) => {
    const t = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  };
  const tickUI = () => {
    const now = Date.now();
    if (st.ph === "go" && !frozen()) {
      const pre = $("#kzpre"),
        body = $("#kzbody");
      if (!pre || !body) return;
      if (now < goAt) {
        pre.hidden = false;
        body.hidden = true;
        pre.textContent = Math.ceil((goAt - now) / 1000);
      } else {
        pre.hidden = true;
        body.hidden = false;
      }
      const left = Math.max(0, endAt - Math.max(now, goAt)),
        tot = endAt - goAt;
      $("#kzbar").style.width = (left / tot) * 100 + "%";
      $("#kzbar").classList.toggle("low", left < 3000);
      $("#kzleft").textContent = now < goAt ? "" : left > 0 ? `${Math.ceil(left / 1000)} detik · ${answered().length}/${st.players.length} udah jawab` : "Waktu habis!";
    } else if (st.ph === "break") {
      const el = $("#kzbrkt");
      if (el) el.textContent = clock(st.brk - now);
    } else if (st.ph === "reveal") {
      const el = $("#kznx");
      if (el) el.textContent = st.cur + 1 >= PLAY ? "Itu soal terakhir!" : st.hold ? "Ditahan. Tekan ▶ Lanjut otomatis buat soal berikutnya." : `Soal berikutnya ${Math.max(1, Math.ceil((REVEAL_MS - (now - revAt)) / 1000))}…`;
    } else if (st.ph === "wait" && now - lastWaitDraw > 700) {
      lastWaitDraw = now;
      render();
    }
  };

  // ---------- aksi monitor ----------
  $("#kz").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !open) return;
    if (b.id === "kzstart") {
      // belum semua masuk: tanya dulu (yang telat tetep bisa ikut, tapi soal yang kelewat = 0)
      const miss = PEOPLE.filter((p) => !(owner[p] && online(p)));
      if (miss.length && !confirm(`Masih ada ${miss.length} orang yang belum masuk:\n${miss.join(", ")}\n\nKalau mereka masuk telat, soal yang kelewat dihitung 0.\nTetap mulai kuis?`)) return;
      startGame();
    }
    else if (b.id === "kzbrkgo") endBreak();
    else if (b.id === "kzbrk5" && st.ph === "break") {
      st.brk += 5 * 60000;
      save();
      pub();
      tickUI();
    }
    else if (b.id === "kzforce") {
      // HP yang nggak siap-siap (sinyal jelek): mulai aja
      openQ(st.rem);
    } else if (b.id === "kzunfreeze") {
      awayNow().forEach((p) => forgiven.add(p));
      away.clear();
      waitAt = Date.now() - 1200;
      need().forEach((p) => ready.add(p));
      pub();
      render();
    }
  });
  $("#kzhold").addEventListener("click", () => {
    st.hold = !st.hold;
    if (!st.hold && st.ph === "reveal") revAt = Date.now() - REVEAL_MS + 1500;
    save();
    render();
  });
  let resetT = 0;
  $("#kzreset").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = "Yakin? Poin kehapus";
      clearTimeout(resetT);
      resetT = setTimeout(() => {
        b.classList.remove("sure");
        b.textContent = "↺ Reset ke awal";
      }, 2500);
      return;
    }
    clearTimeout(resetT);
    b.classList.remove("sure");
    b.textContent = "↺ Reset ke awal";
    st = { ...blank(), hold: false };
    away.clear();
    save();
    pub();
    render();
  });
  // juara: poin tertinggi, kalau seri diundi (hasil disimpen duluan, baru animasinya)
  $("#kzchamp").addEventListener("click", () => {
    if (st.ph === "lobby" || !st.players.length) return;
    // belum sampai soal terakhir: setop kuisnya di sini (soal yang lagi jalan nggak dihitung)
    if (st.ph !== "done") {
      const n = revealed();
      if (!confirm(`Kuis belum selesai (${n}/${PLAY} soal udah dijawab).\nSetop sekarang & umumkan juara? Poin dihitung dari ${n} soal itu.`)) return;
      if (st.ph === "wait" || st.ph === "go") st.cur--;
      st.ph = "done";
      st.hold = false;
      st.brk = 0;
    }
    if (!st.champ) {
      const pt = points(),
        hi = Math.max(...st.players.map((p) => pt[p])),
        tied = st.players.filter((p) => pt[p] === hi);
      st.champ = tied[rnd(tied.length)];
      save();
      pub();
      if (tied.length > 1 && !RM) {
        const s = $("#kzstage");
        s.innerHTML = `<div class="kz-lobby"><b class="kz-big">Seri ${hi} poin! Diundi 🎲</b><div class="kz-pool">${tied.map((p) => `<span class="kz-chip" data-n="${esc(p)}">${av(p)}${esc(p)}</span>`).join("")}</div></div>`;
        const cells = [...s.querySelectorAll(".kz-pool .kz-chip")];
        let k = 0,
          steps = 18 + rnd(cells.length);
        const spin = () => {
          cells.forEach((c) => c.classList.remove("hl"));
          if (steps-- > 0) {
            cells[k++ % cells.length].classList.add("hl");
            return setTimeout(spin, 90 + (18 - Math.max(0, steps)) * 8);
          }
          cells.forEach((c) => c.classList.toggle("hl", c.dataset.n === st.champ));
          setTimeout(() => {
            render();
            party();
          }, 1500);
        };
        return spin();
      }
    }
    render();
    party();
  });
  const party = () => {
    const el = $("#kzstage .kz-champ");
    if (!el) return;
    const r = el.getBoundingClientRect();
    Y.burst(r.left + r.width / 2, r.top + r.height / 2, 40, 140);
    beep(1046, 0.2);
  };
  // hukuman: poin paling bawah dandan (daster, kerudung, lipstik) sampai game #4 selesai + wajib story IG.
  // Juara 1 dapet uang tunai (ditampilin pas umumin juara). Kalau yang paling bawah seri, diundi di layar hukuman.
  // backsound layar hukuman: "boba date" mulai jam 4:10:00 videonya, 5 menit (habis itu layarnya nutup sendiri)
  const BOBA = { id: "JOXUEZloyZE", at: 4 * 3600 + 10 * 60, end: 4 * 3600 + 15 * 60, t: "Boba Date ♥", a: "stream cafe" };
  $("#kzgo").addEventListener("click", () => {
    if (!st.champ || st.players.length < 2) return;
    window.YEPJoget?.open({
      verdict: { rules: RULES },
      auto: { song: BOBA, ms: 5 * 60000 },
      txt: { wait: "Yang kalah di Siapa Pintar...", title: "HUKUMAN YANG KALAH\u00a0💄" },
      pt: points,
      bottom,
      final: () => st.final,
      setFinal: (l) => {
        st.final = l;
        save();
        render();
        pub();
      },
      n: 1,
    });
  });
  let actx = null;
  const beep = (f, dur = 0.15, vol = 0.2) => {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime,
        o = actx.createOscillator(),
        g = actx.createGain();
      o.type = "square";
      o.frequency.value = f;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch (e) {}
  };

  // ---------- room HP (MQTT, sama kayak buzzer Tebak lagu) ----------
  const BROKERS = [
      { url: "wss://broker.emqx.io:8084/mqtt" },
      { url: "wss://broker.hivemq.com:8884/mqtt" },
      { url: "wss://public.cloud.shiftr.io", username: "public", password: "public" },
    ],
    LIBS = ["https://unpkg.com/mqtt@5.18.0/dist/mqtt.min.js", "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"];
  let room = store.get("yep-kz-room", null);
  if (!room) {
    room = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[rnd(32)]).join("");
    store.set("yep-kz-room", room);
  }
  const TP = (k) => `yep-kuis/${room}/${k}`;
  const sig = (ms) => (ms < 800 ? "ok" : ms < 1500 ? "warn" : "bad");
  let mqs = [],
    on = store.get("yep-kz-on", false),
    owner = store.get("yep-kz-own", {}) || {},
    ban = store.get("yep-kz-ban", {}) || {},
    reqs = [],
    pubT = 0,
    kickId = "";
  const saveOwn = () => {
    store.set("yep-kz-own", owner);
    store.set("yep-kz-ban", ban);
  };
  // room mati = nggak ada HP yang megang nama (sisa lama dari sebelum room dimatiin ikut dibersihin)
  if (!on && Object.keys(owner).length) {
    owner = {};
    saveOwn();
  }
  const fp = (id) => {
    let h = 0x811c9dc5;
    for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(36);
  };
  const online = (p) => !!owner[p] && Date.now() - owner[p].t < 40000;
  const link = () => new URL("kuis.html?r=" + room, location.href).href;
  const load = (src) =>
    new Promise((ok, no) => {
      const sc = document.createElement("script");
      sc.src = src;
      sc.onload = ok;
      sc.onerror = no;
      document.head.append(sc);
    });
  // dikirim paling sering ~3x/detik (server publik ngebatesin jumlah pesan; kalau kebanyakan, HP yang lewat
  // server itu nerima "soal dibuka" telat). Isinya selalu kondisi terbaru pas dikirim.
  let lastPub = 0;
  function pub() {
    if (!mqs.some((c) => c.connected) || pubT) return;
    pubT = setTimeout(() => {
      pubT = 0;
      lastPub = Date.now();
      const i = st.cur,
        hasQ = BANK && i >= 0 && (st.ph === "wait" || st.ph === "go" || st.ph === "reveal");
      const msg = {
        live: on && open,
        people: PEOPLE,
        players: st.players,
        gid: st.gid,
        ph: st.ph,
        n: i + 1,
        total: PLAY,
        secs: st.secs,
        // soal + pilihan (TANPA kunci jawaban); HP baru nampilin pas jam "go"
        q: hasQ ? { cat: Q(i)[0], lv: Q(i)[1], p: lvPts(i), t: Q(i)[2], img: Q(i)[4] || "", o: opts(i) } : null,
        go: st.ph === "go" ? goAt : 0,
        brk: st.ph === "break" ? st.brk : 0, // coffee break selesai jam segini (jam monitor)
        end: st.ph === "go" ? endAt : 0,
        away: (st.ph === "wait" || st.ph === "go") ? awayNow() : [],
        ready: [...ready],
        got: st.ph === "go" || st.ph === "wait" ? answered() : [],
        void: hasQ ? Object.keys(st.ans[i] || {}).filter((p) => st.ans[i][p] === "v") : [],
        // kunci jawaban & poin soal ini baru dikirim setelah waktu habis
        rev: st.ph === "reveal" ? { c: correct(i), d: Object.fromEntries(st.players.map((p) => [p, delta(i, p)])) } : null,
        pts: points(),
        streak: streaks(),
        champ: st.champ,
        final: st.final || [],
        boot: TAB,
        taken: Object.fromEntries(Object.entries(owner).map(([p, o]) => [p, fp(o.id)])),
        reqs: reqs.map((r) => ({ who: r.who, fp: fp(r.id) })),
        banned: Object.fromEntries(Object.entries(ban).map(([p, ids]) => [p, ids.map(fp)])),
        ...(kickId && !on ? { kick: kickId } : {}),
        at: Date.now(),
      };
      const body = JSON.stringify(msg);
      mqs.forEach((c) => c.connected && c.publish(TP("state"), body, { retain: true, qos: 1 }));
    }, Math.max(30, 320 - (Date.now() - lastPub)));
  }
  // lobby: daftar pemain & tombol Mulai ikut update tiap ada HP masuk / keluar / dilepas
  let lobbyKey = "";
  const syncLobby = () => {
    if (st.ph !== "lobby") return (lobbyKey = "");
    const k = PEOPLE.filter((p) => owner[p] && online(p)).join(",");
    if (k !== lobbyKey) {
      lobbyKey = k;
      render();
    }
  };
  const drawRoom = () => {
    syncLobby();
    const box = $("#kzroom");
    if (!open) {
      box.innerHTML = `<button type="button" class="btn ghost" disabled>📱 Buka room HP</button><small>QR muncul setelah game dibuka.</small>`;
      return;
    }
    if (on && hostAway) {
      box.innerHTML = `<span>📱 Room lagi aktif di <b>tab lain</b> (cuma boleh 1 monitor).</span><button type="button" class="btn ghost" id="kztake">Pakai di tab ini</button>`;
      return;
    }
    if (!on) {
      box.innerHTML = `<button type="button" class="btn ghost" id="kzon">📱 Buka room HP</button><small>Semua scan QR, pilih nama, terus jawab A/B/C/D dari HP sendiri.</small>`;
      return;
    }
    const nOn = mqs.filter((c) => c.connected).length,
      own = PEOPLE.filter((p) => owner[p]),
      onl = own.filter(online);
    let qr = "";
    try {
      const q = window.qrcode(0, "M");
      q.addData(link());
      q.make();
      qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch (e) {}
    reqs = reqs.filter((r) => Date.now() - r.t < 120000 && !(owner[r.who] && owner[r.who].id === r.id));
    const rq = reqs
      .map(
        (r, k) => `<div class="tl-req">📱 HP baru minta pakai nama <b>${esc(r.who)}</b>${online(r.who) ? ` <small>(HP lamanya masih online)</small>` : ""}
          <button type="button" class="btn tl-rq" data-i="${k}" data-a="ok">✓ Izinkan</button><button type="button" class="btn ghost tl-rq" data-i="${k}" data-a="no">✕ Tolak</button></div>`,
      )
      .join("");
    box.innerHTML =
      rq +
      `<div class="tl-qr">${qr || "⏳"}</div>
      <div class="tl-bi">
        <b>📱 Scan buat ikut kuis</b>
        <span>Kode room: <code>${room}</code> · <span class="tl-conn${nOn ? " ok" : ""}">${nOn ? `online · ${nOn}/${mqs.length} server` : "nyambung…"}</span></span>
        <a href="${esc(link())}" target="_blank" rel="noopener">${esc(link())}</a>
        <span>${own.length ? `HP nyambung (${onl.length}/${own.length}) · tap nama buat lepas dari HP-nya:` : "Belum ada HP yang nyambung"}</span>
        ${own.some((p) => online(p) && owner[p].rtt >= 1500) ? `<span class="tl-warn">🔴 Sinyal merah: minta pindah ke WiFi / data yang lebih kenceng</span>` : ""}
        ${own.length ? `<span class="tl-owns">${own
          .map((p) => {
            const o = owner[p],
              ol = online(p),
              hasP = ol && o.rtt != null && Date.now() - (o.pt || 0) < 90000;
            return `<button type="button" class="tl-own${ol ? " on" : ""}${hasP ? " s-" + sig(o.rtt) : ""}" data-n="${esc(p)}" title="Lepas ${esc(p)} dari HP-nya">${hasP ? '<i class="tl-sig"></i>' : ""}${esc(p)}${hasP ? ` <small>${o.rtt < 1000 ? o.rtt + " ms" : (o.rtt / 1000).toFixed(1) + " dtk"}</small>` : ol ? "" : " <small>offline</small>"} ✕</button>`;
          })
          .join("")}</span>` : ""}
        <button type="button" class="btn ghost" id="kzoff">Matikan room</button>
      </div>`;
  };
  // 1 monitor aja (kalau kebuka di 2 tab, cuma 1 yang jadi wasit)
  const TAB = Math.random().toString(36).slice(2),
    HK = "yep-kz-host";
  let hostAway = false;
  const hostNow = () => {
    try {
      return JSON.parse(localStorage.getItem(HK));
    } catch (e) {
      return null;
    }
  };
  const otherHost = () => {
    const h = hostNow();
    return !!h && h.tab !== TAB && Date.now() - h.t < 6000;
  };
  const beat = () => localStorage.setItem(HK, JSON.stringify({ tab: TAB, t: Date.now() }));
  setInterval(() => {
    if (!on) return;
    if (mqs.length) {
      if (otherHost()) {
        mqs.forEach((c) => c.end(false));
        mqs = [];
        hostAway = true;
        drawRoom();
      } else beat();
    } else if (hostAway && !otherHost() && open) connect();
  }, 2000);
  addEventListener("pagehide", () => {
    const h = hostNow();
    if (h && h.tab === TAB) localStorage.removeItem(HK);
  });
  const connect = async (force) => {
    try {
      if (!window.mqtt || !window.qrcode) await Promise.all(LIBS.map(load));
    } catch (e) {
      $("#kzroom").innerHTML = `<span class="tl-err">Gagal muat, cek internetnya ya.</span> <button type="button" class="btn ghost" id="kzon">Coba lagi</button>`;
      return;
    }
    if (mqs.length) return drawRoom();
    if (otherHost() && force !== true) {
      hostAway = true;
      return drawRoom();
    }
    hostAway = false;
    beat();
    const cid = "yepkz_" + Math.random().toString(16).slice(2, 10);
    mqs = BROKERS.map((b) => {
      const c = window.mqtt.connect(b.url, {
        clientId: cid,
        username: b.username,
        password: b.password,
        reconnectPeriod: 3000,
        connectTimeout: 20000,
        will: { topic: TP("state"), payload: JSON.stringify({ live: false, people: PEOPLE, players: [] }), retain: true, qos: 1 },
      });
      c.on("connect", () => {
        connAt = connAt || Date.now();
        c.subscribe([TP("hello"), TP("ping"), TP("bye"), TP("claim"), TP("rdy"), TP("ans"), TP("away"), TP("back")], { qos: 1 });
        pub();
        drawRoom();
        render();
      });
      c.on("offline", drawRoom);
      c.on("error", () => {});
      c.on("message", (topic, buf) => onMsg(c, topic, buf));
      return c;
    });
    drawRoom();
  };
  const onMsg = (mq, topic, buf) => {
    const arr = Date.now();
    let m;
    try {
      m = JSON.parse(buf.toString());
    } catch (e) {
      return;
    }
    if (!m || typeof m !== "object") return;
    if (topic === TP("ping")) {
      if (typeof m.id === "string" && m.id.length < 40) mq.publish(TP("pong/" + m.id), JSON.stringify({ n: m.n, t0: m.t0, h: Date.now() }));
      return;
    }
    if (topic === TP("hello") && !m.who) return pub();
    if (!PEOPLE.includes(m.who) || typeof m.id !== "string") return;
    const o = owner[m.who];
    if (topic === TP("bye")) {
      if (o && o.id === m.id) {
        delete owner[m.who];
        saveOwn();
      }
      pub();
      drawRank();
      return drawRoom();
    }
    if (topic === TP("claim")) {
      if (o && o.id === m.id) return pub();
      if (!o && !(ban[m.who] || []).includes(m.id)) {
        for (const [p, x] of Object.entries(owner)) if (x.id === m.id) delete owner[p];
        owner[m.who] = { id: m.id, t: arr };
        saveOwn();
      } else if (!reqs.some((r) => r.who === m.who && r.id === m.id)) {
        reqs.push({ who: m.who, id: m.id, t: arr });
        reqs = reqs.slice(-6);
        beep(990, 0.12);
      }
      pub();
      drawRank();
      return drawRoom();
    }
    // nama ini dipegang HP lain / HP ini udah dilepas host: diabaikan
    if ((o && o.id !== m.id) || (ban[m.who] || []).includes(m.id)) return pub();
    const isNew = !o || !online(m.who);
    if (!o) {
      for (const [p, x] of Object.entries(owner)) if (x.id === m.id) delete owner[p];
      owner[m.who] = { id: m.id, t: arr };
      saveOwn();
    } else o.t = arr;
    if (typeof m.rtt === "number" && typeof m.hi === "number" && m.rtt >= 0 && m.hi < 20000) {
      const x = owner[m.who];
      x.rtt = Math.round(m.rtt);
      x.hi = Math.round(m.hi);
      x.pt = arr;
    }
    // masuk pas kuis udah jalan: langsung ikut (soal yang kelewat dihitung 0)
    if (isNew && st.ph !== "lobby" && st.ph !== "done" && !st.players.includes(m.who)) {
      st.players.push(m.who);
      save();
    }
    if (topic === TP("hello")) {
      if (isNew) pub();
      drawRoom();
      if (isNew) render();
      return;
    }
    const mine = m.gid === st.gid && m.n === st.cur + 1;
    if (topic === TP("away")) {
      if (mine && st.players.includes(m.who)) goAway(m.who);
      return;
    }
    if (topic === TP("back")) {
      // pesan "keluar"-nya sempet ketelen sinyal tapi HP-nya lapor tadi keluar > 1 detik pas soal jalan
      if (!away.has(m.who) && !forgiven.has(m.who) && mine && m.ms > 1000 && m.during && st.players.includes(m.who) && (st.ph === "go" || st.ph === "wait")) {
        goAway(m.who);
      }
      return comeBack(m.who);
    }
    if (topic === TP("rdy")) {
      if (mine && st.ph === "wait" && !away.has(m.who)) ready.add(m.who);
      return;
    }
    if (topic === TP("ans")) {
      if (!mine || st.ph !== "go" || frozen() || !st.players.includes(m.who)) return pub();
      // jawaban cuma dihitung buat soal yang lagi tampil di HP itu (pesan telat dari soal / game sebelumnya dibuang)
      if (m.gid !== st.gid || m.n !== st.cur + 1) return pub();
      const a = st.ans[st.cur] || (st.ans[st.cur] = {});
      if (a[m.who] != null) return pub(); // udah jawab / hangus: nggak bisa ganti
      if (!Number.isInteger(m.o) || m.o < 0 || m.o > 3) return;
      // waktu jawab versi jam monitor (dibatesin biar nggak bisa ngarang)
      const t = m.sync && typeof m.t === "number" ? Math.min(arr, Math.max(arr - 3000, m.t)) : arr - 150;
      if (t < goAt - 50 || t > endAt + 150 || arr > endAt + graceMs()) return pub(); // kecepetan / telat
      a[m.who] = m.o;
      save();
      pub();
      drawRank();
    }
  };
  $("#kzroom").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !open) return;
    if (b.id === "kzon") {
      on = true;
      kickId = "";
      store.set("yep-kz-on", true);
      drawRoom();
      connect();
    } else if (b.id === "kztake") connect(true);
    else if (b.classList.contains("tl-rq")) {
      const r = reqs[+b.dataset.i];
      if (!r) return;
      reqs = reqs.filter((x) => x !== r);
      if (b.dataset.a === "ok") {
        for (const [p, x] of Object.entries(owner)) if (x.id === r.id) delete owner[p];
        owner[r.who] = { id: r.id, t: Date.now() };
        ban[r.who] = (ban[r.who] || []).filter((id) => id !== r.id);
        reqs = reqs.filter((x) => x.who !== r.who);
        saveOwn();
      }
      pub();
      drawRoom();
      drawRank();
    } else if (b.classList.contains("tl-own")) {
      const n = b.dataset.n;
      if (!owner[n] || !confirm(`Lepas nama ${n} dari HP yang sekarang megang?\nHP itu nggak bisa pakai nama ${n} lagi, jadi ${n} bisa pilih namanya di HP sendiri.`)) return;
      ban[n] = [...(ban[n] || []), owner[n].id].slice(-5);
      delete owner[n];
      saveOwn();
      pub();
      drawRoom();
      drawRank();
    } else if (b.id === "kzoff") roomOff();
  });
  // tutup room: kalau masih ada HP nyambung, tanya dulu, lalu semua HP ditendang
  function roomOff(why) {
    if (!on) return true;
    const n = Object.keys(owner).filter(online).length;
    if (n && !confirm(`${why ? why + "\n\n" : ""}Masih ada ${n} HP yang nyambung ke kuis.\nMau putus semua HP yang nyambung?\n\nSemua HP otomatis keluar & dapet tulisan "Kamu diputus host".`)) return false;
    on = false;
    store.set("yep-kz-on", false);
    kickId = Math.random().toString(36).slice(2, 10);
    // semua nama dilepas dari HP-nya (klasemen lobby ikut kosong), nggak perlu ✕ satu-satu
    owner = {};
    reqs = [];
    saveOwn();
    pub();
    drawRoom();
    render();
    return true;
  }
  setInterval(() => on && drawRoom(), 15000);
  setInterval(() => on && pub(), 10000);

  // ---------- kunci game (password = kunci buat buka bank soal) ----------
  let open = false;
  const applyLock = () => {
    const box = $("#kz");
    box.classList.toggle("locked", !open);
    $("#kzlock").hidden = open;
    [...box.children].forEach((c) => c.id !== "kzlock" && (c.inert = !open));
  };
  const pw = $("#kzpw");
  const closePw = () => (pw.close ? pw.close() : pw.removeAttribute("open"));
  $("#kzunlock").addEventListener("click", () => {
    $("#kzpwi").value = "";
    $("#kzpwerr").hidden = true;
    pw.showModal ? pw.showModal() : pw.setAttribute("open", "");
    setTimeout(() => $("#kzpwi").focus(), 50);
  });
  $("#kzpwx").addEventListener("click", closePw);
  pw.addEventListener("click", (e) => e.target === pw && closePw());
  const unlocked = () => {
    open = true;
    applyLock();
    drawRoom();
    render();
    if (on) connect();
  };
  $("#kzpwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#kzpwf [type=submit]");
    btn.disabled = true;
    let raw = null;
    try {
      raw = await keyFrom($("#kzpwi").value.trim());
      BANK = await openBank(raw);
    } catch (err) {
      raw = null;
    }
    btn.disabled = false;
    if (!raw) {
      $("#kzpwerr").hidden = false;
      const f = $("#kzpwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#kzpwi").select();
    }
    store.set(KK, toB64(raw)); // laptop host inget, nggak perlu masukin lagi
    closePw();
    unlocked();
  });
  $("#kzrelock").addEventListener("click", () => {
    if (!roomOff("Game mau dikunci.")) return;
    if (st.ph === "go") {
      // soal yang lagi jalan dilanjut dari sisa waktunya pas dibuka lagi
      const now = Date.now();
      if (now >= goAt - 300) st.seen = true;
      st.rem = Math.max(1500, Math.min(st.secs * 1000, endAt - Math.max(now, goAt)));
      st.ph = "wait";
      save();
    }
    open = false;
    BANK = null;
    store.set(KK, "");
    applyLock();
    drawRoom();
    render();
  });
  const rules = $("#kzrules");
  $("#kzrulesbtn").addEventListener("click", () => (rules.showModal ? rules.showModal() : rules.setAttribute("open", "")));
  $("#kzrulesx").addEventListener("click", () => (rules.close ? rules.close() : rules.removeAttribute("open")));

  applyLock();
  drawRoom();
  render();
  const saved = store.get(KK, "");
  if (saved && E && window.crypto?.subtle)
    openBank(b64(saved))
      .then((q) => {
        BANK = q;
        // jadwal soal dari game sebelumnya nggak cocok sama bank -> mulai dari awal
        if (st.ids.some((id) => !BANK[id])) st = blank();
        if (st.ph === "wait") waitAt = Date.now();
        unlocked();
      })
      .catch(() => store.set(KK, ""));
})();
