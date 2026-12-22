// Spelling kata: 11 ronde, tiap ronde 1 wasit giliran (semua kebagian tepat 1x) & sisanya 5 vs 5 (jadwal sama adilnya
// kayak estafet sedotan, lewat window.YEPFair). Wasit bacain kata, tim gantian ngeja 1 huruf per orang:
// maju dari orang pertama, lalu yang ngomong huruf terakhir langsung mulai lagi dari huruf pertama dengan arah dibalik.
// Tiap ronde DUEL: Tim A & Tim B sama-sama dapet 1 giliran, masing-masing kata baru (panjangnya mirip).
// Tim yang bener: +1 poin tiap anggotanya (bisa dua-duanya). Dua-duanya salah = duel ulang pakai kata baru,
// terus sampai ronde itu ada pemenangnya. Akhir game: 2 poin terendah cium kening teman (temannya diundi).
// Pakai HP wasit (wasit.html) = mode remote: semua kendali dari HP, tombol di monitor dikunci (ambil alih pakai password).
(() => {
  const Y = window.YEP,
    F = window.YEPFair;
  if (!Y || !F || !document.getElementById("ej")) return;
  const { $, esc, store, face, NCOL } = Y;
  const KEY = "yep-eja",
    PEOPLE = Y.PEOPLE.slice(),
    idx = (n) => PEOPLE.indexOf(n),
    { ROUNDS, TEAM, rnd, shuffle } = F,
    LOSERS = 4, // yang kena hukuman: 4 terbawah, jadi 2 pasangan saling cium kening
    UNDO_MS = 60000, // HP wasit cuma boleh batalin penilaian yang barusan (maks 1 menit)
    PUN_MS = 2600; // lama animasi undian per orang

  // kata-kata jebakan: ejaan baku yang sering salah, huruf dobel / berulang, huruf yang gampang kelewat
  const WORDS = `PRAKTIK APOTEK IJAZAH SILAKAN KUITANSI RISIKO KARIER NASIHAT KHAWATIR IKHLAS KHUSYUK SAKSOFON KWETIAU
    HIERARKI ANALISIS KOMPLEKS SEKADAR MANAJER ATMOSFER SINTESIS ZIARAH JENAZAH MAZHAB KUALITAS OBJEKTIF KATEGORI
    DEFINISI APOTEKER PRESTASI TEKWAN CAKALANG KAFILAH AKTIVITAS MANAJEMEN FREKUENSI DIAGNOSIS HIPOTESIS PSIKIATER
    MUSYAWARAH KONSEKUENSI EKUIVALEN AKUNTANSI ASTRONAUT KEKERABATAN MENGGANGGU SEMPOYONGAN KEMANUSIAAN KUALIFIKASI
    KRONOLOGIS MATEMATIKA EKOSISTEM KAPASITAS SISTEMATIS HIPERTENSI PRAKTIKUM PERUSAHAAN SEMBAHYANG ANTISIPASI
    DESKRIPSI TRANSKRIP STRATEGIS KOMPETENSI AKREDITASI KHATULISTIWA KESEIMBANGAN SPEKTAKULER KEANEKARAGAMAN
    KETIDAKADILAN PENGANGGURAN SINKRONISASI INFRASTRUKTUR MENGAKOMODASI ADMINISTRASI DISKRIMINASI TRANSPORTASI
    KESEJAHTERAAN KEPEMIMPINAN KEBERANGKATAN KEMERDEKAAN DEMOKRATISASI STANDARDISASI KARAKTERISTIK IDENTIFIKASI
    KOMUNIKATIF PERTANGGUNGAN`
    .trim()
    .split(/\s+/);

  // st.rounds[r] = { a, b, w, tries: [{ t: 0|1, word, ok: null|true|false, shown, p }] }
  // tries berpasangan (A,B / B,A): 1 pasang = 1 duel. p = huruf yang lagi dieja (buat sorotan di TV)
  // st.final = hukuman yang udah diundi: { pairs: [[a,b],[c,d]], tie, at, step, rev } (disimpen sebelum animasi, nggak bisa diundi ulang)
  //   step = pasangan yang lagi maju, rev[i] = jam pasangan i mulai diputer
  const fresh = () => ({ rounds: null, used: [], final: null });
  const valid = (s) =>
    s &&
    Array.isArray(s.used) &&
    Array.isArray(s.rounds) &&
    F.fairOK(s.rounds) &&
    s.rounds.every((r) => !("win" in r) && Array.isArray(r.tries) && r.tries.every((x) => x && (x.t === 0 || x.t === 1) && typeof x.word === "string")) &&
    (!s.final ||
      (Array.isArray(s.final.pairs) &&
        s.final.pairs.length === LOSERS / 2 &&
        s.final.pairs.flat().every((p) => PEOPLE.includes(p)) &&
        Array.isArray(s.final.rev) &&
        Number.isInteger(s.final.step)));
  const loadSt = () => {
    const s = store.get(KEY, null);
    if (!valid(s)) return fresh();
    if (!s.final) s.final = null;
    return s;
  };
  let st = loadSt();
  const save = () => store.set(KEY, st);

  // ronde beres: duel terakhir udah dinilai dua-duanya & minimal 1 tim bener
  const lastDuel = (r) => r.tries.slice(Math.max(0, (Math.ceil(r.tries.length / 2) - 1) * 2));
  const fin = (r) => {
    const d = lastDuel(r);
    return r.tries.length % 2 === 0 && d.length === 2 && d.every((x) => x.ok !== null) && d.some((x) => x.ok);
  };
  const curRound = () => (st.rounds ? st.rounds.findIndex((r) => !fin(r)) : -1);
  const done = () => (st.rounds || []).filter(fin).length;
  const allDone = () => !!st.rounds && done() === ROUNDS;
  const team = (r, t) => (t ? r.b : r.a);
  const points = () => {
    const pt = Object.fromEntries(PEOPLE.map((p) => [p, 0]));
    (st.rounds || []).forEach((r) => r.tries.forEach((x) => x.ok === true && team(r, x.t).forEach((p) => pt[p]++)));
    return pt;
  };
  // ronde ganjil Tim A duluan, ronde genap Tim B duluan
  const first = (i) => i % 2;
  // yang mulai ngeja digeser tiap ronde & tiap duel
  const order = (r, i, k) => {
    const tr = r.tries[k],
      list = team(r, tr.t),
      nth = r.tries.slice(0, k).filter((x) => x.t === tr.t).length,
      s = (i + nth) % TEAM;
    return [...list.slice(s), ...list.slice(0, s)];
  };
  // kata baru yang belum pernah keluar; kata tim kedua panjangnya dibikin mirip sama kata pertama ronde itu
  const draw = (r) => {
    let pool = WORDS.filter((w) => !st.used.includes(w));
    if (!pool.length) pool = WORDS.filter((w) => !r.tries.some((x) => x.word === w));
    if (r.tries.length) {
      const L = r.tries[0].word.length,
        d = Math.min(...pool.map((w) => Math.abs(w.length - L)));
      pool = pool.filter((w) => Math.abs(w.length - L) <= Math.max(1, d));
    }
    const w = pool[rnd(pool.length)];
    st.used.push(w);
    return w;
  };
  // ronde yang lagi jalan selalu punya 1 giliran yang belum dinilai
  const ensure = () => {
    const i = curRound();
    if (i < 0) return false;
    const r = st.rounds[i],
      last = r.tries[r.tries.length - 1];
    if (last && last.ok === null) return false;
    r.tries.push({ t: (first(i) + r.tries.length) % 2, word: draw(r), ok: null, shown: false, p: 0 });
    save();
    return true;
  };
  const decided = () => (st.rounds || []).some((r) => r.tries.some((x) => x.ok !== null));

  // ---------- hukuman: 2 poin terendah cium kening teman ----------
  // yang pasti kena = poinnya di bawah batas; yang seri di batas diundi
  const bottom = () => {
    const pt = points(),
      asc = PEOPLE.slice().sort((x, y) => pt[x] - pt[y]),
      cut = pt[asc[LOSERS - 1]],
      sure = asc.filter((p) => pt[p] < cut),
      tied = asc.filter((p) => pt[p] === cut);
    return { pt, cut, sure, tied, need: LOSERS - sure.length };
  };

  const av = (n) => `<span class="av col-${idx(n) % NCOL}">${face(idx(n))}</span>`;
  const chip = (n, cls = "") => `<span class="est-chip${cls}">${av(n)}<span>${esc(n)}</span></span>`;
  const QAV = `<span class="av q" aria-hidden="true">?</span>`;

  // contekan wasit: huruf -> siapa yang ngomong. Putaran 1 maju, putaran 2 dibalik mulai dari yang ngomong huruf terakhir
  const plan = (word, ord) => {
    const n = ord.length,
      L = word.length,
      end = (L - 1) % n,
      p1 = [...word].map((c, j) => [c, ord[j % n]]),
      p2 = [...word].map((c, j) => [c, ord[(((end - j) % n) + n) % n]]);
    return [p1, p2];
  };
  // off = posisi huruf pertama list ini di urutan 2 putaran, at = huruf yang lagi dieja
  const pass = (lbl, list, off = 0, at = -1) =>
    `<div class="ej-pass"><small>${lbl}</small><div>${list
      .map(
        ([c, p], j) =>
          `<span class="ej-l col-${idx(p) % NCOL}${at < 0 ? "" : off + j < at ? " done" : off + j === at ? " cur" : ""}"><b>${esc(c)}</b><i>${esc(p)}</i></span>`,
      )
      .join("")}</div></div>`;

  // ---------- mode remote (HP wasit pegang kendali) ----------
  // variabel HP wasit (diisi di bagian bawah)
  const LIVE_K = "yep-eja-live",
    OWN_K = "yep-eja-owner";
  // kode ambil alih: 6 huruf acak, tampil di HP wasit, bikin baru tiap ada HP baru nyambung
  const genCode = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[rnd(32)]).join("");
  let live = false,
    owner = store.get(OWN_K, null), // { id, code }
    seen = 0, // terakhir HP wasit kedengeran (ms)
    away = false, // HP wasit lagi dipegang tab monitor lain
    lastJ = null; // penilaian terakhir (buat batalin dari HP)
  if (owner && !owner.code) {
    owner.code = genCode();
    store.set(OWN_K, owner);
  }
  const BOOT = Date.now();
  const online = () => !!owner && Date.now() - seen < 15000;
  // HP wasit hilang / mati total: setelah 2 menit offline, password host juga diterima buat ambil alih
  const lostLong = () => !!owner && Date.now() - (seen || BOOT) > 120000;
  // remote = ada HP wasit yang terdaftar & room-nya nyala. Selama itu tombol game di monitor dikunci (biar nggak diutak-atik)
  const remote = () => !!owner && !!store.get(LIVE_K, false);

  const renderEmpty = () => {
    $("#ejprog").textContent = "Belum diacak";
    $("#ejnow").innerHTML = `<div class="ej-empty"><span aria-hidden="true">🔤</span><p>Jadwal wasit &amp; tim masih rahasia 🤫<br />Tekan <b>🎲 Acak jadwal</b> bareng-bareng biar adil.</p></div>`;
    $("#ejhist").innerHTML = "";
    $("#ejrank").innerHTML = PEOPLE.map(
      () => `<li class="q">${QAV}<span class="est-nm">???</span><span class="est-dots">${"<i></i>".repeat(ROUNDS - 1)}</span><b class="est-pt">–</b></li>`,
    ).join("");
    $("#ejnew").textContent = `🎲 Acak jadwal ${ROUNDS} ronde`;
    $("#ejnew").classList.remove("ghost");
    $("#ejnew").disabled = busy;
    $("#ejnew").title = "";
    $("#ejreset").disabled = true;
    $("#ejundo").disabled = true;
    $("#ejpun").hidden = true;
    ["#ejundo", "#ejnew", "#ejreset", "#ejrelock"].forEach((s) => ($(s).hidden = false));
    $("#ejtake").hidden = true;
    $("#ejmsg").textContent = "";
    pub();
    drawPhone();
  };

  const render = () => {
    if (!st.rounds) return renderEmpty();
    if (!away) ensure(); // tab yang cuma nonton (HP wasit dipegang tab lain) nggak ikut bikin giliran baru
    const cur = curRound(),
      n = done(),
      pt = points(),
      rem = remote();
    // acak cuma 1x: acak lagi = reset dulu, dan reset baru bisa setelah semua ronde dimainkan
    $("#ejnew").classList.add("ghost");
    $("#ejnew").disabled = true;
    $("#ejnew").textContent = "🎲 Udah diacak";
    $("#ejnew").title = "Jadwal cuma bisa diacak 1x. Acak lagi setelah semua ronde beres & di-reset.";
    $("#ejreset").disabled = !allDone();
    $("#ejreset").title = allDone() ? "" : `Reset baru bisa setelah ${ROUNDS} ronde beres`;
    $("#ejundo").disabled = !decided() || !!st.final;
    ["#ejundo", "#ejnew", "#ejreset", "#ejrelock"].forEach((s) => ($(s).hidden = rem));
    $("#ejtake").hidden = !rem;
    $("#ejprog").textContent = n === ROUNDS ? "Selesai ✓" : `Ronde ${cur + 1} / ${ROUNDS}`;
    // hukuman: diumumkan dari HP wasit (mode remote) / monitor. Kalau udah diundi, siapa aja boleh buka lagi layarnya.
    $("#ejpun").hidden = n !== ROUNDS || (rem && !st.final);
    $("#ejpun").textContent = st.final ? "💋 Lihat hukuman" : "💋 Umumkan hukuman";

    if (cur < 0) {
      const top = Math.max(...PEOPLE.map((p) => pt[p])),
        champ = PEOPLE.filter((p) => pt[p] === top);
      $("#ejnow").innerHTML = `<div class="ej-empty ej-fin"><span aria-hidden="true">🏆</span><p>Semua ${ROUNDS} ronde beres!<br />Paling jago ngeja: <b>${champ.map(esc).join(", ")}</b> (${top} poin)</p>${
        st.final
          ? `<div class="ej-punl">${st.final.pairs
              .slice(0, st.final.step + 1)
              .map((pr, i) => `<span><small>Pasangan ${i + 1}</small>${av(pr[0])}<b>${esc(pr[0])}</b> 💋 <b>${esc(pr[1])}</b>${av(pr[1])}</span>`)
              .join("")}</div>`
          : `<p class="note">${rem ? "Wasit tekan <b>💋 Umumkan hukuman</b> di HP." : "Tekan <b>💋 Umumkan hukuman</b> di bawah."} ${LOSERS} poin terendah dibagi 2 pasangan, saling cium kening 💋</p>`
      }</div>`;
    } else {
      const r = st.rounds[cur],
        k = r.tries.length - 1,
        tr = r.tries[k];
      if (!tr) {
        // tab penonton: giliran baru belum dibikin tab yang pegang HP wasit
        $("#ejnow").innerHTML = `<div class="ej-empty"><span aria-hidden="true">⏳</span><p>Nyiapin giliran berikutnya…</p></div>`;
      } else {
        const ord = order(r, cur, k),
          [p1, p2] = plan(tr.word, ord),
          prev = k % 2 ? r.tries[k - 1] : null,
          duel = Math.floor(k / 2) + 1,
          L2 = tr.word.length * 2,
          at = Math.min(tr.p || 0, L2),
          now = at < L2 ? [...p1, ...p2][at] : null;
        // sorotan kuning ikut jalan: sebelum Mulai = yang mulai duluan, habis itu = yang lagi ngeja huruf sekarang
        const who = tr.shown ? (now ? now[1] : null) : ord[0];
        const side = (t) => {
          const was = prev && prev.t === t ? prev : null;
          return `<div class="est-team t${t}${tr.t === t ? " ej-turn" : was ? (was.ok ? " won" : " lost") : " ej-wait"}">
          <div class="est-th"><b>Tim ${"AB"[t]}</b>${
            tr.t === t
              ? '<span class="est-win">🎤 Giliran ngeja</span>'
              : was
                ? `<span class="est-win">${was.ok ? "✅ Benar +1" : "❌ Salah 0"} · ${esc(was.word)}</span>`
                : '<span class="ej-next">⏳ Habis ini</span>'
          }</div>
          <div class="est-mem">${(tr.t === t ? ord : team(r, t)).map((p, j) => chip(p, tr.t === t && p === who ? " ej-start" : "")).join("")}</div>
        </div>`;
        };
        $("#ejnow").innerHTML = `
        <div class="est-rh">
          <b>Ronde ${cur + 1}</b>
          <span class="est-roles"><span class="rw">🧑‍⚖️ Wasit: <b>${esc(r.w)}</b></span></span>
        </div>
        <div class="est-vs">${side(0)}<span class="est-x">VS</span>${side(1)}</div>
        <div class="ej-word${tr.shown ? " on" : ""}">
          <small>${duel > 1 ? `<b class="ej-again">🔁 Duel ke-${duel}</b> (dua tim salah, ulang pakai kata baru) · ` : ""}Giliran Tim ${"AB"[tr.t]} · mulai dari <b>${esc(ord[0])}</b></small>
          ${
            tr.shown
              ? `<div class="ej-big" aria-label="${esc(tr.word)}">${[...tr.word].map((c, j) => `<span${now && j === at % tr.word.length ? ' class="on"' : ""}>${esc(c)}</span>`).join("")}</div>
                 <div class="ej-cur${now ? "" : " end"}">${now ? `<b>${esc(now[0])}</b><span><i>Sekarang:</i> ${esc(now[1])} <small>· huruf ke-${at + 1} dari ${L2}</small></span>` : `<b>✓</b><span>Semua huruf udah dieja!</span>`}</div>
                 ${pass("Putaran 1 · maju", p1, 0, at)}${pass("Putaran 2 · dibalik, lanjut dari yang terakhir", p2, p1.length, at)}`
              : rem
                ? `<div class="ej-ph"><span aria-hidden="true">📱</span><b>Nunggu wasit tekan “Mulai” di HP</b><small>Kedua tim membelakangi layar dulu ya.</small></div>`
                : `<button type="button" class="btn" id="ejshow">👁 Tampilkan kata</button><p class="note">Pastikan kedua tim udah <b>membelakangi layar</b> dulu ya.</p>`
          }
        </div>
        ${
          rem
            ? `<div class="ej-remote${online() ? "" : " off"}">${online() ? "🎮 Dikendaliin dari <b>HP wasit</b> · monitor cuma nampilin" : "⚠️ HP wasit lagi offline · nyalain lagi HP-nya (layar jangan mati)"}</div>`
            : `<div class="acts ej-judge">
          <button type="button" class="btn ghost ej-no" id="ejno"${tr.shown ? "" : " disabled"}>❌ Salah · Tim ${"AB"[tr.t]} 0</button
          ><button type="button" class="btn ghost ej-nx" id="ejnx"${tr.shown && now ? "" : " disabled"}>➡️ Lanjut huruf</button
          ><button type="button" class="btn ej-ok" id="ejok"${tr.shown && !now ? "" : " disabled"} title="Aktif setelah semua huruf dilewati pakai Lanjut">✅ Benar · Tim ${"AB"[tr.t]} +1</button>
        </div>`
        }`;
      }
    }

    // riwayat ronde
    $("#ejhist").innerHTML = st.rounds
      .map((r, i) => {
        const mark = (t) => {
          const x = lastDuel(r).find((y) => y.t === t);
          return `<b class="${x && x.ok ? "ej-w" : ""}">${"AB"[t]} ${!x || x.ok === null ? "…" : x.ok ? "✓" : "✗"}</b>`;
        };
        const nd = Math.ceil(r.tries.length / 2),
          res = fin(r) || i === cur ? `${mark(0)} · ${mark(1)}${nd > 1 ? ` <small>(duel ${nd}x)</small>` : ""}` : "<small>belum</small>";
        return `<li class="${i === cur ? "now" : fin(r) ? "fin" : ""}"><span>R${i + 1}</span><span class="ej-hw">🧑‍⚖️ ${esc(r.w)}</span><span>${res}</span></li>`;
      })
      .join("");

    // klasemen: 2 terbawah = zona hukuman 💋
    const b = bottom(),
      zone = new Set([...b.sure, ...b.tied]),
      got = new Set(st.final ? losersOf(st.final) : []),
      desc = PEOPLE.slice().sort((x, y) => pt[y] - pt[x] || idx(x) - idx(y)),
      top = Math.max(...PEOPLE.map((p) => pt[p]));
    $("#ejrank").innerHTML = desc
      .map((p) => {
        const hot = n > 0 && (st.final ? got.has(p) : zone.has(p));
        return `<li class="${hot ? "hot" : ""}">
          ${av(p)}<span class="est-nm">${esc(p)}</span>
          <span class="est-dots" aria-label="${pt[p]} poin">${Array.from({ length: ROUNDS - 1 }, (_, k) => `<i class="${k < pt[p] ? "on" : ""}"></i>`).join("")}</span>
          <b class="est-pt">${pt[p]}</b>${hot ? '<span aria-hidden="true">💋</span>' : n && pt[p] === top ? '<span aria-hidden="true">👑</span>' : ""}
        </li>`;
      })
      .join("");
    $("#ejmsg").textContent = rem
      ? "🎮 Mode HP wasit: semua kendali dari HP, tombol monitor dikunci biar nggak diutak-atik. Host bisa ambil alih pakai password."
      : cur < 0
        ? st.final
          ? "Hukuman udah diundi & hasil dikunci 💋"
          : "Salah tap di ronde terakhir? Pakai ↩ Batalin."
        : "Duel: Tim A & B sama-sama dapet 1 kata. Dua-duanya salah = duel ulang pakai kata baru sampai ada pemenang. Salah huruf / kelewat / keceplosan = ❌ Salah.";
    pub();
    drawPhone();
  };

  // penilaian: dari tombol monitor atau dari HP wasit. key = ronde-giliran, biar tap yang telat / dobel nggak nyasar ke giliran lain
  const keyNow = () => {
    const cur = curRound();
    return cur < 0 || !st.rounds ? "" : `${cur}-${st.rounds[cur].tries.length - 1}`;
  };
  const act = (a, key, n) => {
    if (!open || !st.rounds || st.final) return false;
    const cur = curRound();
    if (cur < 0 || (key && key !== keyNow())) return false;
    const r = st.rounds[cur],
      tr = r.tries[r.tries.length - 1];
    if (!tr || tr.ok !== null) return false;
    if (a === "show") {
      if (tr.shown) return false;
      tr.shown = true;
    } else if (a === "ptr" && tr.shown) {
      const v = Math.max(0, Math.min(tr.word.length * 2, n === undefined ? (tr.p || 0) + 1 : Math.floor(+n) || 0));
      if (v === (tr.p || 0)) return false;
      tr.p = v;
    } else if (a === "ok" && tr.shown && (tr.p || 0) < tr.word.length * 2) {
      return false; // Benar baru boleh setelah semua huruf dilewati satu-satu (Lanjut)
    } else if ((a === "ok" || a === "no") && tr.shown) {
      tr.ok = a === "ok";
      lastJ = { at: Date.now(), t: tr.t, ok: tr.ok, word: tr.word };
    } else return false;
    save();
    render();
    if (a === "ok") {
      const rc = $("#ejnow").getBoundingClientRect();
      Y.burst?.(rc.left + rc.width / 2, rc.top + 60, 24, 90);
    }
    return true;
  };
  $("#ejnow").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || remote()) return;
    act({ ejshow: "show", ejok: "ok", ejno: "no", ejnx: "ptr" }[b.id]);
  });

  // batalin penilaian terakhir (benar / salah), kata yang belum dinilai dibalikin ke tumpukan
  const undo = () => {
    if (!st.rounds || !decided() || st.final) return false;
    const cur = curRound();
    if (cur >= 0) {
      const r = st.rounds[cur],
        last = r.tries[r.tries.length - 1];
      if (last && last.ok === null) {
        r.tries.pop();
        st.used = st.used.filter((w) => w !== last.word);
      }
      if (r.tries.length) {
        r.tries[r.tries.length - 1].ok = null;
        r.tries[r.tries.length - 1].shown = true;
        lastJ = null;
        save();
        render();
        return true;
      }
    }
    const p = st.rounds[(cur < 0 ? ROUNDS : cur) - 1];
    if (!p || !p.tries.length) return false;
    p.tries[p.tries.length - 1].ok = null;
    p.tries[p.tries.length - 1].shown = true;
    lastJ = null;
    save();
    render();
    return true;
  };
  $("#ejundo").addEventListener("click", () => !remote() && undo());

  const sure = (b, txt, back, fn) => {
    if (!b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = txt;
      clearTimeout(b._t);
      b._t = setTimeout(() => {
        b.classList.remove("sure");
        b.textContent = back();
      }, 2500);
      return;
    }
    clearTimeout(b._t);
    b.classList.remove("sure");
    fn();
  };
  let busy = false;
  const newPlan = () => {
    if (busy) return;
    busy = true;
    const b = $("#ejnew");
    b.disabled = true;
    b.textContent = "🎲 Lagi diacak…";
    $("#ejmsg").textContent = "Lagi nyari jadwal paling adil… 🎲";
    // kasih browser waktu nampilin tulisan "lagi diacak" dulu, baru ngitung
    setTimeout(() => {
      try {
        st = { ...fresh(), rounds: F.makePlan().map(({ a, b, w }) => ({ a, b, w, tries: [] })) };
        lastJ = null;
        save();
        busy = false;
        b.disabled = false;
        render();
        const r = $("#ejnow").getBoundingClientRect();
        Y.burst?.(r.left + r.width / 2, r.top + 40, 30, 120);
      } catch (err) {
        console.error(err);
        busy = false;
        b.disabled = false;
        render();
        $("#ejmsg").textContent = "⚠️ Gagal ngacak: " + (err && err.message ? err.message : err);
      }
    }, 60);
  };
  $("#ejnew").addEventListener("click", (e) => {
    if (busy || remote() || st.rounds) return; // udah diacak: nggak bisa acak ulang
    newPlan();
  });
  $("#ejreset").addEventListener("click", (e) => {
    if (!st.rounds || remote() || !allDone()) return; // reset cuma setelah semua ronde dimainkan
    sure(e.currentTarget, "Yakin? Jadwal, poin & hukuman kehapus", () => "↺ Reset ke awal", () => {
      e.currentTarget.textContent = "↺ Reset ke awal";
      st = fresh();
      lastJ = null;
      save();
      render();
    });
  });

  // ---------- layar hukuman 💋 ----------
  // 4 poin terendah, dibagi 2 pasangan (diundi), tiap pasangan saling cium kening. Majunya gantian per pasangan.
  const ov = document.createElement("div");
  ov.className = "ej-ov";
  ov.id = "ejov";
  ov.hidden = true;
  ov.innerHTML = `<div class="ej-ovb" role="dialog" aria-modal="true" aria-labelledby="ejovt">
      <div class="ej-ovh" id="ejovt">💋 Hukuman Spelling kata</div>
      <p class="ej-ovs">${LOSERS} poin terendah dibagi 2 pasangan (diundi), tiap pasangan <b>saling cium kening</b>. Majunya gantian 💋</p>
      <p class="ej-ovtie" id="ejovtie" hidden></p>
      <div class="ej-ovwho" id="ejovwho"></div>
      <div class="ej-ovl" id="ejovl"></div>
      <div class="acts"><button type="button" class="btn" id="ejovnx" hidden>➡️ Pasangan berikutnya maju</button
      ><button type="button" class="btn ghost" id="ejovx">Tutup</button></div>
    </div>`;
  document.body.append(ov);
  let ovT = [],
    spinning = false;
  // lagu romantis pas pasangan maju, langsung dari reff (detik dari "paling sering diputar ulang" YouTube)
  const LOVE = [
    { id: "cRi-x2r88no", at: 133, t: "Here's Your Perfect", a: "Jamie Miller", loop: true },
    { id: "syFZfO_wfMQ", at: 38, t: "Night Changes", a: "One Direction", loop: true },
  ];
  let loveOn = false;
  const M = () => window.YEPMusic;
  // pasangan ke-i dapet lagu beda; urutannya "acak" dari waktu undian (tetap sama kalau di-refresh)
  const lovePlay = (i) => {
    const f = st.final;
    if (!f) return;
    loveOn = !!M()?.jogetStart(null, LOVE[(Math.floor(f.at / 1000) + i) % LOVE.length]);
  };
  const loveFade = () => loveOn && M()?.jogetStop();
  const loveEnd = () => {
    if (loveOn) M()?.jogetEnd();
    loveOn = false;
  };
  const closeOv = () => {
    loveEnd();
    ovT.forEach(clearTimeout);
    ovT = [];
    spinning = false;
    ov.hidden = true;
  };
  $("#ejovx").addEventListener("click", closeOv);
  addEventListener("keydown", (e) => e.key === "Escape" && !ov.hidden && closeOv());
  const ptOf = (p) => points()[p];
  const losersOf = (f) => f.pairs.flat();
  // nama diputer cepat lalu berhenti di hasil undian
  const spin = (el, pool, land, ms, done) => {
    const t0 = performance.now(),
      b = el.querySelector("b");
    el.classList.add("spin");
    const tk = () => {
      const t = performance.now() - t0;
      if (t >= ms) {
        b.textContent = land;
        el.querySelector(".av").outerHTML = av(land);
        el.classList.remove("spin");
        el.classList.add("land");
        return done && done();
      }
      const p = pool[(Math.random() * pool.length) | 0];
      b.textContent = p;
      el.querySelector(".av").outerHTML = av(p);
      ovT.push(setTimeout(tk, 70 + (t / ms) * 140));
    };
    tk();
  };
  // animIdx = pasangan yang baru maju (diputer dulu), -1 = langsung tampil
  const showPun = (animIdx = -1) => {
    const f = st.final;
    if (!f) return;
    ovT.forEach(clearTimeout);
    ovT = [];
    const tie = f.tie,
      all = losersOf(f);
    $("#ejovtie").hidden = !tie;
    if (tie) $("#ejovtie").innerHTML = `Seri di <b>${tie.cut} poin</b>: ${tie.tied.map(esc).join(", ")} → diundi ${tie.need} orang 🎲`;
    $("#ejovwho").innerHTML = `<small>Yang kena:</small>${all.map((p) => `<span>${av(p)}<b>${esc(p)}</b><small>${ptOf(p)} poin</small></span>`).join("")}`;
    $("#ejovl").innerHTML = f.pairs
      .map((pr, i) =>
        i > f.step
          ? `<div class="ej-pun next"><small class="ej-pn">Pasangan ${i + 1}</small><span class="ej-pq">⏳ Nunggu giliran maju…</span></div>`
          : `<div class="ej-pun${i === f.step ? " now" : " done"}" data-i="${i}">
        <small class="ej-pn">Pasangan ${i + 1}${i === f.step ? " · MAJU SEKARANG! 💃" : " · udah ✓"}</small>
        <span class="ej-pp ej-a">${av(pr[0])}<b>${esc(pr[0])}</b></span>
        <span class="ej-kiss" aria-hidden="true">💋</span>
        <span class="ej-pp ej-b">${av(pr[1])}<b>${esc(pr[1])}</b></span>
        <small class="ej-ps">saling cium kening</small>
      </div>`,
      )
      .join("");
    ov.hidden = false;
    const more = f.step < f.pairs.length - 1;
    $("#ejovnx").hidden = true;
    if (animIdx < 0) {
      $("#ejovnx").hidden = !more;
      return;
    }
    spinning = true;
    const row = $(`#ejovl .ej-pun[data-i="${animIdx}"]`),
      pool = all.filter((p) => !f.pairs.slice(0, animIdx).flat().includes(p)),
      pr = f.pairs[animIdx];
    spin(row.querySelector(".ej-a"), pool, pr[0], PUN_MS, null);
    spin(row.querySelector(".ej-b"), pool, pr[1], PUN_MS + 500, () => {
      spinning = false;
      const r = row.getBoundingClientRect();
      Y.burst?.(r.left + r.width / 2, r.top + r.height / 2, 30, 120);
      $("#ejovnx").hidden = !more;
      lovePlay(animIdx);
    });
  };
  const PAIR_MS = PUN_MS + 900;
  // HP wasit baru dikasih tau pasangan yang udah kelar diputer di TV
  const revealed = () => (st.final ? st.final.rev.filter((t) => Date.now() - t > PAIR_MS).length : 0);
  // undi sekali, disimpen DULU baru animasi (nutup layar / refresh nggak bisa dipakai buat ngulang undian)
  const announce = () => {
    if (!allDone()) return false;
    if (st.final) {
      showPun();
      return true;
    }
    const b = bottom(),
      picks = b.tied.length > b.need ? shuffle(b.tied).slice(0, b.need) : b.tied.slice(0, b.need),
      four = shuffle([...b.sure, ...picks]);
    st.final = {
      pairs: [
        [four[0], four[1]],
        [four[2], four[3]],
      ],
      tie: b.tied.length > b.need ? { cut: b.cut, tied: b.tied, need: b.need } : null,
      at: Date.now(),
      step: 0,
      rev: [Date.now()],
    };
    save();
    render();
    showPun(0);
    setTimeout(pub, PAIR_MS + 300);
    return true;
  };
  // pasangan berikutnya maju (dari HP wasit / tombol di layar hukuman)
  const nextPair = () => {
    const f = st.final;
    if (!f || f.step >= f.pairs.length - 1 || spinning || Date.now() - f.rev[f.rev.length - 1] < PAIR_MS) return false;
    f.step++;
    f.rev.push(Date.now());
    loveFade(); // lagu pasangan tadi dipelanin, lagu baru mulai pas nama pasangan berikutnya keluar
    save();
    render();
    showPun(f.step);
    setTimeout(pub, PAIR_MS + 300);
    return true;
  };
  $("#ejovnx").addEventListener("click", nextPair);
  $("#ejpun").addEventListener("click", () => {
    if (st.final) return showPun();
    if (remote() || !allDone()) return;
    if (!confirm(`Umumkan hukuman sekarang? Hasil ronde jadi dikunci.\n${LOSERS} poin terendah dibagi 2 pasangan, saling cium kening 💋`)) return;
    announce();
  });

  // ---------- HP wasit ----------
  // 1 HP aja (dioper ke wasit tiap ronde): scan QR -> wasit.html. Data ronde & kata dikirim ke topik pribadi HP itu.
  // Dari HP: Mulai / Lanjut / Benar / Salah / Batalin (1 menit) / Umumkan hukuman.
  const BROKERS = [
      { url: "wss://broker.emqx.io:8084/mqtt" },
      { url: "wss://broker.hivemq.com:8884/mqtt" },
      { url: "wss://public.cloud.shiftr.io", username: "public", password: "public" },
    ],
    LIBS = ["https://unpkg.com/mqtt@5.18.0/dist/mqtt.min.js", "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"];
  let room = store.get("yep-eja-room", null);
  if (!room) {
    room = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[rnd(32)]).join("");
    store.set("yep-eja-room", room);
  }
  const TP = (k) => `yep-eja/${room}/${k}`;
  const fp = (id) => {
    let h = 0x811c9dc5;
    for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(36);
  };
  let mqs = [],
    kickId = "",
    pubT = 0;
  const link = () => new URL("wasit.html?r=" + room, location.href).href;
  const load = (src) =>
    new Promise((ok, no) => {
      const sc = document.createElement("script");
      sc.src = src;
      sc.onload = ok;
      sc.onerror = no;
      document.head.append(sc);
    });
  // isi buat HP wasit: ronde, tim, kata, urutan huruf (2 putaran)
  const view = () => {
    if (!st.rounds) return { ready: false };
    const cur = curRound(),
      pt = points(),
      und = lastJ && !st.final && Date.now() - lastJ.at < UNDO_MS ? { id: "u" + lastJ.at, left: UNDO_MS - (Date.now() - lastJ.at), t: "AB"[lastJ.t], ok: lastJ.ok, word: lastJ.word } : null;
    if (cur < 0) {
      const top = Math.max(...PEOPLE.map((p) => pt[p])),
        b = bottom(),
        nRev = revealed();
      return {
        ready: true,
        fin: true,
        total: ROUNDS,
        champ: PEOPLE.filter((p) => pt[p] === top),
        top,
        undo: und,
        losers: LOSERS,
        zone: [...b.sure, ...b.tied].map((p) => [p, pt[p]]),
        final: st.final ? { pairs: st.final.pairs.slice(0, nRev), anim: nRev < st.final.step + 1, more: st.final.step < st.final.pairs.length - 1 } : null,
      };
    }
    const r = st.rounds[cur],
      k = r.tries.length - 1,
      tr = r.tries[k];
    if (!tr) return { ready: true, wait: true };
    const ord = order(r, cur, k),
      [p1, p2] = plan(tr.word, ord),
      prev = k % 2 ? r.tries[k - 1] : null;
    return {
      ready: true,
      round: cur + 1,
      total: ROUNDS,
      w: r.w,
      key: `${cur}-${k}`,
      k,
      t: "AB"[tr.t],
      team: ord,
      word: tr.word,
      shown: tr.shown,
      seq: [...p1, ...p2],
      half: p1.length,
      p: tr.p || 0,
      duel: Math.floor(k / 2) + 1,
      prev: prev && { t: "AB"[prev.t], ok: prev.ok, word: prev.word },
      undo: und,
    };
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
  const drawPhone = () => {
    const box = $("#ejphone");
    if (!box) return;
    if (!open || !st.rounds) {
      box.innerHTML = `<button type="button" class="btn ghost" disabled>📱 HP wasit</button><small>${open ? "Acak jadwal dulu, baru HP wasit bisa nyambung." : "QR muncul setelah game dibuka."}</small>`;
      return;
    }
    if (!live) {
      box.innerHTML = `<button type="button" class="btn ghost" id="ejphon">📱 Pakai HP wasit</button><small>1 HP buat wasit, dioper tiap ronde: kata + huruf per orang + tombol Lanjut / Benar / Salah. Selama nyambung, tombol monitor dikunci (anti utak-atik).</small>`;
      return;
    }
    if (away) {
      box.innerHTML = `<span>📱 HP wasit lagi dipegang <b>tab monitor lain</b> (cuma boleh 1 tab).</span><button type="button" class="btn ghost" id="ejphhere">Pakai di tab ini</button>`;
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
            ? `<span>🔒 Tombol monitor dikunci, semua kendali dari HP ini. Mau lepas / ganti HP / balik ke monitor? Tekan <b>🔐 Ambil alih</b> (password host).</span>`
            : `<a href="${esc(link())}" target="_blank" rel="noopener">${esc(link())}</a><span>HP pertama yang scan jadi HP wasit, HP lain ditolak.</span>
               <span class="acts"><button type="button" class="btn ghost" id="ejphoff">Matikan HP wasit</button></span>`
        }
      </div>`;
  };
  // ---------- 1 tab monitor aja (kalau 2 tab dua-duanya nyambung, keputusannya bisa bentrok) ----------
  const TAB = Math.random().toString(36).slice(2),
    HK = "yep-eja-host";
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
  // tab lain ngubah data: ikut update (tampilan aja)
  addEventListener("storage", (e) => {
    if (e.key === KEY) st = loadSt();
    else if (e.key === OWN_K) owner = store.get(OWN_K, null);
    else if (e.key !== LIVE_K && e.key !== OPEN_K) return;
    if (e.key === OPEN_K) {
      open = store.get(OPEN_K, "") === LOCK_H;
      applyLock();
    }
    render();
  });

  const connect = async (force) => {
    try {
      if (!window.mqtt || !window.qrcode) await Promise.all(LIBS.map(load));
    } catch (e) {
      $("#ejphone").innerHTML = `<span class="tl-err">Gagal nyambung, cek internetnya ya.</span> <button type="button" class="btn ghost" id="ejphon">Coba lagi</button>`;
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
    const cid = "yepeja_" + Math.random().toString(16).slice(2, 10);
    mqs = BROKERS.map((b) => {
      const c = window.mqtt.connect(b.url, {
        clientId: cid,
        username: b.username,
        password: b.password,
        reconnectPeriod: 3000,
        connectTimeout: 20000,
        // pesan "monitor mati" bawa jam sambungnya: kalau datengnya telat (monitor udah nyambung lagi), HP nggak ketipu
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
      if (owner && owner.id === m.id) seen = Date.now();
      pub();
      return drawPhone();
    }
    if (!mine) return topic === TP("hello") ? pub() : undefined;
    const was = online();
    seen = Date.now();
    if (topic === TP("hello")) pub();
    if (topic === TP("act") && typeof m.a === "string") {
      let ok = false;
      if (m.a === "undo") ok = !!lastJ && m.key === "u" + lastJ.at && Date.now() - lastJ.at < UNDO_MS && undo();
      else if (m.a === "pun") ok = !st.final && announce();
      else if (m.a === "pnext") ok = nextPair();
      else ok = act(m.a, String(m.key || ""), m.n);
      if (!ok) pub();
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
  // tiap 2 detik: jaga 1 tab, kirim ulang status tiap 10 detik (nimpa pesan "monitor mati" yang telat),
  // HP wasit offline / balik online -> tampilan ikut berubah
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
  $("#ejphone").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "ejphon") {
      live = true;
      store.set(LIVE_K, true);
      connect();
    } else if (b.id === "ejphhere") connect(true);
    else if (b.id === "ejphoff" && !owner) phoneOff();
  });

  // ---------- kunci game (password host sama kayak game lain, yang disimpen cuma SHA-256-nya) ----------
  const LOCK_H = "c985e2968a82a2c1244e8cda68c15c1f2c5e39afd6aaa860eeaac7553b70938e",
    OPEN_K = "yep-eja-open";
  let open = store.get(OPEN_K, "") === LOCK_H;
  const sha = async (t) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const applyLock = () => {
    const box = $("#ej");
    box.classList.toggle("locked", !open);
    $("#ejlock").hidden = open;
    [...box.children].forEach((c) => c.id !== "ejlock" && (c.inert = !open));
  };
  const dlg = (d, on) => (on ? (d.showModal ? d.showModal() : d.setAttribute("open", "")) : d.close ? d.close() : d.removeAttribute("open"));
  const pw = $("#ejpw");
  let pwFor = "open"; // "open" = buka game, "take" = ambil alih dari HP wasit
  const askPw = (mode) => {
    pwFor = mode;
    $("#ejpwt").textContent = mode === "take" ? "🔐 Ambil alih monitor" : "🔓 Buka game Spelling kata";
    $("#ejpwnote").innerHTML =
      mode === "take"
        ? `Masukin <b>kode ambil alih</b> (6 huruf) yang tampil di <b>HP wasit</b>. HP wasit bakal dilepas & tombol monitor kebuka lagi.${lostLong() ? "<br />HP wasit udah offline lama: password host juga bisa." : ""}`
        : "Masukin password buat buka gamenya.<br />Nggak tau passwordnya? <b>Tanya Kevin buat buka gamenya</b> 😉";
    $("#ejpwerr").textContent = mode === "take" ? "Kodenya salah 🙅 Lihat di HP wasit ya." : "Password salah 🙅 Tanya Kevin ya.";
    $("#ejpwi").type = mode === "take" ? "text" : "password";
    $("#ejpwi").placeholder = mode === "take" ? "Kode di HP wasit" : "Password";
    $("#ejpwi").style.textTransform = mode === "take" ? "uppercase" : "";
    $("#ejpwi").value = "";
    $("#ejpwerr").hidden = true;
    dlg(pw, true);
    setTimeout(() => $("#ejpwi").focus(), 50);
  };
  $("#ejunlock").addEventListener("click", () => askPw("open"));
  $("#ejtake").addEventListener("click", () => askPw("take"));
  $("#ejpwx").addEventListener("click", () => dlg(pw, false));
  pw.addEventListener("click", (e) => e.target === pw && dlg(pw, false));
  $("#ejpwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = false;
    const val = $("#ejpwi").value.trim();
    if (pwFor === "take") ok = !!owner && val.toUpperCase().replace(/[^A-Z0-9]/g, "") === owner.code;
    if (!ok && (pwFor === "open" || lostLong()))
      try {
        ok = (await sha(val)) === LOCK_H;
      } catch (err) {}
    if (!ok) {
      $("#ejpwerr").hidden = false;
      const f = $("#ejpwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#ejpwi").select();
    }
    dlg(pw, false);
    if (pwFor === "take") return phoneOff();
    open = true;
    store.set(OPEN_K, LOCK_H);
    applyLock();
    render();
  });
  $("#ejrelock").addEventListener("click", () => {
    if (remote()) return;
    open = false;
    store.set(OPEN_K, "");
    applyLock();
    if (live) phoneOff();
    render();
  });
  applyLock();
  const rules = $("#ejrules");
  $("#ejrulesbtn").addEventListener("click", () => dlg(rules, true));
  $("#ejrulesx").addEventListener("click", () => dlg(rules, false));

  render();
  // monitor ke-refresh pas HP wasit lagi dipakai: langsung nyambung lagi
  if (open && store.get(LIVE_K, false)) {
    live = true;
    connect();
  }
})();
