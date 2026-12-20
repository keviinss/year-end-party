{
  const $ = (s) => document.querySelector(s);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem(k)) ?? d;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    },
  };
  const PEOPLE = [
    "Kevin",
    "Rey",
    "Dendi",
    "Nopal",
    "Nazira",
    "Anggi",
    "Aldimas",
    "Andri",
    "Resna",
    "Piyik",
  ];
  const NCOL = 10; // jumlah warna avatar, didefinisikan di css/style.css (.col-0 … .col-9)
  // WIB = UTC+7
  const wib = (y, mo, d, h, mi) => Date.UTC(y, mo, d, h - 7, mi || 0);
  const START = wib(2026, 11, 31, 15),
    NY = wib(2027, 0, 1, 0),
    END = wib(2027, 0, 2, 12),
    ANNOUNCE = wib(2026, 10, 1, 0);
  const DAYS = [
    {
      n: "Kamis",
      d: "31 Des",
      base: [2026, 11, 31],
      ev: [
        ["15.00", "21.00", "Otw villa Puncak"],
        ["21.00", "22.00", "Break istirahat villa"],
        ["22.00", "22.30", "Kumpul briefing", "Opening ceremony & open budget"],
        ["22.30", "2.00", "Prepare BBQ & year end party", "MBG I"],
      ],
    },
    {
      n: "Jum'at",
      d: "1 Jan",
      base: [2027, 0, 1],
      ev: [
        ["2.00", "9.00", "Aktivitas bebas (tidur, dll)", "", "rest"],
        [
          "9.00",
          "11.30",
          "Sarapan, aktivitas bebas (mandi / renang)",
          "MBG II",
        ],
        ["11.30", "13.00", "Sholat Jum'at"],
        ["13.00", "14.00", "Makan siang", "MBG III"],
        [
          "14.00",
          "17.00",
          "Fun game I / acara outdoor",
          "3 jam (outdoor)",
          "out",
        ],
        ["17.00", "19.00", "Ishoma", "MBG IV", "rest"],
        ["19.00", "21.00", "Fun game II", "2 jam (indoor)"],
        ["21.00", "23.00", "Break santai, ngemil, makan dll", "", "rest"],
        ["23.00", "0.00", "Renungan malam (tanpa HP)", "Deeptalk curhat"],
      ],
    },
    {
      n: "Sabtu",
      d: "2 Jan",
      base: [2027, 0, 2],
      ev: [
        ["0.00", "9.00", "Aktivitas bebas (tidur, dll)"],
        ["9.00", "10.00", "Sarapan", "MBG V"],
        ["10.00", "11.30", "Prepare checkout"],
        ["11.30", "12.00", "Sayonara & foto bareng"],
      ],
    },
  ];
  const pm = (t) => {
    const [h, m] = t.split(".").map(Number);
    return h * 60 + m;
  };
  const fmt = (t) => {
    const [h, m] = t.split(".");
    return h.padStart(2, "0") + "." + m;
  };
  const dur = (m) => {
    const h = Math.floor(m / 60),
      r = m % 60;
    return (h ? h + " jam" : "") + (h && r ? " " : "") + (r ? r + " mnt" : "");
  };
  DAYS.forEach((D) =>
    D.ev.forEach((e) => {
      const s = pm(e[0]);
      let f = pm(e[1]);
      if (f <= s) f += 1440;
      const b = wib(D.base[0], D.base[1], D.base[2], 0);
      e.s = b + s * 6e4;
      e.f = b + f * 6e4;
      e.len = f - s;
    }),
  );
  $("#days").innerHTML = DAYS.map(
    (D, i) =>
      `<article class="day"><header><h3>${D.n}</h3><small>${D.d} ${i ? 2027 : 2026}</small></header><div class="evs">${D.ev.map((e, j) => `<div class="ev ${e[4] || ""}${/^(MBG|BBQ)/.test(e[3] || "") ? " meal" : ""}" id="e${i}-${j}" tabindex="0" role="button" aria-expanded="false"><time>${fmt(e[0])}<em>s.d. ${fmt(e[1])}</em></time><div><b>${esc(e[2])}</b><span class="dur">${dur(e.len)}</span>${e[3] ? ` <span class="tag">${esc(e[3])}</span>` : ""}<span class="ev-info" aria-live="polite"></span></div></div>`).join("")}</div></article>`,
  ).join("");
  // rundown hidup: muncul bertahap, tap acara buat lihat hitung mundurnya
  {
    const days = $("#days"),
      evAt = (id) => {
        const [i, j] = id.slice(1).split("-").map(Number);
        return DAYS[i].ev[j];
      };
    const span = (ms) => {
      const m = Math.max(1, Math.round(ms / 6e4)),
        d = Math.floor(m / 1440),
        h = Math.floor((m % 1440) / 60),
        r = m % 60;
      return d ? `${d} hari${h ? " " + h + " jam" : ""}` : h ? `${h} jam${r ? " " + r + " mnt" : ""}` : `${r} mnt`;
    };
    const info = (el) => {
      const e = evAt(el.id),
        now = Date.now();
      el.querySelector(".ev-info").textContent =
        now < e.s ? `Mulai dalam ${span(e.s - now)}` : now < e.f ? `Lagi berlangsung, sisa ${span(e.f - now)}` : "Udah lewat, semoga seru!";
    };
    const toggle = (el) => {
      const open = !el.classList.contains("open");
      el.classList.toggle("open", open);
      el.setAttribute("aria-expanded", open);
      if (open) info(el);
    };
    days.addEventListener("click", (e) => {
      const el = e.target.closest(".ev");
      if (el) toggle(el);
    });
    days.addEventListener("keydown", (e) => {
      const el = e.target.closest(".ev");
      if (el && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        toggle(el);
      }
    });
    setInterval(() => days.querySelectorAll(".ev.open").forEach(info), 30000);
    // urutan muncul tiap acara
    days.querySelectorAll(".day").forEach((d, di) => {
      d.style.transitionDelay = di * 0.12 + "s";
      d.querySelectorAll(".ev").forEach((ev, k) => (ev.style.transitionDelay = 0.25 + di * 0.12 + k * 0.07 + "s"));
    });
    if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      days.classList.add("reveal");
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((x) => {
            if (x.isIntersecting) {
              const d = x.target;
              d.classList.add("in");
              io.unobserve(d);
              // setelah selesai muncul, hapus jeda biar hover langsung responsif
              setTimeout(() => {
                d.style.transitionDelay = "";
                d.querySelectorAll(".ev").forEach((ev) => (ev.style.transitionDelay = ""));
              }, 2200);
            }
          }),
        { threshold: 0.15 },
      );
      days.querySelectorAll(".day").forEach((d) => io.observe(d));
    }
  }
  const two = (n) => String(n).padStart(2, "0");
  // angka countdown "flip" tiap berubah
  const setN = (id, v) => {
    const el = $(id);
    v = String(v);
    if (el.textContent === v) return;
    el.textContent = v;
    el.classList.remove("flip");
    el.parentElement.classList.remove("tk");
    void el.offsetWidth;
    el.classList.add("flip");
    el.parentElement.classList.add("tk");
  };
  const tick = () => {
    const now = Date.now();
    let target, lbl, sub, from;
    if (now < START) {
      target = START;
      from = ANNOUNCE;
      lbl = "Menuju keberangkatan";
      sub = "Kamis, 31 Des 2026 · 15.00 WIB";
    } else if (now < NY) {
      target = NY;
      from = START;
      lbl = "Menuju 2027";
      sub = "Countdown tahun baru, BBQ udah nyala";
    } else if (now < END) {
      target = END;
      from = NY;
      lbl = "Acara lagi berlangsung";
      sub = "Sisa waktu sampai sayonara Sabtu 12.00";
    } else {
      target = now;
      from = now - 1;
      lbl = "Selesai. Sampai jumpa akhir tahun depan!";
      sub = "Terima kasih udah dateng";
    }
    const r = Math.max(0, target - now),
      t = Math.floor(r / 1000);
    setN("#dd", Math.floor(t / 86400));
    setN("#hh", two(Math.floor((t % 86400) / 3600)));
    setN("#mm", two(Math.floor((t % 3600) / 60)));
    setN("#ss", two(t % 60));
    $("#cdl").textContent = lbl;
    $("#cds").textContent = sub;
    $("#bar").style.width =
      Math.min(100, Math.max(0, ((now - from) / (target - from)) * 100)) + "%";
    DAYS.forEach((D, i) =>
      D.ev.forEach((e, j) => {
        const el = $("#e" + i + "-" + j);
        el.classList.toggle("now", now >= e.s && now < e.f);
        el.classList.toggle("done", now >= e.f);
      }),
    );
  };
  tick();
  setInterval(tick, 1000);
  // stars & tea rows
  {
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    $("#stars").innerHTML = Array.from(
      { length: 90 },
      () =>
        `<circle cx="${(rnd() * 1200).toFixed(0)}" cy="${(rnd() * 380).toFixed(0)}" r="${(rnd() * 1.6 + 0.4).toFixed(1)}" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`,
    ).join("");
    $("#tea").innerHTML = Array.from(
      { length: 7 },
      (_, i) =>
        `<path d="M${-20 + i * 10} ${560 + i * 14} C200 ${505 + i * 14} 380 ${535 + i * 14} 560 ${555 + i * 14} S900 ${485 + i * 14} 1220 ${535 + i * 14}"/>`,
    ).join("");
  }
  // navbar hidup: chip H-sekian, penanda section aktif, progress scroll
{
const nav=$("#nav"),links=$("#navlinks"),pill=$("#pill"),prog=$("#navprog"),A=[...links.querySelectorAll("a")];
const chip=()=>{const now=Date.now(),c=$("#hchip");
if(now<START){const day=(t)=>Math.floor((+t+7*36e5)/864e5),d=day(START)-day(now);$("#hdays").textContent=d<=0?"Hari ini!":d===1?"Besok!":"H-"+d;c.className="hchip"}
else if(now<END){$("#hdays").textContent="LIVE";c.className="hchip live"}
else{$("#hdays").textContent="Sampai jumpa";c.className="hchip done"}};
chip();setInterval(chip,60000);
let active=null;
const moveTo=a=>{if(!a){pill.classList.remove("on");return}pill.classList.add("on");pill.style.width=a.offsetWidth+"px";pill.style.transform=`translateX(${a.offsetLeft}px)`};
const setActive=a=>{active=a;A.forEach(x=>x.classList.toggle("act",x===a));moveTo(a)};
A.forEach(a=>a.addEventListener("mouseenter",()=>moveTo(a)));
links.addEventListener("mouseleave",()=>moveTo(active));
// section yang paling banyak kelihatan jadi aktif
const secs=A.map(a=>document.querySelector(a.getAttribute("href"))).filter(Boolean);
const vis=new Map();
if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>{es.forEach(e=>vis.set(e.target,e.intersectionRatio));
let best=null,br=0;secs.forEach(s=>{const r=vis.get(s)||0;if(r>br){br=r;best=s}});
setActive(best&&br>.08?A[secs.indexOf(best)]:null)},{threshold:[0,.1,.25,.5,.75,1],rootMargin:"-60px 0px -35% 0px"});secs.forEach(s=>io.observe(s))}
const onScroll=()=>{const max=document.documentElement.scrollHeight-innerHeight;prog.style.transform=`scaleX(${max>0?Math.min(1,scrollY/max):0})`;nav.classList.toggle("scrolled",scrollY>20)};
addEventListener("scroll",onScroll,{passive:true});addEventListener("resize",()=>moveTo(active));onScroll();
$("#logo").addEventListener("click",()=>scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
}
// header hidup: parallax, kembang api, lampu villa, bintang jatuh
  {
    const hero = $(".hero"),
      hfx = $("#hfx"),
      still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const HC = [
      "#ffd166",
      "#ff7a45",
      "#ff6f9c",
      "#7fe3e0",
      "#5fb878",
      "#c6a5ff",
    ];
    // judul muncul per kata
    {
      const h = $(".hero h1"),
        t = h.firstChild,
        words = t.textContent.trim().split(/\s+/);
      const f = document.createDocumentFragment();
      words.forEach((w, i) => {
        const sp = document.createElement("span");
        sp.className = "hw";
        sp.textContent = w;
        sp.style.animationDelay = 0.1 + i * 0.09 + "s";
        // "Year End" / "Party" selalu dua baris
        f.append(sp, w === "End" ? document.createElement("br") : document.createTextNode(" "));
      });
      t.replaceWith(f);
    }
    // parallax ikut mouse & scroll
    const layers = [...document.querySelectorAll(".scene .px")].map((el) => ({
      el,
      d: +el.dataset.d,
    }));
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0,
      sy = 0,
      raf = 0,
      visible = true;
    const frame = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      layers.forEach(
        ({ el, d }) =>
          (el.style.transform = `translate(${(cx * d).toFixed(2)}px,${(cy * d * 0.5 - sy * d * 0.012).toFixed(2)}px)`),
      );
      raf =
        Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001
          ? requestAnimationFrame(frame)
          : 0;
    };
    const kick = () => {
      if (!raf && !still) raf = requestAnimationFrame(frame);
    };
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      kick();
    });
    hero.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
      kick();
    });
    addEventListener(
      "scroll",
      () => {
        if (!visible) return;
        sy = Math.min(scrollY, 900);
        layers.forEach(
          ({ el, d }) =>
            (el.style.transform = `translate(${(cx * d).toFixed(2)}px,${(cy * d * 0.5 - sy * d * 0.012).toFixed(2)}px)`),
        );
      },
      { passive: true },
    );
    // partikel kembang api (posisi relatif ke header)
    const spark = (x, y, n, size) => {
      for (let i = 0; i < n; i++) {
        const p = document.createElement("i");
        p.className = "hp";
        p.style.background = HC[(Math.random() * HC.length) | 0];
        p.style.left = x + "px";
        p.style.top = y + "px";
        hfx.append(p);
        const a = (Math.PI * 2 * i) / n,
          d = size * (0.55 + Math.random() * 0.5);
        p.animate(
          [
            { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
            {
              transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + size * 0.4}px)) scale(.2)`,
              opacity: 0,
            },
          ],
          {
            duration: 1100 + Math.random() * 500,
            easing: "cubic-bezier(.15,.7,.35,1)",
          },
        ).onfinish = () => p.remove();
      }
    };
    const rocket = (x, y) => {
      if (still) return;
      const h = hero.offsetHeight,
        rk = document.createElement("i");
      rk.className = "hrk";
      rk.style.left = x + "px";
      rk.style.top = h * 0.75 + "px";
      hfx.append(rk);
      rk.animate(
        [
          { transform: "translate(-50%,0)" },
          { transform: `translate(-50%,${y - h * 0.75}px)` },
        ],
        { duration: 600, easing: "cubic-bezier(.3,.6,.5,1)" },
      ).onfinish = () => {
        rk.remove();
        spark(x, y, 34, 80 + Math.random() * 50);
      };
    };
    // bintang jatuh
    const shoot = () => {
      if (still) return;
      const w = hero.offsetWidth,
        s = document.createElement("i");
      s.className = "shoot";
      s.style.left = w * (0.2 + Math.random() * 0.7) + "px";
      s.style.top = 20 + Math.random() * 120 + "px";
      hfx.append(s);
      s.animate(
        [
          { transform: "rotate(-25deg) translateX(0)", opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: "rotate(-25deg) translateX(-260px)", opacity: 0 },
        ],
        { duration: 900, easing: "ease-out" },
      ).onfinish = () => s.remove();
    };
    // pohon natal: tingkat daun, lampu kedip, hiasan, bintang di puncak
{const LC=["#ffd166","#ff6f9c","#7fe3e0","#ff7a45","#c6a5ff","#8ef0a8"];
const T = [
      { x: 150, b: 636, h: 112, w: 34 },
      { x: 204, b: 650, h: 150, w: 42 },
      { x: 1046, b: 628, h: 118, w: 34 },
    ];
const star=(r)=>{let d="";for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;d+=(i?"L":"M")+(Math.cos(a)*rr).toFixed(1)+" "+(Math.sin(a)*rr).toFixed(1)}return d+"Z"};
$("#xtrees").innerHTML=T.map((t,ti)=>{const top=t.b-t.h;let tiers="",lights="",orns="";
for(let i=0;i<3;i++){const ty=top+i*t.h*.24,by=top+t.h*(.42+i*.27),hw=t.w*(.52+i*.24);
tiers+=`<path class="t${i}" d="M${t.x} ${ty.toFixed(1)} L${(t.x+hw).toFixed(1)} ${by.toFixed(1)} Q${t.x} ${(by+6).toFixed(1)} ${(t.x-hw).toFixed(1)} ${by.toFixed(1)}Z"/>`+
`<path class="snow" d="M${(t.x-hw*.85).toFixed(1)} ${(by-1).toFixed(1)} Q${t.x} ${(by+4).toFixed(1)} ${(t.x+hw*.85).toFixed(1)} ${(by-1).toFixed(1)}"/>`;
// untaian lampu melengkung di tiap tingkat
const gy=by-t.h*.09,gw=hw*.78,n=4+i;lights+=`<path class="garland" d="M${(t.x-gw).toFixed(1)} ${(gy-4).toFixed(1)} Q${t.x} ${(gy+8).toFixed(1)} ${(t.x+gw).toFixed(1)} ${(gy-4).toFixed(1)}"/>`;
for(let k=0;k<n;k++){const u=k/(n-1),lx=t.x-gw+u*2*gw,ly=(gy-4)*(1-u)**2+2*(1-u)*u*(gy+8)+u*u*(gy-4),c=LC[(k+i+ti)%LC.length],b="b"+((k+i)%3);
lights+=`<circle class="bglow ${b}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="5.5" fill="${c}"/><circle class="bulb ${b}" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.3" fill="${c}"/>`}
// bola hiasan
if(i>0){[-.45,.4].forEach((f,j)=>{const ox=t.x+hw*f*.9,oy=by-t.h*(.04+j*.06),c=LC[(i*2+j+ti+3)%LC.length];orns+=`<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="3.6" fill="${c}"/><circle class="orn-hi" cx="${(ox-1.2).toFixed(1)}" cy="${(oy-1.2).toFixed(1)}" r="1"/>`})}}
const trunk=`<rect class="trunk" x="${t.x-5}" y="${t.b-t.h*.06}" width="10" height="${(t.h*.1).toFixed(1)}" rx="2"/>`;
const st=`<g transform="translate(${t.x} ${top-2})"><circle class="xstar-glow" r="11"/><path class="xstar" d="${star(8)}"/></g>`;
return`<g class="xtree" data-i="${ti}">${trunk}${tiers}${lights}${orns}${st}</g>`}).join("");
$("#xtrees").addEventListener("click",e=>{const g=e.target.closest(".xtree");if(!g)return;e.stopPropagation();
g.classList.remove("party");void g.getBBox();g.classList.add("party");clearTimeout(g._t);g._t=setTimeout(()=>g.classList.remove("party"),1600);
const s=g.querySelector(".xstar").getBoundingClientRect(),r=hero.getBoundingClientRect();if(!still)spark(s.left+s.width/2-r.left,s.top+s.height/2-r.top,22,55)})}
// orang-orang di sekitar villa
{const SKIN=["#f1c9a5","#d9a77c","#c68e5f"],HAIR=["#1d1d1d","#3b2a20","#2a1f1a"];
const P=[{x:772,y:624,c:"#ff6f9c",a:"wave"},{x:838,y:620,c:"#7fe3e0",a:"dance"},{x:874,y:619,c:"#ffd166",a:"dance d2"},{x:978,y:614,c:"#c6a5ff",a:"sprk"},{x:1040,y:610,c:"#5fb878",a:"walk"}];
const SAY=["Hai!","Gaskeun!","Ayo BBQ!","HNY 2027!","Berenang yuk!","Mana snack?","Dingin cuy!","Foto dulu!"];
const arm=(cls,d)=>`<path class="arm ${cls}" d="${d}"/>`;
$("#people").innerHTML=P.map((p,i)=>`<g class="pp ${p.a}" data-i="${i}" transform="translate(${p.x} ${p.y})"><g class="pw"><ellipse class="psh" rx="10" ry="3"/><g class="pb">
<g class="legs"><path class="leg l1" d="M-4 -14 V0"/><path class="leg l2" d="M4 -14 V0"/></g>
<rect class="shirt" x="-8" y="-31" width="16" height="19" rx="6" fill="${p.c}"/>
<g transform="translate(-7 -27)">${arm("al",p.a.startsWith("dance")?"M0 0 L-8 -10":"M0 0 L-6 11")}</g>
<g transform="translate(7 -27)">${arm("ar",p.a==="wave"||p.a.startsWith("dance")?"M0 0 L8 -10":p.a==="sprk"?"M0 0 L9 -6":"M0 0 L6 11")}${p.a==="sprk"?'<path class="stick" d="M9 -6 L15 -20"/><g class="sparkler" transform="translate(15 -20)"><g class="spk"><circle r="3"/><path d="M0 -7V7M-7 0H7M-5 -5L5 5M-5 5L5 -5"/></g></g>':""}</g>
<circle class="head" cy="-38" r="7" fill="${SKIN[i%3]}"/><path d="M-7 -39 a7 7 0 0 1 14 0 q-7 -3 -14 0z" fill="${HAIR[i%3]}"/>
<circle class="eye" cx="-2.5" cy="-37" r=".9"/><circle class="eye" cx="2.5" cy="-37" r=".9"/></g></g>
<g class="say"><rect x="-34" y="-74" width="68" height="20" rx="10"/><text y="-60" text-anchor="middle"></text></g></g>`).join("");
$("#people").addEventListener("click",e=>{const g=e.target.closest(".pp");if(!g)return;e.stopPropagation();
const b=g.querySelector(".pb"),s=g.querySelector(".say");s.querySelector("text").textContent=SAY[(Math.random()*SAY.length)|0];
b.classList.remove("jump");s.classList.remove("show");void b.getBBox();b.classList.add("jump");s.classList.add("show");clearTimeout(g._t);g._t=setTimeout(()=>s.classList.remove("show"),1600)})}
// lampu villa nyala/mati
    const villa = $("#villa");
    let lights = true;
    villa.addEventListener("click", (e) => {
      e.stopPropagation();
      lights = !lights;
      villa
        .querySelectorAll(".win")
        .forEach((w, i) =>
          setTimeout(() => w.classList.toggle("off", !lights), i * 140),
        );
      villa.classList.toggle("dark", !lights);
    });
    $("#moon").addEventListener("click", (e) => {
      e.stopPropagation();
      for (let i = 0; i < 5; i++) setTimeout(shoot, i * 180);
    });
    hero.addEventListener("click", (e) => {
      if (e.target.closest(".cd,a,button,.meta")) return;
      const r = hero.getBoundingClientRect();
      rocket(e.clientX - r.left, e.clientY - r.top);
    });
    // otomatis: kembang api & bintang jatuh sesekali selama header kelihatan
    let iv = null;
    if (!still && "IntersectionObserver" in window)
      new IntersectionObserver((es) => {
        visible = es[0].isIntersecting;
        clearInterval(iv);
        if (visible)
          iv = setInterval(() => {
            const w = hero.offsetWidth;
            Math.random() < 0.35
              ? shoot()
              : rocket(
                  w * (0.45 + Math.random() * 0.5),
                  40 + Math.random() * 180,
                );
          }, 2600);
      }).observe(hero);
  }
  // people
  $("#pc").textContent = PEOPLE.length;
  // wajah kartun tiap peserta: rambut & kulit beda-beda, mata kedip, senyum lebar pas di-hover
  const SKINS = ["#f6d2b0", "#e8b98f", "#d29a6c", "#b97d52"],
    HAIRC = ["#2a1d17", "#1a1a1a", "#4a2c1d", "#6b3d22", "#232323"],
    HATS = ["#ff6f9c", "#7fe3e0", "#c6a5ff", "#ffd166"];
  const HAIR = [
    (c) => `<path d="M9 18 Q9 6 20 6.5 Q31 6 31 18 Q27 11.5 20 12 Q13 11.5 9 18Z" fill="${c}"/>`,
    (c) => `<path d="M9 18 L10.5 9 L14 13 L16.5 6.5 L20 11.5 L23.5 6.5 L26 13 L29.5 9 L31 18 Q20 11 9 18Z" fill="${c}"/>`,
    (c) => `<path d="M8 32 Q5.5 9 20 6.5 Q34.5 9 32 32 L29 32 Q30.5 16 20 12.5 Q9.5 16 11 32Z" fill="${c}"/>`,
    (c) => `<circle cx="20" cy="5.5" r="4.2" fill="${c}"/><path d="M9 18 Q9 7 20 7.5 Q31 7 31 18 Q26 12 20 12.5 Q14 12 9 18Z" fill="${c}"/>`,
    (c) => [[10.5, 15], [14, 10.5], [20, 9], [26, 10.5], [29.5, 15]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.3" fill="${c}"/>`).join(""),
    (c, i) => `<path d="M8.5 18 Q8.5 5.5 20 5.5 Q31.5 5.5 31.5 18Z" fill="${HATS[i % HATS.length]}"/><rect x="8" y="15.5" width="24" height="4" rx="2" fill="#f3f1e8"/><circle cx="20" cy="4.5" r="3" fill="#f3f1e8"/>`,
  ];
  const face = (i) => {
    const skin = SKINS[(i * 3) % SKINS.length],
      hc = HAIRC[i % HAIRC.length],
      hair = HAIR[i % HAIR.length](hc, i);
    return `<svg class="face" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="22" r="11.5" fill="${skin}"/>${hair}<g class="eyes"><circle cx="15.8" cy="21.5" r="1.5"/><circle cx="24.2" cy="21.5" r="1.5"/></g><circle class="cheek" cx="13.2" cy="25" r="2"/><circle class="cheek" cx="26.8" cy="25" r="2"/><path class="m-smile" d="M16.8 26.2 Q20 29 23.2 26.2"/><path class="m-happy" d="M16.3 25.6 Q20 31.5 23.7 25.6Z"/></svg>`;
  };
  const HELLO = ["Hadir!", "Siap gas!", "Gaskeun!", "Halo!", "Kangen!", "Mana BBQ?", "Otw!", "Hehe"];
  $("#ppl").innerHTML = PEOPLE.map(
    (p, i) =>
      `<button type="button" class="p" data-i="${i}"><span class="av col-${i % NCOL}">${face(i)}</span><span class="pn">${esc(p)}</span><span class="bub" aria-hidden="true"></span></button>`,
  ).join("");
  document.querySelectorAll("#ppl .face .eyes").forEach((e, i) => (e.style.animationDelay = (i * 0.73) % 4 + "s"));
  $("#ppl").addEventListener("click", (e) => {
    const b = e.target.closest(".p");
    if (!b) return;
    const bub = b.querySelector(".bub");
    bub.textContent = HELLO[(Math.random() * HELLO.length) | 0];
    b.classList.remove("hop");
    void b.offsetWidth;
    b.classList.add("hop");
    clearTimeout(b._t);
    b._t = setTimeout(() => b.classList.remove("hop"), 1400);
  });
  // kartu peserta muncul bergantian waktu kelihatan
  {
    const cards = [...document.querySelectorAll("#ppl .p")];
    cards.forEach((c, i) => (c.style.animationDelay = i * 0.06 + "s"));
    if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      $("#ppl").classList.add("wait");
      const io = new IntersectionObserver((es) => {
        if (es.some((x) => x.isIntersecting)) {
          $("#ppl").classList.replace("wait", "go");
          io.disconnect();
        }
      }, { threshold: 0.2 });
      io.observe($("#ppl"));
    }
  }
  // "Siapa yang paling...?": sorotan muter di kartu peserta, lalu berhenti di satu orang
  {
    const QS = [
      "Siapa yang paling lama mandi?",
      "Siapa yang paling susah dibangunin?",
      "Siapa yang paling banyak makan BBQ?",
      "Siapa yang bakal tidur duluan?",
      "Siapa yang paling heboh pas tahun baru?",
      "Siapa yang paling sering minta difotoin?",
      "Siapa yang paling jago nyanyi?",
      "Siapa yang bakal ketahuan duluan pas werewolf?",
      "Siapa yang paling ngaret?",
      "Siapa yang paling ribet packing?",
      "Siapa yang paling nggak kuat dingin?",
      "Siapa yang paling rajin nyuci piring?",
    ];
    let qi = (Math.random() * QS.length) | 0,
      busyM = false;
    const cards = [...document.querySelectorAll("#ppl .p")],
      still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const setQ = () => {
      $("#mq").textContent = QS[qi];
      $("#mq").classList.remove("swap");
      void $("#mq").offsetWidth;
      $("#mq").classList.add("swap");
    };
    setQ();
    $("#mface").innerHTML = `<span class="av av-q">?</span>`;
    $("#mnext").addEventListener("click", () => {
      if (busyM) return;
      qi = (qi + 1 + ((Math.random() * (QS.length - 1)) | 0)) % QS.length;
      setQ();
      $("#mface").innerHTML = `<span class="av av-q">?</span>`;
      $("#mname").textContent = "???";
      cards.forEach((c) => c.classList.remove("win"));
    });
    $("#mgo").addEventListener("click", () => {
      if (busyM) return;
      busyM = true;
      $("#mgo").disabled = $("#mnext").disabled = true;
      $("#mname").textContent = "...";
      cards.forEach((c) => c.classList.remove("win", "hl"));
      const win = (Math.random() * cards.length) | 0,
        steps = still ? 0 : 18 + ((Math.random() * cards.length) | 0);
      let k = 0,
        pos = (Math.random() * cards.length) | 0;
      const done = () => {
        cards.forEach((c) => c.classList.remove("hl"));
        cards[win].classList.add("win");
        $("#mface").innerHTML = `<span class="av col-${win % NCOL}">${face(win)}</span>`;
        $("#mname").textContent = PEOPLE[win];
        $("#mspot").classList.remove("pop");
        void $("#mspot").offsetWidth;
        $("#mspot").classList.add("pop");
        const r = $("#mface").getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 26, 90);
        busyM = false;
        $("#mgo").disabled = $("#mnext").disabled = false;
        $("#mgo").textContent = "Tunjuk lagi!";
      };
      if (!steps) return done();
      // makin lama makin pelan, berhenti tepat di pemenang
      const total = steps - (((pos + steps) % cards.length) - win + cards.length) % cards.length;
      const step = () => {
        cards.forEach((c) => c.classList.remove("hl"));
        pos = (pos + 1) % cards.length;
        cards[pos].classList.add("hl");
        k++;
        if (k >= total) return setTimeout(done, 350);
        setTimeout(step, 60 + Math.pow(k / total, 3) * 380);
      };
      step();
    });
  }
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // wasit & dokumentasi per game (estafet punya jadwal sendiri per ronde, werewolf semua main)
  const DUTY = [
    ["Tebak lagu", 0],
    ["FIFA", 2],
  ];
  let groups = null,
    timer = null;
  const OUT = new Set(
    store.get("yep-out", []).filter((p) => PEOPLE.includes(p)),
  );
  const active = () => PEOPLE.filter((p) => !OUT.has(p));
  const drawWho = () => {
    $("#who").innerHTML = PEOPLE.map(
      (p) =>
        `<button class="chip" data-p="${esc(p)}" aria-pressed="${!OUT.has(p)}">${esc(p)}</button>`,
    ).join("");
  };
  // urutan acak, tiap game ambil 2 orang berikutnya -> 4 orang beda (kalau orangnya cukup)
  const plan = (ppl) => {
    if (ppl.length < 3) return null;
    const sh = shuffle(ppl);
    return DUTY.map(([n, c], i) => ({
      n,
      c,
      list: [sh[(2 * i) % sh.length], sh[(2 * i + 1) % sh.length]],
    }));
  };
  const busy = (on) => {
    $("#shuf").disabled = on;
    $("#treset").disabled = on;
    $("#shuf").textContent = on ? "Mengacak..." : "Acak lagi";
  };
  // kondisi default: belum diacak, semua nama masih ???
  const empty = () => {
    clearInterval(timer);
    groups = null;
    const box = $("#teams");
    box.classList.remove("rolling", "done");
    box.innerHTML = DUTY.map(
      ([n, c], gi) =>
        `<div class="team col-${c}" style="--i:${gi}"><h4>${esc(n)}</h4><ol><li><small>🧑‍⚖️ Wasit</small><span class="slot">???</span></li><li><small>📸 Dok</small><span class="slot">???</span></li></ol></div>`,
    ).join("");
    $("#tmsg").textContent = "";
    $("#shuf").disabled = false;
    $("#shuf").textContent = "Acak sekarang";
    $("#treset").disabled = true;
  };
  const deal = (anim, keep) => {
    clearInterval(timer);
    const ppl = active();
    // pas buka halaman: pakai hasil acakan terakhir kalau orangnya masih sama
    const old = keep && store.get("yep-duty", null);
    const same =
      old &&
      old.length === DUTY.length &&
      old.every((g) => g.list.every((p) => ppl.includes(p)));
    if (keep && !same) return empty();
    groups = same ? old : plan(ppl);
    store.set("yep-duty", groups);
    window.dispatchEvent(new Event("yep-duty"));
    const box = $("#teams");
    $("#tmsg").textContent = !groups
      ? `Minimal 3 orang, sekarang baru ${ppl.length}.`
      : ppl.length < 4
        ? `Orangnya ${ppl.length}, jadi ada yang kebagian tugas lebih dari sekali.`
        : "";
    if (!groups) {
      box.innerHTML = "";
      busy(false);
      $("#treset").disabled = true;
      return;
    }
    box.innerHTML = groups
      .map(
        (g, gi) =>
          `<div class="team col-${g.c}${anim ? " enter" : ""}" style="--i:${gi}"><h4>${esc(g.n)}</h4><ol><li><small>🧑‍⚖️ Wasit</small><span class="slot"></span></li><li><small>📸 Dok</small><span class="slot"></span></li></ol></div>`,
      )
      .join("");
    const slots = [...box.querySelectorAll(".slot")],
      finals = groups.flatMap((g) => g.list);
    if (!anim || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      slots.forEach((s, i) => {
        s.textContent = finals[i];
        s.classList.add("set");
      });
      busy(false);
      return;
    }
    // nama berputar acak, lalu berhenti satu per satu
    busy(true);
    box.classList.remove("done");
    box.classList.add("rolling");
    const t0 = performance.now();
    timer = setInterval(() => {
      const t = performance.now() - t0;
      let left = 0;
      slots.forEach((s, i) => {
        if (s.classList.contains("land")) return;
        if (t >= 700 + i * 160) {
          s.textContent = finals[i];
          s.classList.add("land", "set");
        } else {
          s.textContent = ppl[(Math.random() * ppl.length) | 0];
          left++;
        }
      });
      if (!left) {
        clearInterval(timer);
        busy(false);
        box.classList.remove("rolling");
        box.classList.add("done");
        const r = box.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 22, 90);
      }
    }, 70);
  };
  $("#who").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const p = b.dataset.p;
    OUT.has(p) ? OUT.delete(p) : OUT.add(p);
    store.set("yep-out", [...OUT]);
    drawWho();
    if (groups) deal(false);
    const nb = $(`#who [data-p="${CSS.escape(p)}"]`);
    if (nb) nb.classList.add(OUT.has(p) ? "kick" : "pop");
  });
  $("#shuf").addEventListener("click", () => deal(true));
  $("#treset").addEventListener("click", () => {
    store.set("yep-duty", null);
    empty();
    window.dispatchEvent(new Event("yep-duty"));
  });
  drawWho();
  deal(false, true);
  if (groups) $("#shuf").textContent = "Acak lagi";
  // games
  const ICON = {
    music:
      '<circle cx="18" cy="40" r="8" fill="#ffd166"/><circle cx="42" cy="34" r="8" fill="#ffd166"/><path d="M24 40V12l26-6v28" stroke="#ffd166" stroke-width="5" fill="none"/>',
    straw:
      '<rect x="10" y="20" width="36" height="8" rx="4" transform="rotate(-25 28 24)" fill="#ff7a45"/><rect x="14" y="34" width="36" height="8" rx="4" transform="rotate(-25 32 38)" fill="#7fe3e0"/><circle cx="46" cy="14" r="5" fill="#f3f1e8"/>',
    wolf: '<circle cx="28" cy="28" r="22" fill="#c6a5ff"/><path d="M14 24l6-14 6 10h4l6-10 6 14-14 18z" fill="#10231c"/>',
    ball: '<rect x="6" y="14" width="44" height="28" rx="14" fill="#5fb878"/><circle cx="18" cy="28" r="5" fill="#10231c"/><circle cx="38" cy="24" r="3" fill="#10231c"/><circle cx="38" cy="32" r="3" fill="#10231c"/>',
  };
  const GAMES = [
    [
      "Tebak lagu",
      "Smart TV villa",
      "music",
      "Indoor",
      "Putar potongan lagu, yang paling cepat nebak judul dapat poin.",
    ],
    [
      "Estafet sedotan",
      "Sedotan",
      "straw",
      "Outdoor",
      "Oper barang pakai sedotan di mulut, tim tercepat sampai ujung menang.",
    ],
    [
      "Werewolf",
      "Kartu",
      "wolf",
      "Indoor",
      "Werewolf vs warga. Cocok buat malam sebelum renungan.",
    ],
    [
      "FIFA",
      "Stick, laptop",
      "ball",
      "Indoor",
      "Turnamen gugur 1 lawan 1 atau 2 lawan 2.",
    ],
  ];
  $("#glist").innerHTML = GAMES.map(
    (g, i) =>
      `<article class="g" data-k="${i}" tabindex="0"><span class="glare"></span><svg class="ic-${g[2]}" viewBox="0 0 56 56">${ICON[g[2]]}</svg><h3>${g[0]}</h3><p>${g[4]}</p><p><b>Peralatan:</b> ${g[1]}</p><span class="tag">${g[3]}</span></article>`,
  ).join("");
  // kartu game: tilt 3D ikut kursor, klik = ikon loncat + confetti, muncul saat di-scroll
  {
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches,
      gl = $("#glist");
    gl.querySelectorAll(".g").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        if (RM || e.pointerType !== "mouse") return;
        const r = c.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
        c.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2) + "deg");
        c.style.setProperty("--mx", x * 100 + "%");
        c.style.setProperty("--my", y * 100 + "%");
      });
      c.addEventListener("pointerleave", () => {
        c.style.removeProperty("--rx");
        c.style.removeProperty("--ry");
      });
      const hit = () => {
        c.classList.remove("boing");
        void c.offsetWidth;
        c.classList.add("boing");
        const r = c.querySelector("svg").getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 14, 60);
      };
      c.addEventListener("click", hit);
      c.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          hit();
        }
      });
    });
    if (!RM && "IntersectionObserver" in window) {
      gl.classList.add("wait");
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            gl.classList.add("go");
            io.disconnect();
            setTimeout(() => gl.classList.remove("wait", "go"), 1400);
          }),
        { threshold: 0.2 },
      );
      io.observe(gl);
    }
  }
  // wheel
  const WC = ["#ffd166", "#ff7a45", "#c6a5ff", "#5fb878"],
    seg = 360 / GAMES.length;
  const pt = (a, r) => [
    Math.sin((a * Math.PI) / 180) * r,
    -Math.cos((a * Math.PI) / 180) * r,
  ];
  $("#wheel").innerHTML =
    GAMES.map((g, i) => {
      const [a1, b1] = pt(i * seg, 100),
        [a2, b2] = pt((i + 1) * seg, 100),
        [tx, ty] = pt((i + 0.5) * seg, 58);
      return `<path d="M0 0L${a1} ${b1}A100 100 0 0 1 ${a2} ${b2}Z" fill="${WC[i]}" stroke="#0c231d" stroke-width="3"/><text x="${tx}" y="${ty}" fill="#10231c" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="middle" transform="rotate(${(i + 0.5) * seg} ${tx} ${ty})">${g[0]}</text>`;
    }).join("") +
    '<circle r="14" fill="#0c231d" stroke="#ffd166" stroke-width="3"/>';
  let rot = 0,
    spinning = false;
  $("#wheel").addEventListener("click", () => $("#spin").click());
  $("#spin").addEventListener("click", () => {
    if (spinning) return;
    spinning = true;
    const k = Math.floor(Math.random() * GAMES.length);
    const want = 360 - (k + 0.5) * seg + (Math.random() - 0.5) * seg * 0.6;
    rot += 1440 + ((want - (rot % 360) + 360) % 360);
    $("#wheel").style.transform = `rotate(${rot}deg)`;
    $("#wres").textContent = "Muter...";
    $("#wres").classList.remove("pop");
    $(".wheel").classList.add("spinning");
    document.querySelectorAll("#glist .g.pick").forEach((g) => g.classList.remove("pick"));
    setTimeout(
      () => {
        $("#wres").textContent = GAMES[k][0];
        $("#wres").classList.add("pop");
        $(".wheel").classList.remove("spinning");
        const gc = $(`#glist .g[data-k="${k}"]`);
        if (gc) gc.classList.add("pick");
        const r = $("#wres").getBoundingClientRect();
        burst(r.left + 40, r.top + r.height / 2, 26, 110);
        spinning = false;
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 50 : 3500,
    );
  });
  // werewolf
  const ROLES = {
    Werewolf:
      "Bangun tiap malam, pilih satu warga buat dimangsa. Jangan ketahuan!",
    Peramal: "Tiap malam boleh cek satu orang: werewolf atau bukan.",
    Pelindung: "Tiap malam pilih satu orang buat dilindungi dari werewolf.",
    Warga: "Cari werewolf-nya lewat diskusi, voting tiap siang.",
  };
  let roles = {},
    seen = new Set();
  const RICO = { Werewolf: "🐺", Peramal: "🔮", Pelindung: "🛡️", Warga: "🧑‍🌾" };
  const wprog = () => {
    const n = PEOPLE.length;
    $("#wseen").textContent =
      seen.size >= n ? "Semua udah lihat peran. Malam dimulai... 🌕" : `${seen.size}/${n} udah lihat peran`;
    $("#wbar").style.width = (seen.size / n) * 100 + "%";
    $(".wpanel").classList.toggle("ready", seen.size >= n);
  };
  // peran disimpan biar nggak keacak ulang kalau halaman ke-refresh di tengah game
  const saveWolf = () => store.set("yep-wolf", { roles, seen: [...seen] });
  const redeal = (dealt, keep) => {
    const n = PEOPLE.length,
      w = n >= 9 ? 2 : 1,
      list = [...Array(w).fill("Werewolf"), "Peramal", "Pelindung"];
    while (list.length < n) list.push("Warga");
    const old = keep && store.get("yep-wolf", null);
    if (old && old.roles && PEOPLE.every((p) => ROLES[old.roles[p]])) {
      roles = old.roles;
      seen = new Set((old.seen || []).filter((p) => PEOPLE.includes(p)));
    } else {
      const sh = shuffle(list);
      roles = {};
      PEOPLE.forEach((p, i) => (roles[p] = sh[i]));
      seen = new Set();
    }
    saveWolf();
    window.dispatchEvent(new Event("yep-wolf"));
    $("#wcomp").textContent = `Komposisi ${n} pemain. Arahin kursor / tap badge buat lihat tugas tiap peran.`;
    $("#wroles").innerHTML = [
      ["Werewolf", w],
      ["Peramal", 1],
      ["Pelindung", 1],
      ["Warga", n - w - 2],
    ]
      .map(
        ([r, c], i) =>
          `<span class="wr" style="--i:${i}" data-tip="${esc(ROLES[r])}" tabindex="0"><b>${RICO[r]}</b>${r} ×${c}</span>`,
      )
      .join("");
    drawWolf(dealt);
    wprog();
  };
  const drawWolf = (dealt) => {
    $("#wolf").innerHTML = PEOPLE.map(
      (p, i) =>
        `<button class="chip wc${seen.has(p) ? " seen" : ""}${dealt ? " dealt" : ""}" style="--i:${i}" data-p="${esc(p)}"><span class="wcard" aria-hidden="true">${seen.has(p) ? "✓" : "🂠"}</span>${esc(p)}</button>`,
    ).join("");
  };
  $("#wolf").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.classList.contains("flip")) return;
    const p = b.dataset.p;
    $("#dn").textContent = "Peran " + p;
    $("#dr").textContent = roles[p];
    $("#dd2").textContent = ROLES[roles[p]];
    $("#dlg").dataset.role = roles[p];
    $("#dico").textContent = RICO[roles[p]];
    const open = () => {
      seen.add(p);
      saveWolf();
      drawWolf();
      wprog();
      const d = $("#dlg");
      d.showModal ? d.showModal() : d.setAttribute("open", "");
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return open();
    b.classList.add("flip");
    setTimeout(open, 380);
  });
  $("#dc").addEventListener("click", () => {
    const d = $("#dlg");
    d.close ? d.close() : d.removeAttribute("open");
  });
  $("#redeal").addEventListener("click", () => redeal(true));
  redeal(false, true);
  // budget
  const rp = (v) => "Rp" + v.toLocaleString("id-ID");
  // iuran per orang, dicicil 3x: Okt, Nov, Des
  const FEE = 900000,
    CICIL = [
      ["Oktober", 9],
      ["November", 10],
      ["Desember", 11],
    ];
  const bud = () => {
    const amt = FEE / CICIL.length,
      nowM = new Date(Date.now() + 7 * 36e5).getUTCMonth(),
      nowY = new Date(Date.now() + 7 * 36e5).getUTCFullYear();
    $("#sched").innerHTML = CICIL.map(([m, mi], k) => {
      const pct = ((k + 1) / CICIL.length) * 100,
        cur = nowY === 2026 && nowM === mi;
      return `<li${cur ? ' class="cur"' : ""}><time>${m}${cur ? " <em>bulan ini</em>" : ""}</time><b>${rp(amt)}</b><span class="cum"><i></i></span><small>${pct >= 100 ? "Lunas" : Math.round(pct) + "%"}</small></li>`;
    }).join("");
    const fill = () =>
      $("#sched")
        .querySelectorAll(".cum i")
        .forEach((el, k) =>
          setTimeout(
            () => (el.style.width = ((k + 1) / CICIL.length) * 100 + "%"),
            k * 260,
          ),
        );
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches,
      big = $(".money .big"),
      tot = $(".money .calc b");
    const count = (el, to, ms) => {
      const t0 = performance.now(),
        f = (t) => {
          const k = Math.max(0, Math.min(1, (t - t0) / ms)),
            e = 1 - Math.pow(1 - k, 3);
          el.textContent = rp(Math.round((to * e) / 1000) * 1000);
          if (k < 1) requestAnimationFrame(f);
        };
      requestAnimationFrame(f);
    };
    if (RM || !("IntersectionObserver" in window)) fill();
    else {
      $("#sched").classList.add("wait");
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            $("#sched").classList.remove("wait");
            count(big, FEE, 1400);
            count(tot, FEE * PEOPLE.length, 1700);
            fill();
            setTimeout(() => $("#sched").classList.add("stamp"), 260 * CICIL.length + 700);
          }),
        { threshold: 0.3 },
      );
      io.observe($(".money"));
    }
    big.addEventListener("click", () => {
      const r = big.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 30, 140);
      big.classList.remove("jingle");
      void big.offsetWidth;
      big.classList.add("jingle");
    });
    $("#sav").textContent =
      Date.now() < START
        ? "Cicilan terakhir paling lambat Desember, sebelum berangkat."
        : "Pembayaran udah ditutup. Makasih yang udah lunas!";
  };
  bud();
  // rute animasi: mobil jalan dari titik kumpul ke villa
  {
    const P = $("#rpath"),
      PR = $("#rprog"),
      car = $("#car"),
      honk = $("#honk"),
      bub = $("#honk .honk"),
      L = P.getTotalLength(),
      NS = "http://www.w3.org/2000/svg";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const STOPS = [
      {
        s: "Kumpul",
        n: "Titik kumpul",
        f: 0,
        ly: 30,
        tip: "Berangkat jam 15.00. Jangan ngaret, biar nggak kena macet parah!",
      },
      {
        s: "Jagorawi",
        n: "Tol Jagorawi",
        f: 0.3,
        ly: 30,
        tip: "Masuk tol. Cek saldo e-toll dan isi bensin dulu sebelum jalan jauh.",
      },
      {
        s: "Gadog",
        n: "Exit Gadog",
        f: 0.56,
        ly: 30,
        tip: "Keluar tol, mulai jalur Puncak. Cek info one way & ganjil-genap.",
      },
      {
        s: "Megamendung",
        n: "Megamendung",
        f: 0.78,
        ly: 32,
        tip: "Belok ke arah Sukagalih, Jl. Lembah Nendeut. Udara mulai dingin, siapin jaket.",
      },
      {
        s: "Villa",
        n: "Rumah Pun Pun",
        f: 1,
        ly: 32,
        tip: "Sampai! Target tiba 21.00, langsung istirahat sebelum briefing.",
      },
    ];
    const last = STOPS.length - 1;
    PR.style.strokeDasharray = L;
    // bintang berkelip
    {
      let s = 11;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      $("#rstars").innerHTML = Array.from(
        { length: 40 },
        // sebagian bintang di atas viewBox: kelihatan kalau kotaknya lebih tinggi (langitnya ikut memanjang)
        (_, i) =>
          `<circle class="tw" cx="${(rnd() * 560).toFixed(0)}" cy="${(i < 16 ? rnd() * 70 - 15 : -20 - rnd() * 240).toFixed(0)}" r="${(rnd() * 1.2 + 0.5).toFixed(1)}"/>`,
      ).join("");
    }
    $("#stops").innerHTML = STOPS.map((t, i) => {
      const p = P.getPointAtLength(t.f * L),
        a = "middle";
      return `<g class="stop${i === last ? " villa" : ""}" data-i="${i}" tabindex="0" role="button" aria-label="${t.n}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle class="ring" r="${i === last ? 16 : 12}"/><circle class="dot" r="${i === last ? 11 : 7}"/><text class="map-lbl" y="${t.ly}" text-anchor="${a}">${t.s}</text></g>`;
    }).join("");
    const stopEls = [...document.querySelectorAll("#stops .stop")];
    let cur = 0,
      run = 0,
      at = 0;
    const pt = (d) => P.getPointAtLength(Math.max(0, Math.min(L, d)));
    const place = (p) => {
      const d = p * L,
        a = pt(d),
        b = pt(d + 1),
        c = pt(d - 1),
        ang = (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI;
      car.setAttribute(
        "transform",
        `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(1.35) translate(0 -7)`,
      );
      honk.setAttribute(
        "transform",
        `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`,
      );
      PR.style.strokeDashoffset = L * (1 - p);
      stopEls.forEach((el, i) =>
        el.classList.toggle("on", p >= STOPS[i].f - 0.001),
      );
    };
    const puff = () => {
      const a = pt(cur * L - 16),
        c = document.createElementNS(NS, "circle");
      c.setAttribute("class", "puff");
      c.setAttribute("cx", a.x);
      c.setAttribute("cy", a.y - 6);
      c.setAttribute("r", 3);
      c.addEventListener("animationend", () => c.remove());
      $("#puffs").append(c);
    };
    const celebrate = () => {
      if (reduce) return;
      const p = pt(L),
        cols = ["#ffd166", "#ff7a45", "#ff6f9c", "#7fe3e0", "#5fb878"];
      for (let i = 0; i < 14; i++) {
        const g = document.createElementNS(NS, "g");
        g.setAttribute(
          "transform",
          `translate(${p.x} ${p.y}) rotate(${(i * 360) / 14})`,
        );
        g.innerHTML = `<line class="spark" x1="16" x2="24" stroke="${cols[i % 5]}"/>`;
        $("#fx").append(g);
        setTimeout(() => g.remove(), 1000);
      }
    };
    const show = (i) => {
      at = i;
      const t = STOPS[i];
      $("#sstep").textContent = `${i + 1}/${STOPS.length}`;
      $("#sname").textContent = t.n;
      $("#stip").textContent = t.tip;
      stopEls.forEach((el, k) => el.classList.toggle("cur", k === i));
      $("#gas").textContent = i === last ? "Ulang dari awal" : "Gas ke villa!";
      if (i === last) celebrate();
    };
    const drive = (to, tok) =>
      new Promise((res) => {
        const from = cur,
          dur = reduce ? 0 : Math.abs(to - from) * 3400 + 250,
          t0 = performance.now();
        let lp = 0;
        car.classList.add("moving");
        const step = (now) => {
          if (tok !== run) {
            car.classList.remove("moving");
            return res(false);
          }
          const k = dur ? Math.max(0, Math.min(1, (now - t0) / dur)) : 1,
            e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          cur = from + (to - from) * e;
          place(cur);
          if (!reduce && k < 1 && now - lp > 170) {
            puff();
            lp = now;
          }
          if (k < 1) requestAnimationFrame(step);
          else {
            car.classList.remove("moving");
            res(true);
          }
        };
        requestAnimationFrame(step);
      });
    const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
    const goTo = async (i) => {
      const tok = ++run;
      if (await drive(STOPS[i].f, tok)) show(i);
    };
    const gas = async () => {
      const tok = ++run;
      if (at === last) {
        cur = 0;
        place(0);
        show(0);
        await wait(500);
      }
      for (let i = at + 1; i <= last; i++) {
        if (!(await drive(STOPS[i].f, tok)) || tok !== run) return;
        show(i);
        if (i < last) {
          await wait(1100);
          if (tok !== run) return;
        }
      }
    };
    $("#stops").addEventListener("click", (e) => {
      const g = e.target.closest(".stop");
      if (g) goTo(+g.dataset.i);
    });
    $("#stops").addEventListener("keydown", (e) => {
      const g = e.target.closest(".stop");
      if (g && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        goTo(+g.dataset.i);
      }
    });
    $("#gas").addEventListener("click", gas);
    let ht;
    car.addEventListener("click", () => {
      bub.classList.remove("show");
      void bub.getBBox();
      bub.classList.add("show");
      clearTimeout(ht);
      ht = setTimeout(() => bub.classList.remove("show"), 1100);
    });
    place(0);
    show(0);
    // jalan sendiri waktu bagian lokasi pertama kali kelihatan
    if (!reduce && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (es) => {
          if (es.some((x) => x.isIntersecting)) {
            io.disconnect();
            setTimeout(() => {
              if (cur === 0 && run === 0) gas();
            }, 400);
          }
        },
        { threshold: 0.6 },
      );
      io.observe($("#route"));
    }
  }
  // copy address
  $("#copy").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(
        "Rumah Pun Pun, Jl. Lembah Nendeut, Sukagalih, Kec. Megamendung, Kabupaten Bogor, Jawa Barat 16770",
      );
      b.textContent = "✓ Alamat tersalin";
      b.classList.add("ok");
      setTimeout(() => b.classList.remove("ok"), 2200);
    } catch (err) {
      b.textContent = "Gagal salin, pilih teks di atas";
    }
    setTimeout(() => (b.textContent = "Salin alamat"), 2200);
  });
  // panel lokasi: cuaca mini (tap = hujan), tips bergantian
  {
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches,
      wx = $("#wx"),
      rain = $("#wxrain");
    rain.innerHTML = Array.from(
      { length: 26 },
      (_, i) =>
        `<line x1="${(i * 12.7) % 320}" y1="-12" x2="${((i * 12.7) % 320) - 4}" y2="0" style="animation-delay:${((i * 0.137) % 0.9).toFixed(2)}s;animation-duration:${(0.55 + ((i * 7) % 5) * 0.08).toFixed(2)}s"/>`,
    ).join("");
    const setWx = () => {
      const h = new Date(Date.now() + 7 * 36e5).getUTCHours(),
        night = h >= 18 || h < 6,
        wet = wx.classList.contains("rain");
      wx.classList.toggle("day", !night);
      $("#wxt").textContent = (wet ? (night ? 16 : 20) : night ? 18 : 23) + "°";
      $("#wxs").textContent =
        (night ? "Malam" : "Siang") + " · " + (wet ? "hujan, bawa payung" : night ? "berkabut" : "sejuk");
      wx.querySelector(".wx-tap").textContent = wet ? "tap buat reda" : "tap buat hujanin";
    };
    wx.addEventListener("click", () => {
      wx.classList.toggle("rain");
      setWx();
    });
    setWx();
    setInterval(setWx, 60000);
    const TIPS = [
      "Hawa Megamendung dingin kalau malam. Bawa jaket ya!",
      "Kolam ada, jangan lupa baju renang.",
      "Keluar tol di Gadog, lanjut naik ke arah Megamendung.",
      "Isi bensin & e-toll sebelum masuk tol.",
      "Malam tahun baru Puncak padat, berangkat jangan mepet.",
    ];
    let ti = 0;
    const tl = $("#tipline");
    if (!RM)
      setInterval(() => {
        tl.classList.add("out");
        setTimeout(() => {
          ti = (ti + 1) % TIPS.length;
          tl.textContent = TIPS[ti];
          tl.classList.remove("out");
        }, 350);
      }, 4200);
    else tl.textContent = TIPS[0];
    document.querySelectorAll(".facts li").forEach((li) =>
      li.addEventListener("click", () => {
        li.classList.remove("hop");
        void li.offsetWidth;
        li.classList.add("hop");
      }),
    );
  }
  // checklist: barang terbang ke koper
  const ITEMS = [
    "Baju ganti 3 hari",
    "Jaket / hoodie (Puncak dingin)",
    "Baju renang & handuk",
    "Sandal",
    "Obat pribadi",
    "Charger & powerbank",
    "Perlengkapan mandi",
    "Perlengkapan sholat",
    "Payung / jas hujan",
    "KTP / kartu identitas",
    "Speaker bluetooth",
    "Kostum / outfit foto",
  ];
  const ICO = ["👕", "🧥", "🩱", "🩴", "💊", "🔋", "🧴", "📿", "☂️", "🪪", "🔊", "🎭"];
  const done = new Set(
    store.get("yep-check", []).filter((i) => i < ITEMS.length),
  );
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FX = ["#ffd166", "#ff7a45", "#ff6f9c", "#7fe3e0", "#5fb878", "#c6a5ff"];
  $("#pkn").textContent = ITEMS.length;
  $("#check").innerHTML = ITEMS.map(
    (t, i) =>
      `<li><label><input type="checkbox" id="c${i}" ${done.has(i) ? "checked" : ""}><span class="box"><svg viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9"/></svg></span><span class="txt"><span>${t}</span></span><span class="ico" aria-hidden="true">${ICO[i] || "🎒"}</span></label></li>`,
  ).join("");
  {
    // hover item: koper "ngintip" ke arah barang; klik koper: lompat + confetti
    const ck = $("#check"),
      bg = $("#bag");
    ck.addEventListener("pointerover", (e) =>
      bg.classList.toggle("peek", !!e.target.closest("label")),
    );
    ck.addEventListener("pointerleave", () => bg.classList.remove("peek"));
    bg.addEventListener("click", () => {
      bg.classList.remove("boing");
      void bg.getBBox();
      bg.classList.add("boing");
      const r = bg.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height * 0.4, 18, 80);
    });
    if (motion && "IntersectionObserver" in window) {
      ck.classList.add("wait");
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            ck.classList.add("go");
            setTimeout(() => ck.classList.remove("wait", "go"), 1600);
          }),
        { threshold: 0.15 },
      );
      io.observe(ck);
    }
  }
  const bag = $("#bag");
  const bump = (cls) => {
    bag.classList.remove("gulp", "shake");
    void bag.getBBox();
    bag.classList.add(cls);
  };
  // confetti dari titik (x,y) di layar
  const burst = (x, y, n, spread, host) => {
    if (!motion) return;
    const box = host || document.body,
      r = host ? host.getBoundingClientRect() : { left: 0, top: 0 };
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "pt";
      p.style.background = FX[i % FX.length];
      p.style.left = x - r.left + "px";
      p.style.top = y - r.top + "px";
      if (!host) p.classList.add("fixed");
      box.append(p);
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.4,
        d = spread * (0.6 + Math.random() * 0.5);
      p.animate(
        [
          { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
          {
            transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + spread * 0.35}px)) scale(.3)`,
            opacity: 0,
          },
        ],
        {
          duration: 900 + Math.random() * 400,
          easing: "cubic-bezier(.2,.7,.4,1)",
        },
      ).onfinish = () => p.remove();
    }
  };
  let wasFull = done.size === ITEMS.length;
  const pack = (celebrate) => {
    const n = done.size,
      pct = Math.round((n / ITEMS.length) * 100);
    $("#pk").textContent = n;
    $("#pkbar").style.width = pct + "%";
    $("#bagpct").textContent = pct + "%";
    $("#bagfill").style.transform = `translateY(${100 - pct}px)`;
    $("#pkmsg").textContent =
      n === 0
        ? "Tas masih kosong. Yuk mulai packing!"
        : pct < 50
          ? "Lanjut, masih banyak nih."
          : pct < 100
            ? "Dikit lagi, semangat!"
            : "Siap berangkat! Tas udah lengkap.";
    bag.classList.toggle("full", pct === 100);
    if (celebrate && pct === 100 && !wasFull) {
      const r = bag.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 28, 110);
    }
    wasFull = pct === 100;
  };
  const fly = (from) => {
    if (!motion) return bump("gulp");
    const a = from.getBoundingClientRect(),
      b = bag.getBoundingClientRect(),
      dot = document.createElement("i");
    dot.className = "fly";
    dot.style.left = a.left + a.width / 2 + "px";
    dot.style.top = a.top + a.height / 2 + "px";
    document.body.append(dot);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2),
      dy = b.top + b.height * 0.55 - (a.top + a.height / 2);
    dot.animate(
      [
        { transform: "translate(-50%,-50%) scale(1)" },
        {
          transform: `translate(calc(-50% + ${dx * 0.5}px),calc(-50% + ${dy * 0.5 - 120}px)) scale(1.3)`,
          offset: 0.5,
        },
        {
          transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.4)`,
          opacity: 0.6,
        },
      ],
      { duration: 650, easing: "ease-in-out" },
    ).onfinish = () => {
      dot.remove();
      bump("gulp");
    };
  };
  $("#check").addEventListener("change", (e) => {
    const i = +e.target.id.slice(1),
      li = e.target.closest("li");
    if (e.target.checked) {
      done.add(i);
      fly(li.querySelector(".box"));
    } else {
      done.delete(i);
      bump("shake");
    }
    li.classList.remove("pop");
    void li.offsetWidth;
    li.classList.add("pop");
    store.set("yep-check", [...done]);
    pack(true);
  });
  // kosongin tas: tap dua kali biar nggak kepencet
  let rt;
  $("#pkreset").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!done.size) return;
    if (!b.classList.contains("sure")) {
      b.classList.add("sure");
      b.textContent = "Yakin? Tap lagi";
      clearTimeout(rt);
      rt = setTimeout(() => {
        b.classList.remove("sure");
        b.textContent = "Kosongin tas";
      }, 2500);
      return;
    }
    clearTimeout(rt);
    b.classList.remove("sure");
    b.textContent = "Kosongin tas";
    done.clear();
    store.set("yep-check", []);
    document
      .querySelectorAll("#check input")
      .forEach((x) => (x.checked = false));
    bump("shake");
    pack(false);
  });
  pack(false);
  // footer: tulisan bergelombang + kembang api
  {
    const T = $("#gasT"),
      txt = T.textContent;
    T.setAttribute("aria-label", txt);
    let k = 0;
    T.innerHTML = txt
      .split(" ")
      .map(
        (w) =>
          `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="l">${esc(c)}</span>`).join("")}</span>`,
      )
      .join(" ");
    T.querySelectorAll(".l").forEach(
      (l) => (l.style.animationDelay = k++ * 55 + "ms"),
    );
    const foot = $("#foot"),
      sky = $("#sky");
    let s = 5;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 36; i++) {
      const st = document.createElement("i");
      st.className = "st";
      st.style.left = rnd() * 100 + "%";
      st.style.top = rnd() * 100 + "%";
      st.style.animationDelay = (rnd() * 3).toFixed(2) + "s";
      sky.append(st);
    }
    // roket naik dari bawah lalu meledak
    const firework = (x, y) => {
      if (!motion) return;
      const r = foot.getBoundingClientRect(),
        lx = x - r.left,
        ly = y - r.top,
        rk = document.createElement("i");
      rk.className = "rk";
      rk.style.left = lx + "px";
      rk.style.top = r.height + "px";
      sky.append(rk);
      rk.animate(
        [
          { transform: "translate(-50%,0)", opacity: 1 },
          { transform: `translate(-50%,${ly - r.height}px)`, opacity: 0.9 },
        ],
        { duration: 550, easing: "cubic-bezier(.3,.6,.5,1)" },
      ).onfinish = () => {
        rk.remove();
        burst(x, y, 30, 70 + Math.random() * 40, sky);
      };
    };
    foot.addEventListener("click", (e) => {
      if (e.target.closest("button,a")) return;
      firework(e.clientX, e.clientY);
    });
    let auto = null;
    const io =
      "IntersectionObserver" in window && motion
        ? new IntersectionObserver(
            (es) => {
              const vis = es[0].isIntersecting;
              clearInterval(auto);
              if (vis)
                auto = setInterval(() => {
                  const r = foot.getBoundingClientRect();
                  firework(
                    r.left + r.width * (0.15 + Math.random() * 0.7),
                    r.top + r.height * (0.15 + Math.random() * 0.3),
                  );
                }, 1500);
            },
            { threshold: 0.3 },
          )
        : null;
    io && io.observe(foot);
    // tombol: roketnya meluncur dulu, baru scroll ke atas
    $("#totop").addEventListener("click", (e) => {
      const b = e.currentTarget;
      if (!motion) return window.scrollTo({ top: 0 });
      if (b.classList.contains("launch")) return;
      b.classList.add("launch");
      const r = b.getBoundingClientRect();
      burst(r.left + 28, r.bottom, 16, 50);
      setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 450);
      setTimeout(() => b.classList.remove("launch"), 1600);
    });
    // tanggal di-hover: kembang api kecil
    document.querySelectorAll(".foot .fd").forEach((d) =>
      d.addEventListener("pointerenter", () => {
        const r = d.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top, 10, 34);
      }),
    );
  }
  // judul section: huruf jatuh satu-satu pas di-scroll, hover = loncat
  {
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll(".band > .wrap > h2:not(.gas)").forEach((h) => {
      let k = 0;
      h.setAttribute("aria-label", h.textContent);
      h.innerHTML = h.textContent
        .split(" ")
        .map(
          (w) =>
            `<span class="hw2" aria-hidden="true">${[...w]
              .map((c) => `<span class="hl2" style="--k:${k++}">${esc(c)}</span>`)
              .join("")}</span>`,
        )
        .join(" ");
      h.classList.add("ttl");
      h.addEventListener("pointerover", (e) => {
        const l = e.target.closest(".hl2");
        if (!l || RM) return;
        l.classList.remove("bop");
        void l.offsetWidth;
        l.classList.add("bop");
      });
    });
    if (!RM && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            e.target.classList.add("in");
            e.target.parentElement.querySelector(".lead-wait")?.classList.add("in");
          }),
        { threshold: 0.4 },
      );
      document.querySelectorAll("h2.ttl").forEach((h) => {
        h.classList.add("wait");
        h.parentElement.querySelector(".lead")?.classList.add("lead-wait");
        io.observe(h);
      });
    }
    // legend rundown: hover = sorot acara sejenis, klik = kunci sorotan
    const lg = document.querySelector("#rundown .legend"),
      days = $("#days");
    if (lg) {
      let lock = "";
      const show = (k) => {
        days.classList.remove("f-rest", "f-out", "f-meal");
        if (k) days.classList.add("f-" + k);
      };
      lg.querySelectorAll("span").forEach((sp) => {
        const k = sp.className.replace("k-", "");
        sp.dataset.k = k;
        sp.tabIndex = 0;
        sp.setAttribute("role", "button");
        sp.setAttribute("aria-pressed", "false");
        sp.addEventListener("pointerenter", () => show(k));
        sp.addEventListener("pointerleave", () => show(lock));
        const tog = () => {
          lock = lock === k ? "" : k;
          lg.querySelectorAll("span").forEach((o) => {
            o.setAttribute("aria-pressed", String(o.dataset.k === lock));
          });
          show(lock);
        };
        sp.addEventListener("click", tog);
        sp.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            tog();
          }
        });
      });
    }
  }
  // hero: 2027 & pill meta bisa diklik buat kembang api kecil
  {
    const pop = (el, n) => {
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, n, 60);
    };
    const y = $("#y27");
    y.addEventListener("pointerenter", () => pop(y, 16));
    y.addEventListener("click", (e) => {
      e.stopPropagation();
      pop(y, 28);
    });
    document.querySelectorAll(".hero .meta li").forEach((li) =>
      li.addEventListener("click", (e) => {
        e.stopPropagation();
        li.classList.remove("hop");
        void li.offsetWidth;
        li.classList.add("hop");
        pop(li, 14);
      }),
    );
  }
  // HP / layar sentuh: efek :hover ikut jalan pas di-tap.
  // Semua aturan CSS ":hover" diduplikat jadi ".tap", lalu elemen yang disentuh dapet class "tap" sebentar.
  if (matchMedia("(hover: none)").matches) {
    const add = (list, sheet) => {
      [...list].forEach((r) => {
        if (r.cssRules && !r.selectorText) return add(r.cssRules, r);
        if (!r.selectorText || !r.selectorText.includes(":hover")) return;
        const sel = r.selectorText
          .split(",")
          .filter((x) => x.includes(":hover"))
          .map((x) => x.replace(/:hover/g, ".tap"))
          .join(",");
        try {
          sheet.insertRule(`${sel}{${r.style.cssText}}`, sheet.cssRules.length);
        } catch (e) {}
      });
    };
    [...document.styleSheets].forEach((sh) => {
      try {
        const rules = [...sh.cssRules];
        rules.forEach((r) => {
          if (r.cssRules && !r.selectorText) add(r.cssRules, r);
        });
        add(
          rules.filter((r) => r.selectorText),
          sh,
        );
      } catch (e) {}
    });
    let tapped = [],
      tt = 0;
    const clear = () => {
      tapped.forEach((el) => el.classList.remove("tap"));
      tapped = [];
    };
    document.addEventListener(
      "touchstart",
      (e) => {
        clear();
        clearTimeout(tt);
        for (let el = e.target; el && el !== document.body; el = el.parentElement) {
          el.classList.add("tap");
          tapped.push(el);
        }
        tt = setTimeout(clear, 1400);
      },
      { passive: true },
    );
  }
  // data dipakai js/live.js (mode TV, mode tahun baru) & js/estafet.js
  window.YEP = {
    $,
    esc,
    store,
    PEOPLE,
    DAYS,
    START,
    NY,
    END,
    GAMES: GAMES.map((g) => g[0]),
    face,
    NCOL,
    burst: (x, y, n, s) => burst(x, y, n, s),
  };
}
