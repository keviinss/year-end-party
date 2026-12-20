// Tebak lagu: 50 lagu (25 Indonesia + 25 barat), poin per orang.
// Tebakan bener +1, salah -1. Poin paling kecil joget sendirian (layar joget dari js/estafet.js).
// Wasit & dokumentasi Tebak lagu (dari pembagi di bagian Peserta) nggak ikut nebak.
(() => {
  const Y = window.YEP;
  if (!Y || !document.getElementById("tl")) return;
  const { $, esc, store, face, NCOL } = Y;
  const PEOPLE = Y.PEOPLE.slice();
  const idx = (n) => PEOPLE.indexOf(n);
  const KEY = "yep-tebak",
    LOSERS = 1;

  // [judul, penyanyi, 1 = Indonesia / 0 = barat, id video YouTube]
  const SONGS = [
    ["Dan", "Sheila on 7", 1, "dGcGbF4ex5o"],
    ["Sephia", "Sheila on 7", 1, "4tAg2H7tqD0"],
    ["Mungkin Nanti", "Peterpan", 1, "SWcMwUySDvI"],
    ["Separuh Aku", "NOAH", 1, "nVAICVucUs8"],
    ["Kangen", "Dewa 19", 1, "tQkEG30xYxA"],
    ["Pupus", "Dewa 19", 1, "VQ-qjEV1m6M"],
    ["Semua Tak Sama", "Padi", 1, "MjnfbHsIz0c"],
    ["Andai Ku Tahu", "Ungu", 1, "2HVIwbz39os"],
    ["Cinta Ini Membunuhku", "D'Masiv", 1, "iz7hDDlW8yQ"],
    ["Baik-Baik Sayang", "Wali", 1, "r6Z7Cpxl32k"],
    ["Pergi Pagi Pulang Pagi", "Armada", 1, "ur8K6XPwscY"],
    ["Doy", "Kangen Band", 1, "Sq-Uuu8CuuY"],
    ["Pelan-Pelan Saja", "Kotak", 1, "CiSvS5S0Fxo"],
    ["Bukan Cinta Biasa", "Afgan", 1, "nshdkoeu_fY"],
    ["Kali Kedua", "Raisa", 1, "SHj2kJzVi_g"],
    ["Monokrom", "Tulus", 1, "QqJ-Vp8mvbk"],
    ["Hati-Hati di Jalan", "Tulus", 1, "_N6vSc_mT6I"],
    ["Putus atau Terus", "Judika", 1, "47SpkXg_sYY"],
    ["Kesempurnaan Cinta", "Rizky Febian", 1, "XyHhr2XbaGc"],
    ["Hanya Rindu", "Andmesh", 1, "CJC5PY5erzI"],
    ["Waktu yang Salah", "Fiersa Besari", 1, "1-U3I5jRf6A"],
    ["Evaluasi", "Hindia", 1, "cWrSjCZ5AeE"],
    ["Bertaut", "Nadin Amizah", 1, "HyhLsy6b0XI"],
    ["Sisa Rasa", "Mahalini", 1, "Wh66ThpxvI4"],
    ["Untungnya, Hidup Harus Tetap Berjalan", "Bernadya", 1, "HB8vftGxsIc"],
    ["Bohemian Rhapsody", "Queen", 0, "fJ9rUzIMcZQ"],
    ["Billie Jean", "Michael Jackson", 0, "Zi_XLOBDo_Y"],
    ["It's My Life", "Bon Jovi", 0, "vx2u5uUu3DE"],
    ["I Want It That Way", "Backstreet Boys", 0, "4fndeDfaWCg"],
    ["My Love", "Westlife", 0, "ulOb9gIGGd0"],
    ["In the End", "Linkin Park", 0, "eVTXPUF4Oz4"],
    ["Complicated", "Avril Lavigne", 0, "5NPBIwQyPWE"],
    ["Viva La Vida", "Coldplay", 0, "dvgZkm1xWPE"],
    ["Someone Like You", "Adele", 0, "hLQl3WQQoQ0"],
    ["Just the Way You Are", "Bruno Mars", 0, "LjhCEhWiKXk"],
    ["Uptown Funk", "Mark Ronson ft. Bruno Mars", 0, "OPf0YbXqDm0"],
    ["Die With a Smile", "Lady Gaga & Bruno Mars", 0, "kPa7bsKwL-c"],
    ["Love Story", "Taylor Swift", 0, "KrsqPE9SMxo"],
    ["Shake It Off", "Taylor Swift", 0, "nfWlot6h_JM"],
    ["Baby", "Justin Bieber", 0, "kffacxfA7G4"],
    ["Sugar", "Maroon 5", 0, "09R8_2nJtjg"],
    ["Roar", "Katy Perry", 0, "CevxZvSJLk8"],
    ["Counting Stars", "OneRepublic", 0, "mgT0N3tMP74"],
    ["Shape of You", "Ed Sheeran", 0, "liTfD88dbCo"],
    ["Perfect", "Ed Sheeran", 0, "2Vv-BfVoq4g"],
    ["Believer", "Imagine Dragons", 0, "7wtfhZwyrcc"],
    ["Shallow", "Lady Gaga & Bradley Cooper", 0, "bo_efYhYU2A"],
    ["Blinding Lights", "The Weeknd", 0, "4NRXx6U8ABQ"],
    ["Levitating", "Dua Lipa", 0, "ovG2QwiObhk"],
    ["drivers license", "Olivia Rodrigo", 0, "ZmDBbnmKpqQ"],
  ];

  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // st.order: urutan lagu (acak), st.hist: [nama, +1/-1, no lagu], st.final: yang kena joget
  const blank = () => ({ order: null, cur: 0, open: false, hist: [], final: null });
  let st = store.get(KEY, null);
  if (
    !st ||
    !Array.isArray(st.hist) ||
    (st.order && (st.order.length !== SONGS.length || !(st.cur >= 0 && st.cur < SONGS.length)))
  )
    st = blank();
  st.hist = st.hist.filter((h) => PEOPLE.includes(h[0]));
  const save = () => store.set(KEY, st);

  // yang nebak = semua kecuali wasit & dok Tebak lagu
  const duty = () => {
    const g = (store.get("yep-duty", null) || []).find((x) => x && x.n === "Tebak lagu");
    return g && Array.isArray(g.list) ? g.list : [];
  };
  const players = () => {
    const off = duty(),
      scored = new Set(st.hist.map((h) => h[0]));
    return PEOPLE.filter((p) => !off.includes(p) || scored.has(p));
  };
  const points = () => {
    const pt = Object.fromEntries(players().map((p) => [p, 0]));
    st.hist.forEach(([p, d]) => (pt[p] = (pt[p] || 0) + d));
    return pt;
  };
  const bottom = () => {
    const pt = points(),
      ppl = Object.keys(pt),
      asc = ppl.slice().sort((x, y) => pt[x] - pt[y]),
      cut = pt[asc[LOSERS - 1]],
      sure = asc.filter((p) => pt[p] < cut),
      tied = asc.filter((p) => pt[p] === cut);
    return { pt, cut, sure, tied, need: LOSERS - sure.length };
  };

  // ---------- pemutar (lewat js/music.js, musik latar otomatis berhenti) ----------
  const M = () => window.YEPMusic;
  let pl = "idle"; // idle | loading | play | pause | error
  const onState = (e) => {
    pl = e === "play" ? "play" : e === "pause" ? "pause" : e === "end" ? "idle" : "error";
    drawPlayer();
  };
  const playCur = (at = 0) => {
    const s = SONGS[st.order[st.cur]];
    if (!M()?.tebakPlay(s[3], onState, at)) {
      pl = "error";
      return drawPlayer();
    }
    pl = "loading";
    drawPlayer();
  };
  const stopPlayer = () => {
    if (pl === "play" || pl === "loading") M()?.tebakPause();
    pl = "idle";
  };
  const drawPlayer = () => {
    const box = $("#tlplay");
    if (!box || !st.order) return;
    const s = SONGS[st.order[st.cur]],
      main =
        pl === "play"
          ? ["tlpause", "⏸ Jeda"]
          : pl === "pause"
            ? ["tlresume", "▶️ Lanjut"]
            : pl === "loading"
              ? ["tlwait", "⏳ Memuat…"]
              : ["tlplaybtn", "▶️ Putar lagu"];
    $("#tlsong").classList.toggle("playing", pl === "play");
    box.innerHTML =
      pl === "error"
        ? `<p class="tl-err">Lagunya nggak bisa diputar di sini 😕 (pemutar belum siap / videonya dikunci)</p><button type="button" class="btn ghost" id="tlplaybtn">🔄 Coba lagi</button
          ><a class="btn" href="${yt(s)}" target="_blank" rel="noopener">▶️ Buka di YouTube</a>`
        : `<button type="button" class="btn" id="${main[0]}"${pl === "loading" ? " disabled" : ""}>${main[1]}</button
          ><button type="button" class="btn ghost" id="tlrew"${pl === "idle" ? " disabled" : ""}>⏪ Ulang</button
          ><button type="button" class="btn ghost" id="tlfwd"${pl === "play" || pl === "pause" ? "" : " disabled"}>⏩ +10 dtk</button>`;
  };

  // ---------- waktu jawab 10 detik ----------
  const ANS_MS = 10000;
  let ans = null, // { who, end, over }
    ansT = 0,
    actx = null,
    lastSec = 0;
  const beep = (f, dur = 0.15, vol = 0.25) => {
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
  const drawAns = () => {
    const box = $("#tlans");
    document.querySelectorAll("#tlplayers .tl-pl").forEach((el) => {
      el.classList.toggle("answering", !!ans && el.dataset.n === ans.who);
      el.classList.toggle("timeout", !!ans && ans.over && el.dataset.n === ans.who);
    });
    if (!box) return;
    box.hidden = !ans;
    if (!ans) return;
    const left = Math.max(0, ans.end - performance.now()),
      sec = Math.ceil(left / 1000);
    box.classList.toggle("over", ans.over);
    box.classList.toggle("low", !ans.over && sec <= 3);
    box.innerHTML = ans.over
      ? `<span class="tl-tw">⏰ Waktu habis, <b>${esc(ans.who)}</b>!</span><small>Kasih poinnya di bawah (−1 kalau nggak bisa jawab)</small><button type="button" class="tl-tx" id="tlansx" aria-label="Tutup">✕</button>`
      : `<span class="tl-tw">✋ <b>${esc(ans.who)}</b> jawab!</span><span class="tl-ts">${sec}</span><span class="tl-tb"><i style="width:${(left / ANS_MS) * 100}%"></i></span><button type="button" class="tl-tx" id="tlansx" aria-label="Batal">✕</button>`;
  };
  const stopAns = () => {
    clearInterval(ansT);
    ans = null;
    drawAns();
    pub();
  };
  const startAns = (p) => {
    clearInterval(ansT);
    if (pl === "play" || pl === "loading") M()?.tebakPause(); // lagunya dijeda biar jawabannya kedengeran
    ans = { who: p, end: performance.now() + ANS_MS, over: false };
    lastSec = 11;
    beep(880, 0.12);
    drawAns();
    pub();
    ansT = setInterval(() => {
      const left = ans.end - performance.now(),
        sec = Math.ceil(left / 1000);
      if (left <= 0) {
        clearInterval(ansT);
        ans.over = true;
        beep(220, 0.7, 0.3);
        pub();
      } else if (sec !== lastSec) {
        lastSec = sec;
        if (sec <= 3) beep(660, 0.1);
      }
      drawAns();
    }, 100);
  };

  const av = (n) => `<span class="av col-${idx(n) % NCOL}">${face(idx(n))}</span>`;
  const yt = (s) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(`${s[0]} ${s[1]}`);
  const sgn = (v) => (v > 0 ? "+" + v : String(v));

  const render = () => {
    const pt = points(),
      ppl = players(),
      off = duty().filter((p) => !ppl.includes(p));

    // kartu lagu
    if (!st.order) {
      $("#tlprog").textContent = "Belum mulai";
      $("#tlsong").innerHTML = `<div class="tl-no">🎵 ${SONGS.length} lagu siap</div>
        <div class="tl-ans"><b>???</b><small>25 lagu Indonesia + 25 lagu barat, urutannya diacak</small></div>
        <div class="acts"><button type="button" class="btn" id="tlstart">🎲 Mulai &amp; acak lagu</button></div>`;
    } else {
      const s = SONGS[st.order[st.cur]];
      $("#tlprog").textContent = `Lagu ${st.cur + 1}/${SONGS.length}`;
      $("#tlsong").innerHTML = `<div class="tl-no">Lagu #${st.cur + 1} <span class="tl-tag">${s[2] ? "🇮🇩 Indonesia" : "🌍 Barat"}</span></div>
        <div class="tl-ans${st.open ? " open" : ""}"><b>${st.open ? esc(s[0]) : "???"}</b><small>${st.open ? esc(s[1]) : "Tebak judulnya!"}</small></div>
        <div class="tl-timer" id="tlans" aria-live="assertive" hidden></div>
        <div class="tl-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="acts" id="tlplay"></div>
        <div class="acts">
          <button type="button" class="btn ghost" id="tlshow">${st.open ? "🙈 Tutup jawaban" : "👀 Lihat jawaban"}</button>
        </div>
        <div class="acts tl-nav">
          <button type="button" class="btn ghost" id="tlprev"${st.cur ? "" : " disabled"}>⏮ Sebelumnya</button
          ><button type="button" class="btn" id="tlnext"${st.cur < SONGS.length - 1 ? "" : " disabled"}>Lagu berikutnya ⏭</button>
        </div>`;
    }

    drawPlayer();

    // tombol poin tiap pemain
    $("#tlplayers").innerHTML = ppl
      .map(
        (p) => `<div class="tl-pl" data-n="${esc(p)}">
          ${av(p)}<span class="tl-nm">${esc(p)}</span><b class="tl-pt${pt[p] < 0 ? " neg" : ""}">${pt[p]}</b>
          <span class="tl-btns"><button type="button" class="tl-go" data-n="${esc(p)}" aria-label="${esc(p)} mau jawab, mulai 10 detik">✋</button><button type="button" class="tl-b minus" data-n="${esc(p)}" data-d="-1" aria-label="${esc(p)} salah judul dan penyanyi, kurangi 1">−1</button><button type="button" class="tl-b plus" data-n="${esc(p)}" data-d="1" aria-label="${esc(p)} bener judul atau penyanyi aja, tambah 1">+1</button><button type="button" class="tl-b plus2" data-n="${esc(p)}" data-d="2" aria-label="${esc(p)} bener judul dan penyanyi, tambah 2">+2</button></span>
        </div>`,
      )
      .join("");
    drawAns();
    pub();
    $("#tlwho").innerHTML = off.length
      ? `Wasit &amp; dok (nggak ikut nebak): <b>${off.map(esc).join(", ")}</b>`
      : `Semua ${ppl.length} orang ikut nebak. Mau ada wasit &amp; dok? Acak dulu di bagian <a href="#people">Peserta</a>.`;

    // klasemen: poin tertinggi di atas, paling bawah = zona joget
    const any = st.hist.length > 0,
      b = bottom(),
      zone = new Set([...b.sure, ...b.tied]),
      desc = ppl.slice().sort((x, y) => pt[y] - pt[x] || idx(x) - idx(y));
    $("#tlrank").innerHTML = desc
      .map((p) => {
        const hot = any && zone.has(p),
          fin = st.final && st.final.includes(p);
        return `<li class="${hot ? "hot" : ""}${fin ? " out" : ""}">${av(p)}<span class="est-nm">${esc(p)}</span><span></span><b class="est-pt">${pt[p]}</b>${hot ? '<span class="est-fire" aria-hidden="true">🔥</span>' : ""}</li>`;
      })
      .join("");

    $("#tlgo").disabled = !any;
    $("#tlundo").disabled = !any;
    const last = st.hist[st.hist.length - 1];
    $("#tlmsg").textContent = !any
      ? "Yang mau jawab tap ✋ (10 detik). +2 judul & penyanyi bener, +1 salah satu aja, −1 salah dua-duanya."
      : st.final
        ? "Hukuman udah diumumkan. Tap lagi buat buka layar jogetnya."
        : `Terakhir: ${last[0]} ${sgn(last[1])} (lagu #${last[2] + 1}).`;
  };

  // ---------- aksi ----------
  $("#tl").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.id === "tlstart") {
      st = { ...blank(), order: shuffle(SONGS.map((_, i) => i)), hist: st.hist };
    } else if (t.id === "tlshow") {
      st.open = !st.open;
    } else if (t.id === "tlplaybtn") {
      return playCur();
    } else if (t.id === "tlpause") {
      return M()?.tebakPause();
    } else if (t.id === "tlresume") {
      if (!M()?.tebakOn) return playCur();
      return M()?.tebakResume();
    } else if (t.id === "tlrew") {
      return playCur();
    } else if (t.id === "tlfwd") {
      return M()?.tebakSeek(10);
    } else if (t.classList.contains("tl-go")) {
      return startAns(t.dataset.n);
    } else if (t.id === "tlansx") {
      return stopAns();
    } else if (t.id === "tlnext" || t.id === "tlprev") {
      stopAns();
      stopPlayer();
      st.cur = Math.max(0, Math.min(SONGS.length - 1, st.cur + (t.id === "tlnext" ? 1 : -1)));
      st.open = false;
    } else if (t.classList.contains("tl-b")) {
      const d = +t.dataset.d;
      stopAns();
      st.hist.push([t.dataset.n, d, st.cur]);
      st.final = null; // poin berubah -> pengumuman diulang
      save();
      render();
      const el = $(`#tlplayers .tl-pl[data-n="${CSS.escape(t.dataset.n)}"]`);
      if (el) {
        el.classList.add(d > 0 ? "up" : "down");
        const r = el.getBoundingClientRect(),
          f = document.createElement("span");
        f.className = "tl-float " + (d > 0 ? "up" : "down");
        f.textContent = sgn(d);
        f.style.left = r.right - 40 + "px";
        f.style.top = r.top + "px";
        document.body.append(f);
        setTimeout(() => f.remove(), 900);
        if (d > 0) Y.burst(r.right - 40, r.top + r.height / 2, 10, 40);
      }
      return;
    } else return;
    save();
    render();
  });
  $("#tlundo").addEventListener("click", () => {
    if (!st.hist.length) return;
    st.hist.pop();
    st.final = null;
    save();
    render();
  });
  const RESET_TXT = "↺ Reset ke awal";
  let resetT = 0;
  $("#tlreset").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = st.hist.length ? "Yakin? Poin kehapus" : "Yakin? Tap lagi";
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
    stopAns();
    stopPlayer();
    M()?.tebakEnd();
    st = blank();
    save();
    render();
  });
  $("#tlgo").addEventListener("click", () => {
    stopAns();
    stopPlayer();
    window.YEPJoget?.open({
      pt: points,
      bottom,
      final: () => st.final,
      setFinal: (l) => {
        st.final = l;
        save();
        render();
      },
      n: LOSERS,
    });
  });
  // ---------- buzzer HP ----------
  // HP buka buzz.html, tap ✋ -> dikirim lewat broker MQTT publik (cuma nama & tap, tanpa data lain).
  // Monitor ini yang mutusin: tap pertama menang, yang lain kekunci sampai wasit kasih poin / batal.
  const BROKER = "wss://broker.hivemq.com:8884/mqtt",
    LIBS = ["https://unpkg.com/mqtt@5.18.0/dist/mqtt.min.js", "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"];
  let room = store.get("yep-room", null);
  if (!room) {
    room = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[(Math.random() * 32) | 0]).join("");
    store.set("yep-room", room);
  }
  const TP = (k) => `yep-party/${room}/${k}`;
  let mq = null,
    buzzOn = store.get("yep-buzz-on", false),
    hp = {},
    pubT = 0;
  const link = () => new URL("buzz.html?r=" + room, location.href).href;
  const load = (src) =>
    new Promise((ok, no) => {
      const sc = document.createElement("script");
      sc.src = src;
      sc.onload = ok;
      sc.onerror = no;
      document.head.append(sc);
    });
  // status dikirim "retained", jadi HP yang baru gabung langsung dapet kondisi terakhir
  function pub() {
    if (!mq || !mq.connected) return;
    clearTimeout(pubT);
    pubT = setTimeout(() => {
      const msg = {
        live: buzzOn,
        people: PEOPLE,
        players: players(),
        pts: points(),
        song: st.order ? st.cur + 1 : 0,
        total: SONGS.length,
        lock: ans ? { who: ans.who, left: Math.max(0, ans.end - performance.now()), over: ans.over } : null,
        at: Date.now(),
      };
      mq.publish(TP("state"), JSON.stringify(msg), { retain: true, qos: 1 });
    }, 30);
  }
  const drawBuzz = () => {
    const box = $("#tlbuzz");
    if (!buzzOn) {
      box.innerHTML = `<button type="button" class="btn ghost" id="tlbuzzon">📱 Pakai buzzer HP</button><small>Tiap orang tap ✋ dari HP sendiri, yang duluan muncul di sini.</small>`;
      return;
    }
    const on = Object.entries(hp)
      .filter(([, t]) => Date.now() - t < 40000)
      .map(([p]) => p);
    let qr = "";
    try {
      const q = window.qrcode(0, "M");
      q.addData(link());
      q.make();
      qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch (e) {}
    box.innerHTML = `<div class="tl-qr">${qr || "⏳"}</div>
      <div class="tl-bi">
        <b>📱 Scan buat buzzer</b>
        <span>Kode room: <code>${room}</code> · <span class="tl-conn${mq && mq.connected ? " ok" : ""}">${mq && mq.connected ? "online" : "nyambung…"}</span></span>
        <a href="${esc(link())}" target="_blank" rel="noopener">${esc(link())}</a>
        <span>${on.length ? `HP nyambung (${on.length}): <b>${on.map(esc).join(", ")}</b>` : "Belum ada HP yang nyambung"}</span>
        <button type="button" class="btn ghost" id="tlbuzzoff">Matikan buzzer</button>
      </div>`;
  };
  const connect = async () => {
    try {
      if (!window.mqtt || !window.qrcode) await Promise.all(LIBS.map(load));
    } catch (e) {
      $("#tlbuzz").innerHTML = `<span class="tl-err">Gagal muat buzzer, cek internetnya ya.</span> <button type="button" class="btn ghost" id="tlbuzzon">Coba lagi</button>`;
      return;
    }
    if (mq) return drawBuzz();
    mq = window.mqtt.connect(BROKER, { clientId: "yephost_" + Math.random().toString(16).slice(2, 10), reconnectPeriod: 2000, connectTimeout: 8000 });
    mq.on("connect", () => {
      mq.subscribe([TP("buzz"), TP("hello")]);
      pub();
      drawBuzz();
    });
    mq.on("offline", drawBuzz);
    mq.on("message", (topic, buf) => {
      let m;
      try {
        m = JSON.parse(buf.toString());
      } catch (e) {
        return;
      }
      if (!m || !PEOPLE.includes(m.who)) return;
      hp[m.who] = Date.now();
      if (topic === TP("buzz") && buzzOn && st.order && !ans && players().includes(m.who)) {
        startAns(m.who);
        const el = $(`#tlplayers .tl-pl[data-n="${CSS.escape(m.who)}"]`);
        if (el) {
          const r = el.getBoundingClientRect();
          Y.burst(r.left + r.width / 2, r.top + r.height / 2, 14, 50);
        }
      } else if (topic === TP("buzz")) pub(); // telat / lagi kekunci: kirim ulang status biar HP-nya update
      drawBuzz();
    });
    drawBuzz();
  };
  $("#tlbuzz").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "tlbuzzon") {
      buzzOn = true;
      store.set("yep-buzz-on", true);
      drawBuzz();
      connect();
    } else if (b.id === "tlbuzzoff") {
      buzzOn = false;
      store.set("yep-buzz-on", false);
      pub();
      drawBuzz();
    }
  });
  setInterval(() => buzzOn && drawBuzz(), 15000);

  addEventListener("yep-duty", render);
  drawBuzz();
  render();
  if (buzzOn) connect();
})();
