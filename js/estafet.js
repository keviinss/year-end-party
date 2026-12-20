// Estafet sedotan 5 ronde: tim diacak tiap ronde, wasit & dokumentasi giliran (semua kebagian tepat 1x),
// poin per orang (tim menang = +1 tiap anggotanya), 5 poin terendah kena hukuman joget
// diiringi "Goyang Dumang" 1.30 (lagunya diputar lewat js/music.js).
(() => {
  const Y = window.YEP,
    FX = window.YEPFx;
  if (!Y || !FX || !document.getElementById("est")) return;
  const { $, esc, store, face, NCOL } = Y;
  const KEY = "yep-estafet",
    ROUNDS = 5,
    LOSERS = 5,
    JOGET_MS = 95000; // 1.35, sama dengan potongan lagu Goyang Dumang
  const PEOPLE = Y.PEOPLE.slice();
  const idx = (n) => PEOPLE.indexOf(n);
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // jadwal: urutan acak -> ronde r: wasit = urutan[2r], dok = urutan[2r+1] (semua tepat 1x).
  // 8 sisanya dibagi 4 vs 4; dicoba banyak kombinasi, dipilih yang paling jarang ngulang teman setim.
  const makeOne = () => {
    const order = shuffle(PEOPLE),
      pair = {},
      key = (a, b) => (a < b ? a + "|" + b : b + "|" + a),
      cost = (team) => {
        let c = 0;
        for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) c += (pair[key(team[i], team[j])] || 0) ** 2;
        return c;
      };
    const rounds = [];
    for (let r = 0; r < ROUNDS; r++) {
      const w = order[(2 * r) % order.length],
        d = order[(2 * r + 1) % order.length],
        play = PEOPLE.filter((p) => p !== w && p !== d);
      let best = null,
        bc = Infinity;
      for (let t = 0; t < 400; t++) {
        const s = shuffle(play),
          a = s.slice(0, 4),
          b = s.slice(4, 8),
          c = cost(a) + cost(b);
        if (c < bc) {
          bc = c;
          best = [a, b];
        }
      }
      best.forEach((team) => {
        for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) pair[key(team[i], team[j])] = (pair[key(team[i], team[j])] || 0) + 1;
      });
      rounds.push({ a: best[0], b: best[1], w, d, win: null });
    }
    const reps = Object.values(pair);
    return { rounds, final: null, score: Math.max(...reps) * 1000 + reps.reduce((t, v) => t + v * v, 0) };
  };
  // bikin 40 jadwal lengkap, ambil yang teman setimnya paling merata (paling jarang ketemu orang yang sama)
  const makePlan = () => {
    let best = makeOne();
    for (let i = 0; i < 39; i++) {
      const p = makeOne();
      if (p.score < best.score) best = p;
    }
    delete best.score;
    return best;
  };

  let st = store.get(KEY, null);
  const valid = (s) =>
    s &&
    Array.isArray(s.rounds) &&
    s.rounds.length === ROUNDS &&
    s.rounds.every((r) => [...r.a, ...r.b, r.w, r.d].every((n) => PEOPLE.includes(n)));
  // default: belum diacak, semua slot masih "?" sampai tombol acak ditekan
  if (!valid(st)) st = { rounds: null, final: null };
  const save = () => store.set(KEY, st);

  const points = () => {
    const pt = Object.fromEntries(PEOPLE.map((p) => [p, 0]));
    (st.rounds || []).forEach((r) => r.win !== null && (r.win ? r.b : r.a).forEach((p) => pt[p]++));
    return pt;
  };
  const done = () => (st.rounds || []).filter((r) => r.win !== null).length;
  const curRound = () => (st.rounds ? st.rounds.findIndex((r) => r.win === null) : -1);

  // 5 terbawah. yang pasti kena = poinnya di bawah batas; yang seri di batas diundi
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
  let rolling = false;

  // tampilan default sebelum diacak
  const renderEmpty = () => {
    $("#estprog").textContent = "Belum diacak";
    $("#estrounds").innerHTML = Array.from(
      { length: ROUNDS },
      (_, i) => `<li class="est-round q" style="--i:${i}">
          <div class="est-rh">
            <b>Ronde ${i + 1}</b>
            <span class="est-roles"><span class="rw">🧑‍⚖️ Wasit: <b>???</b></span><span class="rd">📸 Dok: <b>???</b></span></span>
          </div>
          <div class="est-vs">${[0, 1]
            .map(
              (t) => `<div class="est-team t${t}">
              <div class="est-th"><b>Tim ${"AB"[t]}</b></div>
              <div class="est-mem">${qchip.repeat(4)}</div>
              <button type="button" class="est-pick" disabled>Tim ${"AB"[t]} menang</button>
            </div>`,
            )
            .join('<span class="est-x">VS</span>')}</div>
        </li>`,
    ).join("");
    $("#estrank").innerHTML = PEOPLE.map(
      () => `<li class="q">${QAV}<span class="est-nm">???</span><span class="est-dots">${"<i></i>".repeat(4)}</span><b class="est-pt">–</b></li>`,
    ).join("");
    $("#estgo").disabled = true;
    $("#estreset").disabled = true;
    $("#estnew").textContent = "🎲 Acak jadwal 5 ronde";
    $("#estnew").classList.remove("ghost");
    $("#estmsg").textContent = "Semua masih rahasia 🤫 Tekan acak bareng-bareng biar adil, nanti wajahnya muncul.";
  };

  const render = () => {
    if (!st.rounds) return renderEmpty();
    $("#estreset").disabled = false;
    $("#estnew").classList.add("ghost");
    if (!$("#estnew").classList.contains("sure")) $("#estnew").textContent = "🎲 Acak ulang";
    const pt = points(),
      cur = curRound(),
      n = done();
    $("#estprog").textContent = n === ROUNDS ? "Selesai ✓" : `Ronde ${cur + 1} / ${ROUNDS}`;
    $("#estrounds").innerHTML = st.rounds
      .map((r, i) => {
        const team = (t, list) =>
          `<div class="est-team t${t}${r.win === t ? " won" : r.win !== null ? " lost" : ""}">
            <div class="est-th"><b>Tim ${"AB"[t]}</b>${r.win === t ? '<span class="est-win">+1 poin 🏆</span>' : ""}</div>
            <div class="est-mem">${list.map((p) => chip(p)).join("")}</div>
            <button type="button" class="est-pick" data-r="${i}" data-t="${t}" aria-pressed="${r.win === t}">${r.win === t ? "✓ Menang" : `Tim ${"AB"[t]} menang`}</button>
          </div>`;
        return `<li class="est-round${i === cur ? " now" : ""}${r.win !== null ? " fin" : ""}" style="--i:${i}">
          <div class="est-rh">
            <b>Ronde ${i + 1}</b>
            <span class="est-roles"><span class="rw">🧑‍⚖️ Wasit: <b data-n="${esc(r.w)}">${esc(r.w)}</b></span><span class="rd">📸 Dok: <b data-n="${esc(r.d)}">${esc(r.d)}</b></span></span>
          </div>
          <div class="est-vs">${team(0, r.a)}<span class="est-x">VS</span>${team(1, r.b)}</div>
        </li>`;
      })
      .join("");
    // klasemen: poin terbanyak di atas; 5 terbawah ditandai zona joget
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
          <span class="est-dots" aria-label="${pt[p]} poin dari ${played(p)} main">${Array.from({ length: 4 }, (_, k) => `<i class="${k < pt[p] ? "on" : ""}"></i>`).join("")}</span>
          <b class="est-pt">${pt[p]}</b>${hot ? '<span class="est-fire" aria-hidden="true">🔥</span>' : ""}
        </li>`;
      })
      .join("");
    $("#estgo").disabled = n < ROUNDS;
    $("#estmsg").textContent =
      n === ROUNDS
        ? st.final
          ? "Hukuman udah diumumkan. Tap lagi buat buka layar jogetnya."
          : "Semua ronde beres! Saatnya umumin yang joget 🕺"
        : n
          ? "Tap tombol tim yang menang. Salah tap? Tap lagi buat batalin."
          : "Wasit tinggal tap tim yang menang tiap ronde.";
  };

  $("#estrounds").addEventListener("click", (e) => {
    const b = e.target.closest(".est-pick");
    if (!b) return;
    const r = st.rounds[+b.dataset.r],
      t = +b.dataset.t;
    r.win = r.win === t ? null : t;
    st.final = null; // hasil berubah -> pengumuman diulang
    save();
    render();
    if (r.win === t) {
      const rect = b.getBoundingClientRect();
      Y.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, 60);
    }
  });

  // acak ulang jadwal (konfirmasi dulu kalau udah ada hasil)
  let sureT = 0;
  $("#estnew").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (rolling) return;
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
    save();
    render();
    roll();
  });

  // animasi acak: nama & wajah muter cepat, lalu berhenti satu-satu dari ronde 1 sampai 5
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
        $("#estnew").disabled = $("#estreset").disabled = false;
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
      b.textContent = done() ? "Yakin? Jadwal & poin kehapus" : "Yakin? Jadwal kehapus";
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
    save();
    render();
  });

  // ---------- layar joget ----------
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
      save();
      render();
    },
    n: LOSERS,
  };
  let src = EST;
  const clearAll = () => {
    T.forEach(clearTimeout);
    T = [];
    clearInterval(tick);
  };
  const showWho = (list) => {
    $("#jgwho").innerHTML = list.map((p, i) => `<span class="jg-p" style="--i:${i}">${av(p)}<b>${esc(p)}</b><small>${src.pt()[p]} poin</small></span>`).join("");
  };
  const fmt = (ms) => {
    const s = Math.ceil(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const resetTimer = () => {
    clearInterval(tick);
    t0 = 0;
    $("#jgclock").textContent = fmt(JOGET_MS);
    $("#jgbar").style.width = "100%";
    $("#jgstart").textContent = "▶️ Mulai joget!";
    $("#jgstart").disabled = false;
    jgO.classList.remove("dancing", "over");
    jgFx.rate(0);
  };
  const reveal = () => {
    jgO.classList.add("reveal");
    $("#jglbl").textContent = "🕺 JOGET!";
    showWho(src.final());
    $("#jgtimer").hidden = false;
    resetTimer();
    jgFx.burst(6);
  };
  const openJoget = (from) => {
    src = from || EST;
    clearAll();
    jgO.classList.remove("reveal", "dancing", "over");
    $("#jgwho").innerHTML = "";
    $("#jgtimer").hidden = true;
    $("#jgdraw").hidden = true;
    $("#jglbl").textContent = "Yang kena hukuman joget...";
    FX.openOv(jgO, jgFx);
    jgFx.rate(0);
    if (src.final()) return reveal();
    const b = src.bottom();
    // undian kalau yang seri di batas lebih banyak dari slot yang tersisa
    if (b.tied.length > b.need) {
      const picks = shuffle(b.tied).slice(0, b.need);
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
              src.setFinal([...b.sure, ...picks]);
              T.push(setTimeout(reveal, RM ? 0 : 2200));
            };
            spin();
          },
          RM ? 0 : 1600,
        ),
      );
      return;
    }
    src.setFinal([...b.sure, ...b.tied].slice(0, src.n));
    T.push(setTimeout(reveal, RM ? 0 : 2200));
  };
  $("#estgo").addEventListener("click", () => openJoget(EST));
  window.YEPJoget = { open: openJoget };

  const M = () => window.YEPMusic;
  const begin = () => {
    if (t0) return;
    t0 = performance.now();
    jgO.classList.add("dancing");
    $("#jgstart").textContent = "Joget! 💃🕺";
    jgFx.rate(1400);
    clearInterval(tick);
    tick = setInterval(() => {
      const left = Math.max(0, JOGET_MS - (performance.now() - t0));
      $("#jgclock").textContent = fmt(left);
      $("#jgbar").style.width = (left / JOGET_MS) * 100 + "%";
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
    const ok = M()?.jogetStart(begin);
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
    clearAll();
    jgO.classList.remove("last");
    M()?.jogetEnd();
    FX.closeOv(jgO, jgFx);
  };
  $("#jogx").addEventListener("click", closeJoget);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !jgO.hidden) closeJoget();
  });

  render();
})();
