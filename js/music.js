// Musik latar: "We Like To Party" (Keebo) dari YouTube, diputar lewat player tersembunyi.
// Autoplay pas web dibuka. Kalau browser nolak autoplay bersuara, lagu tetap jalan
// tanpa suara dan langsung bunyi di sentuhan/klik/tombol pertama.
// Bisa dijeda lewat tombol; pilihan "mati" diingat. Status musik dikirim lewat
// event "yep-music" biar kembang api header & mode tahun baru ikut nyesuaiin.
(() => {
  const VID = "S_jo3E0D_Kg",
    NY_VID = "HRK_-LNDpcQ", // Coldplay - A Sky Full of Stars, buat 10 detik terakhir
    NY_AT = 67, // menit 1.07 pas angka 10 muncul -> menit 1.17 pas 00.00
    JOGET_VID = "1opp3AiTGdU", // Cita Citata - Goyang Dumang (video resmi Sani Music, ada vokalnya), buat hukuman joget estafet
    JOGET_SEC = 95, // diputar 0.00 - 1.35
    JOGET = { id: JOGET_VID, at: 0, end: JOGET_SEC, t: "Goyang Dumang", a: "Cita Citata" },
    KEY = "yep-music",
    VOL = 70;
  const btn = document.getElementById("music");
  if (!btn) return;
  const label = btn.querySelector(".mu-st"),
    title = btn.querySelector(".mu-t"),
    artist = btn.querySelector(".mu-a");
  let player = null,
    ready = false,
    playing = false, // video lagi jalan
    muted = false, // jalan tapi tanpa suara (autoplay diblok browser)
    wantPlay = localStorage.getItem(KEY) !== "off",
    failed = false,
    target = VOL,
    fadeT = 0,
    fadeUntil = 0, // kapan fade terakhir selesai (buat penjaga volume di bawah)
    mode = "main", // "main" = We Like To Party, "ny" = lagu hitung mundur tahun baru, "joget" = hukuman estafet
    jogetCb = null, // dipanggil sekali pas lagu joget beneran mulai bunyi
    jog = JOGET, // lagu hukuman yang lagi diputar (joget estafet / lagu romantis spelling kata)
    tebakCb = null, // game tebak lagu: dikabarin "play" / "pause" / "end" / "error"
    // YouTube macet (buffering terus) kalau dijeda pas lagi loading / habis loncat.
    // Jadi kalau minta jeda pas loading: dibisuin dulu, tunggu sampai muter, baru dijeda
    wantPause = false,
    tvHold = false, // lagi di mode TV: musik latar dijeda
    nyT0 = 0,
    nyPos = 0,
    nyLoop = 0,
    syncMute = false, // dibisuin sebentar selama posisi lagu belum pas sama hitungan
    pre = false, // lagu tahun baru lagi di-preload diam-diam (mode TV)
    // coffee break game (Siapa Pintar / Tebak lagu): musik latar nyala sendiri walau tadinya dimatiin.
    // 0 = nggak lagi break, 1 = break & musik dinyalain, 2 = break tapi host matiin musiknya
    brk = 0,
    brkBy = "", // game yang lagi coffee break ("kuis" / "tebak")
    brkWas = true; // musik nyala nggak sebelum break (buat dibalikin pas break selesai)
  const vidNow = () => (player.getVideoData ? player.getVideoData().video_id : "");
  const nyExp = () => nyPos + (performance.now() - nyT0) / 1000;
  const preload = () => {
    if (failed) return;
    const was = playing && !muted;
    pre = true;
    playing = false;
    player.mute();
    player.loadVideoById({ videoId: NY_VID, startSeconds: NY_AT });
    if (was) emit();
  };

  const audible = () => playing && !muted;
  const emit = () => dispatchEvent(new CustomEvent("yep-music", { detail: { playing: audible() } }));
  const render = () => {
    // mode tebak: judulnya dirahasiain, kan lagi ditebak
    title.textContent =
      mode === "ny" ? "A Sky Full of Stars" : mode === "joget" ? jog.t : mode === "tebak" ? "🎵 Tebak lagu" : "We Like To Party";
    artist.textContent = mode === "ny" ? "Coldplay" : mode === "joget" ? jog.a : mode === "tebak" ? "???" : "Keebo";
    btn.classList.toggle("on", audible());
    btn.classList.toggle("mut", playing && muted);
    btn.classList.toggle("wait", wantPlay && !playing && !failed);
    btn.setAttribute("aria-pressed", audible());
    btn.setAttribute("aria-label", audible() ? "Jeda musik" : "Putar musik");
    label.textContent = failed
      ? "Buka di YouTube"
      : audible()
        ? "Lagi diputar"
        : playing
          ? "Tap buat suara 🔊"
          : mode === "tebak"
            ? "Dijeda"
            : wantPlay && !tvHold
              ? "Memuat…"
            : "Dijeda";
  };

  // volume pelan-pelan (dipakai pas mulai, dan pas hitung mundur tahun baru)
  const fadeTo = (v, ms = 1200) => {
    target = v;
    if (!ready || muted) return;
    clearInterval(fadeT);
    fadeUntil = performance.now() + ms;
    const from = player.getVolume(),
      t0 = performance.now();
    fadeT = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      player.setVolume(Math.round(from + (v - from) * k));
      if (k >= 1) clearInterval(fadeT);
    }, 50);
  };

  const unmute = () => {
    if (!ready || !muted) return;
    muted = false;
    player.setVolume(0);
    player.unMute();
    if (!playing) player.playVideo();
    fadeTo(target, 1500);
    emit();
    render();
  };
  const play = () => {
    if (brk) brkWas = true; // host nyalain sendiri: habis break tetap nyala
    wantPlay = true;
    localStorage.setItem(KEY, "on");
    if (failed) return window.open("https://www.youtube.com/watch?v=" + VID, "_blank", "noopener");
    if (ready) {
      if (muted) return unmute();
      if (mode === "main") player.setVolume(0);
      player.playVideo();
    }
    render();
  };
  const pause = () => {
    if (brk) brk = 2; // host matiin pas break: jangan dinyalain lagi sampai break selesai
    brkWas = false;
    wantPlay = false;
    localStorage.setItem(KEY, "off");
    if (ready) player.pauseVideo();
    render();
  };

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (playing && muted) unmute();
    else if (playing || (wantPlay && !tvHold)) pause();
    else play();
  });

  // sentuhan/klik/tombol pertama di mana aja = suaranya nyala
  const wake = (e) => {
    if (btn.contains(e.target)) return;
    if (!wantPlay || tvHold) return;
    if (playing && muted) unmute();
    else if (ready && !playing && mode === "main") play(); // lagu joget / tebak yang lagi dijeda jangan ikut nyala
  };
  ["pointerdown", "keydown", "touchend"].forEach((t) => addEventListener(t, wake, true));

  // tab disembunyiin = musik jeda, balik lagi = lanjut
  let hiddenPaused = false;
  document.addEventListener("visibilitychange", () => {
    if (!ready) return;
    if (document.hidden && playing) {
      hiddenPaused = true;
      player.pauseVideo();
    } else if (!document.hidden && hiddenPaused) {
      hiddenPaused = false;
      if (wantPlay && !(tvHold && mode === "main")) player.playVideo();
    }
  });

  // dipanggil dari live.js
  window.YEPMusic = {
    get playing() {
      return audible();
    },
    duck: (v, ms) => fadeTo(v, ms),
    restore: (ms) => fadeTo(VOL, ms),
    // masuk mode TV: musik latar berhenti; keluar: lanjut lagi (kalau memang lagi nyala)
    // + lagu tahun baru di-preload diam-diam di menit 1.07, biar pas hitung mundur langsung bunyi
    tvEnter() {
      tvHold = true;
      if (ready && mode === "main") {
        player.pauseVideo();
        preload();
      }
      render();
    },
    tvExit() {
      tvHold = false;
      if (ready && mode === "main") {
        if (pre || vidNow() !== VID) {
          pre = false;
          if (!muted) player.unMute();
          if (wantPlay) {
            player.setVolume(0);
            player.loadVideoById({ videoId: VID });
          } else player.cueVideoById({ videoId: VID });
        } else if (wantPlay) player.playVideo();
      }
      render();
    },
    // coffee break mulai: We Like To Party diputar (walau tadinya dimatiin / lagi mode TV)
    breakStart(by) {
      if (brk || !ready || failed || mode !== "main") return;
      brk = 1;
      brkBy = by;
      brkWas = wantPlay && !tvHold;
      wantPlay = true; // nggak disimpan: pilihan "mati" host tetap diinget
      clearInterval(fadeT);
      target = VOL;
      if (muted) return unmute();
      if (pre || vidNow() !== VID) {
        pre = false;
        player.unMute();
        player.setVolume(0);
        player.loadVideoById({ videoId: VID });
      } else if (player.getPlayerState() !== YT.PlayerState.PLAYING) {
        // dicek ke pemutarnya langsung: status "lagi main" di sini bisa ketinggalan dari lagu tebakan
        player.setVolume(0);
        player.playVideo();
      }
      render();
    },
    // coffee break selesai: musik balik kayak sebelum break (kalau tadinya mati: dipelanin lalu dijeda)
    breakEnd(by) {
      if (!brk || by !== brkBy) return;
      brk = 0;
      brkBy = "";
      wantPlay = localStorage.getItem(KEY) !== "off";
      if (!ready || mode !== "main" || brkWas) return render();
      fadeTo(0, 900);
      setTimeout(() => {
        if (brk || mode !== "main" || brkWas) return;
        if (tvHold) preload();
        else player.pauseVideo();
        render();
      }, 950);
    },
    breakOn(by) {
      return brk !== 0 && brkBy === by;
    },
    // 10 detik terakhir: ganti ke "A Sky Full of Stars", menit 1.07 pas di angka 10
    // (left = sisa milidetik ke 00.00; kalau layar muncul telat dikit, lagunya ikut maju)
    // posisi lagu terus dicocokin sama jam hitung mundur; selama belum pas suaranya dibisuin,
    // jadi "I think I saw you" tetap jatuh di detik yang benar walau loading-nya telat
    nyStart(left = 10000) {
      if (!ready) return;
      nyT0 = performance.now();
      nyPos = NY_AT + Math.max(0, 10 - left / 1000);
      if (mode !== "ny") {
        mode = "ny";
        clearInterval(fadeT);
        muted = false;
        target = 100;
        player.setVolume(100);
        syncMute = true;
        player.mute();
        if (pre && vidNow() === NY_VID) {
          player.seekTo(nyExp(), true);
          player.playVideo();
        } else player.loadVideoById({ videoId: NY_VID, startSeconds: nyExp() });
        pre = false;
      }
      clearInterval(nyLoop);
      nyLoop = setInterval(() => {
        if (mode !== "ny") return clearInterval(nyLoop);
        const exp = nyExp();
        // lewat 00.00 beberapa detik: biarin lagunya jalan bebas
        if (exp > NY_AT + 14) {
          clearInterval(nyLoop);
          if (syncMute) {
            syncMute = false;
            player.unMute();
          }
          return;
        }
        if (!playing) return;
        const d = player.getCurrentTime() - exp;
        if (Math.abs(d) > 0.3) {
          if (!syncMute) {
            syncMute = true;
            player.mute();
          }
          player.seekTo(exp + 0.2, true);
        } else if (syncMute) {
          syncMute = false;
          player.unMute();
          player.setVolume(100);
        }
      }, 250);
      render();
    },
    // layar tahun baru ditutup: balik ke We Like To Party (atau diam kalau lagi mode TV / dimatiin)
    nyEnd() {
      if (!ready || mode !== "ny") return;
      backToMain();
    },
    // hukuman joget: "Goyang Dumang" dari 0.00 sampai 1.30, full volume.
    // onPlay dipanggil begitu lagunya beneran bunyi (biar timer di layar mulai barengan)
    // song (opsional) = { id, at, end?, t, a, loop? }: default Goyang Dumang. loop = habis, balik ke detik `at`
    jogetStart(onPlay, song) {
      if (!ready || failed) return false;
      clearInterval(nyLoop);
      clearInterval(fadeT);
      pre = false;
      syncMute = false;
      mode = "joget";
      jogetCb = onPlay || null;
      jog = song || JOGET;
      muted = false;
      target = 100;
      player.unMute();
      player.setVolume(100);
      player.loadVideoById(jog.end ? { videoId: jog.id, startSeconds: jog.at, endSeconds: jog.end } : { videoId: jog.id, startSeconds: jog.at });
      render();
      return true;
    },
    // timer habis / diulang: lagu joget dipelanin lalu berhenti
    jogetStop() {
      if (!ready || mode !== "joget") return;
      jogetCb = null;
      fadeTo(0, 900);
      setTimeout(() => mode === "joget" && player.pauseVideo(), 950);
    },
    // layar joget ditutup: balik ke We Like To Party
    jogetEnd() {
      if (!ready || mode !== "joget") return;
      jogetCb = null;
      backToMain();
    },
    // game tebak lagu: putar lagu dari awal (atau dari detik `at`), full volume
    tebakPlay(id, cb, at = 0) {
      // cuma butuh pemutarnya siap; "failed" itu cuma buat musik latar (video We Like To Party yang error),
      // jangan sampai bikin game tebak lagu ikut mogok
      if (!ready || !player) return false;
      clearInterval(nyLoop);
      clearInterval(fadeT);
      pre = false;
      syncMute = false;
      jogetCb = null;
      mode = "tebak";
      wantPause = false;
      tebakCb = cb || null;
      muted = false;
      target = 100;
      player.unMute();
      player.setVolume(100);
      player.loadVideoById({ videoId: id, startSeconds: at });
      render();
      return true;
    },
    tebakPause() {
      if (!ready || mode !== "tebak") return;
      const st = player.getPlayerState();
      if (st === YT.PlayerState.PLAYING) player.pauseVideo();
      else if (st !== YT.PlayerState.PAUSED && st !== YT.PlayerState.ENDED) {
        // lagi loading: bisuin, jeda begitu mulai muter
        wantPause = true;
        syncMute = true; // bisu sementara, bukan karena autoplay diblok
        player.mute();
      }
    },
    tebakResume() {
      if (!ready || mode !== "tebak") return;
      if (wantPause) {
        wantPause = false;
        syncMute = false;
        player.unMute();
      }
      player.playVideo();
    },
    tebakSeek(d) {
      if (ready && mode === "tebak") player.seekTo(Math.max(0, player.getCurrentTime() + d), true);
    },
    get tebakOn() {
      return mode === "tebak";
    },
    // status asli pemutar (1 = main, 2 = jeda), buat ngecek sinyal yang telat
    get tebakState() {
      return ready && mode === "tebak" ? player.getPlayerState() : -9;
    },
    // selesai main tebak lagu: balik ke We Like To Party
    tebakEnd() {
      if (!ready || mode !== "tebak") return;
      tebakCb = null;
      backToMain();
    },
  };
  // balik ke musik latar We Like To Party (atau diam kalau lagi mode TV / dimatiin)
  const backToMain = () => {
    mode = "main";
    wantPause = false;
    target = VOL;
    clearInterval(nyLoop);
    clearInterval(fadeT);
    syncMute = false;
    player.unMute();
    if (tvHold) preload(); // masih di mode TV: siap-siap buat tes berikutnya
    else if (wantPlay) {
      player.setVolume(0);
      player.loadVideoById({ videoId: VID });
    } else player.cueVideoById({ videoId: VID });
    render();
  };

  // autoplay: coba bersuara dulu, kalau diblok jalanin tanpa suara
  const autostart = () => {
    if (!wantPlay) return;
    player.setVolume(0);
    player.unMute();
    player.playVideo();
    setTimeout(() => {
      if (playing || !wantPlay) return;
      muted = true;
      player.mute();
      player.playVideo();
      render();
    }, 1200);
  };

  const onStateChange = (e) => {
    // preload lagu tahun baru: begitu udah ke-buffer langsung dijeda, nggak dianggap "main"
    if (pre) {
      if (e.data === YT.PlayerState.PLAYING) player.pauseVideo();
      return;
    }
    const was = audible();
    playing = e.data === YT.PlayerState.PLAYING;
    if (playing && !syncMute) muted = player.isMuted();
    if (audible() && !was) fadeTo(target, 1500);
    if (playing && mode === "joget" && jogetCb) {
      const cb = jogetCb;
      jogetCb = null;
      cb();
    }
    if (mode === "tebak" && wantPause) {
      if (e.data === YT.PlayerState.PLAYING) {
        player.pauseVideo(); // yang tadi minta jeda pas loading
        return;
      }
      if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) {
        wantPause = false;
        syncMute = false;
        player.unMute();
      }
    }
    if (mode === "tebak" && tebakCb) {
      if (e.data === YT.PlayerState.PLAYING) tebakCb("play");
      else if (e.data === YT.PlayerState.PAUSED) tebakCb("pause");
      else if (e.data === YT.PlayerState.ENDED) tebakCb("end");
    }
    if (e.data === YT.PlayerState.ENDED) {
      if (mode === "ny") player.seekTo(NY_AT, true);
      else if (mode === "joget" && jog.loop) {
        player.seekTo(jog.at, true);
        player.playVideo();
      }
      else if (mode === "main") player.playVideo();
    }
    if (audible() !== was) emit();
    render();
  };
  // penjaga: kabar status dari YouTube kadang telat / kelewat (mis. habis ganti video),
  // padahal volume baru dinaikin pas kabar "mulai muter" nyampe -> musik latar muter tapi bisu.
  // Jadi tiap 0.7 detik dicek langsung ke pemutarnya (cuma musik latar, game nggak diganggu)
  let stillSince = 0;
  setInterval(() => {
    if (!ready || pre || failed || mode !== "main" || !player.getPlayerState) return;
    const st = player.getPlayerState(),
      on = st === YT.PlayerState.PLAYING,
      now = performance.now();
    if (on !== playing && st !== YT.PlayerState.BUFFERING) onStateChange({ data: st });
    else if (on && wantPlay && !muted && !syncMute && now > fadeUntil + 1500 && player.getVolume() < target - 1) fadeTo(target, 1500);
    // harusnya muter (mis. coffee break) tapi pemutarnya diam (cuma siap / kejeda) lebih dari 2 detik: puter
    const idle = st === YT.PlayerState.UNSTARTED || st === YT.PlayerState.CUED || st === YT.PlayerState.PAUSED || st === YT.PlayerState.ENDED;
    if (!(idle && wantPlay && !tvHold && !document.hidden)) stillSince = 0;
    else if (!stillSince) stillSince = now;
    else if (now - stillSince > 2000) {
      stillSince = 0;
      player.setVolume(0);
      player.playVideo();
    }
  }, 700);

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player("ytp", {
      width: 200,
      height: 200,
      videoId: VID,
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, loop: 1, playlist: VID, playsinline: 1, rel: 0 },
      events: {
        onReady: () => {
          ready = true;
          autostart();
        },
        onStateChange: (e) => onStateChange(e),
        onError: () => {
          // video tebak lagu nggak bisa diputar di sini: kabarin game-nya, pemutar tetep dipakai
          if (mode === "tebak") {
            playing = false;
            tebakCb?.("error");
            emit();
            render();
            return;
          }
          failed = true;
          playing = false;
          emit();
          render();
        },
      },
    });
  };
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  s.async = true;
  s.onerror = () => {
    failed = true;
    render();
  };
  document.head.append(s);
  render();
})();
