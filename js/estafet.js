// Estafet sedotan: 1 ronde per orang (11 ronde), tiap ronde 1 wasit giliran (semua kebagian tepat 1x) & sisanya 5 vs 5,
// poin per orang (tim menang = +1 tiap anggotanya), 4 poin terendah kena hukuman: joget TikTok (1 dari 4 lagu, diundi
// lewat tombol "Pilih Dance"), muka dibedakin full + lipstik, videonya di-upload ke story IG 24 jam.
// Layar hukumannya sama kayak Siapa Pintar (backsound Boba Date), lagu dance-nya diputar lewat player TikTok.
(() => {
  const Y = window.YEP,
    FX = window.YEPFx;
  if (!Y || !FX || !document.getElementById("est")) return;
  const { $, esc, store, face, NCOL } = Y;
  const KEY = "yep-estafet",
    LOSERS = 4,
    JOGET_MS = 95000; // 1.35, sama dengan potongan lagu Goyang Dumang
  const PEOPLE = Y.PEOPLE.slice();
  const idx = (n) => PEOPLE.indexOf(n);
  // jumlah peserta ganjil: tiap ronde 1 wasit, sisanya dibagi 2 tim sama besar.
  // Ronde = jumlah orang, jadi semua PASTI jadi wasit tepat 1x & main jumlah ronde yang sama.
  const N = PEOPLE.length,
    ROUNDS = N,
    PLAY = N - 1, // yang main tiap ronde
    TEAM = PLAY / 2; // 5 vs 5
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // angka acak 0..n-1 yang adil: pakai crypto (bukan Math.random) + buang sisa biar nggak ada angka yang lebih sering keluar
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

  // ---------- jadwal yang adil ----------
  // 1) urutan acak -> ronde r: wasit = urutan[r]. Jadi semua orang PASTI jadi wasit tepat 1x
  //    dan main tepat ROUNDS-1 ronde (poin maksimal semua orang sama).
  // 2) pemain tiap ronde dibagi 2 tim sama besar. Dari semua cara bagi per ronde, dicari kombinasi yang paling merata:
  //    seminimal mungkin setim sama orang yang sama berkali-kali, dan lawan juga ganti-ganti.
  const SPLITS = [];
  for (let m = 0; m < 1 << PLAY; m++) {
    let c = 0;
    for (let k = 0; k < PLAY; k++) c += (m >> k) & 1;
    if (m & 1 && c === TEAM) SPLITS.push(m); // 126 cara buat 5 vs 5
  }
  const planScore = (play, sp) => {
    const tm = new Array(N * N).fill(0),
      op = new Array(N * N).fill(0);
    sp.forEach((m, r) => {
      const pl = play[r];
      for (let i = 0; i < PLAY; i++)
        for (let j = i + 1; j < PLAY; j++) {
          const a = Math.min(pl[i], pl[j]),
            b = Math.max(pl[i], pl[j]);
          if (((m >> i) & 1) === ((m >> j) & 1)) tm[a * N + b]++;
          else op[a * N + b]++;
        }
    });
    let mx = 0,
      zero = 0,
      sq = 0,
      osq = 0;
    for (let a = 0; a < N; a++)
      for (let b = a + 1; b < N; b++) {
        const v = tm[a * N + b];
        mx = Math.max(mx, v);
        if (!v) zero++;
        sq += v * v;
        osq += op[a * N + b] ** 2;
      }
    // paling penting: maks setim sama orang yang sama, lalu jumlah pasangan yang nggak pernah setim, lalu kemerataan
    return mx * 1e6 + zero * 1e4 + sq * 10 + osq / 100;
  };
  // cek ulang jadwal: semua aturan wajib terpenuhi (kalau gagal, diacak ulang)
  const fairOK = (rounds) => {
    const role = {},
      plays = {};
    PEOPLE.forEach((p) => (role[p] = plays[p] = 0));
    return (
      rounds.length === ROUNDS &&
      rounds.every((r) => {
        const all = [...r.a, ...r.b, r.w];
        if (r.a.length !== TEAM || r.b.length !== TEAM || new Set(all).size !== N || !all.every((p) => p in role)) return false;
        role[r.w]++;
        [...r.a, ...r.b].forEach((p) => plays[p]++);
        return true;
      }) &&
      PEOPLE.every((p) => role[p] === 1 && plays[p] === ROUNDS - 1)
    );
  };
  // tiap pasangan setim minimal TM_MIN x & maksimal TM_MAX x (rata-ratanya 4x dari 10 ronde)
  const TM_MIN = 3,
    TM_MAX = 5;
  const teamOK = (rounds) => {
    const c = {};
    rounds.forEach((r) =>
      [r.a, r.b].forEach((t) => t.forEach((x, i) => t.slice(i + 1).forEach((y) => (c[[x, y].sort().join()] = (c[[x, y].sort().join()] || 0) + 1)))),
    );
    return PEOPLE.every((x, i) => PEOPLE.slice(i + 1).every((y) => (c[[x, y].sort().join()] || 0) >= TM_MIN && c[[x, y].sort().join()] <= TM_MAX));
  };
  const makePlan = () => {
    for (;;) {
      const order = shuffle(PEOPLE),
        play = Array.from({ length: ROUNDS }, (_, r) => shuffle(PEOPLE.filter((p) => p !== order[r]).map(idx)));
      let best = null,
        bs = Infinity;
      for (let rs = 0; rs < 24; rs++) {
        // mulai dari bagi acak, lalu perbaiki ronde per ronde sampai nggak bisa lebih rata lagi
        const sp = play.map(() => SPLITS[rnd(SPLITS.length)]);
        let cur = planScore(play, sp),
          better = true;
        while (better) {
          better = false;
          for (const r of shuffle([...Array(ROUNDS).keys()])) {
            let bm = sp[r],
              bv = cur;
            for (const m of shuffle(SPLITS)) {
              sp[r] = m;
              const v = planScore(play, sp);
              if (v < bv) {
                bv = v;
                bm = m;
              }
            }
            sp[r] = bm;
            if (bv < cur) {
              cur = bv;
              better = true;
            }
          }
        }
        if (cur < bs) {
          bs = cur;
          best = sp.slice();
        }
      }
      const rounds = play.map((pl, r) => {
        const t = [[], []];
        pl.forEach((pi, k) => t[(best[r] >> k) & 1 ? 0 : 1].push(PEOPLE[pi]));
        const [a, b] = rnd(2) ? t : [t[1], t[0]]; // tim A / B juga diacak
        return { a, b, w: order[r], win: null };
      });
      if (fairOK(rounds) && teamOK(rounds)) return { rounds, final: null };
    }
  };

  // dipakai juga sama game Spelling kata (js/eja.js): jadwal wasit & tim yang sama adilnya
  window.YEPFair = { makePlan: () => makePlan().rounds, fairOK, teamOK, shuffle, rnd, TEAM, ROUNDS };

  let st = store.get(KEY, null);
  const valid = (s) => s && Array.isArray(s.rounds) && fairOK(s.rounds) && s.rounds.every((r) => r.win === null || r.win === 0 || r.win === 1);
  // default: belum diacak, semua slot masih "?" sampai tombol acak ditekan
  if (!valid(st)) st = { rounds: null, final: null };
  // hasil hukuman versi lama (5 orang) / rusak -> diundi ulang pas diumumkan
  if (st.final && (!Array.isArray(st.final) || st.final.length !== LOSERS || !st.final.every((p) => PEOPLE.includes(p)))) st.final = null;
  // dance yang kepilih (index DANCES), cuma ada kalau hukumannya udah diumumkan
  if (!st.final || !(st.dance >= 0 && st.dance < 4 && Number.isInteger(st.dance))) delete st.dance;
  if (st.dance == null || !Number.isInteger(st.rerolls)) delete st.rerolls;
  // berapa kali jadwal udah diacak (keliatan di layar, biar nggak ada yang diam-diam acak ulang sampai dapet tim enak)
  const ROLLS = KEY + "-rolls";
  const save = () => store.set(KEY, st);

  const points = () => {
    const pt = Object.fromEntries(PEOPLE.map((p) => [p, 0]));
    (st.rounds || []).forEach((r) => r.win !== null && (r.win ? r.b : r.a).forEach((p) => pt[p]++));
    return pt;
  };
  const done = () => (st.rounds || []).filter((r) => r.win !== null).length;
  const curRound = () => (st.rounds ? st.rounds.findIndex((r) => r.win === null) : -1);
  // buat FMVP (js/fmvp.js): poin persis sama kayak klasemen game ini
  (window.YEPScores ||= {}).es = () => ({
    ready: true,
    pt: points(),
    state: !st.rounds || !done() ? "idle" : done() === ROUNDS ? "done" : "run",
    info: !st.rounds || !done() ? "Belum mulai" : done() === ROUNDS ? "Selesai" : `Ronde ${done()} / ${ROUNDS}`,
  });

  // 4 terbawah. yang pasti kena = poinnya di bawah batas; yang seri di batas diundi
  const bottom = () => {
    const pt = points(),
      asc = PEOPLE.slice().sort((x, y) => pt[x] - pt[y]),
      cut = pt[asc[LOSERS - 1]],
      sure = asc.filter((p) => pt[p] < cut),
      tied = asc.filter((p) => pt[p] === cut);
    return { pt, cut, sure, tied, need: LOSERS - sure.length };
  };

  const av = (n) => `<span class="av col-${idx(n) % NCOL}">${face(idx(n))}</span>`;
  const chipIn = (n) => `${av(n)}<span>${esc(n)}</span>`;
  const chip = (n) => `<span class="est-chip" data-n="${esc(n)}">${chipIn(n)}</span>`;
  const QAV = `<span class="av q" aria-hidden="true">?</span>`;
  const qchip = `<span class="est-chip q">${QAV}<span>???</span></span>`;
  let rolling = false,
    finSeen = false, // TV udah nampilin yang kalah / dance-nya (biar HP wasit langsung ikut)
    danceSeen = false;

  // tampilan default sebelum diacak
  const renderEmpty = () => {
    $("#estprog").textContent = "Belum diacak";
    $("#estrounds").innerHTML = Array.from(
      { length: ROUNDS },
      (_, i) => `<li class="est-round q" style="--i:${i}">
          <div class="est-rh">
            <b>Ronde ${i + 1}</b>
            <span class="est-roles"><span class="rw">🧑‍⚖️ Wasit: <b>???</b></span></span>
          </div>
          <div class="est-vs">${[0, 1]
            .map(
              (t) => `<div class="est-team t${t}">
              <div class="est-th"><b>Tim ${"AB"[t]}</b></div>
              <div class="est-mem">${qchip.repeat(TEAM)}</div>
              <button type="button" class="est-pick" disabled>Tim ${"AB"[t]} menang</button>
            </div>`,
            )
            .join('<span class="est-x">VS</span>')}</div>
        </li>`,
    ).join("");
    $("#estrank").innerHTML = PEOPLE.map(
      () => `<li class="q">${QAV}<span class="est-nm">???</span><span class="est-dots">${"<i></i>".repeat(ROUNDS - 1)}</span><b class="est-pt">–</b></li>`,
    ).join("");
    $("#estgo").disabled = true;
    $("#estreset").disabled = true;
    $("#estnew").textContent = `🎲 Acak jadwal ${ROUNDS} ronde`;
    $("#estnew").classList.remove("ghost");
    $("#estnew").disabled = rolling;
    $("#estmsg").textContent = "Semua masih rahasia 🤫 Tekan acak bareng-bareng biar adil, nanti wajahnya muncul.";
    ["#estnew", "#estreset", "#estrelock"].forEach((q) => ($(q).hidden = false));
    $("#esttake").hidden = true;
    $("#estgo").textContent = "🕺 Umumkan hukuman";
    pub();
    drawPhone();
  };

  const render = () => {
    if (!st.rounds) return renderEmpty();
    const pt = points(),
      cur = curRound(),
      n = done();
    // acak cuma 1x (biar nggak diacak-acak sampai dapet tim enak). Acak lagi = reset ke awal dulu
    // (reset boleh kapan aja, pakai konfirmasi)
    $("#estnew").classList.add("ghost");
    $("#estnew").disabled = true;
    $("#estnew").textContent = "🎲 Udah diacak";
    $("#estnew").title = "Jadwal cuma bisa diacak 1x. Mau acak lagi? Reset ke awal dulu.";
    $("#estreset").disabled = rolling;
    const rem = remote();
    ["#estnew", "#estreset", "#estrelock"].forEach((q) => ($(q).hidden = rem));
    $("#esttake").hidden = !rem;
    const rolls = store.get(ROLLS, 0);
    $("#estprog").textContent = (n === ROUNDS ? "Selesai ✓" : `Ronde ${cur + 1} / ${ROUNDS}`) + (rolls > 1 ? ` · acakan ke-${rolls}` : "");
    // yang boleh di-tap cuma ronde yang lagi jalan + ronde terakhir yang udah beres (buat benerin salah tap).
    // Hukuman udah diumumkan = hasil dikunci (biar undiannya nggak bisa diulang-ulang).
    const lastFin = (cur === -1 ? ROUNDS : cur) - 1,
      can = (i) => !st.final && !rem && (i === cur || i === lastFin);
    $("#estrounds").innerHTML = st.rounds
      .map((r, i) => {
        const team = (t, list) =>
          `<div class="est-team t${t}${r.win === t ? " won" : r.win !== null ? " lost" : ""}">
            <div class="est-th"><b>Tim ${"AB"[t]}</b>${r.win === t ? '<span class="est-win">+1 poin 🏆</span>' : ""}</div>
            <div class="est-mem">${list.map((p) => chip(p)).join("")}</div>
            <button type="button" class="est-pick" data-r="${i}" data-t="${t}" aria-pressed="${r.win === t}"${can(i) ? "" : " disabled"}>${r.win === t ? "✓ Menang" : `Tim ${"AB"[t]} menang`}</button>
          </div>`;
        return `<li class="est-round${i === cur ? " now" : ""}${r.win !== null ? " fin" : ""}" style="--i:${i}">
          <div class="est-rh">
            <b>Ronde ${i + 1}</b>
            <span class="est-roles"><span class="rw">🧑‍⚖️ Wasit: <b data-n="${esc(r.w)}">${esc(r.w)}</b></span></span>
          </div>
          <div class="est-vs">${team(0, r.a)}<span class="est-x">VS</span>${team(1, r.b)}</div>
        </li>`;
      })
      .join("");
    // klasemen: poin terbanyak di atas; 4 terbawah ditandai zona hukuman
    const b = bottom(),
      zone = new Set([...b.sure, ...b.tied]),
      desc = PEOPLE.slice().sort((x, y) => pt[y] - pt[x] || idx(x) - idx(y)),
      played = (p) => st.rounds.filter((r, i) => r.win !== null && (r.a.includes(p) || r.b.includes(p))).length;
    $("#estrank").innerHTML = desc
      .map((p) => {
        const hot = n > 0 && zone.has(p),
          fin = st.final && st.final.includes(p);
        return `<li class="${hot ? "hot" : ""}${fin ? " out" : ""}">
          ${av(p)}<span class="est-nm">${esc(p)}</span>
          <span class="est-dots" aria-label="${pt[p]} poin dari ${played(p)} main">${Array.from({ length: ROUNDS - 1 }, (_, k) => `<i class="${k < pt[p] ? "on" : ""}"></i>`).join("")}</span>
          <b class="est-pt">${pt[p]}</b>${hot ? '<span class="est-fire" aria-hidden="true">🔥</span>' : ""}
        </li>`;
      })
      .join("");
    $("#estgo").disabled = n < ROUNDS || (rem && !st.final);
    $("#estgo").textContent = st.final ? "🕺 Lihat hukuman" : "🕺 Umumkan hukuman";
    $("#estmsg").textContent = rem
      ? online()
        ? "🎮 Mode HP wasit: hasil ronde & hukuman diatur dari HP, tombol monitor dikunci biar nggak diutak-atik. Host bisa ambil alih pakai kode di HP."
        : "⚠️ HP wasit lagi offline · nyalain lagi HP-nya (layar jangan mati), atau ambil alih monitor."
      : n === ROUNDS
        ? st.final
          ? "Hukuman udah diumumkan & hasil dikunci. Tap lagi buat buka layar hukumannya."
          : "Semua ronde beres! Saatnya umumin yang kena hukuman 🕺"
        : n
          ? "Tap tombol tim yang menang. Salah tap? Tap lagi buat batalin."
          : "Wasit tinggal tap tim yang menang tiap ronde.";
    pub();
    drawPhone();
  };

  // set hasil ronde i: 0 = Tim A, 1 = Tim B, null = batal. Dipakai monitor & HP wasit.
  // Nilainya pasti (bukan bolak-balik), jadi pesan HP yang nyampe dobel nggak ngebalikin hasil.
  const setWin = (i, t) => {
    if (!st.rounds || rolling || st.final) return false;
    const r = st.rounds[i],
      cur = curRound();
    if (!r || !(t === 0 || t === 1 || t === null)) return false;
    if (i !== cur && i !== (cur === -1 ? ROUNDS : cur) - 1) return false; // ronde lain nggak boleh diubah
    if (r.win === t) return true;
    r.win = t;
    save();
    render();
    return true;
  };
  $("#estrounds").addEventListener("click", (e) => {
    const b = e.target.closest(".est-pick");
    if (!b || b.disabled || rolling || st.final || remote()) return;
    const i = +b.dataset.r,
      r = st.rounds[i],
      t = +b.dataset.t;
    if (r.win !== null && r.win !== t && !confirm(`Ronde ${i + 1} tadi Tim ${"AB"[r.win]} yang menang. Ganti jadi Tim ${"AB"[t]}?`)) return;
    if (!setWin(i, r.win === t ? null : t)) return;
    if (r.win === t) {
      const rect = b.getBoundingClientRect();
      Y.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, 60);
    }
  });

  // acak ulang jadwal (konfirmasi dulu kalau udah ada hasil)
  let sureT = 0;
  $("#estnew").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (rolling || st.rounds) return; // udah diacak: nggak bisa acak ulang
    if (done() && !b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = "Yakin? Hasil kehapus";
      clearTimeout(sureT);
      sureT = setTimeout(() => {
        b.classList.remove("sure");
        b.textContent = "🎲 Acak ulang";
      }, 2500);
      return;
    }
    clearTimeout(sureT);
    b.classList.remove("sure");
    st = makePlan();
    store.set(ROLLS, store.get(ROLLS, 0) + 1);
    save();
    render();
    roll();
  });

  // animasi acak: nama & wajah muter cepat, lalu berhenti satu-satu dari ronde pertama sampai terakhir
  const roll = () => {
    const list = $("#estrounds"),
      slots = [...list.querySelectorAll("[data-n]")];
    if (RM || !slots.length) return;
    rolling = true;
    list.classList.add("rolling");
    $("#estnew").disabled = $("#estreset").disabled = true;
    $("#estmsg").textContent = "Lagi diacak... 🎲";
    const rnd = () => PEOPLE[(Math.random() * PEOPLE.length) | 0],
      put = (el, n) => (el.tagName === "B" ? (el.textContent = n) : (el.innerHTML = chipIn(n))),
      t0 = performance.now();
    slots.forEach((el) => {
      el.classList.add("spin");
      put(el, rnd()); // langsung ketutup nama acak, jadwal asli nggak sempat kelihatan
    });
    const tm = setInterval(() => {
      const t = performance.now() - t0;
      let left = 0;
      slots.forEach((el, k) => {
        if (!el.classList.contains("spin")) return;
        if (t >= 700 + k * 45) {
          put(el, el.dataset.n);
          el.classList.remove("spin");
          el.classList.add("land");
        } else {
          put(el, rnd());
          left++;
        }
      });
      if (!left) {
        clearInterval(tm);
        rolling = false;
        list.classList.remove("rolling");
        render();
        const r = list.getBoundingClientRect();
        Y.burst(r.left + r.width / 2, r.top + 40, 30, 120);
      }
    }, 70);
  };

  // balik ke default (semua "???"). konfirmasi dulu biar nggak kepencet
  let resetT = 0;
  const RESET_TXT = "↺ Reset ke awal";
  $("#estreset").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (rolling || !st.rounds) return;
    if (!b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = "Yakin? Jadwal & poin kehapus";
      clearTimeout(resetT);
      resetT = setTimeout(() => {
        b.classList.remove("sure");
        b.textContent = RESET_TXT;
      }, 2500);
      return;
    }
    clearTimeout(resetT);
    b.classList.remove("sure");
    b.textContent = RESET_TXT;
    st = { rounds: null, final: null };
    finSeen = danceSeen = false;
    save();
    render();
  });

  // ---------- layar hukuman ----------
  const RULES = [
    "<i>🕺</i><span><b>Joget TikTok</b> bareng-bareng, lagunya diundi dari <b>4 dance</b> 🎲</span>",
    "<i>💄</i><span>Muka di-<b>bedakin full</b> &amp; bibirnya pakai <b>lipstik</b></span>",
    "<i>📱</i><span>Video jogetnya di-upload ke <b>story IG</b>, nggak boleh dihapus selama <b>24 jam</b></span>",
  ];
  // backsound pas nama yang kalah keluar (sama kayak Siapa Pintar & Spelling kata)
  const BOBA = { id: "JOXUEZloyZE", at: 4 * 3600 + 10 * 60, end: 4 * 3600 + 15 * 60, t: "Boba Date ♥", a: "stream cafe" };
  // 4 pilihan dance (video TikTok, diputar lewat player resminya TikTok)
  const REROLL_MAX = 1;
  const DANCES = [
    { n: "Negoro Angin", e: "🌪️", id: "7719367897495162133", u: "https://www.tiktok.com/@abaydcc/video/7719367897495162133" },
    { n: "Onty Holic", e: "💅", id: "7698708764353957172", u: "https://www.tiktok.com/@iniriffaaa0/video/7698708764353957172" },
    { n: "Dame Tu Cosita", e: "👽", id: "7311195555781299462", u: "https://www.tiktok.com/@cartoong33/video/7311195555781299462" },
    { n: "Astaga Becanda", e: "😜", id: "7667738216606305556", u: "https://www.tiktok.com/@abdltff2_/video/7667738216606305556" },
  ];
  const jgO = $("#jogo"),
    jgFx = FX.fireworks(jgO.querySelector("canvas"));
  FX.allFx.push(jgFx);
  let T = [],
    tick = 0,
    t0 = 0;
  // sumber data joget: estafet (5 terbawah) atau tebak lagu (1 terbawah, lewat window.YEPJoget)
  const EST = {
    pt: () => points(),
    bottom: () => bottom(),
    final: () => st.final,
    setFinal: (l) => {
      st.final = l;
      st.finAt = Date.now();
      save();
      setTimeout(pub, FIN_MS() + 300);
      render();
    },
    n: LOSERS,
    pairs: true,
    // tampilan & musik hukuman sama kayak Siapa Pintar / Spelling kata, plus tombol "Pilih Dance"
    verdict: { rules: RULES, dance: true },
    auto: { song: BOBA, ms: 5 * 60000 },
    txt: { wait: "Yang kalah di Estafet sedotan...", title: "HUKUMAN\nESTAFET SEDOTAN\u00a0🕺" },
    getDance: () => (st.final && st.dance != null ? st.dance : null),
    // acak ulang dance cuma boleh 1x (biar nggak diacak terus sampai dapet dance yang enak)
    canReroll: () => st.dance != null && !(st.rerolls >= REROLL_MAX),
    setDance: (i, again) => {
      st.dance = i;
      if (again) st.rerolls = (st.rerolls || 0) + 1;
      st.danceAt = Date.now();
      save();
      setTimeout(pub, DANCE_MS + 300);
    },
  };
  let src = EST;
  const clearAll = () => {
    T.forEach(clearTimeout);
    T = [];
    clearInterval(tick);
  };
  const showWho = (list) => {
    const one = (p, i) => `<span class="jg-p" style="--i:${i}">${av(p)}<b>${esc(p)}</b><small>${src.pt()[p]} poin</small></span>`;
    // siapa pintar: kartu yang kalah + daftar hukumannya aja (juara nggak ditampilin, nggak pakai timer)
    const v = src.verdict;
    if (v) {
      return ($("#jgwho").innerHTML = `<div class="jg-verdict">
          <div class="jg-vlose${list.length > 1 ? " many" : ""}">${list.map((p, i) => `<span class="jg-p" style="--i:${i}">${av(p)}<b>${esc(p)}</b><small>😵 Kalah · ${src.pt()[p]} poin</small></span>`).join("")}
            <ol class="jg-rules">${v.rules.map((r, i) => `<li style="--i:${i + 1}">${r}</li>`).join("")}</ol>
          </div>${v.dance ? danceHtml(list) : ""}
        </div>`);
    }
    // estafet: joget berpasangan (urutan final udah diacak: [0,1] pasangan 1, [2,3] pasangan 2)
    $("#jgwho").innerHTML = src.pairs
      ? Array.from({ length: Math.ceil(list.length / 2) }, (_, k) => `<div class="jg-pair" style="--i:${k * 2}"><small>Pasangan ${k + 1}</small><div>${one(list[2 * k], 2 * k)}${list[2 * k + 1] ? `<span class="jg-amp">&amp;</span>${one(list[2 * k + 1], 2 * k + 1)}` : ""}</div></div>`).join("")
      : list.map(one).join("");
  };
  // ---------- pilih dance (estafet) ----------
  const danceHtml = (list) => {
    const d = src.getDance();
    return `<div class="jg-dance">
        <div class="jg-dgrid" hidden>${DANCES.map((x, i) => `<span class="jg-dc" data-i="${i}"><i>${x.e}</i><small>Joget</small><b>${esc(x.n)}</b></span>`).join("")}</div>
        <div class="jg-dacts">
          <button type="button" class="btn jg-dbtn" id="jgpick">${d == null ? "💃 Pilih Dance" : `▶️ Lanjut: Joget ${esc(DANCES[d].n)}`}</button
          >${d == null || !src.canReroll() ? "" : `<button type="button" class="btn ghost jg-dbtn" id="jgreroll">🎲 Acak joget lagi (1x)</button>`}
        </div>${d != null && !src.canReroll() ? `<small class="jg-dnote">Acak ulang udah dipakai 1x, dance-nya dikunci 🔒</small>` : ""}
      </div>
      <div class="jg-stage" hidden>
        <div class="jg-sinfo">
          <span class="jg-dsel"><i>${d == null ? "" : DANCES[d].e}</i><small>Dance kepilih</small><b>${d == null ? "" : `Joget ${esc(DANCES[d].n)}`}</b></span>
          <div class="jg-slose">${list.map((p, i) => `<span class="jg-c" style="--i:${i}">${av(p)}<b>${esc(p)}</b></span>`).join("")}</div>
          <p class="jg-sst" id="jgsst" aria-live="polite">⏳ Muter lagu…</p>
          <button type="button" class="btn ghost jg-again" id="jgagain" hidden>↺ Putar ulang</button>
        </div>
        <div class="jg-vid"></div>
      </div>`;
  };
  let dRun = false,
    dFrame = null,
    dReady = false,
    dShown = false,
    dHintT = 0;
  const ttSend = (type, value = null) => dFrame?.contentWindow?.postMessage({ type, value, "x-tiktok-player": true }, "*");
  const ttPlay = () => {
    ttSend("unMute");
    ttSend("play");
  };
  const sst = (t) => $("#jgsst") && ($("#jgsst").textContent = t);
  // player TikTok disiapin duluan (diam) pas tombol ditekan, biar pas dance-nya kepilih lagunya langsung bunyi
  const loadDance = (d) => {
    const x = DANCES[d],
      box = $("#jgwho .jg-vid");
    dReady = dShown = false;
    box.innerHTML = `<iframe title="Joget ${esc(x.n)}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen
        src="https://www.tiktok.com/player/v1/${x.id}?autoplay=0&loop=0&music_info=1&description=0&rel=0&controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=1&closed_caption=0"></iframe>
      <a class="jg-tt" href="${x.u}" target="_blank" rel="noopener">Lagunya nggak muter? Buka di TikTok ↗</a>`;
    dFrame = box.querySelector("iframe");
  };
  const showDance = (d) => {
    const x = DANCES[d];
    M()?.jogetStop(); // backsound berhenti, gantian lagu dance-nya
    jgO.classList.remove("dpick");
    jgO.classList.add("staged");
    $("#jgwho .jg-dsel i").textContent = x.e;
    $("#jgwho .jg-dsel b").textContent = `Joget ${x.n}`;
    $("#jgwho .jg-stage").hidden = false;
    dShown = true;
    if (src === EST && !danceSeen) {
      danceSeen = true;
      pub();
    }
    sst("⏳ Muter lagu…");
    if (dReady) ttPlay();
    jgFx.burst(6);
    clearTimeout(dHintT);
    // browser kadang nolak muter sendiri: kasih tau host buat klik videonya
    dHintT = setTimeout(() => !jgO.classList.contains("dancing") && !jgO.classList.contains("over") && sst("Belum bunyi? Klik ▶️ di videonya"), 6000);
  };
  // again = "Acak joget lagi": diundi ulang dari 3 dance lainnya (biar pasti ganti)
  const pickDance = (again = false) => {
    if (dRun || !src.verdict?.dance || !$("#jgpick")) return;
    let d = src.getDance();
    if (again === true && !src.canReroll()) return;
    const fresh = d == null || again === true;
    // yang kepilih ditentuin & DISIMPEN duluan, baru animasinya jalan
    if (fresh) {
      const pool = DANCES.map((_, i) => i).filter((i) => d == null || i !== d);
      d = pool[rnd(pool.length)];
      danceSeen = false;
      src.setDance(d, again === true);
    }
    dRun = true;
    $("#jgpick").disabled = true;
    if ($("#jgreroll")) $("#jgreroll").hidden = true;
    stopAuto(); // dance-nya diputar sampai habis, layar nggak nutup sendiri
    loadDance(d);
    if (!fresh || RM) return showDance(d);
    jgO.classList.add("dpick");
    $("#jgpick").textContent = "🎲 Lagi dipilih…";
    const grid = $("#jgwho .jg-dgrid");
    grid.hidden = false;
    const cells = [...grid.children],
      total = DANCES.length * (4 + rnd(2)) + d + 1; // highlight terakhir pasti jatuh di dance yang kepilih
    let k = 0;
    const spin = () => {
      cells.forEach((c) => c.classList.remove("hl"));
      cells[k % cells.length].classList.add("hl");
      k++;
      if (k < total) return T.push(setTimeout(spin, 80 + Math.max(0, k - total + 12) ** 2 * 4));
      cells.forEach((c, i) => {
        c.classList.toggle("got", i === d);
        c.classList.toggle("safe", i !== d);
      });
      $("#jgpick").textContent = `${DANCES[d].e} Joget ${DANCES[d].n}!`;
      jgFx.burst(4);
      T.push(setTimeout(() => showDance(d), 1800));
    };
    spin();
  };
  const danceReset = () => {
    clearTimeout(dHintT);
    dRun = dReady = dShown = false;
    dFrame = null;
    jgO.classList.remove("dpick", "staged", "dancing", "over");
  };
  $("#jgwho").addEventListener("click", (e) => {
    if (e.target.closest("#jgpick")) pickDance();
    else if (e.target.closest("#jgreroll")) pickDance(true);
    else if (e.target.closest("#jgagain")) {
      $("#jgagain").hidden = true;
      jgO.classList.remove("over");
      sst("⏳ Muter lagu…");
      ttSend("seekTo", 0);
      ttPlay();
    }
  });
  // kabar dari player TikTok: siap / muter / selesai / error
  addEventListener("message", (e) => {
    if (!dFrame || e.source !== dFrame.contentWindow) return;
    let m = e.data;
    if (typeof m === "string") {
      try {
        m = JSON.parse(m);
      } catch (err) {
        return;
      }
    }
    if (!m || !m["x-tiktok-player"]) return;
    if (m.type === "onPlayerReady") {
      dReady = true;
      if (dShown) ttPlay();
    } else if (m.type === "onStateChange" && m.value === 1) {
      clearTimeout(dHintT);
      jgO.classList.remove("over");
      jgO.classList.add("dancing");
      $("#jgagain").hidden = true;
      sst("💃 Joget! 🕺");
      jgFx.rate(1400);
    } else if (m.type === "onStateChange" && m.value === 0) {
      jgO.classList.remove("dancing");
      jgO.classList.add("over");
      sst("Udah! 👏 Jangan lupa upload story IG-nya ya 📱");
      $("#jgagain").hidden = false;
      jgFx.burst(10);
      jgFx.rate(600);
    } else if (m.type === "onPlayerError") {
      clearTimeout(dHintT);
      sst("Gagal dimuat 😵 Klik \"Buka di TikTok\" ⬇️");
      $("#jgwho .jg-tt")?.classList.add("err");
    }
  });
  const fmt = (ms) => {
    const s = Math.ceil(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const resetTimer = () => {
    clearInterval(tick);
    t0 = 0;
    $("#jgclock").textContent = fmt(src.ms || JOGET_MS);
    $("#jgbar").style.width = "100%";
    $("#jgstart").textContent = src.txt?.start || "▶️ Mulai joget!";
    $("#jgstart").disabled = false;
    jgO.classList.remove("dancing", "over");
    jgFx.rate(0);
  };
  const reveal = () => {
    jgO.classList.add("reveal");
    // emoji dibungkus biar tetap berwarna (judulnya pakai teks gradasi, emoji polos jadi siluet)
    $("#jglbl").innerHTML = esc(src.txt?.title || (src.pairs ? "🕺 JOGET BERPASANGAN! 💃" : "🕺 JOGET!")).replace(/\p{Extended_Pictographic}\uFE0F?/gu, '<span class="jg-emo">$&</span>').replace(/\n/g, "<br />");
    showWho(src.final());
    if (src === EST && !finSeen) {
      finSeen = true;
      pub();
    }
    $("#jgtimer").hidden = !!src.verdict; // hukuman siapa pintar nggak pakai timer
    resetTimer();
    jgFx.burst(6);
  };
  // src.auto = { song, ms }: musik langsung muter pas layar dibuka (klik tombolnya = izin bunyi dari browser),
  // layar nutup sendiri setelah ms. Bisa ditutup duluan pakai ✕ (hitung mundurnya jalan di belakang, nggak ditampilin).
  let autoT = 0;
  const stopAuto = () => {
    clearInterval(autoT);
    autoT = 0;
  };
  const startAuto = () => {
    stopAuto();
    const a = src.auto;
    if (!a) return;
    M()?.jogetStart(null, a.song);
    const end = performance.now() + a.ms;
    const step = () => {
      if (performance.now() >= end) closeJoget();
    };
    step();
    autoT = setInterval(step, 250);
  };
  const openJoget = (from) => {
    src = from || EST;
    clearAll();
    danceReset();
    jgO.classList.remove("reveal", "dancing", "over");
    $("#jgwho").innerHTML = "";
    $("#jgtimer").hidden = true;
    $("#jgdraw").hidden = true;
    $("#jglbl").textContent = src.txt?.wait || "Yang kena hukuman joget...";
    jgO.classList.toggle("verdict", !!src.verdict);
    FX.openOv(jgO, jgFx);
    jgFx.rate(0);
    startAuto();
    // src.fresh: game-nya udah ngundi sendiri barusan (spelling kata), layar ini tinggal nampilin animasi undiannya
    if (src.final() && !src.fresh) return reveal();
    const b = src.bottom();
    let picks;
    if (src.fresh) picks = src.final().filter((p) => !b.sure.includes(p));
    else {
      // yang kena + pasangannya ditentuin & DISIMPEN duluan, baru animasinya jalan.
      // Jadi nutup layar pas lagi diundi nggak bisa dipakai buat ngulang undian.
      picks = b.tied.length > b.need ? shuffle(b.tied).slice(0, b.need) : b.tied.slice(0, b.need);
      const fin = [...b.sure, ...picks];
      src.setFinal(src.pairs ? shuffle(fin) : fin);
    }
    if (b.tied.length > b.need) {
      T.push(
        setTimeout(
          () => {
            $("#jgdraw").hidden = false;
            $("#jgdrawt").innerHTML = `${b.sure.length ? `${b.sure.map(esc).join(", ")} udah pasti kena. ` : ""}Sisa <b>${b.need} slot</b>, ${b.tied.length} orang seri <b>${b.cut} poin</b>. Diundi!`;
            $("#jgpool").innerHTML = b.tied.map((p) => `<span class="jg-c" data-n="${esc(p)}">${av(p)}<b>${esc(p)}</b></span>`).join("");
            const cells = [...$("#jgpool").children];
            let k = 0,
              steps = RM ? 0 : 22 + ((Math.random() * cells.length) | 0);
            const spin = () => {
              cells.forEach((c) => c.classList.remove("hl"));
              if (steps-- > 0) {
                cells[k++ % cells.length].classList.add("hl");
                T.push(setTimeout(spin, 90 + (22 - Math.max(0, steps)) * 6));
                return;
              }
              cells.forEach((c) => c.classList.toggle("got", picks.includes(c.dataset.n)));
              cells.forEach((c) => c.classList.toggle("safe", !picks.includes(c.dataset.n)));
              jgFx.burst(3);
              T.push(setTimeout(reveal, RM ? 0 : 2200));
            };
            spin();
          },
          RM ? 0 : 1600,
        ),
      );
      return;
    }
    T.push(setTimeout(reveal, RM ? 0 : 2200));
  };
  $("#estgo").addEventListener("click", () => open && (st.final || !remote()) && openJoget(EST));
  window.YEPJoget = { open: openJoget };

  const M = () => window.YEPMusic;
  const begin = () => {
    if (t0) return;
    t0 = performance.now();
    jgO.classList.add("dancing");
    $("#jgstart").textContent = src.txt?.go || "Joget! 💃🕺";
    jgFx.rate(1400);
    clearInterval(tick);
    tick = setInterval(() => {
      const ms = src.ms || JOGET_MS,
        left = Math.max(0, ms - (performance.now() - t0));
      $("#jgclock").textContent = fmt(left);
      $("#jgbar").style.width = (left / ms) * 100 + "%";
      jgO.classList.toggle("last", left <= 10000 && left > 0);
      if (left <= 0) {
        clearInterval(tick);
        jgO.classList.remove("dancing", "last");
        jgO.classList.add("over");
        $("#jgclock").textContent = "Udah! 👏";
        $("#jgstart").textContent = "Selesai 🎉";
        jgFx.burst(10);
        jgFx.rate(600);
        M()?.jogetStop();
      }
    }, 200);
  };
  // mulai: putar Goyang Dumang, timer jalan pas lagunya beneran bunyi (maks nunggu 4 detik)
  $("#jgstart").addEventListener("click", () => {
    if (t0 || $("#jgstart").disabled) return;
    $("#jgstart").disabled = true;
    const ok = M()?.jogetStart(begin, src.song);
    if (!ok) return begin();
    $("#jgstart").textContent = "⏳ Muter lagu…";
    T.push(setTimeout(begin, 4000));
  });
  $("#jgreset").addEventListener("click", () => {
    T.forEach(clearTimeout);
    T = [];
    M()?.jogetStop();
    resetTimer();
  });
  const closeJoget = () => {
    stopAuto();
    clearAll();
    danceReset();
    $("#jgwho").innerHTML = ""; // player TikTok ikut dibuang biar lagunya berhenti
    jgO.classList.remove("last");
    M()?.jogetEnd();
    FX.closeOv(jgO, jgFx);
  };
  $("#jogx").addEventListener("click", closeJoget);

  // ---------- HP wasit (wasit-estafet.html) ----------
  // 1 HP aja (dioper ke wasit tiap ronde): scan QR -> wasit-estafet.html. Dari HP: tap tim yang menang, batalin ronde
  // terakhir, umumkan hukuman, pilih dance. Selama HP nyambung, tombol monitor dikunci (ambil alih pakai kode di HP).
  // Undian (jadwal, yang kalah, dance) tetap dijalanin monitor, HP cuma "remote".
  const LIVE_K = "yep-est-live",
    OWN_K = "yep-est-owner",
    BROKERS = [
      { url: "wss://broker.emqx.io:8084/mqtt" },
      { url: "wss://broker.hivemq.com:8884/mqtt" },
      { url: "wss://public.cloud.shiftr.io", username: "public", password: "public" },
    ],
    LIBS = ["https://unpkg.com/mqtt@5.18.0/dist/mqtt.min.js", "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"];
  const CODES = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
    genCode = (n = 6) => Array.from({ length: n }, () => CODES[rnd(32)]).join("");
  let room = store.get("yep-est-room", null);
  if (!room) {
    room = genCode(5);
    store.set("yep-est-room", room);
  }
  const TP = (k) => `yep-est/${room}/${k}`;
  let live = false,
    owner = store.get(OWN_K, null), // { id, code }
    seen = 0, // terakhir HP wasit kedengeran (ms)
    away = false, // HP wasit lagi dipegang tab monitor lain
    mqs = [],
    kickId = "",
    pubT = 0;
  const BOOT = Date.now();
  const online = () => !!owner && Date.now() - seen < 15000;
  const lostLong = () => !!owner && Date.now() - (seen || BOOT) > 120000;
  const remote = () => !!owner && !!store.get(LIVE_K, false);
  const fp = (id) => {
    let h = 0x811c9dc5;
    for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(36);
  };
  // HP baru dikasih tau hasilnya setelah animasi di TV kelar
  const FIN_MS = () => {
    const b = bottom();
    return b.tied.length > b.need ? 9500 : 2600;
  };
  const DANCE_MS = 6800;
  // udah tampil di TV (dikabarin langsung pas tampil), atau waktunya udah lewat (jaga-jaga layarnya ditutup duluan)
  const finShown = () => !!st.final && (finSeen || !st.finAt || Date.now() - st.finAt > FIN_MS());
  const danceShown = () => st.dance != null && (danceSeen || !st.danceAt || Date.now() - st.danceAt > DANCE_MS);
  const link = () => new URL("wasit-estafet.html?r=" + room, location.href).href;
  const load = (src) =>
    new Promise((ok, no) => {
      const sc = document.createElement("script");
      sc.src = src;
      sc.onload = ok;
      sc.onerror = no;
      document.head.append(sc);
    });
  // isi buat HP wasit
  const view = () => {
    if (!st.rounds) return { ready: false };
    const pt = points(),
      cur = curRound(),
      lastFin = (cur === -1 ? ROUNDS : cur) - 1,
      b = bottom(),
      n = done(),
      R = (i) => ({ r: i + 1, w: st.rounds[i].w, a: st.rounds[i].a, b: st.rounds[i].b, win: st.rounds[i].win === null ? "" : "AB"[st.rounds[i].win] });
    const v = {
      ready: true,
      total: ROUNDS,
      done: n,
      losers: LOSERS,
      rank: PEOPLE.slice()
        .sort((x, y) => pt[y] - pt[x] || idx(x) - idx(y))
        .map((p) => [p, pt[p]]),
      zone: n ? [...b.sure, ...b.tied] : [],
      last: lastFin >= 0 && !st.final ? R(lastFin) : null,
    };
    if (cur >= 0) v.now = R(cur);
    else {
      v.fin = true;
      v.final = st.final ? { who: finShown() ? st.final : [], anim: !finShown() } : null;
      v.dance = st.final && st.dance != null ? { ...(danceShown() ? { n: DANCES[st.dance].n, e: DANCES[st.dance].e } : {}), anim: !danceShown(), re: EST.canReroll() } : null;
    }
    return v;
  };
  function pub() {
    if (!live || away || !mqs.some((c) => c.connected)) return;
    clearTimeout(pubT);
    pubT = setTimeout(() => {
      const at = Date.now(),
        pubMsg = JSON.stringify({ live: open, taken: owner ? fp(owner.id) : "", ...(kickId ? { kick: kickId } : {}), at }),
        priv = owner && open ? JSON.stringify({ ...view(), code: owner.code, at }) : null;
      mqs.forEach((c) => {
        if (!c.connected) return;
        c.publish(TP("state"), pubMsg, { retain: true, qos: 1 });
        if (priv) c.publish(TP("w/" + owner.id), priv, { retain: true, qos: 1 });
      });
    }, 30);
  }
  function drawPhone() {
    const box = $("#estphone");
    if (!box) return;
    if (!open || !st.rounds) {
      box.innerHTML = `<button type="button" class="btn ghost" disabled>📱 HP wasit</button><small>${open ? "Acak jadwal dulu, baru HP wasit bisa nyambung." : "QR muncul setelah game dibuka."}</small>`;
      return;
    }
    if (!live) {
      box.innerHTML = `<button type="button" class="btn ghost" id="estphon">📱 Pakai HP wasit</button><small>1 HP buat wasit, dioper tiap ronde: tap tim yang menang, umumkan hukuman &amp; pilih dance dari HP. Selama nyambung, tombol monitor dikunci (anti utak-atik).</small>`;
      return;
    }
    if (away) {
      box.innerHTML = `<span>📱 HP wasit lagi dipegang <b>tab monitor lain</b> (cuma boleh 1 tab).</span><button type="button" class="btn ghost" id="estphhere">Pakai di tab ini</button>`;
      return;
    }
    const nOn = mqs.filter((c) => c.connected).length;
    let qr = "";
    try {
      const q = window.qrcode(0, "M");
      q.addData(link());
      q.make();
      qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch (e) {}
    box.innerHTML = `${owner ? "" : `<div class="tl-qr">${qr || "⏳"}</div>`}
      <div class="tl-bi">
        <b>${owner ? (online() ? "📱 HP wasit nyambung ✓" : "📱 HP wasit offline…") : "📱 Scan pakai 1 HP buat wasit"}</b>
        <span>Kode room: <code>${room}</code> · <span class="tl-conn${nOn ? " ok" : ""}">${nOn ? `online · ${nOn}/${mqs.length} server` : "nyambung…"}</span></span>
        ${
          owner
            ? `<span>🔒 Tombol monitor dikunci, semua kendali dari HP ini. Mau lepas / ganti HP / balik ke monitor? Tekan <b>🔐 Ambil alih monitor</b>.</span>`
            : `<a href="${esc(link())}" target="_blank" rel="noopener">${esc(link())}</a><span>HP pertama yang scan jadi HP wasit, HP lain ditolak.</span>
               <span class="acts"><button type="button" class="btn ghost" id="estphoff">Matikan HP wasit</button></span>`
        }
      </div>`;
  }
  // ---------- 1 tab monitor aja (kalau 2 tab dua-duanya nyambung, keputusannya bisa bentrok) ----------
  const TAB = Math.random().toString(36).slice(2),
    HK = "yep-est-host";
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
  const beat = () => {
    try {
      localStorage.setItem(HK, JSON.stringify({ tab: TAB, t: Date.now() }));
    } catch (e) {}
  };
  addEventListener("pagehide", () => {
    const h = hostNow();
    if (h && h.tab === TAB) localStorage.removeItem(HK);
  });
  const loadSt = () => {
    const s = store.get(KEY, null);
    return valid(s) ? s : { rounds: null, final: null };
  };
  // tab lain ngubah data: ikut update (tampilan aja)
  addEventListener("storage", (e) => {
    if (e.key === KEY) st = loadSt();
    else if (e.key === OWN_K) owner = store.get(OWN_K, null);
    else if (e.key !== LIVE_K) return;
    render();
  });
  const connect = async (force) => {
    try {
      if (!window.mqtt || !window.qrcode) await Promise.all(LIBS.map(load));
    } catch (e) {
      $("#estphone").innerHTML = `<span class="tl-err">Gagal nyambung, cek internetnya ya.</span> <button type="button" class="btn ghost" id="estphon">Coba lagi</button>`;
      return;
    }
    if (mqs.length) return drawPhone();
    if (otherHost() && force !== true) {
      away = true;
      return render();
    }
    away = false;
    beat();
    st = loadSt(); // ambil data terbaru (bisa aja barusan diubah tab lain)
    const cid = "yepest_" + Math.random().toString(16).slice(2, 10);
    mqs = BROKERS.map((b) => {
      const c = window.mqtt.connect(b.url, {
        clientId: cid,
        username: b.username,
        password: b.password,
        reconnectPeriod: 3000,
        connectTimeout: 20000,
        will: { topic: TP("state"), payload: JSON.stringify({ live: false, taken: "", at: Date.now() }), retain: true, qos: 1 },
      });
      c.on("connect", () => {
        c.subscribe([TP("claim"), TP("hb"), TP("act"), TP("hello")], { qos: 1 });
        pub();
        drawPhone();
      });
      c.on("offline", drawPhone);
      c.on("error", () => {});
      c.on("message", (topic, buf) => onMsg(topic, buf));
      return c;
    });
    render();
  };
  // aksi dari HP. Pesan yang sama bisa nyampe sampai 3x (lewat 3 server): yang udah pernah diproses (kode k) dilewatin
  const doneK = [];
  const remoteAct = (m) => {
    if (m.a === "win") return setWin(+m.r - 1, m.t === "A" ? 0 : m.t === "B" ? 1 : null);
    if (m.a === "pun") {
      if (st.final || done() < ROUNDS) return false;
      openJoget(EST);
      return true;
    }
    if (m.a === "dance") {
      if (!st.final) return false;
      if (m.re === true && !EST.canReroll()) return false; // jatah acak ulang udah kepakai
      const again = m.re === true && st.dance != null,
        here = !jgO.hidden && src === EST;
      if (here && !jgO.classList.contains("reveal")) return false; // yang kalah masih diundi di TV
      if (here && dRun && !jgO.classList.contains("staged")) return false; // roda dance lagi muter
      if (here && jgO.classList.contains("staged") && !again) {
        // lagi diputar: ulang dari awal
        ttSend("seekTo", 0);
        ttPlay();
        return true;
      }
      if (!here || jgO.classList.contains("staged")) {
        // layar dibuka ulang (video lama dibuang), baru diundi / diputar
        openJoget(EST);
        T.push(setTimeout(() => pickDance(again), 1500));
      } else pickDance(again);
      return true;
    }
    return false;
  };
  const onMsg = (topic, buf) => {
    let m;
    try {
      m = JSON.parse(buf.toString());
    } catch (e) {
      return;
    }
    if (!m || typeof m.id !== "string" || m.id.length > 40) return;
    const mine = owner && owner.id === m.id;
    if (topic === TP("claim")) {
      if (!owner && open && st.rounds) {
        owner = { id: m.id, code: genCode() };
        store.set(OWN_K, owner);
        kickId = "";
        seen = Date.now();
        return render(); // mulai sekarang tombol monitor dikunci
      }
      if (mine) seen = Date.now();
      pub();
      return drawPhone();
    }
    if (!mine) return topic === TP("hello") ? pub() : undefined;
    const was = online();
    seen = Date.now();
    if (topic === TP("hello")) pub();
    if (topic === TP("act") && typeof m.a === "string" && typeof m.k === "string" && !doneK.includes(m.k)) {
      doneK.push(m.k);
      if (doneK.length > 60) doneK.shift();
      if (!remoteAct(m)) pub();
    }
    if (!was) render();
  };
  const disconnect = () => {
    mqs.forEach((c) => {
      if (c.connected) c.publish(TP("state"), JSON.stringify({ live: false, taken: "", ...(kickId ? { kick: kickId } : {}), at: Date.now() }), { retain: true, qos: 1 });
      setTimeout(() => c.end(false), 300);
    });
    mqs = [];
  };
  const release = () => {
    if (!owner) return;
    kickId = owner.id;
    mqs.forEach((c) => c.connected && c.publish(TP("w/" + owner.id), "", { retain: true, qos: 1 })); // hapus data pribadinya
    owner = null;
    store.set(OWN_K, null);
    seen = 0;
  };
  const phoneOff = () => {
    release();
    live = false;
    away = false;
    store.set(LIVE_K, false);
    disconnect();
    render();
  };
  // tiap 2 detik: jaga 1 tab, kirim ulang status tiap 10 detik, HP wasit offline / balik online -> tampilan ikut berubah
  let wasOn = false,
    rep = 0;
  setInterval(() => {
    if (live) {
      if (mqs.length) {
        if (otherHost()) {
          mqs.forEach((c) => c.end(false));
          mqs = [];
          away = true;
          render();
        } else beat();
      } else if (away && !otherHost()) connect();
      if (++rep % 5 === 0) pub();
    }
    if (online() !== wasOn) {
      wasOn = online();
      render();
    }
  }, 2000);
  $("#estphone").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "estphon") {
      live = true;
      store.set(LIVE_K, true);
      connect();
    } else if (b.id === "estphhere") connect(true);
    else if (b.id === "estphoff" && !owner) phoneOff();
  });

  // ---------- kunci game (sama kayak Tebak lagu: password host, yang disimpen cuma SHA-256-nya) ----------
  const LOCK_H = "c985e2968a82a2c1244e8cda68c15c1f2c5e39afd6aaa860eeaac7553b70938e",
    OPEN_K = "yep-est-open";
  let open = store.get(OPEN_K, "") === LOCK_H;
  const sha = async (t) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const applyLock = () => {
    const box = $("#est");
    box.classList.toggle("locked", !open);
    $("#estlock").hidden = open;
    [...box.children].forEach((c) => c.id !== "estlock" && (c.inert = !open));
  };
  const pw = $("#estpw");
  const closePw = () => (pw.close ? pw.close() : pw.removeAttribute("open"));
  let pwFor = "open"; // "open" = buka game, "take" = ambil alih dari HP wasit
  const askPw = (mode) => {
    pwFor = mode;
    $("#estpwt").textContent = mode === "take" ? "🔐 Ambil alih monitor" : "🔓 Buka game Estafet sedotan";
    $("#estpwnote").innerHTML =
      mode === "take"
        ? `Masukin <b>kode ambil alih</b> (6 huruf) yang tampil di <b>HP wasit</b>. HP wasit bakal dilepas & tombol monitor kebuka lagi.${lostLong() ? "<br />HP wasit udah offline lama: password host juga bisa." : ""}`
        : "Masukin password buat buka gamenya.<br />Nggak tau passwordnya? <b>Tanya Kevin buat buka gamenya</b> 😉";
    $("#estpwerr").textContent = mode === "take" ? "Kodenya salah 🙅 Lihat di HP wasit ya." : "Password salah 🙅 Tanya Kevin ya.";
    $("#estpwi").type = mode === "take" ? "text" : "password";
    $("#estpwi").placeholder = mode === "take" ? "Kode di HP wasit" : "Password";
    $("#estpwi").style.textTransform = mode === "take" ? "uppercase" : "";
    $("#estpwok").textContent = mode === "take" ? "🔐 Ambil alih" : "🔓 Buka";
    $("#estpwi").value = "";
    $("#estpwerr").hidden = true;
    pw.showModal ? pw.showModal() : pw.setAttribute("open", "");
    setTimeout(() => $("#estpwi").focus(), 50);
  };
  $("#estunlock").addEventListener("click", () => askPw("open"));
  $("#esttake").addEventListener("click", () => askPw("take"));
  $("#estpwx").addEventListener("click", closePw);
  pw.addEventListener("click", (e) => e.target === pw && closePw());
  $("#estpwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = false;
    const val = $("#estpwi").value.trim();
    if (pwFor === "take") ok = !!owner && val.toUpperCase().replace(/[^A-Z0-9]/g, "") === owner.code;
    if (!ok && (pwFor === "open" || lostLong()))
      try {
        ok = (await sha(val)) === LOCK_H;
      } catch (err) {}
    if (!ok) {
      $("#estpwerr").hidden = false;
      const f = $("#estpwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#estpwi").select();
    }
    closePw();
    if (pwFor === "take") return phoneOff();
    open = true;
    store.set(OPEN_K, LOCK_H);
    applyLock();
    render();
  });
  $("#estrelock").addEventListener("click", () => {
    if (rolling || remote()) return;
    open = false;
    store.set(OPEN_K, "");
    applyLock();
    if (live) phoneOff();
    render();
  });
  applyLock();
  const rules = $("#estrules");
  $("#estrulesbtn").addEventListener("click", () => (rules.showModal ? rules.showModal() : rules.setAttribute("open", "")));
  $("#estrulesx").addEventListener("click", () => (rules.close ? rules.close() : rules.removeAttribute("open")));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !jgO.hidden) closeJoget();
  });

  render();
  // monitor ke-refresh pas HP wasit lagi dipakai: langsung nyambung lagi
  if (open && store.get(LIVE_K, false)) {
    live = true;
    connect();
  }
})();
