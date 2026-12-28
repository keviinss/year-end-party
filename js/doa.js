// Doa 2027: tiap orang scan QR, nulis doa / harapan buat dirinya di 2027 dari HP (doa.html), cuma 1x.
// Di monitor masuk jadi kartu tersegel TANPA nama (urutannya diacak), baru kebuka bareng-bareng
// pas 1 Jan 2027 00.00 WIB, atau lebih cepet kalau Kevin buka pakai password.
// Disimpan di laptop monitor (localStorage), jadi aman walau halamannya di-refresh.
// Yang dicatat cuma SIAPA yang udah kirim (buat daftar nama) & doa-doanya, tapi nggak dicatat doa yang mana punya siapa.
// Isi doa dikunci (dienkripsi) di HP sebelum lewat server publik; cuma monitor ini yang bisa buka.
(() => {
  const Y = window.YEP;
  if (!Y || !document.getElementById("doa")) return;
  const { $, esc, store, face, NCOL } = Y;
  const PEOPLE = Y.PEOPLE.slice(),
    idx = (n) => PEOPLE.indexOf(n),
    NY = Y.NY,
    MAX = 300,
    KEY = "yep-doa",
    OK = "yep-doa-open",
    LOCK_H = "c985e2968a82a2c1244e8cda68c15c1f2c5e39afd6aaa860eeaac7553b70938e";
  const rnd = (n) => Math.floor(Math.random() * n);
  const blank = () => ({ list: [], who: [] });
  // dibaca ulang tiap mau diubah (kalau web kebuka di 2 tab, nggak saling nimpa)
  const read = () => {
    const s = store.get(KEY, null);
    return s && Array.isArray(s.list) && Array.isArray(s.who) ? s : blank();
  };
  let st = read();
  const save = () => store.set(KEY, st);
  const fp = (id) => {
    let h = 0x811c9dc5;
    for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(36);
  };
  const sha = async (t) =>
    [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const isOpen = () => Date.now() >= NY || store.get(OK, "") === LOCK_H;

  // ---------- kunci enkripsi monitor (ECDH P-256, disimpan di laptop ini) ----------
  let priv = null,
    pubJwk = null;
  const keyReady = (async () => {
    if (!window.crypto?.subtle) return;
    const E = { name: "ECDH", namedCurve: "P-256" };
    const k = store.get("yep-doa-key", null);
    if (k && k.priv && k.pub) {
      try {
        priv = await crypto.subtle.importKey("jwk", k.priv, E, false, ["deriveKey"]);
        pubJwk = k.pub;
        return;
      } catch (e) {}
    }
    const kp = await crypto.subtle.generateKey(E, true, ["deriveKey"]);
    const pj = await crypto.subtle.exportKey("jwk", kp.publicKey),
      sj = await crypto.subtle.exportKey("jwk", kp.privateKey);
    pubJwk = { kty: pj.kty, crv: pj.crv, x: pj.x, y: pj.y };
    store.set("yep-doa-key", { priv: sj, pub: pubJwk });
    priv = kp.privateKey;
  })();
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const decrypt = async (m) => {
    await keyReady;
    const epk = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: m.epk.x, y: m.epk.y }, { name: "ECDH", namedCurve: "P-256" }, false, []);
    const aes = await crypto.subtle.deriveKey({ name: "ECDH", public: epk }, priv, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(m.iv) }, aes, b64d(m.ct));
    return new TextDecoder().decode(pt);
  };

  // ---------- tampilan ----------
  const av = (n) => `<span class="av col-${idx(n) % NCOL}">${face(idx(n))}</span>`;
  let shown = isOpen(),
    fresh = false; // barusan ada doa masuk: semua kartu dikocok & animasi bareng
  // tiap doa dapet "kotak" acak di grid (d.s), jadi kartu yang baru masuk nggak selalu nongol di kiri
  const slots = () => Math.max(PEOPLE.length, st.list.length);
  const freeSlot = () => {
    const used = new Set(st.list.map((d) => d.s)),
      n = Math.max(PEOPLE.length, st.list.length + 1),
      free = [];
    for (let i = 0; i < n; i++) if (!used.has(i)) free.push(i);
    return free[rnd(free.length)];
  };
  // tiap ada doa baru, SEMUA kartu dikocok ulang posisinya. Jadi pas nama X dapet ✓, nggak ketahuan
  // kartu yang mana yang baru (kalau cuma 1 kartu yang nongol, orang bisa nyocokin sama namanya)
  const shuffle = () => {
    const a = Array.from({ length: slots() }, (_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    st.list.forEach((d, i) => (d.s = a[i]));
  };
  // data lama / dobel: kasih kotak yang masih kosong
  const fix = () => {
    const seen = new Set();
    let ch = false;
    st.list.forEach((d) => {
      if (!Number.isInteger(d.s) || d.s < 0 || seen.has(d.s)) {
        d.s = undefined;
        ch = true;
      } else seen.add(d.s);
    });
    st.list.forEach((d) => {
      if (d.s === undefined) d.s = freeSlot();
    });
    if (ch) save();
  };
  // shown = yang lagi ditampilin (kebuka / belum). Pas waktunya kebuka, shown baru jadi true lewat reveal()
  // (biar animasinya kelihatan); anim = lagi animasi ngocok & buka, kartunya jangan digambar ulang
  let anim = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const card = (d, i, open) => `<div class="doa-card${open ? " open" : ""}${fresh ? " new" : ""}" style="--i:${i}" data-k="${esc(d.k)}">
          <div class="doa-in">
            <div class="doa-face doa-front"><span class="doa-seal" aria-hidden="true">💌</span><b>Tersegel</b><small>🔒 Kebuka 1 Jan 2027<br />jam 00.00</small></div>
            <div class="doa-face doa-back"><span class="doa-q" aria-hidden="true">“</span><p>${shown ? esc(d.t) : ""}</p></div>
          </div>
        </div>`;
  const drawCards = () => {
    fix();
    const box = $("#doacards");
    if (shown) {
      // kebuka: kotak kosong nggak perlu, kartunya rapat dari kiri
      box.innerHTML = [...st.list]
        .sort((a, b) => a.s - b.s)
        .map((d, i) => card(d, i, !anim))
        .join("");
    } else {
      const at = {};
      st.list.forEach((d) => (at[d.s] = d));
      box.innerHTML = Array.from({ length: slots() }, (_, i) =>
        at[i] ? card(at[i], i, false) : `<div class="doa-card ghost"><span>⏳</span><small>Nunggu doa…</small></div>`,
      ).join("");
    }
    fresh = false;
  };
  const render = () => {
    const n = st.who.length;
    $("#doacount").innerHTML = `<b>${n}</b>/${PEOPLE.length} udah kirim${n === PEOPLE.length ? " 🎉" : ""}`;
    $("#doawho").innerHTML = PEOPLE.map(
      (p) => `<span class="doa-who${st.who.includes(p) ? " in" : ""}">${av(p)}<span>${esc(p)}</span>${st.who.includes(p) ? "<i>✓</i>" : ""}</span>`,
    ).join("");
    $("#doaopen").hidden = shown;
    $("#doaclose").hidden = !shown || Date.now() >= NY;
    $("#doa").classList.toggle("opened", shown);
    if (anim) return; // kartu & tulisan status lagi dipegang animasi
    drawCards();
    $("#doastat").textContent = shown
      ? Date.now() >= NY
        ? "🎆 Udah 2027! Semua doa kebuka. Aamiin 🤲"
        : "🔓 Dibuka Kevin lebih awal"
      : "🔒 Semua doa tersegel, kebuka otomatis 1 Jan 2027 · 00.00 WIB";
  };
  // kocok: susunan kartu diacak, tiap kartu meluncur dari tempat lamanya ke tempat baru
  const shuffleDom = (box) => {
    const els = [...box.children],
      before = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
    for (let i = els.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [els[i], els[j]] = [els[j], els[i]];
    }
    els.forEach((el) => box.append(el));
    els.forEach((el) => {
      const a = before.get(el),
        b = el.getBoundingClientRect();
      el.style.transition = "none";
      el.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
    });
    void box.offsetWidth;
    els.forEach((el) => {
      el.style.transition = "transform .42s cubic-bezier(.5,0,.25,1)";
      el.style.transform = `rotate(${rnd(9) - 4}deg)`;
    });
  };
  const pop = (el, n, sp) => {
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) Y.burst(r.left + r.width / 2, r.top + r.height / 2, n, sp);
  };
  // kebuka: kartu kosong ilang, kartu doa dikocok di depan semua orang, lalu dibuka satu-satu dari kiri
  const reveal = async () => {
    if (anim) return;
    if (!unlocked) unlock(); // jam 00.00 masih kekunci: dibuka sendiri biar semua bisa lihat
    st = read();
    shown = true;
    anim = true;
    render();
    drawCards();
    const box = $("#doacards"),
      stat = $("#doastat"),
      els = () => [...box.children];
    try {
      if (!els().length) return;
      box.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" });
      stat.textContent = "🔀 Doanya dikocok dulu biar adil…";
      await sleep(900);
      if (!calm() && els().length > 1) {
        for (let r = 0; r < 7 && shown; r++) {
          shuffleDom(box);
          await sleep(480);
        }
        els().forEach((el) => {
          el.style.transition = "transform .3s ease";
          el.style.transform = "";
        });
        await sleep(500);
      }
      // urutan hasil kocokan disimpan (refresh tetap sama urutannya)
      const order = els().map((el) => el.dataset.k);
      st = read();
      st.list.forEach((d) => {
        const i = order.indexOf(d.k);
        d.s = i < 0 ? order.length + rnd(100) : i;
      });
      st.list.sort((a, b) => a.s - b.s).forEach((d, i) => (d.s = i));
      save();
      const list = els(),
        gap = calm() ? 250 : list.length > 8 ? 1100 : 1400;
      for (let i = 0; i < list.length && shown; i++) {
        stat.textContent = `🔓 Buka doa ${i + 1} dari ${list.length}…`;
        list[i].classList.add("open");
        list[i].scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
        setTimeout(() => pop(list[i], 18, 70), 450);
        await sleep(gap);
      }
    } finally {
      anim = false;
      render();
      if (shown) pop($("#doacards"), 60, 180);
    }
  };
  // jam 00.00: tunggu layar hitung mundur / mode TV ditutup dulu, biar animasinya kelihatan
  const overlayUp = () => !!document.querySelector(".ovl:not([hidden])");
  setInterval(() => {
    const o = isOpen();
    if (o && !shown && !anim && !overlayUp() && !document.hidden) reveal();
    else if (!o && shown && !anim) {
      shown = false;
      render();
    }
  }, 1000);
  addEventListener("storage", (e) => {
    if (e.key === KEY || e.key === OK) {
      st = read();
      render();
    }
  });

  // ---------- kunci bagian doa (sama kayak game: password host, diinget di laptop ini) ----------
  const UNLOCK_K = "yep-doa-unlock";
  let unlocked = store.get(UNLOCK_K, "") === LOCK_H;
  const applyLock = () => {
    const box = $("#doap");
    box.classList.toggle("locked", !unlocked);
    $("#doalock").hidden = unlocked;
    [...box.children].forEach((c) => c.id !== "doalock" && (c.inert = !unlocked));
  };
  const unlock = () => {
    unlocked = true;
    store.set(UNLOCK_K, LOCK_H);
    applyLock();
  };

  // ---------- room HP (MQTT, sama kayak game) ----------
  const BROKERS = [
      { url: "wss://broker.emqx.io:8084/mqtt" },
      { url: "wss://broker.hivemq.com:8884/mqtt" },
      { url: "wss://public.cloud.shiftr.io", username: "public", password: "public" },
    ],
    LIBS = ["https://unpkg.com/mqtt@5.18.0/dist/mqtt.min.js", "https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"];
  let room = store.get("yep-doa-room", null);
  const newRoom = () => {
    room = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[rnd(32)]).join("");
    store.set("yep-doa-room", room);
  };
  if (!room) newRoom();
  const TP = (k) => `yep-doa/${room}/${k}`;
  const link = () => new URL("doa.html?r=" + room, location.href).href;
  let mqs = [],
    on = store.get("yep-doa-on", false),
    pubT = 0;
  const load = (src) =>
    new Promise((ok, no) => {
      const sc = document.createElement("script");
      sc.src = src;
      sc.onload = ok;
      sc.onerror = no;
      document.head.append(sc);
    });
  // isi "state" (retained di server): tetap ada walau laptop mati, jadi HP tetap bisa nulis & ngunci doanya.
  // live = room dibuka host. Monitor online / nggak dikabarin terpisah lewat topik "mon".
  const stateBody = (live) =>
    JSON.stringify({
      live: live && !!pubJwk,
      people: PEOPLE,
      who: st.who,
      // tanda terima: sidik jari (token HP + isi doa), bukan nama. Ikut isi doa biar pas ganti doa,
      // HP tau doa yang BARU udah nyampe
      acks: st.list.map((d) => fp(d.k + "|" + d.t)),
      key: pubJwk,
      open: isOpen(),
      max: MAX,
      at: Date.now(),
    });
  const pub = () => {
    if (!mqs.some((c) => c.connected) || pubT) return;
    pubT = setTimeout(() => {
      pubT = 0;
      const body = stateBody(on);
      mqs.forEach((c) => c.connected && c.publish(TP("state"), body, { retain: true, qos: 1 }));
    }, 250);
  };
  const drawRoom = () => {
    const box = $("#doaroom");
    if (!on) {
      box.innerHTML = `<button type="button" class="btn" id="doaon">📱 Buka room HP</button><small>Muncul QR, semua scan &amp; nulis doanya dari HP masing-masing.</small>`;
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
    box.innerHTML = `<div class="tl-qr">${qr || "⏳"}</div>
      <div class="tl-bi">
        <b>📱 Scan buat nulis doa</b>
        <span>Kode room: <code>${room}</code> · <span class="tl-conn${nOn ? " ok" : ""}">${nOn ? `online · ${nOn}/${mqs.length} server` : "nyambung…"}</span></span>
        <a href="${esc(link())}" target="_blank" rel="noopener">${esc(link())}</a>
        <button type="button" class="btn ghost" id="doaoff">Matikan room</button>
      </div>`;
  };
  const connect = async () => {
    try {
      if (!window.mqtt || !window.qrcode) await Promise.all(LIBS.map(load));
      await keyReady;
    } catch (e) {
      $("#doaroom").innerHTML = `<span class="tl-err">Gagal muat, cek internetnya ya.</span> <button type="button" class="btn ghost" id="doaon">Coba lagi</button>`;
      return;
    }
    if (mqs.length) return drawRoom();
    const cid = "yepdoa_" + Math.random().toString(16).slice(2, 10);
    mqs = BROKERS.map((b) => {
      const c = window.mqtt.connect(b.url, {
        clientId: cid,
        username: b.username,
        password: b.password,
        reconnectPeriod: 3000,
        connectTimeout: 20000,
        // laptop mati / tab ketutup: cuma kabar "monitor offline", state (kunci, daftar nama) tetap di server
        will: { topic: TP("mon"), payload: "0", retain: true, qos: 1 },
      });
      c.on("connect", () => {
        // box/+ = kotak surat: doa yang dititipin HP pas laptop lagi mati, diambil di sini
        c.subscribe([TP("send"), TP("hello"), TP("box/+")], { qos: 1 });
        c.publish(TP("mon"), "1", { retain: true, qos: 1 });
        pub();
        drawRoom();
      });
      c.on("offline", drawRoom);
      c.on("error", () => {});
      c.on("message", (topic, buf) => onMsg(topic, buf));
      return c;
    });
    drawRoom();
  };
  // gone = room ini di-reset (diganti room baru): HP yang masih di room lama dikasih tau buat scan QR baru
  const goneBody = () => JSON.stringify({ live: false, gone: true, people: PEOPLE, who: [], acks: [], at: Date.now() });
  // reset pas room lagi dimatiin (nggak nyambung): nyambung sebentar ke room lama cuma buat ngabarin "udah diganti"
  const announceGone = async (old) => {
    try {
      if (!window.mqtt) await load(LIBS[0]);
    } catch (e) {
      return;
    }
    const T = (k) => `yep-doa/${old}/${k}`;
    BROKERS.forEach((b) => {
      const c = window.mqtt.connect(b.url, { username: b.username, password: b.password, reconnectPeriod: 0, connectTimeout: 15000 });
      c.on("connect", () => {
        c.publish(T("state"), goneBody(), { retain: true, qos: 1 });
        c.publish(T("mon"), "0", { retain: true, qos: 1 }, () => c.end());
      });
      c.on("error", () => c.end());
      setTimeout(() => c.end(true), 20000);
    });
  };
  const disconnect = (gone) => {
    const body = gone ? goneBody() : stateBody(false);
    mqs.forEach((c) => {
      if (c.connected) {
        c.publish(TP("state"), body, { retain: true, qos: 1 });
        c.publish(TP("mon"), "0", { retain: true, qos: 1 });
      }
      setTimeout(() => c.end(false), 300);
    });
    mqs = [];
  };
  // kotak surat dikosongin di semua server (doanya udah disimpan di laptop / emang nggak valid)
  const clearBox = (topic) => mqs.forEach((c) => c.connected && c.publish(topic, "", { retain: true, qos: 1 }));
  const onMsg = async (topic, buf) => {
    const box = topic.startsWith(TP("box/"));
    if (box) {
      if (!buf.length) return; // kotak udah kosong
      try {
        await take(topic, buf, true);
      } finally {
        clearBox(topic);
      }
      return;
    }
    return take(topic, buf, false);
  };
  const take = async (topic, buf, box) => {
    let m;
    try {
      m = JSON.parse(buf.toString());
    } catch (e) {
      return;
    }
    if (!m || typeof m !== "object") return;
    if (topic === TP("hello")) return pub();
    if (topic !== TP("send") && !box) return;
    if (!PEOPLE.includes(m.who) || typeof m.tok !== "string" || m.tok.length < 8 || m.tok.length > 64) return;
    if (box && topic !== TP("box/" + fp(m.tok))) return; // kotak cuma boleh diisi HP pemiliknya
    if (!m.epk || typeof m.iv !== "string" || typeof m.ct !== "string" || m.ct.length > 4000) return;
    let text;
    try {
      text = (await decrypt(m)).trim().slice(0, MAX);
    } catch (e) {
      return;
    }
    if (!text) return;
    st = read();
    // n = penanda nama (hash), cuma dipakai buat nimpa doa lama kalau orangnya ganti doa dari HP lain.
    // Nggak pernah ditampilin / ikut backup.
    const k = fp(m.tok),
      nk = fp("n|" + m.who);
    let had = st.list.findIndex((d) => d.k === k);
    if (had < 0 && m.re) had = st.list.findIndex((d) => d.n === nk);
    if (had >= 0) {
      // kirim ulang: cuma boleh kalau udah dibukain Kevin (password di HP-nya). Kartunya tetap di tempat.
      const d = st.list[had];
      // versi lama yang telat nyampe (misal dari server yang sempat mati) nggak boleh nimpa doa yang lebih baru
      const ts = Number.isFinite(m.ts) ? m.ts : 0;
      if (m.re && (d.t !== text || d.k !== k) && !(d.ts && ts < d.ts)) {
        Object.assign(d, { k, t: text, n: nk, ts });
        if (!st.who.includes(m.who)) st.who.push(m.who);
        save();
        render();
      }
      return pub();
    }
    if (st.who.includes(m.who) && !m.re) return pub(); // udah pernah kirim
    fix();
    st.list.push({ k, t: text, n: nk, ts: Number.isFinite(m.ts) ? m.ts : 0 });
    shuffle();
    if (!st.who.includes(m.who)) st.who.push(m.who);
    save();
    fresh = true;
    render();
    pub();
  };
  $("#doaroom").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "doaon") {
      on = true;
      store.set("yep-doa-on", true);
      drawRoom();
      connect();
    } else if (b.id === "doaoff") {
      if (!confirm("Matikan room doa? HP nggak bisa kirim doa lagi sampai room dibuka lagi.\n(Doa yang udah masuk tetap aman.)")) return;
      on = false;
      store.set("yep-doa-on", false);
      disconnect();
      drawRoom();
    }
  });
  setInterval(() => on && drawRoom(), 15000);
  setInterval(() => on && pub(), 10000);

  // ---------- password (buka lebih awal / reset) ----------
  const pw = $("#doapw");
  let pwDo = null;
  const closePw = () => (pw.close ? pw.close() : pw.removeAttribute("open"));
  const askPw = (title, note, go) => {
    pwDo = go;
    $("#doapwt").textContent = title;
    $("#doapwnote").innerHTML = note;
    $("#doapwi").value = "";
    $("#doapwerr").hidden = true;
    pw.showModal ? pw.showModal() : pw.setAttribute("open", "");
    setTimeout(() => $("#doapwi").focus(), 50);
  };
  $("#doapwx").addEventListener("click", closePw);
  pw.addEventListener("click", (e) => e.target === pw && closePw());
  $("#doapwf").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ((await sha($("#doapwi").value.trim())) !== LOCK_H) {
      $("#doapwerr").hidden = false;
      const f = $("#doapwf");
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      return $("#doapwi").select();
    }
    closePw();
    pwDo && pwDo();
  });
  $("#doaopen").addEventListener("click", () =>
    askPw("🔓 Buka semua doa sekarang?", "Kalau nggak, doanya kebuka sendiri pas <b>1 Jan 2027 · 00.00</b>.<br />Cuma Kevin yang tau passwordnya 😉", () => {
      store.set(OK, LOCK_H);
      reveal();
      pub();
    }),
  );
  $("#doaclose").addEventListener("click", () => {
    if (anim) return;
    store.set(OK, "");
    shown = false;
    render();
    pub();
  });
  $("#doareset").addEventListener("click", () =>
    askPw("↺ Hapus semua doa?", "Semua doa yang udah masuk <b>kehapus permanen</b> &amp; semua orang bisa kirim lagi.<br />Mending download backup dulu.", () => {
      if (!confirm(`Yakin hapus ${st.list.length} doa? Nggak bisa dibalikin.`)) return;
      st = blank();
      save();
      store.set(OK, "");
      shown = isOpen();
      render();
      // kode room diganti: HP yang dulu udah kirim (catatannya nyimpen di HP) mulai dari awal lagi pas scan QR baru
      const was = mqs.length > 0;
      if (was) disconnect(true);
      else announceGone(room);
      newRoom();
      drawRoom();
      if (on) connect();
    }),
  );
  // backup: file .json berisi doa-doanya (tanpa nama), buat jaga-jaga laptopnya bermasalah
  // (isinya kebaca, jadi pakai password juga)
  $("#doabak").addEventListener("click", () =>
    askPw("⬇️ Download backup doa", "File backup berisi semua doa (tanpa nama).<br />Cuma Kevin yang tau passwordnya 😉", () => {
    const urut = [...st.list].sort((a, b) => a.s - b.s);
    // "kunci" = sidik jari token HP (bukan nama), biar habis dipulihkan HP yang sama masih bisa ganti doanya
    // room & kunci_room ikut, biar kalau dipulihin di laptop lain, QR yang udah dibagi tetap nyambung ke laptop itu
    const blob = new Blob([JSON.stringify({ doa: urut.map((d) => d.t), sudah_kirim: st.who, kunci: urut.map((d) => d.k), room, kunci_room: store.get("yep-doa-key", null), dibuat: new Date().toISOString() }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "doa-2027-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }),
  );

  // pulihkan: pilih file backup dulu (harus langsung dari klik), dicek isinya, baru minta password
  const file = $("#doafile");
  $("#doarest").addEventListener("click", () => {
    file.value = "";
    file.click();
  });
  file.addEventListener("change", async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    let b;
    try {
      if (f.size > 500000) throw 0;
      b = JSON.parse(await f.text());
    } catch (e) {
      return alert("File-nya bukan backup doa 🙅\nPilih file doa-2027-backup.json ya.");
    }
    if (!b || !Array.isArray(b.doa)) return alert("File-nya bukan backup doa 🙅\nPilih file doa-2027-backup.json ya.");
    const keys = Array.isArray(b.kunci) ? b.kunci : [];
    const list = [];
    b.doa.forEach((t, i) => {
      t = typeof t === "string" ? t.trim().slice(0, MAX).trim() : "";
      if (!t || list.length >= 60) return;
      const k = typeof keys[i] === "string" && keys[i] && !list.some((d) => d.k === keys[i]) ? keys[i] : "pulih_" + i + "_" + rnd(1e9).toString(36);
      list.push({ k, t, s: list.length });
    });
    const who = [...new Set((Array.isArray(b.sudah_kirim) ? b.sudah_kirim : []).filter((n) => PEOPLE.includes(n)))];
    // room + kunci dari backup (pindah laptop): dicek dulu kuncinya beneran bisa dipakai
    let mv = null;
    const kr = b.kunci_room;
    if (typeof b.room === "string" && /^[A-Z0-9]{5}$/.test(b.room) && kr && kr.priv && kr.pub && (b.room !== room || JSON.stringify(kr) !== JSON.stringify(store.get("yep-doa-key", null)))) {
      try {
        await crypto.subtle.importKey("jwk", kr.priv, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
        mv = { room: b.room, key: { priv: kr.priv, pub: { kty: kr.pub.kty, crv: kr.pub.crv, x: kr.pub.x, y: kr.pub.y } } };
      } catch (e) {}
    }
    if (!list.length && !mv) return alert("Backup-nya kosong, nggak ada doa yang bisa dipulihin.");
    const tgl = b.dibuat && !isNaN(new Date(b.dibuat)) ? ` (dibuat ${new Date(b.dibuat).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })})` : "";
    askPw("⬆️ Pulihkan dari backup", `Ketemu <b>${list.length} doa</b> &amp; <b>${who.length} nama</b>${esc(tgl)}.<br />Doa yang sekarang ada di layar <b>diganti</b> sama isi backup ini.${mv ? "<br />📱 QR / room dari backup juga dipakai di laptop ini." : ""}`, () => {
      st = read();
      if (st.list.length && !confirm(`Sekarang ada ${st.list.length} doa di layar, bakal diganti sama ${list.length} doa dari backup. Lanjut?`)) return;
      st = { list, who };
      save();
      if (mv) {
        // pindah laptop: pakai room & kunci dari backup, room langsung dibuka. HP yang scan QR lama nyambung ke sini
        if (mqs.length) disconnect();
        store.set("yep-doa-key", mv.key);
        store.set("yep-doa-room", mv.room);
        store.set("yep-doa-on", true);
        alert(`Udah dipulihin ✅\nRoom ${mv.room} (QR yang udah dibagi) sekarang nyambung ke laptop ini.\nJangan buka web doa di laptop lama lagi ya, biar doanya nggak kebagi ke 2 laptop.`);
        return setTimeout(() => location.reload(), 400);
      }
      fresh = true;
      render();
      pub();
    });
  });

  $("#doaunlock").addEventListener("click", () =>
    askPw("🔓 Buka bagian doa", "Masukin password buat buka bagian doa.<br />Nggak tau passwordnya? <b>Tanya Kevin</b> 😉", unlock),
  );
  $("#doarelock").addEventListener("click", () => {
    if (anim) return;
    unlocked = false;
    store.set(UNLOCK_K, "");
    applyLock();
  });

  applyLock();
  render();
  drawRoom();
  if (on) connect();
})();
