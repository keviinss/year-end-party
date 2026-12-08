{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const PEOPLE=["Kevin","Rey","Dendi","Nopal","Nazira","Anggi","Aldimas","Andri","Resna","Piyik"];
const NCOL=10; // jumlah warna avatar, didefinisikan di css/style.css (.col-0 … .col-9)
// WIB = UTC+7
const wib=(y,mo,d,h,mi)=>Date.UTC(y,mo,d,h-7,mi||0);
const START=wib(2026,11,31,15),NY=wib(2027,0,1,0),END=wib(2027,0,2,12),ANNOUNCE=wib(2026,10,1,0);
const DAYS=[
{n:"Kamis",d:"31 Des",base:[2026,11,31],ev:[["15.00","21.00","Otw villa Puncak"],["21.00","22.00","Break istirahat villa"],["22.00","22.30","Kumpul briefing","Opening ceremony & open budget"],["22.30","2.00","Prepare BBQ & year end party","MBG I"]]},
{n:"Jum'at",d:"1 Jan",base:[2027,0,1],ev:[["2.00","9.00","Aktivitas bebas (tidur, dll)","","rest"],["9.00","11.30","Sarapan, aktivitas bebas (mandi / renang)","MBG II"],["11.30","13.00","Sholat Jum'at"],["13.00","14.00","Makan siang","MBG III"],["14.00","17.00","Fun game I / acara outdoor","3 jam (outdoor)","out"],["17.00","19.00","Ishoma","MBG IV","rest"],["19.00","21.00","Fun game II","2 jam (indoor)"],["21.00","23.00","Break santai, ngemil, makan dll","","rest"],["23.00","0.00","Renungan malam (tanpa HP)","Deeptalk curhat"]]},
{n:"Sabtu",d:"2 Jan",base:[2027,0,2],ev:[["0.00","9.00","Aktivitas bebas (tidur, dll)"],["9.00","10.00","Sarapan","MBG V"],["10.00","11.30","Prepare checkout"],["11.30","12.00","Sayonara & foto bareng"]]}];
const pm=t=>{const[h,m]=t.split(".").map(Number);return h*60+m};
const fmt=t=>{const[h,m]=t.split(".");return h.padStart(2,"0")+"."+m};
const dur=m=>{const h=Math.floor(m/60),r=m%60;return (h?h+" jam":"")+(h&&r?" ":"")+(r?r+" mnt":"")};
DAYS.forEach(D=>D.ev.forEach(e=>{const s=pm(e[0]);let f=pm(e[1]);if(f<=s)f+=1440;const b=wib(D.base[0],D.base[1],D.base[2],0);e.s=b+s*6e4;e.f=b+f*6e4;e.len=f-s}));
$("#days").innerHTML=DAYS.map((D,i)=>`<article class="day"><header><h3>${D.n}</h3><small>${D.d} ${i?2027:2026}</small></header>${D.ev.map((e,j)=>`<div class="ev ${e[4]||""}" id="e${i}-${j}"><time>${fmt(e[0])}<em>s.d. ${fmt(e[1])}</em></time><div><b>${esc(e[2])}</b><span class="dur">${dur(e.len)}</span>${e[3]?` <span class="tag">${esc(e[3])}</span>`:""}</div></div>`).join("")}</article>`).join("");
const two=n=>String(n).padStart(2,"0");
const tick=()=>{const now=Date.now();let target,lbl,sub,from;
if(now<START){target=START;from=ANNOUNCE;lbl="Menuju keberangkatan";sub="Kamis, 31 Des 2026 · 15.00 WIB otw villa"}
else if(now<NY){target=NY;from=START;lbl="Menuju 2027";sub="Countdown tahun baru, BBQ udah nyala"}
else if(now<END){target=END;from=NY;lbl="Acara lagi berlangsung";sub="Sisa waktu sampai sayonara Sabtu 12.00"}
else{target=now;from=now-1;lbl="Selesai. Sampai jumpa akhir tahun depan!";sub="Terima kasih udah dateng"}
const r=Math.max(0,target-now),t=Math.floor(r/1000);
$("#dd").textContent=Math.floor(t/86400);$("#hh").textContent=two(Math.floor(t%86400/3600));$("#mm").textContent=two(Math.floor(t%3600/60));$("#ss").textContent=two(t%60);
$("#cdl").textContent=lbl;$("#cds").textContent=sub;$("#bar").style.width=Math.min(100,Math.max(0,(now-from)/(target-from)*100))+"%";
DAYS.forEach((D,i)=>D.ev.forEach((e,j)=>{const el=$("#e"+i+"-"+j);el.classList.toggle("now",now>=e.s&&now<e.f);el.classList.toggle("done",now>=e.f)}))};
tick();setInterval(tick,1000);
// stars & tea rows
{let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;$("#stars").innerHTML=Array.from({length:90},()=>`<circle cx="${(rnd()*1200).toFixed(0)}" cy="${(rnd()*380).toFixed(0)}" r="${(rnd()*1.6+.4).toFixed(1)}" opacity="${(rnd()*.6+.3).toFixed(2)}"/>`).join("");
$("#tea").innerHTML=Array.from({length:7},(_,i)=>`<path d="M${-20+i*10} ${560+i*14} C200 ${505+i*14} 380 ${535+i*14} 560 ${555+i*14} S900 ${485+i*14} 1220 ${535+i*14}"/>`).join("")}
// people
$("#pc").textContent=PEOPLE.length;
$("#ppl").innerHTML=PEOPLE.map((p,i)=>`<div class="p"><span class="av col-${i%NCOL}">${esc(p[0])}</span>${esc(p)}</div>`).join("");
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// pengacak tim: default 4 vs 4 + 1 wasit + 1 dokumentasi
let mode="vs",groups=null,timer=null;
const DIVS=["Acara","Logistik","Konsumsi","Dokumentasi"];
const OUT=new Set(store.get("yep-out",[]).filter(p=>PEOPLE.includes(p)));
const active=()=>PEOPLE.filter(p=>!OUT.has(p));
const drawWho=()=>{$("#who").innerHTML=PEOPLE.map(p=>`<button class="chip" data-p="${esc(p)}" aria-pressed="${!OUT.has(p)}">${esc(p)}</button>`).join("")};
// wasit & dokumentasi diambil dulu, sisanya dibagi rata ke Tim A dan Tim B
const plan=ppl=>{const sh=shuffle(ppl);
if(mode==="vs"){if(sh.length<4)return null;const rest=sh.slice(2);
return[{n:"Tim A",c:0,list:rest.filter((_,i)=>i%2===0)},{n:"Tim B",c:1,list:rest.filter((_,i)=>i%2===1)},{n:"Wasit",c:3,role:1,list:[sh[0]]},{n:"Dokumentasi",c:5,role:1,list:[sh[1]]}]}
const names=mode==="div"?DIVS:["Tim A","Tim B","Tim C"];if(sh.length<names.length)return null;
const G=names.map((n,i)=>({n,c:i,list:[]}));sh.forEach((p,i)=>G[i%G.length].list.push(p));return G};
const busy=on=>{$("#shuf").disabled=on;$("#tcopy").disabled=on;$("#shuf").textContent=on?"Mengacak...":"Acak lagi"};
const deal=anim=>{clearInterval(timer);const ppl=active();groups=plan(ppl);const box=$("#teams");
box.className="teams"+(mode==="vs"?" vs":"");
const need=mode==="vs"?4:mode==="div"?DIVS.length:3;
$("#tmsg").textContent=!groups?`Minimal ${need} orang buat format ini, sekarang baru ${ppl.length}.`:mode==="vs"&&ppl.length!==10?`Format idealnya 10 orang. Sekarang ${ppl.length} orang, jadi ${groups[0].list.length} vs ${groups[1].list.length}.`:"";
if(!groups){box.innerHTML="";busy(false);$("#tcopy").disabled=true;return}
box.innerHTML=groups.map(g=>`<div class="team col-${g.c}${g.role?" role":""}"><h4>${g.n}</h4><ol>${g.list.map(()=>`<li class="slot"></li>`).join("")}</ol></div>`).join("");
const slots=[...box.querySelectorAll(".slot")],finals=groups.flatMap(g=>g.list);
if(!anim||matchMedia("(prefers-reduced-motion: reduce)").matches){slots.forEach((s,i)=>{s.textContent=finals[i];s.classList.add("set")});busy(false);return}
// nama berputar acak, lalu berhenti satu per satu
busy(true);const t0=performance.now();
timer=setInterval(()=>{const t=performance.now()-t0;let left=0;
slots.forEach((s,i)=>{if(s.classList.contains("land"))return;if(t>=700+i*160){s.textContent=finals[i];s.classList.add("land","set")}else{s.textContent=ppl[Math.random()*ppl.length|0];left++}});
if(!left){clearInterval(timer);busy(false)}},70)};
$("#who").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const p=b.dataset.p;OUT.has(p)?OUT.delete(p):OUT.add(p);store.set("yep-out",[...OUT]);drawWho();deal(false)});
$("#mode").addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.getAttribute("aria-pressed")==="true")return;mode=b.dataset.m;document.querySelectorAll("#mode button").forEach(x=>x.setAttribute("aria-pressed",x===b));deal(true)});
$("#shuf").addEventListener("click",()=>deal(true));
$("#tcopy").addEventListener("click",async e=>{const b=e.currentTarget;if(!groups)return;
const txt="Pembagian tim YEP Puncak\n"+groups.map(g=>`${g.n}: ${g.list.join(", ")}`).join("\n");
try{await navigator.clipboard.writeText(txt);b.textContent="Tersalin!"}catch(err){b.textContent="Gagal salin"}setTimeout(()=>b.textContent="Salin hasil",2000)});
drawWho();deal(false);$("#shuf").textContent="Acak sekarang";
// games
const ICON={music:'<circle cx="18" cy="40" r="8" fill="#ffd166"/><circle cx="42" cy="34" r="8" fill="#ffd166"/><path d="M24 40V12l26-6v28" stroke="#ffd166" stroke-width="5" fill="none"/>',straw:'<rect x="10" y="20" width="36" height="8" rx="4" transform="rotate(-25 28 24)" fill="#ff7a45"/><rect x="14" y="34" width="36" height="8" rx="4" transform="rotate(-25 32 38)" fill="#7fe3e0"/><circle cx="46" cy="14" r="5" fill="#f3f1e8"/>',wolf:'<circle cx="28" cy="28" r="22" fill="#c6a5ff"/><path d="M14 24l6-14 6 10h4l6-10 6 14-14 18z" fill="#10231c"/>',ball:'<rect x="6" y="14" width="44" height="28" rx="14" fill="#5fb878"/><circle cx="18" cy="28" r="5" fill="#10231c"/><circle cx="38" cy="24" r="3" fill="#10231c"/><circle cx="38" cy="32" r="3" fill="#10231c"/>'};
const GAMES=[["Tebak lagu","Smart TV villa","music","Indoor","Putar potongan lagu, tim paling cepat nebak judul dapat poin."],["Estafet sedotan","Sedotan","straw","Outdoor","Oper barang pakai sedotan di mulut, tim tercepat sampai ujung menang."],["Werewolf","Kartu","wolf","Indoor","Werewolf vs warga. Cocok buat malam sebelum renungan."],["FIFA","Stick, laptop","ball","Indoor","Turnamen gugur 1 lawan 1 atau 2 lawan 2."]];
$("#glist").innerHTML=GAMES.map(g=>`<article class="g"><svg viewBox="0 0 56 56">${ICON[g[2]]}</svg><h3>${g[0]}</h3><p>${g[4]}</p><p><b>Peralatan:</b> ${g[1]}</p><span class="tag">${g[3]}</span></article>`).join("");
// wheel
const WC=["#ffd166","#ff7a45","#c6a5ff","#5fb878"],seg=360/GAMES.length;
const pt=(a,r)=>[Math.sin(a*Math.PI/180)*r,-Math.cos(a*Math.PI/180)*r];
$("#wheel").innerHTML=GAMES.map((g,i)=>{const[a1,b1]=pt(i*seg,100),[a2,b2]=pt((i+1)*seg,100),[tx,ty]=pt((i+.5)*seg,58);return`<path d="M0 0L${a1} ${b1}A100 100 0 0 1 ${a2} ${b2}Z" fill="${WC[i]}" stroke="#0c231d" stroke-width="3"/><text x="${tx}" y="${ty}" fill="#10231c" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="middle" transform="rotate(${(i+.5)*seg} ${tx} ${ty})">${g[0]}</text>`}).join("")+'<circle r="14" fill="#0c231d" stroke="#ffd166" stroke-width="3"/>';
let rot=0,spinning=false;
$("#spin").addEventListener("click",()=>{if(spinning)return;spinning=true;const k=Math.floor(Math.random()*GAMES.length);const want=360-(k+.5)*seg+(Math.random()-.5)*seg*.6;rot+=1440+((want-rot%360)+360)%360;$("#wheel").style.transform=`rotate(${rot}deg)`;$("#wres").textContent="Muter...";
setTimeout(()=>{$("#wres").textContent=GAMES[k][0];spinning=false},matchMedia("(prefers-reduced-motion: reduce)").matches?50:3500)});
// werewolf
const ROLES={"Werewolf":"Bangun tiap malam, pilih satu warga buat dimangsa. Jangan ketahuan!","Peramal":"Tiap malam boleh cek satu orang: werewolf atau bukan.","Pelindung":"Tiap malam pilih satu orang buat dilindungi dari werewolf.","Warga":"Cari werewolf-nya lewat diskusi, voting tiap siang."};
let roles={},seen=new Set();
const redeal=()=>{const n=PEOPLE.length,w=n>=9?2:1,list=[...Array(w).fill("Werewolf"),"Peramal","Pelindung"];while(list.length<n)list.push("Warga");const sh=shuffle(list);roles={};PEOPLE.forEach((p,i)=>roles[p]=sh[i]);seen=new Set();
$("#wcomp").textContent=`Komposisi ${n} pemain: ${w} Werewolf, 1 Peramal, 1 Pelindung, ${n-w-2} Warga.`;drawWolf()};
const drawWolf=()=>{$("#wolf").innerHTML=PEOPLE.map(p=>`<button class="chip${seen.has(p)?" seen":""}" data-p="${esc(p)}">${esc(p)}</button>`).join("")};
$("#wolf").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const p=b.dataset.p;$("#dn").textContent="Peran "+p;$("#dr").textContent=roles[p];$("#dd2").textContent=ROLES[roles[p]];seen.add(p);drawWolf();const d=$("#dlg");d.showModal?d.showModal():d.setAttribute("open","")});
$("#dc").addEventListener("click",()=>{const d=$("#dlg");d.close?d.close():d.removeAttribute("open")});
$("#redeal").addEventListener("click",redeal);redeal();
// budget
const rp=v=>"Rp"+v.toLocaleString("id-ID");
const bud=()=>{const n=+$("#n").value;$("#nv").textContent=n;$("#tot").textContent=rp(n*700000);
const days=Math.max(1,Math.ceil((START-Date.now())/864e5)),wk=Math.max(1,Math.ceil(days/7));
$("#sav").textContent=Date.now()<START?`Kalau nyicil dari sekarang: sekitar ${rp(Math.ceil(700000/wk/1000)*1000)} per minggu selama ${wk} minggu (${days} hari lagi).`:"Estimasi, final dihitung setelah peserta pasti."};
$("#n").addEventListener("input",bud);bud();
// copy address
$("#copy").addEventListener("click",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText("Rumah Pun Pun, Jl. Lembah Nendeut, Sukagalih, Kec. Megamendung, Kabupaten Bogor, Jawa Barat 16770");b.textContent="Alamat tersalin"}catch(err){b.textContent="Gagal salin, pilih teks di atas"}setTimeout(()=>b.textContent="Salin alamat",2200)});
// checklist
const ITEMS=["Baju ganti 3 hari","Jaket / hoodie (Puncak dingin)","Baju renang & handuk","Sandal","Obat pribadi","Charger & powerbank","Perlengkapan mandi","Perlengkapan sholat","Uang cash buat jajan","Stick game / laptop (yang punya)","Speaker bluetooth","Kostum / outfit foto"];
const done=new Set(store.get("yep-check",[]));
$("#check").innerHTML=ITEMS.map((t,i)=>`<li><label><input type="checkbox" id="c${i}" ${done.has(i)?"checked":""}><span>${t}</span></label></li>`).join("");
$("#check").addEventListener("change",e=>{const i=+e.target.id.slice(1);e.target.checked?done.add(i):done.delete(i);store.set("yep-check",[...done])});
}
