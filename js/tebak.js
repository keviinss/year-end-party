// Tebak lagu: 50 lagu (25 Indonesia + 25 barat), poin per orang.
// Tebakan bener +1, salah -1. Poin paling kecil kena hukuman cosplay tuyul (layar hukuman dari js/estafet.js), juara 1 dapet Rp50.000.
// Wasit & dokumentasi Tebak lagu (dari pembagi di bagian Peserta) nggak ikut nebak.
(() => {
  const Y = window.YEP;
  if (!Y || !document.getElementById("tl")) return;
  const { $, esc, store, face, NCOL } = Y;
  const PEOPLE = Y.PEOPLE.slice();
  const idx = (n) => PEOPLE.indexOf(n);
  // kunci game: sidik jari (SHA-256) password host, bukan password aslinya
  const LOCK_H = "c985e2968a82a2c1244e8cda68c15c1f2c5e39afd6aaa860eeaac7553b70938e";
  let open = store.get("yep-tl-open", "") === LOCK_H;
  const KEY = "yep-tebak",
    LOSERS = 1;

  // [judul, penyanyi, 1 = Indonesia / 0 = barat, id video YouTube]
  // 75 lagu di bank, tiap game diambil acak 25 Indo + 25 barat = 50 lagu.
  // 1 penyanyi cuma 1 lagu (biar bonus penyanyi nggak ketebak dari lagu sebelumnya), campur lagu pelan & lagu joget
  const SONGS = [
    ["Kita", "Sheila on 7", 1, "oOXba6xE41Q"],
    ["Kangen", "Dewa 19", 1, "tQkEG30xYxA"],
    ["Mungkin Nanti", "Peterpan", 1, "SWcMwUySDvI"],
    ["Semua Tak Sama", "Padi", 1, "MjnfbHsIz0c"],
    ["Laskar Pelangi", "Nidji", 1, "fO1iJqBdXrc"],
    ["Sempurna", "Andra and The Backbone", 1, "jStNaVCW838"],
    ["Andai Ku Tahu", "Ungu", 1, "2HVIwbz39os"],
    ["Cinta Ini Membunuhku", "D'Masiv", 1, "iz7hDDlW8yQ"],
    ["Baik-Baik Sayang", "Wali", 1, "r6Z7Cpxl32k"],
    ["Pergi Pagi Pulang Pagi", "Armada", 1, "ur8K6XPwscY"],
    ["Doy", "Kangen Band", 1, "Sq-Uuu8CuuY"],
    ["Bukan Cinta Biasa", "Afgan", 1, "nshdkoeu_fY"],
    ["Kali Kedua", "Raisa", 1, "SHj2kJzVi_g"],
    ["Putus atau Terus", "Judika", 1, "47SpkXg_sYY"],
    ["Akad", "Payung Teduh", 1, "viW0M5R2BLo"],
    ["Hati-Hati di Jalan", "Tulus", 1, "_N6vSc_mT6I"],
    ["Kesempurnaan Cinta", "Rizky Febian", 1, "XyHhr2XbaGc"],
    ["Hanya Rindu", "Andmesh", 1, "CJC5PY5erzI"],
    ["Sisa Rasa", "Mahalini", 1, "Wh66ThpxvI4"],
    ["Untungnya, Hidup Harus Tetap Berjalan", "Bernadya", 1, "HB8vftGxsIc"],
    ["Kopi Dangdut", "Fahmi Shahab", 1, "awKj7K4pOXs"],
    ["Cinta Satu Malam", "Melinda", 1, "8wwlhtoIZec"],
    ["Lagi Syantik", "Siti Badriah", 1, "Tet6_BlStEM"],
    ["Bendera", "Cokelat", 1, "kLqToCKVnzI"],
    ["Kepompong", "Sindentosca", 1, "cFdZVi2m27Q"],
    ["Hampa", "Ari Lasso", 1, "fQ3H3U6MzSE"],
    ["Cinta Terlarang", "The Virgin", 1, "MyVb-8mYV7Q"],
    ["Akhirnya Ku Menemukanmu", "Naff", 1, "2d2TW4fKFG4"],
    ["Surat Cinta untuk Starla", "Virgoun", 1, "t0Bt3a-MLGs"],
    ["Dia", "Anji", 1, "jjYpd6X41VA"],
    ["Komang", "Raim Laode", 1, "vl_3mZx88zw"],
    ["Garam & Madu (Sakit Dadaku)", "Tenxi, Naykilla & Jemsii", 1, "k0ubS6BhHu4"],
    ["Mangu", "Fourtwnty ft. Charita Utami", 1, "JENpTmMQBQY"],
    ["Tak Segampang Itu", "Anggi Marito", 1, "6NsiA6GFAbU"],
    ["Kau Adalah", "Isyana Sarasvati", 1, "-Cu0ihE490s"],
    ["Terlalu Lama Sendiri", "Kunto Aji", 1, "DANYP9wXGi0"],
    ["Matahariku", "Agnes Monica", 1, "4woKNwJWUgc"],
    ["Kasih Putih", "Glenn Fredly", 1, "VYcmZ4_GFbg"],
    ["Bohemian Rhapsody", "Queen", 0, "fJ9rUzIMcZQ"],
    ["Billie Jean", "Michael Jackson", 0, "Zi_XLOBDo_Y"],
    ["It's My Life", "Bon Jovi", 0, "vx2u5uUu3DE"],
    ["I Want It That Way", "Backstreet Boys", 0, "4fndeDfaWCg"],
    ["My Love", "Westlife", 0, "ulOb9gIGGd0"],
    ["Hips Don't Lie", "Shakira", 0, "DUT5rEU6pqM"],
    ["In the End", "Linkin Park", 0, "eVTXPUF4Oz4"],
    ["Complicated", "Avril Lavigne", 0, "5NPBIwQyPWE"],
    ["Bad Romance", "Lady Gaga", 0, "qrO4YZeyl0I"],
    ["Viva La Vida", "Coldplay", 0, "dvgZkm1xWPE"],
    ["Baby", "Justin Bieber", 0, "kffacxfA7G4"],
    ["Rolling in the Deep", "Adele", 0, "rYEDA3JcQqw"],
    ["Sugar", "Maroon 5", 0, "09R8_2nJtjg"],
    ["Roar", "Katy Perry", 0, "CevxZvSJLk8"],
    ["Counting Stars", "OneRepublic", 0, "mgT0N3tMP74"],
    ["Wake Me Up", "Avicii", 0, "IcrbM1l_BoI"],
    ["Happy", "Pharrell Williams", 0, "ZbZSe6N_BXs"],
    ["Shake It Off", "Taylor Swift", 0, "nfWlot6h_JM"],
    ["Uptown Funk", "Mark Ronson ft. Bruno Mars", 0, "OPf0YbXqDm0"],
    ["Shape of You", "Ed Sheeran", 0, "liTfD88dbCo"],
    ["Believer", "Imagine Dragons", 0, "7wtfhZwyrcc"],
    ["Blinding Lights", "The Weeknd", 0, "4NRXx6U8ABQ"],
    ["Dynamite", "BTS", 0, "gdZLi9oWNZg"],
    ["Levitating", "Dua Lipa", 0, "ovG2QwiObhk"],
    ["drivers license", "Olivia Rodrigo", 0, "ZmDBbnmKpqQ"],
    ["Despacito", "Luis Fonsi ft. Daddy Yankee", 0, "kJQP7kiw5Fk"],
    ["See You Again", "Wiz Khalifa ft. Charlie Puth", 0, "RgKAFK5djSk"],
    ["Somebody That I Used to Know", "Gotye", 0, "8UVNT4wvIGY"],
    ["Closer", "The Chainsmokers", 0, "0zGcUoRlhmw"],
    ["Umbrella", "Rihanna", 0, "CvBfHwUxHIk"],
    ["Dancing Queen", "ABBA", 0, "xFrGuyw1V8s"],
    ["Wonderwall", "Oasis", 0, "6hzrDeceEKc"],
    ["Flowers", "Miley Cyrus", 0, "G7KNmW9a75Y"],
    ["As It Was", "Harry Styles", 0, "H5v3kku4y6Q"],
    ["Toxic", "Britney Spears", 0, "LOZuxwVk7TU"],
    ["Faded", "Alan Walker", 0, "60ItHLz5WEA"],
    ["Let Her Go", "Passenger", 0, "RBumgq5yVrA"],
  ];

  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // urutan acak tapi selang-seling Indo / barat (yang mulai duluan diacak juga), biar nggak ada yang nganggur lama
  const HALF = 25,
    PLAY = HALF * 2; // jumlah lagu per game
  const deal = () => {
    const ind = shuffle(SONGS.map((_, i) => i).filter((i) => SONGS[i][2])).slice(0, HALF),
      bar = shuffle(SONGS.map((_, i) => i).filter((i) => !SONGS[i][2])).slice(0, HALF),
      [a, b] = Math.random() < 0.5 ? [ind, bar] : [bar, ind],
      out = [];
    while (a.length || b.length) {
      if (a.length) out.push(a.shift());
      if (b.length) out.push(b.shift());
    }
    return out;
  };

  // st.order: urutan lagu (acak), st.hist: [nama, +1/-1, no lagu], st.final: yang kena hukuman
  const VER = 3; // naikin kalau daftar lagu diganti, biar urutan lama nggak nyasar
  const blank = () => ({ v: VER, order: null, cur: 0, open: false, hist: [], final: null, left: [], brk: 0, brkDone: false });
  // coffee break habis lagu ke-25: 15 menit, musik latar muter, lanjut sendiri (atau host tekan "Lanjut sekarang")
  const BREAK_AT = 25,
    BREAK_MS = 15 * 60000;
  let st = store.get(KEY, null);
  if (
    !st ||
    st.v !== VER ||
    !Array.isArray(st.hist) ||
    (st.order && (st.order.length !== PLAY || st.order.some((i) => !SONGS[i]) || !(st.cur >= 0 && st.cur < PLAY)))
  )
    st = blank();
  st.hist = st.hist.filter((h) => PEOPLE.includes(h[0]));
  const save = () => store.set(KEY, st);

  // semua orang ikut nebak (juara 1 dapet hadiah), nggak ada wasit / dok
  const players = () => PEOPLE.slice();
  const points = () => {
    const pt = Object.fromEntries(players().map((p) => [p, 0]));
    st.hist.forEach(([p, d]) => (pt[p] = (pt[p] || 0) + d));
    return pt;
  };
  // buat FMVP (js/fmvp.js): poin persis sama kayak klasemen game ini. Selesai = yang kalah udah diumumkan
  (window.YEPScores ||= {}).tl = () => ({
    ready: true,
    pt: points(),
    state: !st.order ? "idle" : st.final ? "done" : "run",
    info: !st.order ? "Belum mulai" : st.final ? "Selesai" : `Lagu ${st.cur + 1} / ${PLAY}`,
  });
  const bottom = () => {
    const pt = points(),
      ppl = Object.keys(pt),
      asc = ppl.slice().sort((x, y) => pt[x] - pt[y]),
      cut = pt[asc[LOSERS - 1]],
      sure = asc.filter((p) => pt[p] < cut),
      tied = asc.filter((p) => pt[p] === cut);
    return { pt, cut, sure, tied, need: LOSERS - sure.length };
  };

  // hukuman yang kalah (layar & backsound sama kayak Siapa Pintar)
  const RULES = [
    "<i>👶</i><span><b>Cosplay tuyul</b>: pakai <b>pampers</b></span>",
    "<i>💄</i><span>Muka di-<b>bedakin full</b> &amp; pakai <b>lipstik</b> di bibir</span>",
    "<i>📱</i><span>Upload <b>story IG</b>: video <b>30 detik</b></span>",
  ];
  const BOBA = { id: "JOXUEZloyZE", at: 4 * 3600 + 10 * 60, end: 4 * 3600 + 15 * 60, t: "Boba Date ♥", a: "stream cafe" };
  // juara 1 = poin tertinggi (sama kayak 🏆 di klasemen)
  const champs = () => {
    const pt = points(),
      top = Math.max(...players().map((p) => pt[p]));
    return st.hist.length && top > 0 ? players().filter((p) => pt[p] === top) : [];
  };
  // ---------- pemutar (lewat js/music.js, musik latar otomatis berhenti) ----------
  const M = () => window.YEPMusic;
  const START_AT = 30, // lagu mulai dari detik ke-30: udah lewat intro video klip, biasanya masuk bait pertama
    CD_MS = 3000; // hitung mundur sebelum lagu muter, biar semua siap pegang HP
  let pl = "idle", // idle | count | loading | play | pause | error
    loaded = -1, // lagu yang lagi dimuat di pemutar
    cdEnd = 0,
    cdT = 0,
    heardCur = -1, // lagu ke berapa yang udah beneran muter (sebelum muter, tap HP ditolak: nggak boleh nebak asal)
    openAt = 0; // jam (monitor) kapan semua HP serentak boleh tap. Dikirim duluan, HP nunggu jam itu
  // (bukan nunggu pesannya nyampe), jadi semua HP ijo bareng walau sinyalnya beda-beda
  // jeda buka serentak ngikutin HP yang paling lemot (biar pesannya udah nyampe semua sebelum ijo)
  const gate = () => (openAt = Math.max(openAt, Date.now() + goMs()));
  // habis ada yang salah / cuma penyanyi: jeda 5 detik dulu (lagu tetep dijeda) biar semua siap pegang HP,
  // lalu lagu lanjut & semua HP kebuka serentak di jam monitor yang sama (bukan pas pesannya nyampe)
  const RETRY_MS = 5000;
  let retryT = 0;
  const ready = () => !!st.order && (heardCur === st.cur || pl === "error");
  // lagu ini udah ketebak (ada yang dapet +1 / +2): ditutup, nggak bisa direbut lagi
  const solved = () => (st.order ? (st.hist.find((h) => h[2] === st.cur && h[1] > 0) || [""])[0] : "");
  const onState = (e) => {
    if (pl === "count") return;
    // sinyal "dijeda" telat dari lagu sebelumnya (habis ganti lagu / stop) diabaikan
    if (pl === "idle" && e !== "play") return;
    if (e === "pause" && (pl === "loading" || M()?.tebakState !== 2)) return;
    pl = e === "play" ? "play" : e === "pause" ? "pause" : e === "end" ? "idle" : "error";
    if ((pl === "play" || pl === "error") && st.order && loaded === st.order[st.cur] && heardCur !== st.cur) {
      if (pl === "play") heardCur = st.cur;
      openAt = 0;
      gate();
    }
    drawPlayer();
    pub();
  };
  let loadT = 0,
    stuck = false; // lagu tadi nggak mau mulai sendiri
  const playCur = (at = START_AT) => {
    const s = SONGS[st.order[st.cur]];
    loaded = st.order[st.cur];
    if (!M()?.tebakPlay(s[3], onState, at)) {
      pl = "error";
      openAt = 0;
      gate();
      drawPlayer();
      return pub();
    }
    pl = "loading";
    stuck = false;
    drawPlayer();
    // nggak mulai-mulai (mis. habis monitor di-refresh & lanjut otomatis, browser nolak putar bersuara
    // sebelum layar disentuh): munculin tombol putar lagi biar host tinggal tap
    clearTimeout(loadT);
    const want = st.cur;
    loadT = setTimeout(() => {
      if (pl !== "loading" || st.cur !== want) return;
      pl = "idle";
      stuck = true;
      drawPlayer();
      pub();
    }, 7000);
  };
  const stopCd = () => {
    clearInterval(cdT);
    cdEnd = 0;
    drawCd();
  };
  // udah ada yang bener: jawabannya ditampilin bentar, lalu otomatis lanjut ke lagu berikutnya
  // (host bisa tahan kalau mau ngulang lagunya dulu)
  const NEXT_MS = 5000;
  let autoEnd = 0,
    autoT = 0;
  const stopAuto = () => {
    clearInterval(autoT);
    autoT = 0;
    if (!autoEnd) return;
    autoEnd = 0;
    drawPlayer();
  };
  const startAuto = () => {
    stopAuto();
    if (!st.order || st.cur >= PLAY - 1 || st.brk) return;
    const song = st.cur;
    autoEnd = performance.now() + NEXT_MS;
    let last = 0;
    autoT = setInterval(() => {
      if (!solved() || st.cur !== song || ans) return stopAuto();
      const left = autoEnd - performance.now();
      if (left <= 0) {
        stopAuto();
        return $("#tlnext")?.click();
      }
      const sec = Math.ceil(left / 1000);
      if (sec !== last) {
        last = sec;
        drawPlayer();
      }
    }, 100);
    drawPlayer();
  };
  const stopPlayer = () => {
    stopAuto();
    clearTimeout(loadT);
    stuck = false;
    clearTimeout(retryT);
    retryT = 0;
    stopCd();
    if (pl === "play" || pl === "loading") M()?.tebakPause();
    pl = "idle";
  };
  const drawCd = () => {
    const el = $("#tlcd");
    if (!el) return;
    el.hidden = !cdEnd;
    if (cdEnd) el.textContent = Math.max(1, Math.ceil((cdEnd - performance.now()) / 1000));
  };
  // 3.. 2.. 1.. baru lagunya muter (selama hitung mundur nggak bisa tap)
  const countIn = () => {
    stopCd();
    if (pl === "play" || pl === "loading") M()?.tebakPause();
    else if (!M()?.tebakOn) M()?.duck(0, 400); // musik latar (We Like To Party) dipelanin biar hitung mundurnya kedengeran
    pl = "count";
    cdEnd = performance.now() + CD_MS;
    let last = 0;
    const tick = () => {
      const left = cdEnd - performance.now(),
        sec = Math.ceil(left / 1000);
      if (left <= 0) {
        clearInterval(cdT);
        cdEnd = 0;
        drawCd();
        beep(1320, 0.3, 0.3);
        pl = "idle";
        playCur();
        pub();
        return;
      }
      if (sec !== last) {
        last = sec;
        beep(660, 0.12);
        drawCd();
        drawPlayer();
        const el = $("#tlcd");
        if (el) {
          el.classList.remove("pop");
          void el.offsetWidth;
          el.classList.add("pop");
        }
      }
    };
    tick();
    cdT = setInterval(tick, 50);
    pub();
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
              : pl === "count"
                ? ["tlwait", `⏳ Siap-siap… ${Math.max(1, Math.ceil((cdEnd - performance.now()) / 1000))}`]
                : ["tlplaybtn", "▶️ Putar lagu"];
    $("#tlsong").classList.toggle("playing", pl === "play");
    box.innerHTML =
      pl === "error"
        ? `<p class="tl-err">Lagunya nggak bisa diputar di sini 😕 (pemutar belum siap / videonya dikunci)</p><button type="button" class="btn ghost" id="tlplaybtn">🔄 Coba lagi</button
          ><a class="btn ghost" href="${yt(s)}" target="_blank" rel="noopener">▶️ Buka di YouTube</a
          ><button type="button" class="btn" id="tlnext"${st.cur < PLAY - 1 ? "" : " disabled"}>⏭ Lagu berikutnya</button>`
        : (stuck && pl === "idle" ? `<p class="tl-err">Lagunya belum mau muter sendiri 😕 Tekan <b>▶️ Putar lagu</b>.</p>` : "") +
          `<button type="button" class="btn" id="${main[0]}"${pl === "loading" || pl === "count" ? " disabled" : ""}>${main[1]}</button
          ><button type="button" class="btn" id="tlnext"${st.cur < PLAY - 1 ? "" : " disabled"}>⏭ Lagu berikutnya${autoEnd ? ` (${Math.max(1, Math.ceil((autoEnd - performance.now()) / 1000))})` : ""}</button
          ><button type="button" class="btn ghost" id="tlfwd"${pl === "play" || pl === "pause" ? "" : " disabled"}>⏩ +10 dtk</button>` +
          (autoEnd ? `<p class="tl-auto">Udah ketebak 🎉 Lagu berikutnya otomatis muter… <button type="button" class="btn ghost" id="tlhold">✋ Tahan dulu</button></p>` : "");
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
    const box = $("#tlans"),
      done = doneNow(),
      sv = solved(),
      out = leftNow();
    document.querySelectorAll("#tlplayers .tl-pl").forEach((el) => {
      el.classList.toggle("answering", !!ans && el.dataset.n === ans.who);
      el.classList.toggle("timeout", !!ans && ans.over && el.dataset.n === ans.who);
      // lagi ada yang angkat tangan: tombol orang lain dikunci dulu sampai dia dinilai / dibatalin
      const off = done.has(el.dataset.n) || !!sv || !!st.brk || (!!ans && el.dataset.n !== ans.who);
      // yang tadi keluar pas lagu jalan nggak boleh angkat tangan di lagu ini (nilai tetep bisa, kalau dia lagi jawab)
      el.querySelectorAll("button").forEach((b) => (b.disabled = off || (b.classList.contains("tl-go") && out.has(el.dataset.n))));
    });
    if (!box) return;
    box.hidden = !ans;
    if (!ans) {
      box.dataset.key = "";
      return;
    }
    const left = Math.max(0, ans.end - performance.now()),
      sec = Math.ceil(left / 1000);
    box.classList.toggle("over", ans.over);
    box.classList.toggle("low", !ans.over && sec <= 3);
    const key = ans.who + (ans.over ? "!" : "") + (ans.order ? ans.order.length : 0);
    if (box.dataset.key === key) {
      // tiap 0,1 detik cuma angka & bar yang diganti (tombol nilainya jangan dibikin ulang, biar gampang diklik)
      const ts = box.querySelector(".tl-ts"),
        bar = box.querySelector(".tl-tb i");
      if (ts) ts.textContent = sec;
      if (bar) bar.style.width = (left / ANS_MS) * 100 + "%";
      return;
    }
    box.dataset.key = key;
    const w = esc(ans.who),
      sc = (d, lbl, cls) => `<button type="button" class="tl-b tl-sc ${cls}" data-n="${w}" data-d="${d}">${lbl}</button>`;
    box.innerHTML =
      (ans.over
        ? `<span class="tl-tw">⏰ Waktu habis, <b>${w}</b>!</span><small>Nggak jawab = −1</small>`
        : `<span class="tl-tw">✋ <b>${w}</b> jawab!</span><span class="tl-ts">${sec}</span><span class="tl-tb"><i style="width:${(left / ANS_MS) * 100}%"></i></span>`) +
      `<div class="tl-scs">${sc(2, "🎯 Judul + penyanyi <b>+2</b>", "plus2")}${sc(1, "Judul aja <b>+1</b>", "plus")}${sc(0, "Penyanyi aja <b>0</b>", "zero")}${sc(-1, "Salah / diem <b>−1</b>", "minus")}</div>` +
      `<button type="button" class="tl-tx" id="tlansx" aria-label="Batal">✕</button>` +
      (ans.order && ans.order.length > 1
        ? `<small class="tl-diff">Kalah cepet: ${ans.order
            .slice(1, 5)
            .map((o) => `${esc(o.who)} ${o.d <= TIE ? "seri 🎲" : `+${(o.d / 1000).toFixed(2)} dtk`}`)
            .join(" · ")}</small>`
        : "");
  };
  const stopAns = () => {
    clearInterval(ansT);
    clearPend();
    if (ans) gate(); // HP yang lain kebuka lagi bareng-bareng
    ans = null;
    drawAns();
    pub();
  };
  const startAns = (p, order) => {
    clearInterval(ansT);
    clearTimeout(retryT);
    retryT = 0;
    const wasOn = pl === "play" || pl === "loading";
    if (wasOn) M()?.tebakPause(); // lagunya dijeda biar jawabannya kedengeran
    ans = { who: p, end: performance.now() + ANS_MS, over: false, order: order || null, resume: wasOn || !!ans?.resume };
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
  // yang udah jawab lagu ini (1 orang cuma boleh jawab sekali per lagu)
  const doneNow = () => new Set(st.order ? st.hist.filter((h) => h[2] === st.cur).map((h) => h[0]) : []);

  const render = () => {
    const pt = points(),
      ppl = players();

    // kartu lagu
    if (!st.order) {
      $("#tlprog").textContent = "Belum mulai";
      $("#tlsong").innerHTML = `<div class="tl-no">🎵 ${PLAY} lagu siap</div>
        <div class="tl-ans"><b>???</b><small>25 Indo + 25 barat, diambil acak dari ${SONGS.length} lagu, selang-seling</small></div>
        <div class="acts"><button type="button" class="btn" id="tlstart">🎲 Mulai &amp; acak lagu</button></div>`;
    } else if (st.brk) {
      $("#tlprog").textContent = "☕ Coffee break";
      $("#tlsong").innerHTML = `<div class="kz-lobby kz-brk"><b class="kz-big">☕ Coffee Break</b>
        <p>Udah setengah jalan (${st.cur + 1}/${PLAY} lagu)! Istirahat dulu, ambil minum / ke toilet.</p>
        <div class="kz-brkt" id="tlbrkt">${brkClock(st.brk - Date.now())}</div>
        <p class="kz-brkn">Lagu ${st.cur + 2} lanjut otomatis pas waktunya habis.</p>
        <div class="acts"><button type="button" class="btn" id="tlbrkgo">▶ Lanjut sekarang</button><button type="button" class="btn ghost" id="tlbrk5">+5 menit</button></div>
      </div>`;
    } else {
      const s = SONGS[st.order[st.cur]];
      $("#tlprog").textContent = `Lagu ${st.cur + 1}/${PLAY}`;
      $("#tlsong").innerHTML = `<div class="tl-no">Lagu #${st.cur + 1} <span class="tl-tag">${s[2] ? "🇮🇩 Indonesia" : "🌍 Barat"}</span></div>
        <div class="tl-cd" id="tlcd" aria-live="assertive" hidden></div>
        <div class="tl-ans${st.open ? " open" : ""}"><b>${st.open ? esc(s[0]) : "???"}</b><small>${st.open ? esc(s[1]) : "Tebak judulnya!"}</small></div>
        <div class="tl-timer" id="tlans" aria-live="assertive" hidden></div>
        <div class="tl-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="acts" id="tlplay"></div>
        <div class="acts">
          <button type="button" class="btn ghost" id="tlshow">${st.open ? "🙈 Tutup jawaban" : "👀 Lihat jawaban"}</button
          ><button type="button" class="btn ghost" id="tlprev"${st.cur ? "" : " disabled"}>⏮ Sebelumnya</button>
        </div>`;
    }

    if (frozen()) {
      const who = awayNow();
      $("#tlsong").insertAdjacentHTML(
        "beforeend",
        `<div class="kz-freeze"><b>🚨 ${who.map(esc).join(" & ")} keluar dari game!</b><span>Lagi buka tab / aplikasi lain… nyari jawaban ya? 👀<br>Lagu dijeda & semua HP dibekukan sampai ${who.length > 1 ? "mereka" : esc(who[0])} balik.<br>${who.map(esc).join(" & ")} nggak bisa rebutan di lagu ini.</span><button type="button" class="btn ghost" id="tlunfreeze">Lanjut aja tanpa nunggu</button></div>`,
      );
    }
    drawPlayer();
    drawCd();

    // tombol poin tiap pemain
    const done = doneNow(),
      sv = solved(),
      out = leftNow();
    $("#tlplayers").innerHTML = ppl
      .map(
        (p) => `<div class="tl-pl${done.has(p) ? " done" : ""}" data-n="${esc(p)}">
          ${av(p)}<span class="tl-nm">${esc(p)}${done.has(p) ? '<small class="tl-done">udah jawab</small>' : out.has(p) ? '<small class="tl-done">🚪 tadi keluar</small>' : ""}</span><b class="tl-pt${pt[p] < 0 ? " neg" : ""}">${pt[p]}</b>
          <span class="tl-btns"><button type="button" class="tl-go" data-n="${esc(p)}"${done.has(p) || sv || out.has(p) ? " disabled" : ""} aria-label="${esc(p)} mau jawab, mulai 10 detik">✋</button><button type="button" class="tl-b minus" data-n="${esc(p)}" data-d="-1"${done.has(p) || sv ? " disabled" : ""} aria-label="${esc(p)} salah, kurangi 1">−1</button><button type="button" class="tl-b plus" data-n="${esc(p)}" data-d="1"${done.has(p) || sv ? " disabled" : ""} aria-label="${esc(p)} bener judul aja, tambah 1">+1</button><button type="button" class="tl-b plus2" data-n="${esc(p)}" data-d="2"${done.has(p) || sv ? " disabled" : ""} aria-label="${esc(p)} bener judul dan penyanyi, tambah 2">+2</button></span>
        </div>`,
      )
      .join("");
    drawAns();
    pub();

    // klasemen: poin tertinggi di atas, paling bawah = zona hukuman
    const any = st.hist.length > 0,
      b = bottom(),
      zone = new Set([...b.sure, ...b.tied]),
      desc = ppl.slice().sort((x, y) => pt[y] - pt[x] || idx(x) - idx(y));
    $("#tlrank").innerHTML = desc
      .map((p) => {
        const hot = any && zone.has(p),
          fin = st.final && st.final.includes(p);
        const top = any && pt[p] > 0 && pt[p] === pt[desc[0]];
        return `<li class="${hot ? "hot" : ""}${fin ? " out" : ""}${top ? " top" : ""}">${av(p)}<span class="est-nm">${esc(p)}</span><span class="tl-crown" aria-label="${top ? "juara 1" : ""}">${top ? "🏆" : ""}</span><b class="est-pt">${pt[p]}</b>${hot ? '<span class="est-fire" aria-hidden="true">🔥</span>' : ""}</li>`;
      })
      .join("");

    $("#tlgo").disabled = !any;
    $("#tlundo").disabled = !any;
    const last = st.hist[st.hist.length - 1];
    $("#tlmsg").textContent = !any
      ? ""
      : st.final
        ? "Hukuman udah diumumkan. Tap lagi buat buka layar hukumannya."
        : `Terakhir: ${last[0]} ${sgn(last[1])} (lagu #${last[2] + 1}).`;
  };

  const endBreak = () => {
    if (!st.brk) return;
    st.brk = 0;
    st.brkDone = true;
    st.cur++;
    st.open = false;
    save();
    render();
    if (open) countIn(); // kalau game lagi dikunci: lagunya nunggu host buka & tekan putar
  };
  const brkClock = (ms) => {
    const t = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  };
  setInterval(() => {
    // coffee break: musik latar nyala sendiri (walau tadinya dimatiin), selesai break balik kayak semula
    if (!st.brk) {
      if (M()?.breakOn("tebak")) M().breakEnd("tebak");
      return;
    }
    if (M() && !M().breakOn("tebak")) M().breakStart("tebak");
    if (Date.now() >= st.brk) return endBreak();
    const el = $("#tlbrkt");
    if (el) el.textContent = brkClock(st.brk - Date.now());
  }, 250);

  // ---------- aksi ----------
  $("#tl").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.id === "tlstart") {
      // belum semua HP masuk: tanya dulu
      const miss = PEOPLE.filter((p) => !(owner[p] && online(p)));
      if (!buzzOn ? !confirm("Room HP belum dibuka, jadi belum ada HP yang masuk.\nTetap mulai tanpa HP? (✋ cuma bisa dari monitor)") : miss.length && !confirm(`Masih ada ${miss.length} orang yang belum masuk:\n${miss.join(", ")}\n\nMereka tetap bisa masuk nanti, tapi lagu yang udah lewat nggak bisa diulang.\nTetap mulai?`)) return;
      st = { ...blank(), order: deal(), hist: st.hist };
    } else if (t.id === "tlshow") {
      st.open = !st.open;
    } else if (t.id === "tlplaybtn") {
      return countIn();
    } else if (t.id === "tlpause") {
      return M()?.tebakPause();
    } else if (t.id === "tlresume") {
      // cuma lanjutin kalau yang di pemutar memang lagu ini; kalau beda, putar lagu ini dari awal
      if (!M()?.tebakOn || loaded !== st.order[st.cur]) return playCur();
      return M()?.tebakResume();
    } else if (t.id === "tlhold") {
      return stopAuto();
    } else if (t.id === "tlfwd") {
      return M()?.tebakSeek(10);
    } else if (t.classList.contains("tl-go")) {
      if (doneNow().has(t.dataset.n) || leftNow().has(t.dataset.n) || solved() || (ans && ans.who !== t.dataset.n)) return;
      clearPend();
      return startAns(t.dataset.n);
    } else if (t.id === "tlunfreeze") {
      awayNow().forEach((p) => forgiven.add(p));
      awayM.clear();
      return pub();
    } else if (t.id === "tlansx") {
      // batal (misal kepencet): lagunya lanjut lagi kalau tadi lagi muter
      const back = ans && ans.resume;
      stopAns();
      if (back && pl === "pause" && M()?.tebakOn && loaded === st.order[st.cur]) M().tebakResume();
      return;
    } else if (t.id === "tlnext") {
      // lagu berikutnya: hitung mundur 3 detik, lalu lagu baru muter
      if (st.cur >= PLAY - 1 || st.brk) return;
      stopAns();
      stopPlayer();
      heardCur = -1;
      if (st.cur + 1 === BREAK_AT && !st.brkDone) {
        // setengah jalan: coffee break dulu, musik latar balik
        st.brk = Date.now() + BREAK_MS;
        st.open = false;
        M()?.tebakEnd();
        save();
        return render();
      }
      st.cur++;
      st.open = false;
      save();
      render();
      return countIn();
    } else if (t.id === "tlbrkgo") {
      return endBreak();
    } else if (t.id === "tlbrk5") {
      if (st.brk) st.brk += 5 * 60000;
      save();
      return pub();
    } else if (t.id === "tlprev") {
      st.brk = 0; // mundur pas coffee break = break-nya batal (muncul lagi pas maju ke lagu 26)
      stopAns();
      stopPlayer();
      heardCur = -1;
      st.cur = Math.max(0, st.cur - 1);
      st.open = false;
    } else if (t.classList.contains("tl-b")) {
      // 1 orang cuma dapet 1 nilai per lagu, dan lagu yang udah ketebak nggak bisa dikasih poin lagi
      // (biar nggak dobel kalau kepencet 2x). Salah pencet? pakai tombol Undo.
      if (t.disabled || doneNow().has(t.dataset.n) || solved() || (ans && ans.who !== t.dataset.n)) return;
      const d = +t.dataset.d,
        back = ans && ans.resume && ans.who === t.dataset.n; // lagunya tadi lagi muter pas dia tap
      stopAns();
      st.hist.push([t.dataset.n, d, st.cur]);
      st.final = null; // poin berubah -> pengumuman diulang
      if (d > 0) st.open = true; // bener -> jawaban langsung dibuka, lagu ditutup
      save();
      render();
      if (d > 0) startAuto();
      // salah / cuma penyanyi -> lagunya lanjut muter sendiri, yang lain langsung bisa rebutan
      if (d <= 0) {
        openAt = Math.max(openAt, Date.now() + RETRY_MS);
        pub();
        clearTimeout(retryT);
        retryT = 0;
        const song = st.cur;
        if (back && frozen()) frozeResume = true; // lagi beku: lanjutnya nanti pas semua udah balik
        else if (back)
          retryT = setTimeout(() => {
            retryT = 0;
            if (!ans && !frozen() && st.cur === song && pl === "pause" && M()?.tebakOn && loaded === st.order[st.cur]) M().tebakResume();
          }, openAt - Date.now());
      }
      const el = $(`#tlplayers .tl-pl[data-n="${CSS.escape(t.dataset.n)}"]`);
      if (el) {
        if (d) el.classList.add(d > 0 ? "up" : "down");
        const r = el.getBoundingClientRect(),
          f = document.createElement("span");
        f.className = "tl-float " + (d > 0 ? "up" : d < 0 ? "down" : "zero");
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
  // aturan main (popup)
  const rules = $("#tlrules");
  $("#tlrulesbtn").addEventListener("click", () => (rules.showModal ? rules.showModal() : rules.setAttribute("open", "")));
  $("#tlrulesx").addEventListener("click", () => (rules.close ? rules.close() : rules.removeAttribute("open")));
  rules.addEventListener("click", (e) => e.target === rules && rules.close?.()); // klik di luar = tutup
  $("#tlundo").addEventListener("click", () => {
    if (!st.hist.length) return;
    const h = st.hist.pop();
    stopAuto();
    if (h[1] > 0 && h[2] === st.cur && !solved()) st.open = false; // jawaban benernya dibatalin -> judul ditutup lagi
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
      verdict: { rules: RULES },
      auto: { song: BOBA, ms: 5 * 60000 },
      txt: { wait: "Yang kalah di Tebak lagu...", title: "HUKUMAN\nTEBAK\u00a0LAGU\u00a0👶" },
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
  // 3 broker publik sekaligus: kalau satu lemot / diblok wifi, HP tetep bisa lewat yang lain
  // (HP pakai yang paling cepet nyambung, monitor dengerin & ngirim ke semuanya)
  const BROKERS = [
      { url: "wss://broker.emqx.io:8084/mqtt" },
      { url: "wss://broker.hivemq.com:8884/mqtt" },
      { url: "wss://public.cloud.shiftr.io", username: "public", password: "public" }, // port 443, lolos wifi yang ketat
    ],
    LIBS = ["https://unpkg.com/mqtt@5.18.0/dist/mqtt.min.js", "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"];
  let room = store.get("yep-room", null);
  if (!room) {
    room = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[(Math.random() * 32) | 0]).join("");
    store.set("yep-room", room);
  }
  const TP = (k) => `yep-party/${room}/${k}`;
  const TIE = 25; // tap yang selisihnya segini dianggap barengan (di bawah kemampuan manusia)
  // ---------- jeda otomatis ngikutin sinyal ----------
  // HP ngirim ping-nya (bolak-balik, ms). Sekali jalan ~ setengahnya. Yang dipakai: HP paling lemot yang lagi online.
  const lagMax = () =>
    Math.max(
      0,
      ...PEOPLE.filter((p) => online(p) && owner[p].hi >= 0 && Date.now() - (owner[p].pt || 0) < 90000).map((p) => owner[p].hi / 2),
    );
  const clamp = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)));
  // kapan HP ijo: minimal 1 detik setelah lagu bunyi, + sinyal paling lemot (maks 3 detik)
  const goMs = () => clamp(lagMax() + 600, 1000, 3000);
  // nunggu tap lain setelah tap pertama masuk: minimal 0,9 detik, + sinyal paling lemot (maks 3 detik)
  const winMs = () => clamp(lagMax() + 600, 900, 3000);
  // ping di sini = bolak-balik HP -> server -> monitor -> server -> HP, normalnya ~300-600 ms
  const sig = (ms) => (ms < 800 ? "ok" : ms < 1500 ? "warn" : "bad");
  let mqs = [],
    buzzOn = store.get("yep-buzz-on", false),
    // nama -> { id HP, t terakhir keliatan }. Nama dikunci PERMANEN ke HP pertama yang milih
    // (disimpen, tahan refresh), cuma bisa dilepas sama HP itu sendiri (tombol "ganti") atau host di monitor.
    owner = store.get("yep-buzz-own", {}) || {},
    ban = store.get("yep-buzz-ban", {}) || {}, // nama -> id HP yang udah dilepas paksa host (nggak bisa ngambil nama itu lagi)
    reqs = [], // HP yang minta izin pakai nama yang udah dipegang HP lain: { who, id, t } (host yang mutusin, keliatan di monitor)
    pend = [],
    pendT = 0,
    pubT = 0;
  const saveOwn = () => {
    store.set("yep-buzz-own", owner);
    store.set("yep-buzz-ban", ban);
  };
  // room mati = nggak ada HP yang megang nama (sisa lama dari sebelum room dimatiin ikut dibersihin)
  if (!buzzOn && Object.keys(owner).length) {
    owner = {};
    saveOwn();
  }
  // id HP nggak pernah dikirim ke HP lain (biar nggak bisa ditiru), cuma sidik jarinya
  const fp = (id) => {
    let h = 0x811c9dc5;
    for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(36);
  };
  const online = (p) => owner[p] && Date.now() - owner[p].t < 40000;

  // ---------- HP keluar (pindah tab / aplikasi, misal buka Shazam) pas lagu lagi jalan ----------
  // semua HP dibekukan & lagu dijeda sampai dia balik. Yang keluar nggak boleh rebutan di lagu itu.
  const awayM = new Map(); // nama -> sejak kapan keluar
  let forgiven = new Set(), // yang dimaafin host ("lanjut aja tanpa nunggu") buat lagu ini
    forSong = -1,
    wasFrozen = false,
    frozeResume = false; // lagunya tadi lagi muter pas dibekukan -> nanti lanjut lagi
  const live = () => !!st.order && heardCur === st.cur && !solved() && !cdEnd; // lagu udah kedengeran & belum ketebak
  const awayNow = () => {
    if (forSong !== st.cur) {
      forgiven = new Set();
      forSong = st.cur;
    }
    return [...awayM.keys()].filter((p) => players().includes(p) && online(p) && !forgiven.has(p));
  };
  const frozen = () => buzzOn && live() && awayNow().length > 0;
  const leftNow = () => new Set(st.order ? (st.left || []).filter((x) => x[1] === st.cur).map((x) => x[0]) : []);
  const markLeft = (p) => {
    if (!live() || leftNow().has(p)) return;
    st.left = [...(st.left || []), [p, st.cur]].slice(-300);
    save();
  };
  // dipanggil tiap status dikirim: mulai / selesai beku
  const checkFreeze = () => {
    const f = frozen();
    if (f) awayNow().forEach(markLeft);
    if (f === wasFrozen) return false;
    wasFrozen = f;
    if (f) {
      clearPend();
      frozeResume = !ans && (pl === "play" || pl === "loading" || !!retryT);
      clearTimeout(retryT);
      retryT = 0;
      if (pl === "play" || pl === "loading") M()?.tebakPause();
      beep(300, 0.3, 0.3);
    } else {
      // semua udah balik: jeda 5 detik biar siap, lalu lagu lanjut & semua HP kebuka serentak
      openAt = Math.max(openAt, Date.now() + RETRY_MS);
      const song = st.cur;
      if (frozeResume && live())
        retryT = setTimeout(() => {
          retryT = 0;
          if (!ans && !frozen() && st.cur === song && pl === "pause" && M()?.tebakOn && loaded === st.order[st.cur]) M().tebakResume();
        }, openAt - Date.now());
      frozeResume = false;
    }
    return true;
  };
  const goAway = (p) => {
    if (awayM.has(p)) return;
    awayM.set(p, Date.now());
    if (live() && !forgiven.has(p)) markLeft(p);
    pub();
  };
  const comeBack = (p) => {
    if (!awayM.delete(p)) return;
    pub();
  };
  function clearPend() {
    clearTimeout(pendT);
    pendT = 0;
    pend = [];
  }
  // tentuin pemenang: waktu tap (udah disamain ke jam monitor) paling kecil
  const decide = () => {
    pendT = 0;
    const list = pend;
    pend = [];
    if (ans || !list.length || !ready() || solved() || cdEnd || frozen()) return pub();
    list.sort((a, b) => a.t - b.t || a.arr - b.arr);
    // selisih di bawah TIE ms = seri (jam HP yang udah disamain masih bisa meleset beberapa ms,
    // jangan sampai HP yang sama menang terus cuma gara-gara itu) -> diundi
    const tied = list.filter((x) => x.t - list[0].t <= TIE),
      w = tied[(Math.random() * tied.length) | 0];
    list.splice(list.indexOf(w), 1);
    list.unshift(w);
    startAns(
      w.who,
      list.map((x) => ({ who: x.who, d: Math.max(0, Math.round(x.t - w.t)) })),
    );
    const el = $(`#tlplayers .tl-pl[data-n="${CSS.escape(w.who)}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      Y.burst(r.left + r.width / 2, r.top + r.height / 2, 14, 50);
    }
  };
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
    if (checkFreeze()) return render(); // render() manggil pub() lagi
    if (!mqs.some((c) => c.connected)) return;
    clearTimeout(pubT);
    pubT = setTimeout(() => {
      const msg = {
        live: buzzOn,
        people: PEOPLE,
        players: players(),
        pts: points(),
        done: [...doneNow()],
        away: frozen() ? awayNow() : [],
        left: [...leftNow()],
        ready: ready(),
        go: openAt, // HP baru boleh tap mulai jam ini (jam monitor)
        boot: TAB, // ganti tiap monitor dibuka ulang -> HP langsung lapor ping (absen)
        solved: solved(),
        res: st.order ? st.hist.filter((h) => h[2] === st.cur).map((h) => [h[0], h[1]]) : [], // nilai lagu ini, urut (buat kabar di HP)
        song: st.order ? st.cur + 1 : 0,
        brk: st.brk || 0, // coffee break selesai jam segini (jam monitor)
        total: PLAY,
        final: st.final || [], // hukuman udah diumumkan: HP pindah ke layar akhir
        champ: st.final ? champs() : [],
        cd: cdEnd ? Math.max(0, cdEnd - performance.now()) : 0,
        lock: ans
          ? { who: ans.who, left: Math.max(0, ans.end - performance.now()), over: ans.over, order: (ans.order || []).slice(0, PEOPLE.length) }
          : pend.length
            ? { pending: true, who: "", left: 0, over: false, order: [], tapped: pend.map((x) => x.who) } // langsung kunci semua HP
            : null,
        taken: Object.fromEntries(Object.entries(owner).map(([p, o]) => [p, fp(o.id)])),
        reqs: reqs.map((r) => ({ who: r.who, fp: fp(r.id) })),
        banned: Object.fromEntries(Object.entries(ban).map(([p, ids]) => [p, ids.map(fp)])),
        ...(kickId && !buzzOn ? { kick: kickId } : {}), // HP yang nyambung langsung ditendang
        at: Date.now(),
      };
      const body = JSON.stringify(msg);
      mqs.forEach((c) => c.connected && c.publish(TP("state"), body, { retain: true, qos: 1 }));
    }, 30);
  }
  const drawBuzz = () => {
    const box = $("#tlbuzz");
    if (!open) {
      // dikunci: QR & kode room jangan keliatan (biar nggak di-scan duluan)
      box.innerHTML = `<button type="button" class="btn ghost" disabled>📱 Buka room HP</button><small>QR muncul setelah game dibuka.</small>`;
      return;
    }
    if (buzzOn && away) {
      box.innerHTML = `<span>📱 Room Tebak Lagu lagi aktif di <b>tab lain</b> (cuma boleh 1 monitor).</span><button type="button" class="btn ghost" id="tlbuzztake">Pakai di tab ini</button>`;
      return;
    }
    if (!buzzOn) {
      box.innerHTML = `<button type="button" class="btn ghost" id="tlbuzzon">📱 Buka room HP</button><small>Tiap orang tap ✋ dari HP sendiri, yang duluan muncul di sini.</small>`;
      return;
    }
    const nOn = mqs.filter((c) => c.connected).length,
      own = PEOPLE.filter((p) => owner[p]),
      on = own.filter(online);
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
        (r, i) => `<div class="tl-req">📱 HP baru minta pakai nama <b>${esc(r.who)}</b>${online(r.who) ? ` <small>(HP lamanya masih online)</small>` : ""}
          <button type="button" class="btn tl-rq" data-i="${i}" data-a="ok">✓ Izinkan</button><button type="button" class="btn ghost tl-rq" data-i="${i}" data-a="no">✕ Tolak</button></div>`,
      )
      .join("");
    box.innerHTML = rq + `<div class="tl-qr">${qr || "⏳"}</div>
      <div class="tl-bi">
        <b>📱 Scan buat ikut Tebak Lagu</b>
        <span>Kode room: <code>${room}</code> · <span class="tl-conn${nOn ? " ok" : ""}">${nOn ? `online · ${nOn}/${mqs.length} server` : "nyambung…"}</span></span>
        <a href="${esc(link())}" target="_blank" rel="noopener">${esc(link())}</a>
        <span>${own.length ? `HP nyambung (${on.length}/${own.length}) · tap nama buat lepas dari HP-nya:` : "Belum ada HP yang nyambung"}</span>
        ${own.some((p) => online(p) && owner[p].rtt >= 1500) ? `<span class="tl-warn">🔴 Sinyal merah: minta pindah ke WiFi / data yang lebih kenceng biar nggak ketinggalan</span>` : ""}
        ${own.length ? `<span class="tl-owns">${own.map((p) => {
              const o = owner[p],
                on = online(p),
                hasP = on && o.rtt != null && Date.now() - (o.pt || 0) < 90000;
              return `<button type="button" class="tl-own${on ? " on" : ""}${hasP ? " s-" + sig(o.rtt) : ""}" data-n="${esc(p)}" title="Lepas ${esc(p)} dari HP-nya">${hasP ? '<i class="tl-sig"></i>' : ""}${esc(p)}${hasP ? ` <small>${o.rtt < 1000 ? o.rtt + " ms" : (o.rtt / 1000).toFixed(1) + " dtk"}</small>` : on ? "" : " <small>offline</small>"} ✕</button>`;
            }).join("")}</span>` : ""}
        <button type="button" class="btn ghost" id="tlbuzzoff">Matikan room</button>
      </div>`;
  };
  // ---------- 1 monitor aja ----------
  // web kebuka di 2 tab: cuma 1 tab yang jadi wasit buzzer (kalau dua-duanya, keputusannya bisa bentrok)
  const TAB = Math.random().toString(36).slice(2),
    HK = "yep-buzz-host";
  let away = false; // buzzer lagi dipegang tab lain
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
    if (!buzzOn) return;
    if (mqs.length) {
      if (otherHost()) {
        // tab lain ngambil alih: tab ini mundur
        mqs.forEach((c) => c.end(false));
        mqs = [];
        clearPend();
        away = true;
        drawBuzz();
      } else beat();
    } else if (away && !otherHost()) connect(); // tab yang tadi megang udah ditutup: lanjut di sini
  }, 2000);
  addEventListener("pagehide", () => {
    const h = hostNow();
    if (h && h.tab === TAB) localStorage.removeItem(HK);
  });

  const connect = async (force) => {
    try {
      if (!window.mqtt || !window.qrcode) await Promise.all(LIBS.map(load));
    } catch (e) {
      $("#tlbuzz").innerHTML = `<span class="tl-err">Gagal buka room, cek internetnya ya.</span> <button type="button" class="btn ghost" id="tlbuzzon">Coba lagi</button>`;
      return;
    }
    if (mqs.length) return drawBuzz();
    if (otherHost() && force !== true) {
      away = true;
      return drawBuzz();
    }
    away = false;
    beat();
    const cid = "yephost_" + Math.random().toString(16).slice(2, 10);
    mqs = BROKERS.map((b) => {
      const c = window.mqtt.connect(b.url, {
        clientId: cid,
        username: b.username,
        password: b.password,
        reconnectPeriod: 3000,
        connectTimeout: 20000,
        // monitor ketutup / putus: HP otomatis dikabarin "nggak aktif"
        will: { topic: TP("state"), payload: JSON.stringify({ live: false, people: PEOPLE, players: [] }), retain: true, qos: 1 },
      });
      c.on("connect", () => {
        c.subscribe([TP("buzz"), TP("hello"), TP("ping"), TP("bye"), TP("claim"), TP("away"), TP("back")], { qos: 1 });
        pub();
        drawBuzz();
      });
      c.on("offline", drawBuzz);
      c.on("error", () => {});
      c.on("message", (topic, buf) => onMsg(c, topic, buf));
      return c;
    });
    drawBuzz();
  };
  const onMsg = (mq, topic, buf) => {
    {
      const arr = Date.now();
      let m;
      try {
        m = JSON.parse(buf.toString());
      } catch (e) {
        return;
      }
      if (!m || typeof m !== "object") return;
      // samain jam: HP kirim ping, monitor bales jam-nya sendiri
      if (topic === TP("ping")) {
        if (typeof m.id === "string" && m.id.length < 40) mq.publish(TP("pong/" + m.id), JSON.stringify({ n: m.n, t0: m.t0, h: Date.now() }));
        return;
      }
      // HP yang belum kebagian status (sinyal jelek) minta dikirim ulang
      if (topic === TP("hello") && !m.who) return pub();
      if (!PEOPLE.includes(m.who) || typeof m.id !== "string") return;
      const o = owner[m.who];
      if (topic === TP("bye")) {
        if (o && o.id === m.id) {
          delete owner[m.who];
          saveOwn();
        }
        pub();
        return drawBuzz();
      }
      // minta izin pakai nama yang dipegang HP lain -> muncul di monitor, host yang mutusin
      if (topic === TP("claim")) {
        if (o && o.id === m.id) return pub();
        if (!o && !(ban[m.who] || []).includes(m.id)) {
          // namanya ternyata kosong: langsung dikasih
          for (const [p, x] of Object.entries(owner)) if (x.id === m.id) delete owner[p];
          owner[m.who] = { id: m.id, t: arr };
          saveOwn();
        } else if (!reqs.some((r) => r.who === m.who && r.id === m.id)) {
          reqs.push({ who: m.who, id: m.id, t: arr });
          reqs = reqs.slice(-6);
          beep(990, 0.12);
        }
        pub();
        return drawBuzz();
      }
      // nama udah dipegang HP lain (walau HP-nya lagi tidur) / HP ini udah dilepas paksa dari nama itu: diabaikan
      if ((o && o.id !== m.id) || (ban[m.who] || []).includes(m.id)) return pub();
      const isNew = !o || !online(m.who);
      if (!o) {
        // 1 HP cuma boleh pegang 1 nama: nama lama yang dipegang HP ini dilepas
        for (const [p, x] of Object.entries(owner)) if (x.id === m.id) delete owner[p];
        owner[m.who] = { id: m.id, t: arr };
        saveOwn();
      } else o.t = arr;
      // ping HP-nya (buat indikator sinyal & jeda otomatis)
      if (typeof m.rtt === "number" && typeof m.hi === "number" && m.rtt >= 0 && m.hi < 20000) {
        const x = owner[m.who],
          chg = sig(x.rtt ?? 0) !== sig(m.rtt) || x.rtt == null;
        x.rtt = Math.round(m.rtt);
        x.hi = Math.round(m.hi);
        x.pt = arr;
        if (chg && topic === TP("buzz")) drawBuzz();
      }
      if (topic === TP("hello")) {
        if (isNew) pub();
        return drawBuzz();
      }
      if (topic === TP("away")) return goAway(m.who);
      if (topic === TP("back")) {
        // pesan "keluar"-nya ketelen sinyal, tapi HP-nya lapor tadi keluar > 1 detik pas lagunya jalan
        if (!awayM.has(m.who) && m.ms > 1000 && m.during && m.song === st.cur + 1 && !forgiven.has(m.who)) markLeft(m.who);
        return comeBack(m.who);
      }
      if (topic !== TP("buzz")) return;
      // telat / kekunci / udah jawab / lagi hitung mundur / lagu belum muter / udah ketebak
      if (!buzzOn || !st.order || ans || cdEnd || !ready() || solved() || frozen() || !players().includes(m.who) || doneNow().has(m.who) || leftNow().has(m.who)) return pub();
      // waktu tap versi jam monitor; dibatesin biar nggak bisa "curang" ngirim waktu ngasal
      const t = m.sync && typeof m.t === "number" ? Math.min(arr, Math.max(arr - 3000, m.t)) : arr - 150;
      if (t < openAt - 30) return pub(); // tap-nya sebelum HP dibuka serentak
      const prev = pend.find((x) => x.who === m.who);
      if (prev) prev.t = Math.min(prev.t, t);
      else pend.push({ who: m.who, t, arr });
      if (!pendT) {
        pendT = setTimeout(decide, winMs());
        pub();
      }
    }
  };
  $("#tlbuzz").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "tlbuzzon") {
      buzzOn = true;
      kickId = "";
      store.set("yep-buzz-on", true);
      drawBuzz();
      connect();
    } else if (b.id === "tlbuzztake") {
      connect(true);
    } else if (b.classList.contains("tl-rq")) {
      const r = reqs[+b.dataset.i];
      if (!r) return;
      reqs = reqs.filter((x) => x !== r);
      if (b.dataset.a === "ok") {
        // nama pindah ke HP baru; HP lama otomatis balik ke pilih nama
        for (const [p, x] of Object.entries(owner)) if (x.id === r.id) delete owner[p];
        owner[r.who] = { id: r.id, t: Date.now() };
        ban[r.who] = (ban[r.who] || []).filter((id) => id !== r.id);
        reqs = reqs.filter((x) => x.who !== r.who); // permintaan lain buat nama yang sama otomatis batal
        saveOwn();
      }
      pub();
      drawBuzz();
    } else if (b.classList.contains("tl-own")) {
      const n = b.dataset.n;
      if (!owner[n] || !confirm(`Lepas nama ${n} dari HP yang sekarang megang?\nHP itu nggak bisa pakai nama ${n} lagi, jadi ${n} bisa pilih namanya di HP sendiri.`)) return;
      ban[n] = [...(ban[n] || []), owner[n].id].slice(-5);
      delete owner[n];
      saveOwn();
      pub();
      drawBuzz();
    } else if (b.id === "tlbuzzoff") {
      buzzOff();
    }
  });
  // matiin buzzer: kalau masih ada HP nyambung, tanya dulu, lalu semua HP ditendang
  // (balikin false kalau host batal)
  let kickId = "";
  function buzzOff(why) {
    if (!buzzOn) return true;
    const n = Object.keys(owner).filter(online).length;
    if (n && !confirm(`${why ? why + "\n\n" : ""}Masih ada ${n} HP yang nyambung ke room.\nMau putus semua HP yang nyambung?\n\nSemua HP otomatis keluar & dapet tulisan "Kamu diputus host".`)) return false;
    buzzOn = false;
    store.set("yep-buzz-on", false);
    kickId = Math.random().toString(36).slice(2, 10);
    // semua nama dilepas dari HP-nya, nggak perlu ✕ satu-satu
    owner = {};
    reqs = [];
    saveOwn();
    pub();
    clearPend();
    drawBuzz();
    return true;
  }
  setInterval(() => buzzOn && drawBuzz(), 15000);
  setInterval(() => buzzOn && pub(), 10000); // kirim ulang status berkala, jaga-jaga ada HP yang kelewatan

  // ---------- kunci game ----------
  // web-nya di-share ke grup, jadi game dikunci biar nggak dicoba-coba; cuma host (Kevin) yang tau password.
  // Yang disimpen cuma sidik jari (SHA-256) password-nya, bukan password aslinya.
  const sha = async (t) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const applyLock = () => {
    const tl = $("#tl");
    tl.classList.toggle("locked", !open);
    $("#tllock").hidden = open;
    // isi kotaknya nggak bisa diklik / di-tab selama dikunci
    [...tl.children].forEach((c) => c.id !== "tllock" && (c.inert = !open));
  };
  const pw = $("#tlpw");
  const closePw = () => (pw.close ? pw.close() : pw.removeAttribute("open"));
  $("#tlunlock").addEventListener("click", () => {
    $("#tlpwi").value = "";
    $("#tlpwerr").hidden = true;
    pw.showModal ? pw.showModal() : pw.setAttribute("open", "");
    setTimeout(() => $("#tlpwi").focus(), 50);
  });
  $("#tlpwx").addEventListener("click", closePw);
  pw.addEventListener("click", (e) => e.target === pw && closePw());
  $("#tlpwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = false;
    try {
      ok = (await sha($("#tlpwi").value.trim())) === LOCK_H;
    } catch (err) {}
    if (!ok) {
      $("#tlpwerr").hidden = false;
      const f = $("#tlpwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#tlpwi").select();
    }
    open = true;
    store.set("yep-tl-open", LOCK_H); // browser ini (laptop host) inget, nggak perlu masukin lagi
    closePw();
    applyLock();
    drawBuzz();
    if (buzzOn) connect();
  });
  $("#tlrelock").addEventListener("click", () => {
    if (!buzzOff("Game mau dikunci.")) return;
    // lagu tebakan berhentiin & musik latar balik lagi (skor & lagu ke berapa tetep disimpen;
    // pas dibuka lagi, tekan putar buat ngulang lagu yang tadi)
    stopAns();
    stopPlayer();
    heardCur = -1;
    M()?.tebakEnd();
    render();
    open = false;
    store.set("yep-tl-open", "");
    applyLock();
    drawBuzz();
  });

  applyLock();
  drawBuzz();
  render();
  if (buzzOn && open) connect(); // dikunci = buzzer juga nggak nyala
})();
