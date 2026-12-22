// Spelling kata: 11 ronde, tiap ronde 1 wasit giliran (semua kebagian tepat 1x) & sisanya 5 vs 5 (jadwal sama adilnya
// kayak estafet sedotan, lewat window.YEPFair). Wasit bacain kata, tim gantian ngeja 1 huruf per orang:
// maju dari orang pertama, lalu yang ngomong huruf terakhir langsung mulai lagi dari huruf pertama dengan arah dibalik.
// Tiap ronde DUEL: Tim A & Tim B sama-sama dapet 1 giliran, masing-masing kata baru (panjangnya mirip).
// Tim yang bener: +1 poin tiap anggotanya (bisa dua-duanya). Dua-duanya salah = duel ulang pakai kata baru,
// terus sampai ronde itu ada pemenangnya.
(() => {
  const Y = window.YEP,
    F = window.YEPFair;
  if (!Y || !F || !document.getElementById("ej")) return;
  const { $, esc, store, face, NCOL } = Y;
  const KEY = "yep-eja",
    PEOPLE = Y.PEOPLE.slice(),
    idx = (n) => PEOPLE.indexOf(n),
    { ROUNDS, TEAM, rnd } = F;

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
  let st = store.get(KEY, null);
  const valid = (s) =>
    s &&
    Array.isArray(s.used) &&
    Array.isArray(s.rounds) &&
    F.fairOK(s.rounds) &&
    s.rounds.every((r) => !("win" in r) && Array.isArray(r.tries) && r.tries.every((x) => x && (x.t === 0 || x.t === 1) && typeof x.word === "string"));
  if (!valid(st)) st = { rounds: null, used: [] };
  const save = () => store.set(KEY, st);

  // ronde beres: duel terakhir udah dinilai dua-duanya & minimal 1 tim bener
  const lastDuel = (r) => r.tries.slice(Math.max(0, (Math.ceil(r.tries.length / 2) - 1) * 2));
  const fin = (r) => {
    const d = lastDuel(r);
    return r.tries.length % 2 === 0 && d.length === 2 && d.every((x) => x.ok !== null) && d.some((x) => x.ok);
  };
  const curRound = () => (st.rounds ? st.rounds.findIndex((r) => !fin(r)) : -1);
  const done = () => (st.rounds || []).filter(fin).length;
  const team = (r, t) => (t ? r.b : r.a);
  const points = () => {
    const pt = Object.fromEntries(PEOPLE.map((p) => [p, 0]));
    (st.rounds || []).forEach((r) => r.tries.forEach((x) => x.ok === true && team(r, x.t).forEach((p) => pt[p]++)));
    return pt;
  };
  // ronde ganjil Tim A duluan, ronde genap Tim B duluan
  const first = (i) => i % 2;
  // yang mulai ngeja digeser tiap ronde
  const order = (r, i, k) => {
    const tr = r.tries[k],
      list = team(r, tr.t),
      nth = r.tries.slice(0, k).filter((x) => x.t === tr.t).length,
      s = (i + nth) % TEAM;
    return [...list.slice(s), ...list.slice(0, s)];
  };
  // kata baru yang belum pernah keluar; kata tim kedua panjangnya dibikin mirip sama kata tim pertama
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
  // ronde yang lagi jalan selalu punya 1 kesempatan yang belum dinilai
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

  const renderEmpty = () => {
    $("#ejprog").textContent = "Belum diacak";
    $("#ejnow").innerHTML = `<div class="ej-empty"><span aria-hidden="true">🔤</span><p>Jadwal wasit &amp; tim masih rahasia 🤫<br />Tekan <b>🎲 Acak jadwal</b> bareng-bareng biar adil.</p></div>`;
    $("#ejhist").innerHTML = "";
    $("#ejrank").innerHTML = PEOPLE.map(
      () => `<li class="q">${QAV}<span class="est-nm">???</span><span class="est-dots">${"<i></i>".repeat(ROUNDS - 1)}</span><b class="est-pt">–</b></li>`,
    ).join("");
    $("#ejnew").textContent = `🎲 Acak jadwal ${ROUNDS} ronde`;
    $("#ejnew").classList.remove("ghost");
    $("#ejreset").disabled = true;
    $("#ejundo").disabled = true;
    $("#ejmsg").textContent = "";
    pub();
    drawPhone();
  };

  const render = () => {
    if (!st.rounds) return renderEmpty();
    ensure();
    const cur = curRound(),
      n = done(),
      pt = points();
    $("#ejnew").classList.add("ghost");
    if (!$("#ejnew").classList.contains("sure")) $("#ejnew").textContent = "🎲 Acak ulang";
    $("#ejreset").disabled = false;
    $("#ejundo").disabled = !decided();
    $("#ejprog").textContent = n === ROUNDS ? "Selesai ✓" : `Ronde ${cur + 1} / ${ROUNDS}`;

    if (cur < 0) {
      const top = Math.max(...PEOPLE.map((p) => pt[p])),
        champ = PEOPLE.filter((p) => pt[p] === top);
      $("#ejnow").innerHTML = `<div class="ej-empty ej-fin"><span aria-hidden="true">🏆</span><p>Semua ${ROUNDS} ronde beres!<br />Paling jago ngeja: <b>${champ.map(esc).join(", ")}</b> (${top} poin)</p></div>`;
    } else {
      const r = st.rounds[cur],
        k = r.tries.length - 1,
        tr = r.tries[k],
        ord = order(r, cur, k),
        [p1, p2] = plan(tr.word, ord),
        prev = k % 2 ? r.tries[k - 1] : null,
        duel = Math.floor(k / 2) + 1,
        L2 = tr.word.length * 2,
        at = Math.min(tr.p || 0, L2),
        now = at < L2 ? [...p1, ...p2][at] : null;
      const side = (t) => {
        const was = prev && prev.t === t ? prev : null;
        return `<div class="est-team t${t}${tr.t === t ? " ej-turn" : was ? (was.ok ? " won" : " lost") : " ej-wait"}">
          <div class="est-th"><b>Tim ${"AB"[t]}</b>${
            tr.t === t
              ? '<span class="est-win">🎤 Giliran ngeja</span>'
              : was
                ? `<span class="est-win">${was.ok ? "✅ Bener +1" : "❌ Salah 0"} · ${esc(was.word)}</span>`
                : '<span class="ej-next">⏳ Habis ini</span>'
          }</div>
          <div class="est-mem">${(tr.t === t ? ord : team(r, t)).map((p, j) => chip(p, tr.t === t && !j ? " ej-start" : "")).join("")}</div>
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
              ? `<div class="ej-big" aria-live="polite">${esc(tr.word)}</div>
                 <div class="ej-cur${now ? "" : " end"}">${now ? `<b>${esc(now[0])}</b><span><i>Sekarang:</i> ${esc(now[1])} <small>· huruf ke-${at + 1} dari ${L2}</small></span>` : `<b>✓</b><span>Semua huruf udah dieja!</span>`}</div>
                 ${pass("Putaran 1 · maju", p1, 0, at)}${pass("Putaran 2 · dibalik, lanjut dari yang terakhir", p2, p1.length, at)}
                 ${phoneOK() ? `<small>📱 Wasit nilai dari HP · huruf jalan tiap wasit tekan <b>Lanjut</b></small>` : ""}`
              : phoneOK()
                ? `<div class="ej-ph"><span aria-hidden="true">📱</span><b>Nunggu wasit tekan “Mulai” di HP</b><small>Pastikan kedua tim udah membelakangi layar.</small></div><button type="button" class="btn ghost" id="ejshow">Mulai dari monitor</button>`
                : `<button type="button" class="btn" id="ejshow">👁 Tampilkan kata</button><p class="note">Pastikan kedua tim udah <b>membelakangi layar</b> dulu ya.</p>`
          }
        </div>
        <div class="acts ej-judge">
          <button type="button" class="btn ghost ej-no" id="ejno"${tr.shown ? "" : " disabled"}>❌ Salah · Tim ${"AB"[tr.t]} 0</button
          ><button type="button" class="btn ghost ej-nx" id="ejnx"${tr.shown && now ? "" : " disabled"}>➡️ Lanjut huruf</button
          ><button type="button" class="btn ej-ok" id="ejok"${tr.shown ? "" : " disabled"}>✅ Benar · Tim ${"AB"[tr.t]} +1</button>
        </div>`;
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

    const desc = PEOPLE.slice().sort((x, y) => pt[y] - pt[x] || idx(x) - idx(y)),
      top = Math.max(...PEOPLE.map((p) => pt[p]));
    $("#ejrank").innerHTML = desc
      .map(
        (p) => `<li>
          ${av(p)}<span class="est-nm">${esc(p)}</span>
          <span class="est-dots" aria-label="${pt[p]} poin">${Array.from({ length: ROUNDS - 1 }, (_, k) => `<i class="${k < pt[p] ? "on" : ""}"></i>`).join("")}</span>
          <b class="est-pt">${pt[p]}</b>${n && pt[p] === top ? '<span aria-hidden="true">👑</span>' : ""}
        </li>`,
      )
      .join("");
    $("#ejmsg").textContent =
      cur < 0
        ? "Salah tap di ronde terakhir? Pakai ↩ Batalin."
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
    if (!open || !st.rounds) return false;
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
    } else if (a === "ok" && tr.shown) tr.ok = true;
    else if (a === "no" && tr.shown) tr.ok = false;
    else return false;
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
    if (!b || b.disabled) return;
    act({ ejshow: "show", ejok: "ok", ejno: "no", ejnx: "ptr" }[b.id]);
  });

  // batalin penilaian terakhir (bener / salah), kata yang belum dinilai dibalikin ke tumpukan
  $("#ejundo").addEventListener("click", () => {
    if (!st.rounds || !decided()) return;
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
        save();
        return render();
      }
    }
    const p = st.rounds[(cur < 0 ? ROUNDS : cur) - 1];
    if (!p) return;
    p.tries[p.tries.length - 1].ok = null;
    p.tries[p.tries.length - 1].shown = true;
    save();
    render();
  });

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
        st = { rounds: F.makePlan().map(({ a, b, w }) => ({ a, b, w, tries: [] })), used: [] };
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
    if (busy) return;
    if (!st.rounds || !decided()) return newPlan();
    sure(e.currentTarget, "Yakin? Hasil kehapus", () => "🎲 Acak ulang", newPlan);
  });
  $("#ejreset").addEventListener("click", (e) => {
    if (!st.rounds) return;
    sure(e.currentTarget, decided() ? "Yakin? Jadwal & poin kehapus" : "Yakin? Jadwal kehapus", () => "↺ Reset ke awal", () => {
      e.currentTarget.textContent = "↺ Reset ke awal";
      st = { rounds: null, used: [] };
      save();
      render();
    });
  });

  // ---------- HP wasit ----------
  // 1 HP aja (dioper ke wasit tiap ronde): scan QR -> wasit.html. Kata + contekan huruf cuma dikirim ke HP itu
  // (topik pribadi pakai id HP-nya), monitor nyembunyiin katanya. Dari HP: Mulai / ✅ Bener / ❌ Salah.
  const BROKERS = [
      { url: "wss://broker.emqx.io:8084/mqtt" },
      { url: "wss://broker.hivemq.com:8884/mqtt" },
      { url: "wss://public.cloud.shiftr.io", username: "public", password: "public" },
    ],
    LIBS = ["https://unpkg.com/mqtt@5.18.0/dist/mqtt.min.js", "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"],
    LIVE_K = "yep-eja-live",
    OWN_K = "yep-eja-owner";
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
    live = false,
    owner = store.get(OWN_K, null), // { id }
    seen = 0, // terakhir HP wasit kedengeran (ms)
    kickId = "",
    pubT = 0;
  const online = () => !!owner && Date.now() - seen < 15000;
  const phoneOK = () => live && online();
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
      pt = points();
    if (cur < 0) {
      const top = Math.max(...PEOPLE.map((p) => pt[p]));
      return { ready: true, fin: true, total: ROUNDS, champ: PEOPLE.filter((p) => pt[p] === top), top };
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
    };
  };
  function pub() {
    if (!live || !mqs.some((c) => c.connected)) return;
    clearTimeout(pubT);
    pubT = setTimeout(() => {
      const at = Date.now(),
        pubMsg = JSON.stringify({ live: open, taken: owner ? fp(owner.id) : "", ...(kickId ? { kick: kickId } : {}), at }),
        priv = owner && open ? JSON.stringify({ ...view(), at }) : null;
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
      box.innerHTML = `<button type="button" class="btn ghost" id="ejphon">📱 Pakai HP wasit</button><small>Opsional: 1 HP buat wasit, isinya kata + huruf per orang + tombol Bener / Salah. HP-nya dioper ke wasit tiap ronde.</small>`;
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
        ${owner ? `<span>Cuma HP ini yang bisa jadi wasit. Mau ganti HP? Lepas dulu.</span>` : `<a href="${esc(link())}" target="_blank" rel="noopener">${esc(link())}</a><span>HP pertama yang scan jadi HP wasit, HP lain ditolak.</span>`}
        <span class="acts">${owner ? `<button type="button" class="btn ghost" id="ejphrel">✕ Lepas HP wasit</button>` : ""}<button type="button" class="btn ghost" id="ejphoff">Matikan HP wasit</button></span>
      </div>`;
  };
  const connect = async () => {
    try {
      if (!window.mqtt || !window.qrcode) await Promise.all(LIBS.map(load));
    } catch (e) {
      $("#ejphone").innerHTML = `<span class="tl-err">Gagal nyambung, cek internetnya ya.</span> <button type="button" class="btn ghost" id="ejphon">Coba lagi</button>`;
      return;
    }
    if (mqs.length) return drawPhone();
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
    drawPhone();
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
      if (!owner && open) {
        owner = { id: m.id };
        store.set(OWN_K, owner);
        kickId = "";
      }
      if (owner && owner.id === m.id) seen = Date.now();
      pub();
      return drawPhone();
    }
    if (!mine) return topic === TP("hello") ? pub() : undefined;
    const was = online();
    seen = Date.now();
    if (topic === TP("hello")) pub();
    if (topic === TP("act") && typeof m.a === "string") act(m.a, String(m.key || ""), m.n) || pub();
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
  // HP wasit offline / balik online -> tampilan kata di monitor ikut berubah.
  // Status juga dikirim ulang tiap 10 detik (nimpa pesan "monitor mati" dari sambungan lama yang telat dateng)
  let wasOn = false,
    rep = 0;
  setInterval(() => {
    if (live && ++rep % 5 === 0) pub();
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
    } else if (b.id === "ejphrel") {
      if (!confirm("Lepas HP wasit ini? Nanti HP lain bisa scan QR buat jadi HP wasit.")) return;
      release();
      pub();
      render();
    } else if (b.id === "ejphoff") {
      release();
      live = false;
      store.set(LIVE_K, false);
      disconnect();
      render();
    }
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
  $("#ejunlock").addEventListener("click", () => {
    $("#ejpwi").value = "";
    $("#ejpwerr").hidden = true;
    dlg(pw, true);
    setTimeout(() => $("#ejpwi").focus(), 50);
  });
  $("#ejpwx").addEventListener("click", () => dlg(pw, false));
  pw.addEventListener("click", (e) => e.target === pw && dlg(pw, false));
  $("#ejpwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = false;
    try {
      ok = (await sha($("#ejpwi").value.trim())) === LOCK_H;
    } catch (err) {}
    if (!ok) {
      $("#ejpwerr").hidden = false;
      const f = $("#ejpwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#ejpwi").select();
    }
    open = true;
    store.set(OPEN_K, LOCK_H);
    dlg(pw, false);
    applyLock();
    render();
  });
  $("#ejrelock").addEventListener("click", () => {
    open = false;
    store.set(OPEN_K, "");
    applyLock();
    if (live) {
      release();
      live = false;
      store.set(LIVE_K, false);
      disconnect();
    }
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
