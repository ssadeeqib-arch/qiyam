{
// Inside the Qiyam Android app, the phone's own folder (Internal storage/Qiyam) replaces Chrome's storage.
const NAT=(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())?Capacitor.Plugins.Qiyam:null;
const SITE=NAT?'https://ssadeeqib-arch.github.io/qiyam/':''; // recordings and Mushaf pages come from the published site
// Inside the app, the play/pause/next/previous controls and track names the screens give the browser's media session
// go to the phone's own player instead, which shows them on the lock screen and in the notification shade.
if(NAT){
  const H={},ms={_meta:null,_state:'none',setActionHandler(k,f){H[k]=f},setPositionState(){},
    get metadata(){return this._meta},set metadata(v){this._meta=v;try{NAT.media({title:v&&v.title||'Qiyam',artist:v&&v.artist||''}).catch(()=>{})}catch(e){}},
    get playbackState(){return this._state},set playbackState(v){this._state=v}};
  try{Object.defineProperty(navigator,'mediaSession',{value:ms,configurable:true})}catch(e){}
  if(!window.MediaMetadata)window.MediaMetadata=function(o){Object.assign(this,o||{})};
  NAT.addListener('mediaAction',o=>{const a=o&&o.action,f=H[a];plog('button '+a+(f?'':' (no handler)')+' · page '+document.visibilityState);
    if(f)try{f()}catch(e){plog('handler error '+(e&&e.message))}
    if(a==='play')setTimeout(()=>{const els=[...document.querySelectorAll('audio')];const st=window.__qstate?window.__qstate():'';plog('1.5 s after Play: '+st);
      if(window.__qretry)window.__qretry()},1500)});
}
const $=s=>document.querySelector(s);
// A short log of lock-screen button presses and what followed, shown in Downloads → Offline check.
function plog(m){try{const l=JSON.parse(localStorage.getItem('qiyam.plog')||'[]');l.push(new Date().toTimeString().slice(0,8)+' '+m);localStorage.setItem('qiyam.plog',JSON.stringify(l.slice(-40)))}catch(e){}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p3=n=>String(n).padStart(3,'0');
const arDigits=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);

const NAMES="Al-Fatihah|Al-Baqarah|Al-'Imran|An-Nisa|Al-Ma'idah|Al-An'am|Al-A'raf|Al-Anfal|At-Tawbah|Yunus|Hud|Yusuf|Ar-Ra'd|Ibrahim|Al-Hijr|An-Nahl|Al-Isra|Al-Kahf|Maryam|Ta-Ha|Al-Anbiya|Al-Hajj|Al-Mu'minun|An-Nur|Al-Furqan|Ash-Shu'ara|An-Naml|Al-Qasas|Al-'Ankabut|Ar-Rum|Luqman|As-Sajdah|Al-Ahzab|Saba|Fatir|Ya-Sin|As-Saffat|Sad|Az-Zumar|Ghafir|Fussilat|Ash-Shura|Az-Zukhruf|Ad-Dukhan|Al-Jathiyah|Al-Ahqaf|Muhammad|Al-Fath|Al-Hujurat|Qaf|Adh-Dhariyat|At-Tur|An-Najm|Al-Qamar|Ar-Rahman|Al-Waqi'ah|Al-Hadid|Al-Mujadilah|Al-Hashr|Al-Mumtahanah|As-Saff|Al-Jumu'ah|Al-Munafiqun|At-Taghabun|At-Talaq|At-Tahrim|Al-Mulk|Al-Qalam|Al-Haqqah|Al-Ma'arij|Nuh|Al-Jinn|Al-Muzzammil|Al-Muddaththir|Al-Qiyamah|Al-Insan|Al-Mursalat|An-Naba|An-Nazi'at|'Abasa|At-Takwir|Al-Infitar|Al-Mutaffifin|Al-Inshiqaq|Al-Buruj|At-Tariq|Al-A'la|Al-Ghashiyah|Al-Fajr|Al-Balad|Ash-Shams|Al-Layl|Ad-Duha|Ash-Sharh|At-Tin|Al-'Alaq|Al-Qadr|Al-Bayyinah|Az-Zalzalah|Al-'Adiyat|Al-Qari'ah|At-Takathur|Al-'Asr|Al-Humazah|Al-Fil|Quraysh|Al-Ma'un|Al-Kawthar|Al-Kafirun|An-Nasr|Al-Masad|Al-Ikhlas|Al-Falaq|An-Nas".split('|');
const COUNTS=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const S=NAMES.map((n,i)=>({n,c:COUNTS[i]}));

const MP3Q='https://cdn.mp3quran.net/audio/';
const RECITERS=[ // ayah: verse-by-verse files; surah: whole-surah files; t: verse-timing folder (data/timing/...)
  {id:'Alafasy_128kbps',n:'Mishary Rashid Alafasy',sh:'Alafasy',surah:MP3Q+'mishary-alafasy/r1/',t:'alafasy'},
  {id:'asim-luhaidan',n:'Asim Al-Luhaidan',sh:'Asim Al-Luhaidan',surah:MP3Q+'asim-luhaidan/r1/',t:'asim-luhaidan',timed:1},
  {id:'Yasser_Ad-Dussary_128kbps',n:'Yasser Al-Dosari',sh:'Al-Dosari',surah:MP3Q+'yasser-dosari/r1/',t:'yasser-dosari'},
  {id:'abdullah-mousa',n:'Abdullah Al-Musa',sh:'Al-Musa',surah:MP3Q+'abdullah-mousa/r1/',t:'abdullah-mousa',timed:1,size:'about 1.7 GB'}];
const REC=()=>RECITERS.find(r=>r.id===cfg.reciter)||RECITERS[0];
const tmCache={};
function loadTiming(slug,s){const k=slug+'/'+s;
  if(!tmCache[k])tmCache[k]=fetch(abs(`data/timing/${slug}/${p3(s)}.json`)).then(r=>{if(!r.ok)throw new Error('none');return r.json()}).catch(e=>{delete tmCache[k];throw e});
  return tmCache[k]}
const NARR=SITE+'audio/'; // recorded English narration (translation + Ibn Kathir), same site
const AUDIO='https://everyayah.com/data/';
const TBASE='https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/';
const TAFS=[
 {id:'en-tafisr-ibn-kathir',n:'Ibn Kathir',l:'en',g:1},
 {id:'en-tafsir-maarif-ul-quran',n:"Ma'ariful Qur'an — Mufti Muhammad Shafi'",l:'en',g:1},
 {id:'en-tafsir-al-mukhtasar',n:'Al-Mukhtasar (concise)',l:'en'},
 {id:'en-al-jalalayn',n:'Al-Jalalayn',l:'en'},
 {id:'en-tafsir-ibn-abbas',n:"Tanwir al-Miqbas (attributed to Ibn 'Abbas)",l:'en'},
 {id:'en-asbab-al-nuzul-by-al-wahidi',n:'Asbab al-Nuzul — al-Wahidi',l:'en'},
 {id:'ar-tafsir-ibn-kathir',n:'تفسير ابن كثير — Ibn Kathir (Arabic)',l:'ar',g:1},
 {id:'ar-tafseer-al-saddi',n:'تفسير السعدي — al-Sa\'di (Arabic)',l:'ar',g:1},
 {id:'ar-tafsir-al-tabari',n:'تفسير الطبري — al-Tabari (Arabic)',l:'ar'},
 {id:'ar-tafseer-al-qurtubi',n:'تفسير القرطبي — al-Qurtubi (Arabic)',l:'ar'},
 {id:'ar-tafsir-al-baghawi',n:'تفسير البغوي — al-Baghawi (Arabic)',l:'ar'}];
const TAF=id=>TAFS.find(t=>t.id===id)||TAFS[0];
const PRESETS=[['Whole Quran — recite onward','1','onward'],['Al-Fatihah','1'],['Ayat al-Kursi','2:255'],['End of Al-Baqarah','2:285-286'],['Al-Kahf 1–10','18:1-10'],['Al-Mulk','67'],['Last ten surahs','105-114']];

function skyNow(){ // the header sky follows the hour of the night prayer
  const h=new Date().getHours(),k=h>=21||h<4?'night':h<7?'fajr':h<16?'day':h<19?'maghrib':'isha';
  if(document.documentElement.dataset.sky!==k){document.documentElement.dataset.sky=k;const m=document.querySelector('meta[name=theme-color]');if(m)m.content={night:'#100f4a',fajr:'#26267a',day:'#1d3fd0',maghrib:'#2e2685',isha:'#16155e'}[k]}
}
skyNow();setInterval(skyNow,5*60*1000);
const store={get(k,d){try{const v=localStorage.getItem('qiyam.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('qiyam.'+k,JSON.stringify(v))}catch(e){}}};
const DEF={v:2,end:'loop',reciter:RECITERS[0].id,mode:'ar',reps:1,rounds:2,gap:0.6,speed:1,chain:false,follow:true,tafsir:TAFS[0].id,ar:34,showEn:true,hide:false,theme:'auto'};
const cfg=Object.assign({},DEF,store.get('cfg',{}));
if(!store.get('arReset1',0)){cfg.ar=DEF.ar;store.set('cfg',cfg);store.set('arReset1',1)} // Focus text back to its normal size (Dec 2026)
if(cfg.v!==2){cfg.end=cfg.rounds===0?'loop':cfg.rounds>1?'times':'stop';if(cfg.rounds<2)cfg.rounds=2;cfg.reps=1;cfg.v=2;try{localStorage.setItem('qiyam.cfg',JSON.stringify(cfg))}catch(e){}}
const save=()=>store.set('cfg',cfg);
// Repeat stays on until you change it: an old "play it again" (twice in total) becomes "repeat until I stop".
if(!cfg.cont){cfg.cont=1;if(cfg.end==='times'&&cfg.rounds<=2)cfg.end='loop';save()}
let mem=store.get('mem',{});
let sets=store.get('sets',[]),groups=store.get('groups',['My focus sets']);
sets.forEach(x=>{if(!x.g)x.g=groups[0]||'My focus sets'});
let focus=[],focusQ='',meta={},view='home';

/* ---------- toast ---------- */
let tt=0;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}

/* ---------- parsing ---------- */
const norm=s=>s.toLowerCase().replace(/^(al|an|ar|as|at|ash|adh|az|ad)[- ]/,'').replace(/[^a-z]/g,'');
const NORMS=NAMES.map(norm);
function findSurah(name){const k=norm(name);if(!k)return 0;let i=NORMS.indexOf(k);if(i<0)i=NORMS.findIndex(n=>n.startsWith(k));if(i<0&&k.length>3)i=NORMS.findIndex(n=>n.includes(k));return i+1}
function parseFocus(q){
  const refs=[],seen=new Set(),errs=[];
  const add=(s,a)=>{const k=s+':'+a;if(!seen.has(k)){seen.add(k);refs.push([s,a])}};
  const okS=s=>s>=1&&s<=114;
  for(let raw of q.split(/[,;\n]+/)){
    let t=raw.trim().replace(/[–—]/g,'-');if(!t)continue;
    const nm=t.match(/^([a-z'\- ]*[a-z])\s*(\d{1,3})?(?:\s*-\s*(\d{1,3}))?$/i);
    if(nm){const s=findSurah(nm[1]);if(!s){errs.push(raw.trim());continue}t=nm[2]?`${s}:${nm[2]}${nm[3]?'-'+nm[3]:''}`:String(s)}
    t=t.replace(/\s+/g,'');
    let m;
    if((m=t.match(/^(\d{1,3}):(\d{1,3})-(\d{1,3}):(\d{1,3})$/))){
      const [s1,a1,s2,a2]=m.slice(1).map(Number);
      if(!okS(s1)||!okS(s2)||s2<s1||a1<1||a1>S[s1-1].c||a2<1||a2>S[s2-1].c||(s1===s2&&a2<a1)){errs.push(raw.trim());continue}
      for(let s=s1;s<=s2;s++)for(let a=(s===s1?a1:1);a<=(s===s2?a2:S[s-1].c);a++)add(s,a);
    }else if((m=t.match(/^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/))){
      const s=+m[1],a=+m[2],b=m[3]?+m[3]:a;
      if(!okS(s)||a<1||b<a||b>S[s-1].c){errs.push(raw.trim());continue}
      for(let x=a;x<=b;x++)add(s,x);
    }else if((m=t.match(/^(\d{1,3})(?:-(\d{1,3}))?$/))){
      const s=+m[1],e=m[2]?+m[2]:s;
      if(!okS(s)||!okS(e)||e<s){errs.push(raw.trim());continue}
      for(let x=s;x<=e;x++)for(let a=1;a<=S[x-1].c;a++)add(x,a);
    }else errs.push(raw.trim());
  }
  return {refs,errs};
}
function describe(refs){
  const parts=[];let i=0;
  while(i<refs.length){const [s,a]=refs[i];let j=i;while(j+1<refs.length&&refs[j+1][0]===s&&refs[j+1][1]===refs[j][1]+1)j++;
    const b=refs[j][1];parts.push(a===1&&b===S[s-1].c?S[s-1].n:`${S[s-1].n} ${a}${b>a?'–'+b:''}`);i=j+1}
  return parts.length>3?parts.slice(0,3).join(' · ')+` · +${parts.length-3} more`:parts.join(' · ');
}

/* ---------- data ---------- */
const sCache={};
const QAPI='https://api.alquran.cloud/v1/quran/';
let fullP=null; // whole Quran text + translation, kept for offline use
function loadFull(){
  if(!fullP)fullP=Promise.all(['quran-uthmani','en.sahih'].map(e=>fetch(QAPI+e).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})))
    .then(([a,e])=>({a:a.data.surahs,e:e.data.surahs})).catch(err=>{fullP=null;throw err});
  return fullP;
}
function loadSurah(s){
  if(!sCache[s])sCache[s]=fetch(`https://api.alquran.cloud/v1/surah/${s}/editions/quran-uthmani,en.sahih`)
    .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
    .then(j=>{const d=j.data;const a=d.find(x=>x.edition.identifier==='quran-uthmani')||d[0];const e=d.find(x=>x.edition.identifier==='en.sahih')||d[1];
      return {name:a.name,ar:a.ayahs.map(x=>x.text),en:e.ayahs.map(x=>x.text)}})
    .catch(()=>loadFull().then(f=>({name:f.a[s-1].name,ar:f.a[s-1].ayahs.map(x=>x.text),en:f.e[s-1].ayahs.map(x=>x.text)})))
    .catch(err=>{delete sCache[s];throw err});
  return sCache[s];
}
function stripBism(s,a,t){
  if(a!==1||s===1||s===9)return t;
  const w=t.split(' ');
  return w[0].replace(/[ً-ٰٟۖ-ۭ]/g,'').startsWith('بسم')&&w.length>4?w.slice(4).join(' '):t;
}
const tCache={};
function cleanT(t){if(!t)return '';t=t.replace(/<br\s*\/?>|<\/p>|<\/h\d>/gi,'\n');const d=new DOMParser().parseFromString(t,'text/html');return (d.body.textContent||'').replace(/\r/g,'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()}
const tSurah={};
function tafSurah(id,s){ // a whole surah's tafsir in one file: used offline and for downloads
  const k=id+'/'+s;
  if(!tSurah[k])tSurah[k]=fetch(`${TBASE}${id}/${s}.json`).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
    .then(d=>{const m={};(Array.isArray(d)?d:(d.ayahs||[])).forEach((x,i)=>m[+(x.ayah||i+1)]=cleanT(x.text||''));return m}).catch(e=>{delete tSurah[k];throw e});
  return tSurah[k];
}
function tafRaw(id,s,a){
  const k=id+'/'+s+'/'+a;
  if(!(k in tCache))tCache[k]=fetch(`${TBASE}${id}/${s}/${a}.json`).then(r=>{if(r.status===404)return {text:''};if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>cleanT(j.text))
    .catch(()=>tafSurah(id,s).then(m=>m[a]||'')).catch(e=>{delete tCache[k];throw e});
  return tCache[k];
}
async function getTafsir(id,s,a){
  let t=await tafRaw(id,s,a),from=a;
  if(!t&&TAF(id).g){for(let x=a-1;x>=Math.max(1,a-25);x--){const u=await tafRaw(id,s,x);if(u){t=u;from=x;break}}}
  if(t){for(let x=from-1;x>=Math.max(1,from-60);x--){if(await tafRaw(id,s,x)===t)from=x;else break}} // one passage covers several verses
  return {t,from};
}
let ikIdx=null;
const loadIk=()=>ikIdx||(ikIdx=fetch(NARR+'tafsir-ik/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>{ikIdx=null;return {}}));
async function ikFile(id,s,a){
  if(id!=='en-tafisr-ibn-kathir')return null;
  const g=((await loadIk())[s]||[]).find(([x,y])=>a>=x&&a<=y);
  return g?{url:`${NARR}tafsir-ik/${p3(s)}_${p3(g[0])}.mp3`,from:g[0],to:g[1]}:null;
}

/* ---------- rendering ---------- */
const ICON={
  play:'<svg class="ico" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
  pause:'<svg class="ico" viewBox="0 0 24 24"><path d="M7 4v16M17 4v16" stroke-width="3.2"/></svg>',
  check:'<svg class="ico" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  speak:'<svg class="ico" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>'};
let renderTok=0;
async function render(){
  const tok=++renderTok,list=$('#list');
  if(!focus.length){list.innerHTML='';summary();return}
  list.innerHTML='<p class="msg">Loading verses…</p>';
  const ss=[...new Set(focus.map(r=>r[0]))];
  try{const ds=await Promise.all(ss.map(loadSurah));ss.forEach((s,i)=>meta[s]=ds[i])}
  catch(e){if(tok!==renderTok)return;list.innerHTML='<p class="msg">The verses could not be loaded. Please check your internet connection.<br><br><button class="btn pri" id="retry">Try again</button></p>';$('#retry').onclick=render;return}
  if(tok!==renderTok)return;
  const T=TAF(cfg.tafsir);let prev=0;
  list.innerHTML=focus.map(([s,a],i)=>{
    const m=meta[s];let h='';
    if(s!==prev){h+=`<div class="surahHead"><div class="ar" lang="ar">${esc(m.name)}</div><div class="en">${s}. ${esc(S[s-1].n)} · ${S[s-1].c} verses</div></div>`;prev=s}
    if(a===1&&s!==1&&s!==9)h+='<div class="bism" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
    const w=stripBism(s,a,m.ar[a-1]).split(' ');
    const k=s+':'+a;
    return h+`<article class="v" id="v${i}" data-i="${i}">
      <div class="vh"><span class="ref">${k}</span><span class="sp"></span>
      <button class="ib vplay" aria-label="Play from ${k}">${ICON.play}</button>
      <button class="ib mem" aria-pressed="${!!mem[k]}" aria-label="Mark ${k} as memorised">${ICON.check}</button></div>
      <p class="arT" lang="ar" dir="rtl"><span class="w1">${esc(w[0])}</span> <span class="rest">${esc(w.slice(1).join(' '))}</span> <span class="num">${arDigits(a)}</span></p>
      <p class="enT">${esc(m.en[a-1])}</p>
      <details class="tf"><summary>Tafsir — <span class="tfn">${esc(T.n)}</span></summary><div class="tfb"></div></details>
    </article>`}).join('');
  if(playing||steps.length)mark(curVerse(),false);
  summary();
}
function summary(){
  if(!focus.length){$('#ftitle').textContent='Nothing chosen yet';$('#fsub').textContent='Tap “Add verses” to build your focus list.';$('#fmeter').style.width='0';return}
  $('#ftitle').textContent=FL.items.length>1&&FL.active==='all'?`Whole list · ${FL.items.length} parts`:(describe(focus)||'—');
  const n=focus.length,d=focus.filter(([s,a])=>mem[s+':'+a]).length;
  $('#fsub').textContent=`${n} verse${n===1?'':'s'} · ${d} memorised`;
  $('#fmeter').style.width=(n?d/n*100:0)+'%';
}
async function fillTafsir(card){
  const box=card.querySelector('.tfb'),[s,a]=focus[+card.dataset.i],T=TAF(cfg.tafsir);
  if(box.dataset.k===T.id)return;box.dataset.k=T.id;
  card.querySelector('.tfn').textContent=T.n;
  box.innerHTML='<p class="tfnote">Loading tafsir…</p>';
  try{
    const {t,from}=await getTafsir(T.id,s,a);
    if(box.dataset.k!==T.id)return;
    if(!t){box.innerHTML=`<p class="tfnote">${T.id.includes('asbab')?'Al-Wahidi records no occasion of revelation for this verse.':'No commentary is available for this verse in this source.'} Try another tafsir from the menu above.</p>`;return}
    box.innerHTML=(from!==a?`<p class="tfnote">This commentary explains a passage that begins at verse ${s}:${from}.</p>`:'')+
      `<div class="tfacts"><button class="btn tfspeak">${ICON.speak} Listen</button><span class="tfsrc"></span></div><div class="tft" lang="${T.l}"></div>`;
    box.querySelector('.tft').textContent=t;
    ikFile(T.id,s,a).then(f=>{const n=box.querySelector('.tfsrc');if(n)n.textContent=f?'Narrated recording':'Read by your phone’s voice'});
  }catch(e){box.dataset.k='';box.innerHTML='<p class="tfnote">The tafsir could not be loaded. Check your connection, then close and reopen this section.</p>'}
}
function setTafsirAll(){
  document.querySelectorAll('.v').forEach(c=>{c.querySelector('.tfn').textContent=TAF(cfg.tafsir).n;const b=c.querySelector('.tfb');b.dataset.k='';b.innerHTML='';if(c.querySelector('.tf').open)fillTafsir(c)});
}

/* ---------- focus ---------- */
function applyFocus(q,quiet,keepList){
  const {refs,errs}=parseFocus(q);
  if(errs.length){$('#err').textContent=`I could not read: ${errs.join(', ')}. Use forms like 2:255, 2:1-5, 67 or Mulk.`;if(!refs.length)return false}else $('#err').textContent='';
  if(!refs.length){$('#err').textContent='Please enter at least one verse.';return false}
  if(refs.length>1500){$('#err').textContent='That is more than 1,500 verses. To recite the whole Quran, tap “Whole Quran — recite onward” below.';return false}
  stop();
  focus=refs;focusQ=q.trim();$('#q').value='';store.set('focus',focusQ);
  if(!keepList){FL.items=flParts(focusQ);FL.active='all';flSave()}flRender();
  try{history.replaceState(null,'','#f='+encodeURIComponent(focusQ))}catch(e){}
  steps=[];idx=0;round=0;status();
  render();
  closeSheets();if(view!=='home')setView('home');
  if(!quiet)setTimeout(()=>window.scrollTo({top:0,behavior:'smooth'}),50);
  return true;
}
function setRefs(q){try{return parseFocus(q).refs}catch(e){return []}}
function setProgress(q){const r=setRefs(q);const d=r.filter(([a,b])=>mem[a+':'+b]).length;return {n:r.length,d}}
function renderChips(){
  const quick=sets.slice(0,8).map((x,i)=>`<button class="chip" data-q="${esc(x.q)}">${esc(x.name)}</button>`).join('');
  const pres=PRESETS.map(([n,q,e])=>`<button class="chip preset" data-q="${esc(q)}"${e?` data-endmode="${e}"`:''}>${esc(n)}</button>`).join('');
  $('#chips').innerHTML=quick+pres;
  $('#sheetChips').innerHTML=pres;
  $('#suggest').innerHTML=PRESETS.map(([n,q,e])=>`<div class="setrow"><div class="si"><b>${esc(n)}</b><span>${e==='onward'?'Al-Fatihah through to An-Nas, recited onward':esc(describe(setRefs(q)))}</span></div><button class="rb pri" data-play="${esc(q)}"${e?` data-endmode="${e}"`:''}>Play</button><button class="rb" data-q="${esc(q)}"${e?` data-endmode="${e}"`:''}>Open</button></div>`).join('');
  renderSaved();
}
function renderSaved(){
  const gs=groups.slice();sets.forEach(x=>{if(!gs.includes(x.g))gs.push(x.g)});
  $('#groups').innerHTML=gs.map((g,gi)=>{
    const items=sets.map((x,i)=>({x,i})).filter(o=>o.x.g===g);
    return `<div class="card grp"><div class="gh"><h3>${esc(g)}</h3><small>${items.length} set${items.length===1?'':'s'}</small><button class="gmenu" data-gmenu="${gi}" aria-label="Options for ${esc(g)}">⋯</button></div>
      <div class="rowmore" id="gm${gi}"><input type="text" value="${esc(g)}" aria-label="Rename group" data-grename="${gi}" style="flex:1;min-height:40px;border-radius:12px;border:1px solid var(--line);background:var(--bg);padding:0 10px;font-size:15px"><button class="rb" data-gsave="${gi}">Rename</button><button class="rb" data-gdel="${gi}">Delete group</button></div>
      ${items.length?items.map(({x,i})=>{const pr=setProgress(x.q);return `<div class="setrow"><div class="si"><b>${esc(x.name)}</b><span>${describe(setRefs(x.q))===x.name?'':esc(describe(setRefs(x.q)))+' · '}${pr.n} verse${pr.n===1?'':'s'} · ${pr.d} memorised</span><div class="mini"><i style="width:${pr.n?pr.d/pr.n*100:0}%"></i></div></div><button class="rb pri" data-play="${esc(x.q)}">Play</button><button class="rb" data-q="${esc(x.q)}">Open</button><button class="gmenu" data-smenu="${i}" aria-label="More for ${esc(x.name)}">⋯</button></div>
        <div class="rowmore" id="sm${i}"><select data-move="${i}" aria-label="Move to group">${gs.map(o=>`<option${o===g?' selected':''}>${esc(o)}</option>`).join('')}</select><button class="rb" data-sdel="${i}">Delete</button></div>`}).join(''):'<p class="empty">Nothing here yet. Save a focus from the Focus page and choose this group.</p>'}</div>`}).join('');
  groups=gs;store.set('groups',groups);
}

/* ---------- player ---------- */
const au=new Audio(),pre=new Audio();au.preload='auto';pre.preload='auto';
const synth=window.speechSynthesis||null;
let steps=[],idx=0,round=0,playing=false,ptok=0,timer=0,lastTf='',unlocked=false;
function buildSteps(){
  const out=[],m=cfg.mode,rec=m.startsWith('ar'),en=m.includes('en'),tf=m.includes('tf');
  focus.forEach(([s,a],i)=>{
    if(rec&&a===1&&s!==1&&s!==9)out.push({t:'bism',i});
    if(rec)for(let k=0;k<cfg.reps;k++)out.push({t:'ar',i,k});
    if(en)for(let k=0;k<(rec?1:cfg.reps);k++)out.push({t:'en',i,k});
    if(tf)out.push({t:'tf',i});
    if(rec&&cfg.chain&&i>0)for(let j=0;j<=i;j++)out.push({t:'ar',i:j,ch:1});
  });
  return out;
}
const curVerse=()=>steps[idx]?steps[idx].i:0;
const urlFor=st=>{const [s,a]=focus[st.i];if(st.t!=='en'&&REC().timed)return REC().surah+p3(s)+'.mp3';if(st.t==='bism')return AUDIO+cfg.reciter+'/001001.mp3';return st.t==='en'?NARR+'en/'+p3(s)+p3(a)+'.mp3':AUDIO+cfg.reciter+'/'+p3(s)+p3(a)+'.mp3'};
function status(){
  const st=steps[idx];
  if(!st||!focus.length){$('#pnow').textContent=focus.length?describe(focus):'Ready';$('#pdet').textContent=playing?'':planText();$('#prog').style.width='0';$('#ptime').textContent='';return}
  const [s,a]=focus[st.i],rd=cfg.end==='times'?`time ${round+1} of ${cfg.rounds}`:cfg.end==='loop'?`time ${round+1} · until you stop`:cfg.end==='onward'?'reciting onward':'once through';
  $('#pnow').textContent=`${S[s-1].n} ${s}:${a}`;
  try{mFollow(s,a)}catch(e){}
  $('#pdet').textContent=st.t==='tf'?`Tafsir — ${TAF(cfg.tafsir).n}${st.rec===1?' · narrated':st.rec===0?' · phone voice':''} · ${rd}`:st.ch?`Linking verses · ${rd}`:
    st.t==='en'?`Translation${cfg.mode==='en'||cfg.mode==='en-tf'?` ${st.k+1} of ${cfg.reps}`:''} · ${rd}`:
    st.t==='bism'?`Bismillah · ${REC().n}`:
    `${REC().n}${cfg.reps>1?` · ${st.k+1} of ${cfg.reps}`:''} · ${rd}`;
  if(st.t!=='tf'||st.rec!==1){fProg();$('#ptime').textContent=''}
}
// The bar follows the recitation smoothly: finished steps plus how far into the current verse the audio is.
function fProg(){
  const st=steps[idx];if(!st||!steps.length)return;
  if(st.t==='tf'&&st.rec===1)return;            // narrated tafsir shows its own time (below)
  let f=0;
  if(playing&&!au.paused&&au.duration){
    if(seg&&seg.start!=null&&seg.end>seg.start)f=(au.currentTime-seg.start)/(seg.end-seg.start);
    else if(!seg)f=au.currentTime/au.duration;
  }
  f=Math.max(0,Math.min(1,f||0));
  $('#prog').style.width=((idx+f)/steps.length*100).toFixed(2)+'%';
}
function planText(){
  const each=cfg.reps>1?`Each verse ${cfg.reps} times`:'Straight through';
  const end={stop:'then stop',times:`whole selection ${cfg.rounds} times`,loop:'repeat until you stop',onward:'then continue onward'}[cfg.end];
  return `${each} · ${end} · press play`;
}
function mark(i,scroll=true){
  document.querySelectorAll('.v.now').forEach(c=>c.classList.remove('now'));
  const c=document.getElementById('v'+i);if(!c)return;c.classList.add('now');
  if(scroll&&cfg.follow){const r=c.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-150)c.scrollIntoView({behavior:'smooth',block:'center'})}
}
let vpOn=null;
function setPlayIcon(){heroIcon();syncBars();$('#bPlay').innerHTML=playing?ICON.pause:ICON.play;$('#bPlay').setAttribute('aria-label',playing?'Pause':'Play');
  const nb=playing?document.querySelector(`#v${curVerse()} .vplay`):null;
  if(vpOn&&vpOn!==nb)vpOn.innerHTML=ICON.play;if(nb&&nb!==vpOn)nb.innerHTML=ICON.pause;vpOn=nb;
  if('mediaSession' in navigator)navigator.mediaSession.playbackState=playing?'playing':'paused';try{keepAwakeAudio()}catch(e){}}
function unlock(){if(synth&&!unlocked){try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;synth.speak(u)}catch(e){}unlocked=true}}
function runStep(){
  clearTimeout(timer);const tok=++ptok,st=steps[idx];
  if(!st){stop();return}
  mark(st.i);status();setPlayIcon();media(st);
  if(st.t==='tf'){au.pause();doTafsir(st,tok);return}
  if(synth)synth.cancel();
  seg=null;
  if(st.t!=='en'&&REC().timed){playSeg(st,tok);return}
  au.src=urlFor(st);au.playbackRate=cfg.speed;
  const p=au.play();if(p)p.catch(e=>{if(e&&e.name==='NotAllowedError'&&tok===ptok&&playing){playing=false;setPlayIcon();toast('Tap play to start the audio.')}});
  const nx=steps.slice(idx+1).find(x=>x.t!=='tf');if(nx){const u=urlFor(nx);if(pre.src!==u&&u!==au.src)pre.src=u}
}
// Whole-surah reciters (Sheikh Asim): play one verse out of the surah file using its verse timings.
let seg=null,warnedTiming=false,segTm=null;
// If the next verse starts where this one ends in the same recording, keep playing and just move the highlight on.
function flowSeg(){
  if(!flows(idx)||!segTm||!segTm.tm)return false;
  const st=steps[idx],nx=steps[idx+1],R=REC();
  const [s]=focus[st.i],[s2,a2]=focus[nx.i];
  if(s2!==s||segTm.key!==R.t+'/'+s)return false;
  const span=nx.t==='bism'?segTm.tm.b:segTm.tm.v[a2-1];
  if(!span||Math.abs(span[0]-seg.end)>0.6)return false;
  clearTimeout(timer);idx++;const tok=++ptok;
  mark(nx.i);status();setPlayIcon();media(nx);
  seg={start:span[0],end:span[1],tok};fProg();return true;
}
async function playSeg(st,tok){
  const [s,a]=focus[st.i],R=REC();let tm=null;
  try{tm=await loadTiming(R.t,s)}catch(e){}
  if(tok!==ptok)return;
  const span=tm&&(st.t==='bism'?tm.b:tm.v[a-1]);
  if(!span){
    if(st.t==='bism'&&tm){advance(tok);return}
    if(!warnedTiming){warnedTiming=true;toast(`Verse timings for ${R.sh} in this surah are not ready yet — playing Alafasy for these verses.`)}
    au.src=AUDIO+'Alafasy_128kbps/'+(st.t==='bism'?'001001':p3(s)+p3(a))+'.mp3';au.playbackRate=cfg.speed;au.play().catch(()=>{});return}
  segTm={key:R.t+'/'+s,tm};
  const url=R.surah+p3(s)+'.mp3';au.playbackRate=cfg.speed;
  const go=()=>{if(tok!==ptok)return;au.currentTime=span[0];seg={start:span[0],end:span[1],tok};au.play().catch(e=>{if(e&&e.name==='NotAllowedError'&&tok===ptok&&playing){playing=false;setPlayIcon();toast('Tap play to start the audio.')}})};
  if(au.getAttribute('src')===url&&au.readyState>=1)go();
  else{au.src=url;au.addEventListener('loadedmetadata',go,{once:true})}
}
let fPz=null,fPzKey='';
setInterval(()=>{
  if(seg&&playing&&!au.paused){
    if(au.currentTime>=seg.end){if(seg.tok===ptok&&flowSeg())return;const t=seg.tok;seg=null;au.pause();advance(t);return}
    const st=steps[idx];if(st&&REC().timed){const s=focus[st.i][0],k=REC().t+s;if(k!==fPzKey){fPzKey=k;fPz=null;loadPauses(REC().t).then(all=>{if(fPzKey===k)fPz=all[s]||[]})}if(fPz)skipSilence(au,fPz)}
  }
},50);
/* Self-healing playback: if the connection drops or the stream stalls, reconnect and carry on from the same moment. */
function healer(el,{active,onGiveUp}){
  let tries=0,lastT=-1,lastMove=Date.now(),busy=false,okSince=0;
  const recover=()=>{
    if(busy||!active())return;
    if(tries>=4){tries=0;onGiveUp();return}
    tries++;busy=true;const pos=el.currentTime||0,src=el.getAttribute('src');
    if(!navigator.onLine){const u=el.currentSrc||el.src;(NAT?NAT.has({url:u}).then(r=>r.has):caches.match(u,{ignoreVary:true,ignoreSearch:true})).then(h=>{
      if(h)toast('Reconnecting…');else toast('This recording is not saved on your phone, and there is no internet. Open Downloads to save everything.')}).catch(()=>{})}
    else toast('Connection interrupted — reconnecting…');
    setTimeout(()=>{busy=false;if(!active()||el.getAttribute('src')!==src)return;lastMove=Date.now();
      el.addEventListener('loadedmetadata',()=>{try{el.currentTime=pos}catch(e){}el.play().catch(()=>{})},{once:true});
      el.load();},1500*tries);
  };
  el.addEventListener('timeupdate',()=>{if(el.currentTime!==lastT){lastT=el.currentTime;lastMove=Date.now();if(tries&&!okSince)okSince=Date.now();if(okSince&&Date.now()-okSince>20000){tries=0;okSince=0}}});
  el.addEventListener('playing',()=>{lastMove=Date.now()});
  el.addEventListener('emptied',()=>{lastMove=Date.now()});
  setInterval(()=>{if(active()&&!el.paused&&!el.ended&&el.readyState<3&&Date.now()-lastMove>15000)recover()},3000);
  window.addEventListener('online',()=>{if(active()&&(el.paused||el.readyState<3)){tries=0;recover()}});
  return {recover};
}
const auHeal=healer(au,{active:()=>playing&&!!au.getAttribute('src'),onGiveUp:()=>{pause();toast('The connection could not be restored. Tap play to try again — you will continue from this verse.')}});
let manual=null;
function resetManual(){if(manual){manual.reset();manual=null}}
au.addEventListener('timeupdate',()=>{if(seg&&playing&&!au.paused&&au.currentTime>=seg.end){const t=seg.tok;seg=null;au.pause();advance(t)}});
au.addEventListener('ended',()=>{if(manual&&manual.tok===ptok){resetManual();return}seg=null;advance(ptok)});
au.addEventListener('error',()=>{
  if(manual&&manual.tok===ptok){const m=manual;manual=null;m.fallback();return}
  if(!playing||!au.getAttribute('src'))return;
  const st=steps[idx],tok=ptok;
  if(st&&st.t==='en'){const [s,a]=focus[st.i];speak(meta[s].en[a-1],'en',()=>advance(tok),()=>tok===ptok&&playing);return}
  if(st&&st.t==='tf'){st.rec=0;status();speakTafsir(st,tok);return}
  auHeal.recover()});
au.addEventListener('timeupdate',()=>{const st=steps[idx];if(playing&&st&&!(st.t==='tf'&&st.rec===1))fProg();if(!playing||!st||st.t!=='tf'||!au.duration)return;
  $('#prog').style.width=(au.currentTime/au.duration*100)+'%';$('#ptime').textContent=fmt(au.currentTime)+' / '+fmt(au.duration)});
const fmt=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
$('.prog').addEventListener('click',e=>{
  const st=steps[idx];if(!st||st.t!=='tf'||st.rec!==1||!au.duration)return;
  const r=e.currentTarget.getBoundingClientRect();au.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*au.duration});
// Moving from one verse of the selection to the next flows on with no pause, like continuous recitation.
// A short breath stays only between repeats of the same verse, when the selection starts again, and around translation/tafsir.
function flows(i){
  const a=steps[i],b=steps[i+1];
  if(!a||!b||a.ch||b.ch)return false;
  const rec=x=>x.t==='ar'||x.t==='bism';
  return rec(a)&&rec(b)&&(a.t==='bism'||a.i!==b.i);
}
function advance(tok){
  if(tok!==ptok||!playing)return;
  const flow=flows(idx);
  idx++;
  if(idx>=steps.length){
    round++;
    if(cfg.end==='loop'||(cfg.end==='times'&&round<cfg.rounds)){idx=0;lastTf=''}
    else if(cfg.end==='onward'){goOnward(tok);return}
    else{stop(true);return}
  }
  if(flow){runStep();return}
  timer=setTimeout(()=>{if(tok===ptok&&playing)runStep()},cfg.gap*1000);
}
function doTafsir(st,tok){
  const [s,a]=focus[st.i],T=TAF(cfg.tafsir);
  ikFile(T.id,s,a).then(f=>{
    if(tok!==ptok)return;
    if(!f){speakTafsir(st,tok);return}
    const key=T.id+s+':'+f.from;if(key===lastTf){advance(tok);return}
    lastTf=key;st.rec=1;status();if(synth)synth.cancel();
    au.src=f.url;au.playbackRate=cfg.speed;au.play().catch(()=>{});
  }).catch(()=>speakTafsir(st,tok));
}
function speakTafsir(st,tok){
  const [s,a]=focus[st.i],T=TAF(cfg.tafsir);
  getTafsir(T.id,s,a).then(({t,from})=>{
    if(tok!==ptok)return;const key=T.id+s+':'+from;
    if(!t||(key===lastTf&&st.rec!==0)){advance(tok);return}
    lastTf=key;st.rec=0;status();speak(t,T.l,()=>advance(tok),()=>tok===ptok&&playing);
  }).catch(()=>{toast('Tafsir could not be loaded. Moving on.');advance(tok)});
}
function speechText(t,lang){
  t=t.replace(/\s*\uFDFA\s*/g,lang==='ar'?' ﷺ ':', peace and blessings be upon him, ');
  if(lang!=='ar')t=t.replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDF9\uFE70-\uFEFF]+/g,' ');
  return t.replace(/\(\s*\d+(?:\s*[-–:]\s*\d+)*\s*\)/g,' ').replace(/\[([^\]]*)\]/g,'$1').replace(/\(\s*\)/g,' ').replace(/[ \t]+/g,' ').replace(/\s+([,.;:!?])/g,'$1');
}
function chunks(t){ // one sentence at a time, long sentences broken at commas
  const out=[];
  for(const para of t.split(/\n+/)){
    const parts=para.replace(/\s+/g,' ').match(/[^.!?؟۔]+[.!?؟۔]*["”')]*\s*/g)||[];
    for(let p of parts){p=p.trim();if(!/[\p{L}]/u.test(p))continue;
      while(p.length>320){let cut=Math.max(p.lastIndexOf(', ',280),p.lastIndexOf('; ',280));if(cut<100)cut=p.lastIndexOf(' ',280);if(cut<1)cut=280;out.push(p.slice(0,cut+1));p=p.slice(cut+1).trim()}
      out.push(p)}
  }
  return out;
}
function pickVoice(l){if(!synth)return null;
  const v=synth.getVoices().filter(x=>x.lang&&x.lang.toLowerCase().startsWith(l));
  const good=x=>/google|natural|premium|enhanced|neural|online/i.test(x.name);
  const male=x=>/\bmale\b|daniel|george|guy|ryan|james|arthur|aaron|fred|thomas|oliver|david|mark|en-us-x-(iom|iol|tpd)|en-gb-x-(gbd|rjs)/i.test(x.name+' '+x.voiceURI);
  return (l==='en'&&(v.find(x=>male(x)&&good(x))||v.find(male)))||v.find(good)||v[0]||null}
function speak(text,lang,done,alive){
  if(!synth){toast('This browser cannot read text aloud.');done();return}
  const cs=chunks(speechText(text,lang)),v=pickVoice(lang);let i=0;
  if(!v&&lang==='ar')toast('No Arabic voice on this device — install one in your phone’s speech settings.');
  const go=()=>{if(!alive())return;if(i>=cs.length){done();return}
    const u=new SpeechSynthesisUtterance(cs[i++]);u.lang=lang==='ar'?'ar-SA':'en-GB';if(v)u.voice=v;u.rate=Math.min(1.3,cfg.speed*0.95);u.pitch=1;u.onend=go;u.onerror=go;synth.speak(u)};
  synth.cancel();setTimeout(go,60);
}
function play(fromI){
  try{tpStop()}catch(e){}
  unlock();if(typeof rPause==='function')rPause();setMediaFor('focus');
  if(fromI==null&&steps.length&&!playing&&idx<steps.length){ // resume
    playing=true;const st=steps[idx];
    if((st.t==='tf'?st.rec===1:au.getAttribute('src')===urlFor(st))&&au.currentTime>0&&!au.ended){++ptok;if(seg)seg.tok=ptok;au.play().catch(()=>{});setPlayIcon();status();return}
    runStep();return}
  steps=buildSteps();if(!steps.length)return;
  if(fromI!=null){idx=Math.max(0,steps.findIndex(x=>x.i===fromI&&!x.ch))}else{idx=0}
  round=0;lastTf='';playing=true;runStep();
}
function pause(){resetManual();playing=false;++ptok;clearTimeout(timer);au.pause();if(synth)synth.cancel();setPlayIcon();status()}
function stop(done){playing=false;++ptok;clearTimeout(timer);au.pause();if(synth)synth.cancel();idx=0;round=0;steps=[];setPlayIcon();if(done){toast('Session complete. May Allah make it firm in your heart.');document.querySelectorAll('.v.now').forEach(c=>c.classList.remove('now'))}status()}
function jump(d){
  if(!steps.length)steps=buildSteps();if(!steps.length)return;
  const t=Math.min(focus.length-1,Math.max(0,curVerse()+d));
  idx=Math.max(0,steps.findIndex(x=>x.i===t&&!x.ch));lastTf='';
  if(playing)runStep();else{mark(t);status()}
}
async function goOnward(tok){
  const [ls,la]=focus[focus.length-1];
  const q=la<S[ls-1].c?`${ls}:${la+1}-${S[ls-1].c}`:ls<114?String(ls+1):null;
  if(!q){stop();toast('You have reached the end of the Quran. Sadaqallahul-Azeem.');return}
  focus=parseFocus(q).refs;focusQ=q;$('#q').value=q;store.set('focus',q);
  try{history.replaceState(null,'','#f='+encodeURIComponent(q))}catch(e){}
  steps=[];idx=0;round=0;
  await render();
  if(tok!==ptok||!playing||!document.querySelector('.v'))return;
  play(0);
}
function restartHere(){if(!steps.length)return;const v=curVerse();steps=buildSteps();idx=Math.max(0,steps.findIndex(x=>x.i===v&&!x.ch));if(playing)runStep();else status()}
function media(st){
  if(!('mediaSession' in navigator))return;const [s,a]=focus[st.i];
  try{navigator.mediaSession.metadata=new MediaMetadata({title:`${S[s-1].n} ${s}:${a}`,artist:st.t==='en'?'Sahih International':REC().n,album:'Qiyam'})}catch(e){}
}
function setMediaFor(kind){
  if(!('mediaSession' in navigator))return;const ms=navigator.mediaSession;
  const h=kind==='radio'?[['play',()=>rPlay()],['pause',()=>rPause()],['nexttrack',()=>rStep(1)],['previoustrack',()=>rStep(-1)]]
                        :[['play',()=>play()],['pause',pause],['nexttrack',()=>jump(1)],['previoustrack',()=>jump(-1)]];
  h.forEach(([k,f])=>{try{ms.setActionHandler(k,f)}catch(e){}});
}
setMediaFor('focus');

/* ---------- settings & UI binding ---------- */
function applyLook(){
  const r=document.documentElement;
  if(cfg.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',cfg.theme);
  document.querySelectorAll('[data-th]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.th===cfg.theme));$('#sEn').setAttribute('aria-pressed',cfg.showEn);$('#sEn').textContent=cfg.showEn?'On':'Off';
  r.style.setProperty('--ar',cfg.ar+'px');
  document.body.classList.toggle('noEn',!cfg.showEn);document.body.classList.toggle('hide',cfg.hide);
  $('#tEn').setAttribute('aria-pressed',cfg.showEn);$('#tHide').setAttribute('aria-pressed',cfg.hide);
}
{const rs0=document.querySelector('[data-cfg=reciter]');if(rs0)rs0.innerHTML=RECITERS.map(r=>`<option value="${r.id}">${esc(r.n)}</option>`).join('')}
$('#tafSel').innerHTML=TAFS.map(t=>`<option value="${t.id}">Tafsir: ${esc(t.n)}</option>`).join('');
document.querySelectorAll('[data-cfg]').forEach(el=>{
  const k=el.dataset.cfg;
  if(el.type==='checkbox')el.checked=!!cfg[k];else el.value=String(cfg[k]);
  el.addEventListener('change',()=>{cfg[k]=el.type==='checkbox'?el.checked:('num' in el.dataset?Number(el.value):el.value);save();
    syncOffline();
    if(k==='reciter'){setReciter(cfg.reciter);return}
    if(['mode','reps','chain'].includes(k))restartHere();else if(k==='speed'){au.playbackRate=cfg.speed;ra.playbackRate=cfg.speed}status()});
});
function syncPlan(){
  document.querySelectorAll('[data-rep]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.rep==='1')===(cfg.reps<=1)));
  document.querySelectorAll('[data-end]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.end===cfg.end));
  $('#repBox').hidden=cfg.reps<=1;$('#roundBox').hidden=cfg.end!=='times';$('#onwardHint').hidden=cfg.end!=='onward';
  $('#repIn').value=Math.max(2,cfg.reps);$('#roundIn').value=cfg.rounds;
  $('#planTxt').textContent=planText().replace(' · press play','');
  if(!playing)status();
}
const clampN=v=>Math.max(2,Math.min(100,Math.round(+v)||2));
document.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>{cfg.reps=b.dataset.rep==='1'?1:Math.max(2,clampN($('#repIn').value));save();syncPlan();restartHere()});
document.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>{cfg.end=b.dataset.end;save();syncPlan()});
document.querySelectorAll('[data-inc]').forEach(b=>b.onclick=()=>{const k=b.dataset.inc;cfg[k]=clampN(cfg[k]+(+b.dataset.d));save();syncPlan();if(k==='reps')restartHere()});
$('#repIn').onchange=e=>{cfg.reps=clampN(e.target.value);save();syncPlan();restartHere()};
$('#roundIn').onchange=e=>{cfg.rounds=clampN(e.target.value);save();syncPlan()};
syncPlan();
$('#tafSel').value=cfg.tafsir;
$('#tafSel').onchange=e=>{cfg.tafsir=e.target.value;save();setTafsirAll();lastTf='';syncOffline()};
$('#tEn').onclick=()=>{cfg.showEn=!cfg.showEn;save();applyLook()};
$('#tHide').onclick=()=>{cfg.hide=!cfg.hide;save();applyLook();document.querySelectorAll('.v.reveal').forEach(c=>c.classList.remove('reveal'));if(cfg.hide)toast('Arabic hidden after the first word. Tap a verse to check yourself.')};
$('#aMinus').onclick=()=>{cfg.ar=Math.max(22,cfg.ar-2);save();applyLook()};
$('#aPlus').onclick=()=>{cfg.ar=Math.min(60,cfg.ar+2);save();applyLook()};
document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{cfg.theme=b.dataset.th;save();applyLook()});
$('#sMinus').onclick=()=>$('#aMinus').click();$('#sPlus').onclick=()=>$('#aPlus').click();$('#sEn').onclick=()=>$('#tEn').click();
$('#planChip').onclick=()=>{setView('home');$('#panel').classList.add('on');$('#bSet').setAttribute('aria-expanded','true');syncBars()};
function play0(){if(playing)return;play()}
$('#heroPlay').onclick=()=>{if(!focus.length){openPicker();return}playing?pause():play()};
function heroIcon(){const b=$('#heroPlay');if(!b)return;b.innerHTML=(playing?ICON.pause:ICON.play)+`<span>${playing?'Pause':'Play'}</span>`}
$('#bPlay').onclick=()=>playing?pause():play();
$('#bPrev').onclick=()=>jump(-1);$('#bNext').onclick=()=>jump(1);
$('#bSet').onclick=()=>{const p=$('#panel');p.classList.toggle('on');$('#bSet').setAttribute('aria-expanded',p.classList.contains('on'));syncBars()};

$('#list').addEventListener('click',e=>{
  const card=e.target.closest('.v');if(!card)return;const i=+card.dataset.i,[s,a]=focus[i],k=s+':'+a;
  if(e.target.closest('.vplay')){if(playing&&curVerse()===i)pause();else play(i);return}
  const mb=e.target.closest('.mem');if(mb){if(mem[k])delete mem[k];else mem[k]=Date.now();store.set('mem',mem);mb.setAttribute('aria-pressed',!!mem[k]);summary();return}
  const sp=e.target.closest('.tfspeak');if(sp){
    if(sp.dataset.on){tpStop();return}
    const reset=()=>{sp.dataset.on='';sp.innerHTML=ICON.speak+' Listen'};
    const T=TAF(cfg.tafsir),tx=card.querySelector('.tft');
    ikFile(cfg.tafsir,s,a).catch(()=>null).then(f=>{
      const it=f?{url:f.url,s,a:f.from,b:f.to,label:`Tafsir · ${S[s-1].n} ${s}:${f.from}${f.to>f.from?'–'+f.to:''}`,kind:'tf1'}:{text:tx.textContent,lang:tx.getAttribute('lang')||T.l,s,a,b:a,label:`Tafsir · ${S[s-1].n} ${k}`,kind:'tf1'};
      tpStart([it],0,T.n,{reset});sp.dataset.on='1';sp.innerHTML=ICON.pause+' Stop';
    });
    return}
  if(cfg.hide&&e.target.closest('.arT'))card.classList.toggle('reveal');
});
$('#list').addEventListener('toggle',e=>{if(e.target.matches('.tf')&&e.target.open)fillTafsir(e.target.closest('.v'))},true);

$('#qform').onsubmit=e=>{e.preventDefault();flAdd($('#q').value)};
const ps=$('#ps');ps.innerHTML=S.map((x,i)=>`<option value="${i+1}">${i+1}. ${esc(x.n)} (${x.c})</option>`).join('');
const syncPick=()=>{const c=S[ps.value-1].c;$('#pf').max=c;$('#pt').max=c;$('#pf').value=1;$('#pt').value=c};
ps.onchange=syncPick;
const pickQ=()=>{const s=+ps.value,c=S[s-1].c;let f=Math.max(1,Math.min(c,+$('#pf').value||1)),t=Math.max(f,Math.min(c,+$('#pt').value||c));return f===1&&t===c?String(s):`${s}:${f}${t>f?'-'+t:''}`};
$('#pset').onclick=()=>flAdd(pickQ());
$('#padd').onclick=()=>flAdd(pickQ(),true);
function pickFromChip(q,play){
  if(q.dataset.endmode){cfg.end=q.dataset.endmode;cfg.reps=1;cfg.chain=false;save();syncPlan();toast('Recitation will continue surah after surah until you stop it.')}
  const qq=q.dataset.q||q.dataset.play;
  if(q.dataset.endmode||q.closest('#suggest,#groups')){if(applyFocus(qq)&&play)setTimeout(()=>play0(),300);return}
  flAdd(qq,play,true);
}
['#chips','#sheetChips','#suggest','#groups'].forEach(sel=>$(sel).addEventListener('click',e=>{
  const pl=e.target.closest('[data-play]');if(pl){pickFromChip(pl,true);return}
  const q=e.target.closest('[data-q]');if(q){pickFromChip(q,false);return}
  const gm=e.target.closest('[data-gmenu]');if(gm){$('#gm'+gm.dataset.gmenu).classList.toggle('on');return}
  const sm=e.target.closest('[data-smenu]');if(sm){$('#sm'+sm.dataset.smenu).classList.toggle('on');return}
  const gs=e.target.closest('[data-gsave]');if(gs){const i=+gs.dataset.gsave,old=groups[i],nv=document.querySelector(`[data-grename="${i}"]`).value.trim();if(!nv||nv===old)return;
    if(groups.includes(nv)){toast('A group with that name already exists.');return}groups[i]=nv;sets.forEach(x=>{if(x.g===old)x.g=nv});store.set('sets',sets);store.set('groups',groups);renderChips();return}
  const gd=e.target.closest('[data-gdel]');if(gd){const i=+gd.dataset.gdel,g=groups[i];
    if(!gd.dataset.sure&&sets.some(x=>x.g===g)){gd.dataset.sure='1';gd.textContent='Tap again: delete group and its sets';return}
    sets=sets.filter(x=>x.g!==g);groups.splice(i,1);if(!groups.length)groups=['My focus sets'];store.set('sets',sets);store.set('groups',groups);renderChips();return}
  const sd=e.target.closest('[data-sdel]');if(sd){if(!sd.dataset.sure){sd.dataset.sure='1';sd.textContent='Tap again to delete';return}sets.splice(+sd.dataset.sdel,1);store.set('sets',sets);renderChips();return}
}));
$('#groups').addEventListener('change',e=>{const m=e.target.closest('[data-move]');if(!m)return;sets[+m.dataset.move].g=m.value;store.set('sets',sets);renderChips();toast('Moved to '+m.value+'.')});
$('#newgForm').onsubmit=e=>{e.preventDefault();const n=$('#newgName').value.trim();if(!n)return;if(!groups.includes(n))groups.push(n);store.set('groups',groups);$('#newgName').value='';renderChips();toast('Group added.')};
function openSheet(id){closeSheets();$(id).classList.add('on');document.body.style.overflow='hidden';try{tpPos()}catch(e){}}
function closeSheets(){document.querySelectorAll('.sheet.on').forEach(x=>x.classList.remove('on'));document.body.style.overflow='';try{tpPos()}catch(e){}}
document.querySelectorAll('.sheet').forEach(sh=>sh.addEventListener('click',e=>{if(e.target===sh||e.target.closest('[data-close]'))closeSheets()}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheets()});
$('#chgBtn').onclick=()=>openPicker();
function openPicker(){$('#err').textContent='';$('#q').value='';openSheet('#pickSheet');setTimeout(()=>$('#q').focus(),50)}
$('#saveBtn').onclick=()=>{
  if(!focusQ){toast('Choose some verses first.');return}
  $('#savename').value=describe(focus);
  $('#saveGroup').innerHTML=groups.map(g=>`<option>${esc(g)}</option>`).join('')+'<option value="__new">New group…</option>';
  $('#saveNewG').hidden=true;openSheet('#saveSheet');
};
$('#saveGroup').onchange=e=>{$('#saveNewG').hidden=e.target.value!=='__new';if(e.target.value==='__new')$('#saveNewG').focus()};
$('#saveform').onsubmit=e=>{e.preventDefault();const n=$('#savename').value.trim();if(!n||!focusQ)return;
  let g=$('#saveGroup').value;if(g==='__new'){g=$('#saveNewG').value.trim();if(!g){$('#saveNewG').focus();return}if(!groups.includes(g))groups.push(g);store.set('groups',groups)}
  sets=sets.filter(x=>!(x.name===n&&x.g===g));sets.unshift({name:n,q:focusQ,g,t:Date.now()});store.set('sets',sets);renderChips();closeSheets();toast(`Saved in “${g}”. Find it under Saved.`)};

/* ---------- reciter chips (shared) ---------- */
function renderRecChips(){
  const h='<span class="lab">Reciter</span>'+RECITERS.map(r=>`<button type="button" data-rc="${r.id}" aria-pressed="${r.id===cfg.reciter}">${esc(r.sh)}</button>`).join('');
  document.querySelectorAll('[data-recchips]').forEach(c=>c.innerHTML=h);
  const sel=document.querySelector('[data-cfg=reciter]');if(sel)sel.value=cfg.reciter;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rc]');if(!b||b.dataset.rc===cfg.reciter)return;setReciter(b.dataset.rc)});
function setReciter(id){
  const before=ra.getAttribute('src')?rVerseNow():null;
  cfg.reciter=id;save();renderRecChips();syncOffline();warnedTiming=false;
  if(ra.getAttribute('src'))rSwitchReciter(before);
  if(playing){const st=steps[idx];if(st&&st.t!=='en'&&st.t!=='tf')runStep()}
  status();
}

/* ---------- Tilawah (formerly Quran Radio): whole surahs, one after another ---------- */
const ra=new Audio();ra.preload='auto';
let rs=store.get('rs',1),rtm=null,rFollow=0,rMeta=null;
let rq=store.get('rq',[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=114);
if(!cfg.rrep)cfg.rrep='on';
// Repeat this surah: let the player loop it natively, so it repeats every time until the setting is changed.
function rApplyLoop(){ra.loop=cfg.rrep==='surah'||(cfg.rrep==='list'&&rq.length===1&&rq[0]===rs)}
function rNextInList(d){const i=rq.indexOf(rs);if(i<0)return d>0?rq[0]:rq[rq.length-1];return rq[(i+d+rq.length)%rq.length]}
function rUrl(s){return REC().surah+p3(s)+'.mp3'}
function rShow(){
  $('#rEn').textContent=`${rs}. ${S[rs-1].n}`;$('#rMeta').textContent=`${S[rs-1].c} verses · ${REC().n}`;
  loadSurah(rs).then(m=>{if(m&&rs)$('#rAr').textContent=m.name}).catch(()=>{});
  document.querySelectorAll('#rList [data-rs]').forEach(b=>b.setAttribute('aria-current',+b.dataset.rs===rs));
  document.querySelectorAll('[data-rrep]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rrep===cfg.rrep));
  rApplyLoop();renderQ();rStatus();
}
function rStatus(){
  const mode={on:'plays on',surah:'repeats this surah',all:'repeats the whole Quran',stop:'stops after this surah',list:'repeats my list'}[cfg.rrep];
  $('#rmNow').textContent=`${S[rs-1].n} · Tilawah`;$('#rmDet').textContent=`${REC().sh} · ${mode}`;
  $('#discNo').textContent=rs;
}
async function rLoadTiming(){
  rtm=null;$('#rVerse').hidden=true;
  try{const [t,m]=await Promise.all([loadTiming(REC().t,rs),loadSurah(rs)]);rtm=t;rMeta=m}catch(e){}
}
function rLoad(s,auto,at){
  if(auto)rWant=true;
  rs=s;store.set('rs',s);rFollow=0;$('#rSeek').value=0;$('#rCur').textContent='0:00';$('#rDur').textContent='0:00';ra.src=rUrl(s);ra.playbackRate=cfg.speed;rShow();rLoadTiming();rLoadPauses();
  if(at)ra.addEventListener('loadedmetadata',()=>{ra.currentTime=at},{once:true});
  if(auto)ra.play().catch(e=>{if(e&&e.name==='NotAllowedError')toast('Tap play to start.')});
  try{navigator.mediaSession.metadata=new MediaMetadata({title:`${S[s-1].n}`,artist:REC().n,album:'Qiyam — Tilawah'})}catch(e){}
}
function rPlay(){
  try{tpStop()}catch(e){}
  rWant=true;if(playing)pause();setMediaFor('radio');unlock();
  if(!ra.getAttribute('src'))rLoad(rs,true);else ra.play().catch(e=>{if(e&&e.name==='NotAllowedError')toast('Tap play to start.');setPlayIconR()});
  setPlayIconR();
}
function rPause(){rWant=false;ra.pause();setPlayIconR()}
function rStep(d){if(cfg.rrep==='list'&&rq.length){rLoad(rNextInList(d),true);return}let n=rs+d;if(n<1)n=cfg.rrep==='all'?114:1;if(n>114)n=cfg.rrep==='all'?1:114;rLoad(n,!ra.paused||true)}
function rVerseNow(){if(!rtm||!rtm.v||!ra.duration)return null;const t=ra.currentTime;let v=0;rtm.v.forEach((x,i)=>{if(x[0]<=t)v=i+1});return v?{s:rs,v}:null}
async function rSwitchReciter(before){
  const was=!ra.paused;ra.pause();
  let at=0;
  if(before){try{const t=await loadTiming(REC().t,before.s);at=t.v[before.v-1][0]}catch(e){}}
  rLoad(rs,was,at);
}
ra.addEventListener('ended',()=>{
  const m=cfg.rrep;
  if(m==='surah'){ra.currentTime=0;ra.play().catch(()=>{});return}
  if(m==='list'&&rq.length){rLoad(rNextInList(1),true);return}
  if(m==='stop'){rWant=false;setPlayIconR();return}
  let n=rs+1;
  if(n>114){if(m==='all')n=1;else{rWant=false;setPlayIconR();toast('You have completed the Quran. Sadaqallahul-Azeem.');return}}
  rLoad(n,true);
});
let rWant=false;
const raHeal=healer(ra,{active:()=>rWant&&!!ra.getAttribute('src'),onGiveUp:()=>{rWant=false;ra.pause();setPlayIconR();
  toast(navigator.onLine?'This surah could not be loaded. Tap play to try again.':'You are offline and this surah is not downloaded — see the Downloads tab.')}});
ra.addEventListener('error',()=>{if(ra.getAttribute('src'))raHeal.recover()});
// Long silences inside some recordings (for example pauses between prayer units) are skipped.
const pauseCache={};
function loadPauses(slug){if(!pauseCache[slug])pauseCache[slug]=fetch(abs(`data/pauses/${slug}.json`)).then(r=>r.ok?r.json():{}).catch(()=>({}));return pauseCache[slug]}
let rPz=[];
async function rLoadPauses(){rPz=[];const all=await loadPauses(REC().t);rPz=all[rs]||[]}
function skipSilence(el,list){
  if(cfg.skipSil===false||!list||!list.length)return false;const t=el.currentTime;
  for(const [a,d] of list){if(t>=a+0.4&&t<a+d-0.9){el.currentTime=a+d-0.5;return true}}return false;
}
function setPlayIconR(){
  const p=ra.paused;
  $('#rPlayBtn').innerHTML=p?ICON.play:ICON.pause;$('#rPlayBtn').setAttribute('aria-label',p?'Play':'Pause');
  $('#rmPlay').innerHTML=p?ICON.play:ICON.pause;$('#rmPlay').setAttribute('aria-label',p?'Play':'Pause');
  $('#disc').classList.toggle('spin',!p);try{keepAwakeAudio()}catch(e){}
  if('mediaSession' in navigator&&!playing)navigator.mediaSession.playbackState=p?'paused':'playing';
  syncBars();
}
['play','pause','playing','ended'].forEach(ev=>ra.addEventListener(ev,setPlayIconR));
let seeking=false;
$('#rSeek').addEventListener('input',()=>{seeking=true;if(ra.duration)$('#rCur').textContent=fmt($('#rSeek').value/1000*ra.duration)});
$('#rSeek').addEventListener('change',()=>{if(ra.duration)ra.currentTime=$('#rSeek').value/1000*ra.duration;seeking=false});
$('#rPlayBtn').onclick=()=>ra.paused?rPlay():rPause();
$('#rmPlay').onclick=()=>ra.paused?rPlay():rPause();
$('#rPrev').onclick=()=>rStep(-1);$('#rNext').onclick=()=>rStep(1);
$('#rmOpen').onclick=()=>setView('radio');
ra.addEventListener('timeupdate',()=>{
  if(!ra.duration)return;
  if(!ra.paused&&skipSilence(ra,rPz))return;
  if(!seeking){$('#rSeek').value=Math.round(ra.currentTime/ra.duration*1000);$('#rCur').textContent=fmt(ra.currentTime)}
  $('#rDur').textContent=fmt(ra.duration);
  const v=rVerseNow();
  if(v&&rMeta&&v.v!==rFollow){rFollow=v.v;$('#rVerse').hidden=false;$('#rVn').textContent=`Verse ${v.s}:${v.v}`;
    $('#rVa').textContent=stripBism(v.s,v.v,rMeta.ar[v.v-1]);$('#rVe').textContent=cfg.showEn?rMeta.en[v.v-1]:''}
});
function renderRList(f=''){
  const q=f.trim().toLowerCase(),nq=norm(q);
  $('#rList').innerHTML=S.map((x,i)=>({x,i})).filter(({x,i})=>!q||String(i+1)===q||norm(x.n).includes(nq)||x.n.toLowerCase().includes(q))
    .map(({x,i})=>{const on=rq.includes(i+1);return `<div class="rw"><button type="button" data-rs="${i+1}" aria-current="${i+1===rs}"><span class="no">${i+1}</span><span class="nm">${esc(x.n)}<small>${x.c} verses</small></span></button><button type="button" class="radd" data-radd="${i+1}" aria-pressed="${on}" aria-label="${on?'Remove':'Add'} ${esc(x.n)} ${on?'from':'to'} my list">${on?'✓':'+'}</button></div>`}).join('')||'<p class="hint">No surah matches that.</p>';
}
function saveQ(){store.set('rq',rq);if(!rq.length&&cfg.rrep==='list'){cfg.rrep='on';save()}rShow();renderRList($('#rFind').value)}
function renderQ(){
  const box=$('#qList');if(!box)return;
  $('#qHint').hidden=rq.length>0;$('#qBtns').hidden=!rq.length;
  box.innerHTML=rq.map((n,i)=>`<div class="qrow" aria-current="${n===rs}"><span class="no">${i+1}</span><span class="nm">${esc(S[n-1].n)}<small>Surah ${n} · ${S[n-1].c} verses</small></span><button type="button" data-qgo="${n}" aria-label="Play ${esc(S[n-1].n)}">▶</button><button type="button" data-qup="${i}" aria-label="Move up"${i?'':' disabled'}>↑</button><button type="button" data-qdn="${i}" aria-label="Move down"${i<rq.length-1?'':' disabled'}>↓</button><button type="button" data-qrm="${i}" aria-label="Remove">✕</button></div>`).join('');
}
document.addEventListener('click',e=>{
  const add=e.target.closest('[data-radd]');
  if(add){const n=+add.dataset.radd,i=rq.indexOf(n);if(i<0){rq.push(n);toast(`${S[n-1].n} added to your list.`)}else rq.splice(i,1);saveQ();return}
  const q=e.target.closest('#qList button');if(!q)return;
  const d=q.dataset;
  if(d.qgo){if(playing)pause();setMediaFor('radio');unlock();rLoad(+d.qgo,true);return}
  if(d.qrm!==undefined){rq.splice(+d.qrm,1);saveQ();return}
  const i=+(d.qup!==undefined?d.qup:d.qdn),j=d.qup!==undefined?i-1:i+1;
  if(rq[j]!==undefined){[rq[i],rq[j]]=[rq[j],rq[i]];saveQ()}
});
$('#qPlay').onclick=()=>{if(!rq.length)return;cfg.rrep='list';save();if(playing)pause();setMediaFor('radio');unlock();rLoad(rq[0],true);toast('Playing your list. It repeats until you change it.')};
$('#qClear').onclick=()=>{rq=[];saveQ();toast('Your list is empty.')};
$('#rList').addEventListener('click',e=>{const b=e.target.closest('[data-rs]');if(!b)return;if(playing)pause();setMediaFor('radio');unlock();rLoad(+b.dataset.rs,true);window.scrollTo({top:0,behavior:'smooth'})});
$('#rFind').addEventListener('input',e=>renderRList(e.target.value));
document.querySelectorAll('[data-rrep]').forEach(b=>b.onclick=()=>{if(b.dataset.rrep==='list'&&!rq.length){toast('Add surahs to My list first: tap + beside any surah.');return}cfg.rrep=b.dataset.rrep;save();rShow()});
$('#rSkip').setAttribute('aria-pressed',cfg.skipSil!==false);
$('#rSkip').onclick=()=>{cfg.skipSil=cfg.skipSil===false;save();$('#rSkip').setAttribute('aria-pressed',cfg.skipSil);toast(cfg.skipSil?'Long silences will be skipped.':'Recordings will play exactly as they are.')};
const VIEWS={home:['#viewHome','Focus'],mushaf:['#viewMushaf','Mushaf'],saved:['#viewSaved','Saved'],radio:['#viewRadio','Tilawah'],downloads:['#viewDownloads','Downloads'],settings:['#viewSettings','Settings']};
function setView(v){
  if(!VIEWS[v])v='home';
  view=v;
  Object.entries(VIEWS).forEach(([k,[sel]])=>$(sel).hidden=k!==v);
  document.querySelectorAll('.bnav [data-view]').forEach(b=>{if(b.dataset.view===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  $('#pgTitle').textContent=VIEWS[v][1];
  store.set('view',v);
  if(v==='radio')rShow();
  if(v==='downloads'){syncOffline();showStorage()}
  if(v==='saved')renderSaved();
  document.body.classList.toggle('reading',v==='mushaf');document.body.classList.remove('ctl');
  if(v==='mushaf'){mShow(MZ.p);const n=store.get('mtips',0);if(n<3){store.set('mtips',n+1);setTimeout(()=>toast('Tap the page to show the controls and tabs.'),700)}}else MZ.follow=false;
  if(v!=='home'){$('#panel').classList.remove('on');$('#bSet').setAttribute('aria-expanded','false')}
  syncBars();window.scrollTo({top:0});
}
function syncBars(){
  const pl=$('#player'),rm=$('#rmini');if(!pl||!rm)return;
  pl.hidden=!(view==='home'||(playing&&view!=='radio'));
  rm.hidden=!(view!=='radio'&&!ra.paused&&pl.hidden);
  const h=(!pl.hidden?pl.offsetHeight:!rm.hidden?rm.offsetHeight:0)+64;
  document.documentElement.style.setProperty('--pbh',h+'px');
}
document.querySelectorAll('.bnav [data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
window.addEventListener('resize',syncBars);

/* ---------- offline ---------- */
const AUDC='qiyam-audio-v1';
const gb=b=>b>=1e9?(b/1e9).toFixed(1)+' GB':Math.round(b/1e6)+' MB';
let storPersisted=false;
async function storCheck(){ // how much Qiyam has saved, how much room it has, and whether Android may clear it
  if(NAT){try{const s=await NAT.stats();storPersisted=true;
    $('#storUse').innerHTML=`Qiyam has saved <b>${gb(s.bytes)}</b> (${s.files.toLocaleString()} files) in <b>Internal storage/Qiyam</b>. The phone has <b>${gb(s.free)}</b> free.`;
    $('#storProt').innerHTML=s.storage?'<span class="good">✓ Kept in your own folder.</span> Clearing Chrome, updating or even reinstalling Qiyam does not remove it.':'<span class="bad">Qiyam may not use its folder yet.</span>';
    $('#storBtn').hidden=true}catch(e){}return}
  try{
    const e=await navigator.storage.estimate(),pr=navigator.storage.persisted?await navigator.storage.persisted():false;storPersisted=pr;
    $('#storUse').innerHTML=`Qiyam has saved <b>${gb(e.usage||0)}</b> on this phone. It may use about <b>${gb(Math.max(0,(e.quota||0)-(e.usage||0)))}</b> more.`;
    $('#storProt').innerHTML=pr?'<span class="good">✓ Your downloads are protected.</span> Android will not clear them when storage runs low.':'<span class="bad">Not protected.</span> When the phone runs low on storage, Android can clear Qiyam’s downloads without asking.';
    $('#storBtn').hidden=!!pr;
  }catch(x){$('#storUse').textContent='This phone does not report storage to apps.'}
}
async function storProtect(ask){
  if(NAT)return true;
  try{if(!navigator.storage||!navigator.storage.persist)return false;if(await navigator.storage.persisted())return true;const ok=await navigator.storage.persist();if(ask)toast(ok?'Your downloads are now protected.':'Chrome did not allow protection yet. Keep Qiyam installed on your home screen and use it regularly; it will be granted.');storCheck();return ok}catch(e){return false}
}
$('#storBtn').onclick=()=>storProtect(true);
// ask quietly every time the app opens; if Chrome ever withdraws protection that it had granted, say so at once
if(!NAT)(async()=>{let was=false;try{was=localStorage.getItem('qiyamProt')==='1'}catch(e){}
  const ok=await storProtect(false);
  try{if(ok)localStorage.setItem('qiyamProt','1');else if(was){localStorage.setItem('qiyamProt','0');setTimeout(()=>toast('Warning: Chrome has turned off protection for your downloads. Open Downloads and tap Protect.'),2500)}}catch(e){}})();
const hasCache=NAT?true:'caches' in window;
const mb=b=>b>=1e9?(b/1e9).toFixed(2)+' GB':Math.max(0.1,b/1e6).toFixed(b<1e7?1:0)+' MB';
async function showStorage(){
  if(!navigator.storage||!navigator.storage.estimate)return;
  storCheck();
}
async function prepText(){
  try{await loadFull();$('#okText').classList.remove('wait');$('#okText').innerHTML='<i>✓</i><span>The full Quran text and Sahih International translation are saved for offline reading.</span>'}
  catch(e){$('#okText').innerHTML='<i>…</i><span>The full Quran text will be saved the next time you are online.</span>'}
}
let dl=null;
const CACHES=()=>caches.keys().then(ks=>ks.filter(k=>k.startsWith('qiyam-')));
async function savedSet(){ // every URL saved on this device, across Qiyam's caches
  if(NAT){try{return new Set((await NAT.list()).urls)}catch(e){return new Set()}}
  const set=new Set();if(!hasCache)return set;
  let tooMany=false;
  for(const name of await CACHES()){const c=await caches.open(name);
    try{(await c.keys()).forEach(r=>set.add(r.url))}catch(e){tooMany=true}}   // the browser refuses to list very large caches
  if(tooMany){ // check the files Qiyam knows about one by one instead
    const urls=await ALL.urls();
    for(let i=0;i<urls.length;i+=300)await Promise.all(urls.slice(i,i+300).map(u=>caches.match(u,{ignoreVary:true}).then(h=>{if(h)set.add(u)})));
  }
  return set;
}
const abs=u=>new URL(u,SITE||location.href).href;
const allRefs=()=>S.flatMap((x,i)=>Array.from({length:x.c},(_,j)=>[i+1,j+1]));
const verseUrl=(folder,s,a)=>AUDIO+folder+'/'+p3(s)+p3(a)+'.mp3';
const ITEMS=[ // whole-Quran download items: each knows exactly which files make it complete
  ...RECITERS.map(R=>({id:'radio-'+R.t,title:`Tilawah — ${R.n}`,note:R.timed?`All 114 surahs. Also covers Focus with ${R.sh}.`:'All 114 surahs, for the Tilawah tab.',size:R.size||(R.timed?'about 1.5 GB':'about 1 GB'),
    urls:()=>S.flatMap((_,i)=>[R.surah+p3(i+1)+'.mp3',abs(`data/timing/${R.t}/${p3(i+1)}.json`)])})),
  ...RECITERS.filter(R=>!R.timed).map(R=>({id:'focus-'+R.t,title:`Focus, verse by verse — ${R.n}`,note:'Every verse as its own file, for the Focus page.',size:'about 1 GB',
    urls:()=>allRefs().map(([s,a])=>verseUrl(R.id,s,a)).concat([verseUrl(R.id,1,1)])})),
  {id:'en',title:'English translation audio',note:'All 6,236 verses, read by the narrator.',size:'about 250 MB',urls:()=>allRefs().map(([s,a])=>enUrl(s,a))},
  {id:'tafa',title:'Ibn Kathir narration',note:'Every recorded tafsir passage.',size:'about 250 MB',
    urls:async()=>{const ix=await loadIk();return Object.entries(ix).flatMap(([s,g])=>g.map(([a])=>abs(`${NARR}tafsir-ik/${p3(+s)}_${p3(a)}.mp3`)))}},
  {id:'mushaf',title:'Mushaf — all 604 pages',note:'The printed Madinah Mushaf, page by page, for the Mushaf tab.',size:'about 55 MB',urls:()=>Array.from({length:604},(_,i)=>abs(mUrl(i+1)))},
  {id:'taft',title:'Tafsir text — all surahs',note:'',size:'about 20 MB',text:1,urls:()=>S.map((_,i)=>`${TBASE}${cfg.tafsir}/${i+1}.json`)}
];
async function selUrls(){
  const urls=[],refs=focus.slice();
  if($('#dlRec').checked){refs.forEach(([s,a])=>{urls.push(recUrl(s,a));if(a===1&&s!==1&&s!==9&&!REC().timed)urls.push(recUrl(1,1))});
    if(REC().timed)[...new Set(refs.map(r=>r[0]))].forEach(s=>urls.push(abs(`data/timing/${REC().t}/${p3(s)}.json`)))}
  if($('#dlEn').checked)refs.forEach(([s,a])=>urls.push(enUrl(s,a)));
  if($('#dlTf').checked){urls.push(...await tfUrls(refs));[...new Set(refs.map(r=>r[0]))].forEach(s=>urls.push(`${TBASE}${cfg.tafsir}/${s}.json`))}
  return [...new Set(urls)];
}
function itemHTML(it,have,total,run){
  const pct=total?Math.floor(have/total*1000)/10:0,left=total-have,done=total>0&&left===0;
  const status=run?`Downloading… ${have} of ${total} files`:done?`Complete — all ${total} files saved`:have?`${have} of ${total} files saved · ${left} still to download`:`Not downloaded · ${total} files${it.size?' · '+it.size:''}`;
  const btn=run?`<button class="btn" type="button" data-dlstop>Stop</button>`:
    done?`<span class="ok">✓ Up to date</span>`:`<button class="btn pri" type="button" data-dlgo="${it.id}"${dl?' disabled':''}>${have?`Continue download — ${left} left`:'Download'}</button>`;
  const rm=(have&&!run&&!it.text)?`<button class="btn ghost" type="button" data-dlrm="${it.id}">Remove</button>`:'';
  return `<div class="dlt"><b>${esc(it.title)}</b><span class="pct">${pct}%</span></div>
    <div class="dls">${it.note?esc(it.note)+' ':''}${status}</div>
    <div class="bar2" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(it.title)}"><i style="width:${pct}%"></i></div>
    <div class="dlb">${btn}${rm}</div>
    ${have&&!run&&it.id!=='sel'?`<details class="dlmore" data-dlmore="${it.id}"><summary>See what is saved</summary><div class="dlgrid"></div></details>`:''}`;
}
let haveCache=new Set();
function dlGroup(u){ // which surah (or Mushaf page) a saved file belongs to
  let m;
  if((m=/\/mushaf\/(\d{3})\.webp$/.exec(u)))return {k:'p',n:+m[1]};
  if((m=/\/(\d{3})(\d{3})\.mp3$/.exec(u)))return {k:'s',n:+m[1]};
  if((m=/\/(\d{3})_\d{3}\.mp3$/.exec(u)))return {k:'s',n:+m[1]};
  if((m=/\/(\d{3})\.(mp3|json)$/.exec(u)))return {k:'s',n:+m[1]};
  if((m=/\/(\d{1,3})\.json$/.exec(u)))return {k:'s',n:+m[1]};
  return null;
}
async function dlDetails(box,id){
  const urls=(dlState[id]||{}).urls||[],g=new Map(),pages=[];
  urls.forEach(u=>{const x=dlGroup(u);if(!x)return;if(x.k==='p'){pages.push([x.n,haveCache.has(u)]);return}const v=g.get(x.n)||[0,0];v[1]++;if(haveCache.has(u))v[0]++;g.set(x.n,v)});
  let h='';
  if(g.size){h+='<p class="dlkey"><i class="c2"></i>saved <i class="c1"></i>partly saved <i class="c0"></i>not yet — numbers are surahs</p><div class="cells">'+
    [...g.entries()].sort((x,y)=>x[0]-y[0]).map(([s,[n,t]])=>`<span class="cell c${n===t?2:n?1:0}" title="${esc(S[s-1].n)}: ${n} of ${t}">${s}</span>`).join('')+'</div>';
    const miss=[...g.entries()].filter(([s,[n,t]])=>n<t).map(([s])=>S[s-1].n);
    h+=`<p class="dlsum">${miss.length?`Still to save: ${miss.length>12?miss.slice(0,12).join(', ')+` and ${miss.length-12} more`:miss.join(', ')}.`:'Every surah is fully saved.'}</p>`}
  if(pages.length){let d=null;try{d=await mData()}catch(e){}
    const by=new Map();pages.forEach(([p,ok])=>{const j=d?juzOf(d,p):Math.ceil(p/20.2);const v=by.get(j)||[0,0];v[1]++;if(ok)v[0]++;by.set(j,v)});
    h+='<p class="dlkey"><i class="c2"></i>saved <i class="c1"></i>partly saved <i class="c0"></i>not yet — numbers are Juz</p><div class="cells">'+[...by.entries()].sort((x,y)=>x[0]-y[0]).map(([j,[n,t]])=>`<span class="cell c${n===t?2:n?1:0}" title="Juz ${j}: ${n} of ${t} pages">${j}</span>`).join('')+'</div>'}
  box.innerHTML=h||'<p class="dlsum">Nothing to list.</p>';
}
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('[data-dlmore]')&&d.open)dlDetails(d.querySelector('.dlgrid'),d.dataset.dlmore)},true);
const SEL={id:'sel',title:'Saved on this phone',note:'',size:'',urls:selUrls};
const ALL={id:'all',title:'Everything for offline use',note:'All the reciters for Tilawah and Focus, the translation audio, the Ibn Kathir narration, the tafsir text and all 604 Mushaf pages.',size:'about 10 GB',
  urls:async()=>{const u=new Set();for(const it of ITEMS)(await it.urls()).forEach(x=>u.add(x));return [...u]}};
const isText=u=>u.startsWith(TBASE);
const isPage=u=>/\/mushaf\/\d{3}\.webp$/.test(u);
let dlState={};
async function renderDownloads(){
  if(!hasCache){$('#dlItems').innerHTML='<p class="hint">This browser cannot save files for offline use.</p>';return}
  try{await renderDownloads2()}catch(e){
    $('#dlItems').innerHTML=`<p class="hint">Qiyam could not read what is saved on this phone (${esc(String(e&&e.message||e))}). <button class="btn" type="button" id="dlRetry">Check again</button></p>`;
    const r=$('#dlRetry');if(r)r.onclick=()=>renderDownloads();
  }
}
async function renderDownloads2(){
  const wait='<p class="dlwait">Checking what is saved on this phone…</p>';
  if(!$('#dlItems').innerHTML.trim())$('#dlItems').innerHTML=wait;
  ['sel','all'].forEach(id=>{const b=document.querySelector(`[data-dl=${id}]`);if(b&&!b.innerHTML.trim())b.innerHTML=wait});
  const have=await savedSet();haveCache=have;
  try{const prev=store.get('savedCount',null),rm=store.get('userRemoved',0);
    if(prev&&prev.n-have.size>200&&rm<prev.t){store.set('lostNote',{n:prev.n-have.size,since:prev.t,at:Date.now()})}
    if(!dl)store.set('savedCount',{n:have.size,t:Date.now()});
    const ln=store.get('lostNote',null),box=$('#lostNote');
    if(ln&&Date.now()-ln.at<7*864e5){box.hidden=false;const dd=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'}),when=dd(ln.since)===dd(ln.at)?`on ${dd(ln.at)}`:`between ${dd(ln.since)} and ${dd(ln.at)}`;box.innerHTML=`<b>About ${ln.n.toLocaleString()} saved files were removed from this phone</b> ${when}. Qiyam did not remove them. ${storPersisted?'Your downloads are now protected, so Chrome can no longer clear them to free up space.':'Tap “Protect” above so Chrome cannot clear them again.'}`}else box.hidden=true;
  }catch(e){}
  ITEMS.find(x=>x.id==='taft').title='Tafsir text — '+TAF(cfg.tafsir).n.split(' — ')[0]+', all surahs';
  const rows=[];
  for(const it of [SEL,ALL,...ITEMS]){
    const urls=await it.urls();dlState[it.id]={urls};
    const n=urls.filter(u=>have.has(u)).length;dlState[it.id].n=n;
    const run=dl&&dl.id===it.id;
    const html=itemHTML(it,run?dl.have:n,urls.length,run);
    if(it.id==='sel'||it.id==='all'){const box=document.querySelector(`[data-dl=${it.id}]`);box.innerHTML=html;box.classList.toggle('done',n===urls.length&&urls.length>0)}
    else rows.push(`<div class="dli${n===urls.length?' done':''}" data-dl="${it.id}">${html}</div>`);
  }
  $('#dlItems').innerHTML=rows.join('');
  showStorage();offRender();offStorage();
}
const RESUME='qiyam.dlResume';let wake=null,lastEnd=0;
const keepAwake=async on=>{try{if(on&&navigator.wakeLock&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}else if(!on&&wake){await wake.release();wake=null}}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(dl)keepAwake(true);else autoResume()});
addEventListener('online',()=>autoResume());
function autoResume(){
  let id;try{id=localStorage.getItem(RESUME)}catch(e){}
  if(!id||dl||Date.now()-lastEnd<60000||!navigator.onLine)return;
  toast('Continuing your download where it stopped…');startDownload(id);
}
async function startDownload(id){
  if(dl){toast('A download is already running.');return}
  const it=[SEL,ALL,...ITEMS].find(x=>x.id===id);if(!it)return;
  if(NAT)return natDownload(id,it);
  let prot=false;try{if(navigator.storage&&navigator.storage.persist)prot=(await navigator.storage.persisted())||(await navigator.storage.persist())}catch(e){}
  const urls=await it.urls(),have=await savedSet(),todo=urls.filter(u=>!have.has(u));
  if(!prot&&todo.length>200&&!confirm('Chrome has not protected Qiyam’s storage on this phone yet.\n\nWithout protection, Chrome may delete downloads when the phone runs low on space.\n\nDownload anyway?'))return;
  try{const e=await navigator.storage.estimate();if(e.quota&&e.usage!=null&&todo.length>200&&e.quota-e.usage<5e8){toast('Your phone is low on storage. Free up space, then try again.');return}}catch(e){}
  if(!todo.length){try{localStorage.removeItem(RESUME)}catch(e){};renderDownloads();return}
  dl={id,stop:false,user:false,have:urls.length-todo.length,total:urls.length,fail:0};
  try{localStorage.setItem(RESUME,id)}catch(e){};keepAwake(true);
  const box=()=>document.querySelector(`[data-dl="${id}"]`);
  const paint=()=>{const b=box();if(b)b.innerHTML=itemHTML(it,dl.have,dl.total,true);offRender();$('#pgTitle').textContent=view==='downloads'?`Downloads · ${Math.floor(dl.have/dl.total*100)}%`:VIEWS[view][1]};
  document.querySelectorAll('[data-dlgo]').forEach(b=>b.disabled=true);paint();
  const cA=await caches.open(AUDC),cT=await caches.open('qiyam-data-v1'),cM=await caches.open('qiyam-mushaf-v1');
  const one=async u=>{ // each file gets up to 4 attempts, streamed straight into storage
    let ok=false;
    for(let k=0;k<4&&!dl.stop&&!ok;k++){
      while(!navigator.onLine&&!dl.stop)await new Promise(z=>setTimeout(z,2000)); // wait for signal instead of using up tries
      try{const r=await fetch(u,isText(u)?{}:{mode:'cors'});
        if(!r.ok)throw new Error('HTTP '+r.status);
        await (isText(u)?cT:isPage(u)?cM:cA).put(u,r);ok=true}
      catch(e){if(e&&e.name==='QuotaExceededError'){dl.stop=true;toast('Storage is full. Free up space on your phone, then tap Continue download.');break}
        await new Promise(z=>setTimeout(z,1500*(k+1)))}
    }
    if(ok)dl.have++;else if(!dl.stop)dl.fail++;
    paint();
  };
  const q=todo.slice();const work=async()=>{while(q.length&&!dl.stop)await one(q.shift())};
  await Promise.all([work(),work(),work(),work()]);
  const r=dl;dl=null;lastEnd=Date.now();keepAwake(false);$('#pgTitle').textContent=VIEWS[view][1];
  if(r.user||(!r.stop&&!r.fail)){try{localStorage.removeItem(RESUME)}catch(e){}}
  toast(r.stop?`Stopped at ${Math.floor(r.have/r.total*100)}%. Tap Continue download to carry on.`:r.fail?`${r.fail} file${r.fail===1?'':'s'} could not be saved even after 4 tries — tap Continue download to fetch just those.`:`${it.title}: 100% saved for offline use.`);
  renderDownloads();
}
async function removeItem(id,btn){
  const it=[SEL,ALL,...ITEMS].find(x=>x.id===id);
  if(!confirm(`Remove “${it.title}” from this phone?\n\nYou would need the internet to download it again.`))return;
  store.set('userRemoved',Date.now());
  if(NAT){await NAT.remove({urls:await it.urls()});toast('Removed from this phone.');renderDownloads();return}
  const urls=await it.urls(),c=await caches.open(AUDC),m=await caches.open('qiyam-mushaf-v1');
  await Promise.all(urls.map(u=>Promise.all([c.delete(u),m.delete(u)])));toast('Removed from this phone.');renderDownloads();
}
$('#viewDownloads').addEventListener('click',e=>{
  const g=e.target.closest('[data-dlgo]');if(g){startDownload(g.dataset.dlgo);return}
  if(e.target.closest('[data-dlstop]')){if(dl){dl.stop=true;dl.user=true;if(NAT)NAT.stopDownload()}return}
  const r=e.target.closest('[data-dlrm]');if(r)removeItem(r.dataset.dlrm,r);
});
['#dlRec','#dlEn','#dlTf'].forEach(id=>$(id).addEventListener('change',()=>{if(!dl)renderDownloads()}));
const recUrl=(s,a)=>REC().timed?REC().surah+p3(s)+'.mp3':AUDIO+cfg.reciter+'/'+p3(s)+p3(a)+'.mp3';
const enUrl=(s,a)=>abs(NARR+'en/'+p3(s)+p3(a)+'.mp3');
async function tfUrls(refs){
  const out=[];for(const [s,a] of refs){const f=await ikFile(cfg.tafsir,s,a);if(f)out.push(abs(f.url))}return [...new Set(out)];
}
function syncOffline(){
  const R=REC().n;
  $('#dlRecL').textContent='Recitation — '+R;
  $('#selH').textContent='This selection — '+describe(focus)+` (${focus.length} verses)`;
  $('#dlTfL').textContent='Tafsir — '+TAF(cfg.tafsir).n+' (text, and narration where recorded)';
  if(view==='downloads'&&!dl)renderDownloads();
}
$('#dlClear').onclick=async e=>{
  const b=e.currentTarget;
  if(!confirm('Remove ALL downloaded audio from this phone?\n\nEvery recitation, translation and tafsir recording you saved will be deleted. You would need the internet to download them again.'))return;
  store.set('userRemoved',Date.now());
  if(dl){dl.stop=true;dl.user=true;if(NAT)NAT.stopDownload()}
  try{localStorage.removeItem(RESUME)}catch(e){}
  if(NAT)await NAT.removeAudio();else if(hasCache)await caches.delete(AUDC);toast('Downloaded audio removed. Text stays available offline.');renderDownloads();
};

/* ---------- Mushaf: the standard 604-page Madinah Mushaf ---------- */
const MZ={fav:store.get('mfav',[]),p:Math.min(604,Math.max(1,+store.get('mpage',1)||1)),d:null,marks:store.get('mmarks',[]),tab:'s',follow:false,z:Math.min(3,Math.max(1,+store.get('mzoom',1)||1)),fs:Math.min(60,Math.max(22,+store.get('mfont',34)||34)),mode:store.get('mmode','page')==='text'?'text':'page',cur:null};
const arD=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const JUZ_AR=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر','التاسع عشر','العشرون','الحادي والعشرون','الثاني والعشرون','الثالث والعشرون','الرابع والعشرون','الخامس والعشرون','السادس والعشرون','السابع والعشرون','الثامن والعشرون','التاسع والعشرون','الثلاثون'];
const mUrl=p=>SITE+'mushaf/'+p3(p)+'.webp';
const CUM=(()=>{const c=[0];S.forEach(x=>c.push(c[c.length-1]+x.c));return c})(); // verses before each surah
const gIdx=(s,a)=>CUM[s-1]+a;
function mData(){
  if(!MZ.d)MZ.d=fetch('data/mushaf.json').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>{j.g=j.pages.map(([s,a])=>gIdx(s,a));return j}).catch(e=>{MZ.d=null;throw e});
  return MZ.d;
}
const pageOf=(d,s,a)=>{const g=gIdx(s,a);let lo=0,hi=603;while(lo<hi){const m=(lo+hi+1)>>1;if(d.g[m]<=g)lo=m;else hi=m-1}return lo+1};
const juzOf=(d,p)=>{let j=1;for(let i=0;i<30;i++)if(d.juz[i]<=p)j=i+1;return j};
function pageRange(d,p){ // first and last verse on a page
  const [s1,a1]=d.pages[p-1];let s2,a2;
  if(p===604){s2=114;a2=6}else{let [s,a]=d.pages[p];a--;if(a<1){s--;a=S[s-1].c}s2=s;a2=a}
  return {s1,a1,s2,a2};
}
const rangeQ=r=>r.s1===r.s2?`${r.s1}:${r.a1}-${r.a2}`:`${r.s1}:${r.a1}-${r.s2}:${r.a2}`;
function headSvg(k){ // the surah heading: a band of packed, naturally lit flowers, a gold frame, and the surah name in its cartouche
  const n=arD(k),c=arD(S[k-1].c),row=k%3;
  return `<svg viewBox="0 0 1000 108" preserveAspectRatio="none" aria-hidden="true"><use href="#mfImg${row}"/><use href="#mflor"/>
<text x="106" y="65" text-anchor="middle" font-family="Amiri,serif" font-size="31" fill="var(--rule2)">آياتها ${c}</text>
<text x="894" y="65" text-anchor="middle" font-family="Amiri,serif" font-size="31" fill="var(--rule2)">ترتيبها ${n}</text></svg>`;
}


function headsHTML(d,p){
  const fp=d.first&&d.first[p];
  if(fp){const [k]=d.heads[p][0].slice(1);return `<div class="mhead" style="top:${fp.head[0]}%;height:${fp.head[1]}%">${headSvg(k)}</div>`}
  return (d.heads[p]||[]).map(([t,k])=>`<div class="mhead" style="top:${t}%">${headSvg(k)}</div>`).join('');
}
let mTok=0;
async function mShow(p,dir){
  p=Math.min(604,Math.max(1,p|0||1));MZ.p=p;store.set('mpage',p);const tok=++mTok;
  const img=$('#mImg');img.classList.add('fade');
  $('#mNo').textContent=arD(p);$('#mGo').textContent=`Page ${p} of 604`;
  $('#mPrev').disabled=p<=1;$('#mNext').disabled=p>=604;
  $('#mMark').setAttribute('aria-pressed',MZ.marks.includes(p));
  $('#mSheet').classList.toggle('first',p<=2);$('#mSheet').classList.toggle('even',p%2===0);$('#mWrap').style.removeProperty('--mar');$('#mWrap').style.removeProperty('--arn');$('#mHeads').innerHTML='';
  img.onload=()=>{if(tok===mTok){img.classList.remove('fade');$('#mMsg').hidden=true}};
  img.onerror=()=>{if(tok===mTok){img.classList.remove('fade');$('#mMsg').hidden=false}};
  img.src=mUrl(p);
  mApplyLook();const sh=$('#mSheet');requestAnimationFrame(()=>{sh.scrollTop=0;sh.scrollLeft=MZ.z>1.01?sh.scrollWidth:0}); // zoomed in: start at the top right, where the page begins
  [p+1,p-1].filter(x=>x>=1&&x<=604).forEach(x=>{const i=new Image();i.src=mUrl(x)}); // ready for the next turn
  let d;try{d=await mData()}catch(e){$('#mSur').textContent='Mushaf';$('#mJuz').textContent=`Page ${p}`;return}
  if(tok!==mTok)return;
  const r=pageRange(d,p),j=juzOf(d,p),ss=[];for(let s=r.s1;s<=r.s2;s++)ss.push(s);
  $('#mSur').textContent=ss.map(s=>S[s-1].n).join(' · ');
  $('#mJuz').textContent=`Juz ${j} · Page ${p}`;
  $('#mRunS').textContent=ss.map(s=>'سورة '+d.names[s-1]).join(' · ');
  $('#mRunJ').textContent='الجزء '+JUZ_AR[j-1];
  const fp=d.first&&d.first[p];
  if(fp){$('#mWrap').style.setProperty('--mar',fp.ar[0]+'/'+fp.ar[1]);$('#mWrap').style.setProperty('--arn',(fp.ar[0]/fp.ar[1]).toFixed(4))}
  $('#mHeads').innerHTML=headsHTML(d,p);
  if(view==='mushaf')$('#pgTitle').textContent=`Mushaf · page ${p}`;
  if(MZ.mode==='text')mRenderText(p,d,tok);
}
function mCtl(on){document.body.classList.toggle('ctl',!!on);syncBars()}
/* ---------- turning pages like a real book ----------
   The page lifts from its edge and swings over the spine, following the finger, with light and shadow;
   let go past a third (or flick) and it completes, otherwise it settles back. */
const PT={on:false};
function ptBuild(dir){ // the sheet that moves: the current page going forward, or the previous page coming back
  const sh=$('#mSheet'),wr=$('#mWrap'),box=sh.getBoundingClientRect(),r=wr.getBoundingClientRect();
  const layer=document.createElement('div');layer.className='pturn';
  layer.style.cssText=`left:${r.left-box.left+sh.scrollLeft}px;top:${r.top-box.top+sh.scrollTop}px;width:${r.width}px;height:${r.height}px`;
  const leaf=document.createElement('div');leaf.className='pleaf';
  const front=wr.cloneNode(true);front.removeAttribute('id');front.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));front.classList.add('pface');
  const back=document.createElement('div');back.className='pback';
  const shade=document.createElement('div');shade.className='pshade';
  const cast=document.createElement('div');cast.className='pcast';
  leaf.append(front,back,shade);layer.append(cast,leaf);sh.appendChild(layer);
  return {layer,leaf,front,shade,cast,w:r.width};
}
function ptDraw(th){ // th: the page's angle in degrees, 0 = lying flat, 180 = turned over the spine
  th=Math.max(0,Math.min(180,th));const s=Math.sin(th*Math.PI/180);
  PT.g.leaf.style.transform=`rotateY(${th}deg)`;
  PT.g.shade.style.opacity=(th<90?s*0.45:0).toFixed(3);
  PT.g.cast.style.opacity=(s*0.55).toFixed(3);PT.g.cast.style.width=`${Math.max(0,Math.cos(th*Math.PI/180))*PT.g.w}px`;
}
async function ptStart(dir){ // dir 1 = next page (finger moves right), -1 = previous page
  if(PT.on||MZ.p+dir<1||MZ.p+dir>604)return false;
  document.querySelectorAll('.pturn').forEach(x=>x.remove());   // nothing left over from an earlier turn
  let d;try{d=await mData()}catch(e){return false}
  if(PT.on)return false;
  PT.pendingEnd=undefined;PT.on=true;PT.g=null;let ready;PT.ready=new Promise(r=>ready=r);PT.t=Date.now();PT.dir=dir;PT.from=MZ.p;PT.to=MZ.p+dir;PT.k=dir>0?0:90;
  if(dir>0){PT.g=ptBuild(dir);mShow(PT.to)}            // the current page lifts away, the next one waits underneath
  else{const wr=$('#mWrap');const img=new Image();img.src=mUrl(PT.to);try{await img.decode()}catch(e){}
    PT.g=ptBuild(dir);PT.g.front.querySelector('img').src=mUrl(PT.to);PT.g.front.querySelector('.mheads').innerHTML=headsHTML(d,PT.to);
    const fp=d.first&&d.first[PT.to];PT.g.front.style.setProperty('--mar',fp?fp.ar[0]+'/'+fp.ar[1]:'1000/1618')}
  ptDraw(PT.k);ready();
  if(PT.pendingEnd!==undefined){const d2=PT.pendingEnd;PT.pendingEnd=undefined;ptEnd(d2)}
  return true;
}
function ptMove(th){if(PT.on&&PT.g){PT.k=th;ptDraw(th)}}
async function ptEnd(done){
  if(!PT.on)return;await PT.ready;if(!PT.g){ptClean();return}const target=PT.dir>0?(done?180:0):(done?0:90),start=PT.k,t0=performance.now(),dur=Math.max(170,Math.abs(target-start)*2.6);
  const step=now=>{const u=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-u,3);ptDraw(start+(target-start)*e);if(u<1)return requestAnimationFrame(step);ptFinish(done)};
  requestAnimationFrame(step);
}
async function ptFinish(done){
  try{
    if(PT.dir>0&&!done)await mShow(PT.from);       // settled back: show the page we started on again
    if(PT.dir<0&&done)await mShow(PT.to);
    const img=$('#mImg');await Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,600))]);
  }finally{ptClean()}
}
function ptClean(){document.querySelectorAll('.pturn').forEach(x=>x.remove());PT.on=false;PT.g=null;const sh=$('#mSheet');if(MZ.z<=1.01)sh.scrollLeft=0}
setInterval(()=>{if(PT.on&&!PT.dragging&&Date.now()-PT.t>5000)ptClean()},1500); // safety net
function mTurnAnimated(n){ // the Next and Previous buttons turn the page the same way
  if(MZ.mode!=='page'||MZ.z>1.01||matchMedia('(prefers-reduced-motion: reduce)').matches){mShow(MZ.p+n);return}
  ptStart(n).then(ok=>{if(!ok){if(!PT.on&&MZ.p+n>=1&&MZ.p+n<=604)mShow(MZ.p+n);return}ptEnd(true)});
}
const mTurn=n=>{if(MZ.p+n<1||MZ.p+n>604||PT.on)return;mTurnAnimated(n)};
$('#mNext').onclick=()=>mTurn(1);$('#mPrev').onclick=()=>mTurn(-1);
$('#mMark').onclick=()=>{const p=MZ.p,i=MZ.marks.indexOf(p);if(i<0){MZ.marks.push(p);MZ.marks.sort((a,b)=>a-b);toast(`Page ${p} bookmarked.`)}else{MZ.marks.splice(i,1);toast('Bookmark removed.')}store.set('mmarks',MZ.marks);$('#mMark').setAttribute('aria-pressed',i<0)};
function mApplyLook(){
  const sh=$('#mSheet');sh.classList.toggle('txt',MZ.mode==='text');sh.classList.toggle('z1',MZ.z<=1.01);
  $('#mWrap').style.setProperty('--z',MZ.z);$('#mText').style.setProperty('--mf',MZ.fs+'px');
  document.querySelectorAll('[data-mm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mm===MZ.mode));
}
function mZoom(z,cx,cy){ // zoom the printed page around a point (default: keep the centre)
  const sh=$('#mSheet');z=Math.min(3,Math.max(1,z));if(Math.abs(z-MZ.z)<.005)return;
  const r=sh.getBoundingClientRect();if(cx==null){cx=r.width/2;cy=r.height/2}
  const fx=(sh.scrollLeft+cx)/sh.scrollWidth,fy=(sh.scrollTop+cy)/sh.scrollHeight;
  MZ.z=z;$('#mWrap').style.setProperty('--z',z);sh.classList.toggle('z1',z<=1.01);if(z<=1.01)sh.scrollLeft=0;
  sh.scrollLeft=fx*sh.scrollWidth-cx;sh.scrollTop=fy*sh.scrollHeight-cy;
  clearTimeout(MZ.zt);MZ.zt=setTimeout(()=>store.set('mzoom',+MZ.z.toFixed(2)),400);
}
function mSize(step){
  if(MZ.mode==='text'){MZ.fs=Math.min(60,Math.max(22,MZ.fs+step*4));store.set('mfont',MZ.fs);mApplyLook();toast(`Text size ${MZ.fs}`)}
  else{mZoom(Math.round((MZ.z+step*.25)*4)/4);toast(MZ.z>1?`Zoom ${Math.round(MZ.z*100)}% — drag to move around the page`:'Whole page')}
}
$('#mBigger').onclick=()=>mSize(1);$('#mSmaller').onclick=()=>mSize(-1);
document.querySelectorAll('[data-mm]').forEach(b=>b.onclick=()=>{MZ.mode=b.dataset.mm;store.set('mmode',MZ.mode);mShow(MZ.p)});
(()=>{ // swipe like a printed Mushaf (right = next page), pinch and double-tap to zoom, tap for the controls
  let x0=0,y0=0,t0=0,pin=null,multi=false,lastTap=0,tapT=0;const el=$('#mPaper'),sh=$('#mSheet');
  const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  el.addEventListener('touchstart',e=>{
    if(e.touches.length===2&&MZ.mode==='page'){const r=sh.getBoundingClientRect();pin={d:dist(e.touches),z:MZ.z,cx:(e.touches[0].clientX+e.touches[1].clientX)/2-r.left,cy:(e.touches[0].clientY+e.touches[1].clientY)/2-r.top};multi=true;return}
    if(e.touches.length===1){const t=e.touches[0];x0=t.clientX;y0=t.clientY;t0=Date.now();multi=false}
  },{passive:true});
  let drag=null; // a page being turned by the finger
  el.addEventListener('touchmove',e=>{
    if(pin&&e.touches.length===2){e.preventDefault();mZoom(pin.z*dist(e.touches)/pin.d,pin.cx,pin.cy);return}
    if(e.touches.length!==1||multi||MZ.mode!=='page'||MZ.z>1.01)return;
    const t=e.touches[0],dx=t.clientX-x0,dy=t.clientY-y0;
    if(!drag&&!PT.on&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3){
      const dir=dx>0?1:-1;if(MZ.p+dir<1||MZ.p+dir>604)return;
      drag={dir,ready:false,w:sh.clientWidth,hist:[]};PT.dragging=true;mCtl(false);ptStart(dir).then(ok=>{if(drag)drag.ready=ok;if(!ok)drag=null});
    }
    if(drag){e.preventDefault();const w=drag.w,r=sh.getBoundingClientRect();
      // next: the lifted edge follows the finger; previous: the returning page's edge follows the finger
      const x=drag.dir>0?Math.max(0,dx):Math.max(0,Math.min(w,t.clientX-r.left));
      const th=Math.acos(Math.max(-1,Math.min(1,1-x/w)))*180/Math.PI;
      drag.k=drag.dir>0?th/90:(90-th)/90;drag.hist.push([performance.now(),dx]);if(drag.hist.length>6)drag.hist.shift();
      if(drag.ready)ptMove(th)}
  },{passive:false});
  el.addEventListener('touchend',e=>{
    if(pin){if(e.touches.length<2)pin=null;MZ.swiped=Date.now();return}
    if(multi)return;
    if(drag){MZ.swiped=Date.now();const h=drag.hist,v=h.length>1?(h[h.length-1][1]-h[0][1])/Math.max(1,h[h.length-1][0]-h[0][0]):0;
      const done=(drag.k||0)>0.33||v*drag.dir>0.45;const dd=drag;drag=null;PT.dragging=false;PT.t=Date.now();
      if(PT.on)ptEnd(done);else PT.pendingEnd=done;return}
    const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;
    const atEdge=MZ.mode==='text'||MZ.z<=1.01||(dx>0?sh.scrollLeft<=1:sh.scrollLeft>=sh.scrollWidth-sh.clientWidth-1);
    if(atEdge&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5&&Date.now()-t0<800){MZ.swiped=Date.now();mCtl(false);mTurn(dx>0?1:-1)}
    else if(Math.abs(dx)>10||Math.abs(dy)>10)MZ.swiped=Date.now(); // a drag, not a tap
  },{passive:true});
  el.addEventListener('click',e=>{
    if(Date.now()-(MZ.swiped||0)<450)return;
    const now=Date.now();
    if(now-lastTap<320&&MZ.mode==='page'){clearTimeout(tapT);lastTap=0;const r=sh.getBoundingClientRect();mZoom(MZ.z>1.2?1:2,e.clientX-r.left,e.clientY-r.top);return}
    lastTap=now;clearTimeout(tapT);tapT=setTimeout(()=>mCtl(!document.body.classList.contains('ctl')),MZ.mode==='page'?300:0);
  });
})();
async function mRenderText(p,d,tok){ // the same page as large text: same verses, same page number
  const box=$('#mText'),r=pageRange(d,p);box.innerHTML='<p class="mtmsg">Loading the page…</p>';
  try{
    const ss=[];for(let s=r.s1;s<=r.s2;s++)ss.push(s);
    const ms=await Promise.all(ss.map(loadSurah));if(tok!==mTok)return;
    let h='',open=false;
    ss.forEach((s,i)=>{const m=ms[i],a1=s===r.s1?r.a1:1,a2=s===r.s2?r.a2:S[s-1].c;
      if(a1===1){if(open){h+='</p>';open=false}h+=`<div class="mthead">${esc(m.name)}<small>${s}. ${esc(S[s-1].n)} · ${S[s-1].c} verses</small></div>`;if(s!==1&&s!==9)h+='<div class="mtbism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>'}
      if(!open){h+='<p>';open=true}
      for(let a=a1;a<=a2;a++)h+=`<span class="mv" data-k="${s}:${a}">${esc(stripBism(s,a,m.ar[a-1]))} <span class="num">${arD(a)}</span></span> `;
    });
    if(open)h+='</p>';box.innerHTML=h;mMarkNow();
  }catch(e){if(tok===mTok)box.innerHTML='<p class="mtmsg">This page’s text needs the internet the first time. Switch to Mushaf page, or connect and try again.</p>'}
}
function mMarkNow(){ // highlight the verse being recited in Large text
  document.querySelectorAll('#mText .mv.now').forEach(x=>x.classList.remove('now'));
  if(!MZ.cur||!playing)return;const el=document.querySelector(`#mText .mv[data-k="${MZ.cur}"]`);
  if(el){el.classList.add('now');if(MZ.mode==='text')el.scrollIntoView({block:'center',behavior:'smooth'})}
}
document.addEventListener('keydown',e=>{if(view!=='mushaf'||document.querySelector('.sheet.on')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;if(e.key==='ArrowLeft')mTurn(1);else if(e.key==='ArrowRight')mTurn(-1)});
async function mPageFocus(listen){
  let d;try{d=await mData()}catch(e){toast('Connect to the internet once to load the page index.');return}
  const q=rangeQ(pageRange(d,MZ.p));
  flAdd(q,false,true);if(!focus.length)return;
  if(listen){setView('mushaf');MZ.follow=true;play()}
}
$('#mListen').onclick=()=>mPageFocus(true);
$('#mFocus').onclick=()=>mPageFocus(false);
function mFollow(s,a){ // while listening from the Mushaf, turn the page with the recitation
  MZ.cur=s+':'+a;if(view==='mushaf'&&MZ.mode==='text')mMarkNow();
  if(!MZ.follow||view!=='mushaf'||!MZ.d)return;
  MZ.d.then(d=>{const p=pageOf(d,s,a);if(p!==MZ.p)mShow(p)}).catch(()=>{});
}
/* index sheet */
async function mRenderList(){
  const box=$('#mList'),f=$('#mFind').value.trim().toLowerCase().replace(/^surah?\s*/,'');
  document.querySelectorAll('[data-mt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mt===MZ.tab));
  let d;try{d=await mData()}catch(e){box.innerHTML='<p class="mempty">The index needs the internet the first time. Please connect and try again.</p>';return}
  const norm=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'');
  if(MZ.tab==='s'||MZ.tab==='f'){
    const cur=pageRange(d,MZ.p).s1;
    if(MZ.tab==='f'&&!MZ.fav.length){box.innerHTML='<p class="mempty">No favourites yet. In Surahs, tap a surah and choose “Add to favourites”. Your favourites then wait for you here.</p>';return}
    const rows=S.map((x,i)=>({k:i+1,x})).filter(({k})=>MZ.tab!=='f'||MZ.fav.includes(k)).filter(({k,x})=>!f||String(k)===f||norm(x.n).includes(norm(f))||d.names[k-1].includes(f));
    box.innerHTML=rows.length?rows.map(({k,x})=>`<button class="mrow${k===cur?' cur':''}" type="button" data-ms="${k}" aria-expanded="false"><span class="n">${k}</span><span class="t"><b>${MZ.fav.includes(k)?'<span class="fstar" aria-label="Favourite">★</span> ':''}${esc(x.n)}</b><span>${x.c} verses</span></span><span class="a" lang="ar">${esc(d.names[k-1])}</span><span class="pgn">p. ${d.surahPage[k-1]}</span></button>`).join(''):'<p class="mempty">No surah matches. Try a number from 1 to 114, or a page like “p 293”.</p>';
  }else if(MZ.tab==='j'){
    const cj=juzOf(d,MZ.p);
    box.innerHTML=d.juz.map((p,i)=>{const [s,a]=d.pages[p-1];return `<button class="mrow${i+1===cj?' cur':''}" type="button" data-mp="${p}"><span class="n">${i+1}</span><span class="t"><b>Juz ${i+1}</b><span>Begins in ${esc(S[s-1].n)}</span></span><span class="a" lang="ar">${JUZ_AR[i]}</span><span class="pgn">p. ${p}</span></button>`}).join('');
  }else{
    box.innerHTML=MZ.marks.length?MZ.marks.map(p=>{const r=pageRange(d,p);return `<button class="mrow${p===MZ.p?' cur':''}" type="button" data-mp="${p}"><span class="n">${p}</span><span class="t"><b>Page ${p}</b><span>${esc(S[r.s1-1].n)} ${r.s1}:${r.a1} · Juz ${juzOf(d,p)}</span></span><span class="pgn">Open</span></button>`}).join(''):'<p class="mempty">No bookmarks yet. Tap the bookmark at the top of any page to keep it here.</p>';
  }
  const c=box.querySelector('.cur');if(c&&!f)c.scrollIntoView({block:'center'});
}
$('#mIdx').onclick=()=>{$('#mFind').value='';if(MZ.fav.length&&MZ.tab!=='f'&&!MZ.tabSet)MZ.tab='f';openSheet('#mSheetIdx');mRenderList()};
$('#mGo').onclick=()=>{$('#mFind').value='';MZ.tab='s';openSheet('#mSheetIdx');mRenderList();setTimeout(()=>$('#mFind').focus(),60)};
document.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{MZ.tab=b.dataset.mt;MZ.tabSet=true;mRenderList()});
$('#mFind').addEventListener('input',()=>{if(MZ.tab!=='s'&&MZ.tab!=='f')MZ.tab='s';mRenderList()});
$('#mList').addEventListener('click',async e=>{
  const o=e.target.closest('[data-mo]');
  if(o){const s=+o.dataset.s,k=o.dataset.mo;
    if(k==='open'){const d=await mData();closeSheets();mShow(d.surahPage[s-1])}
    else if(k==='tr')mOpenReader(s,'tr');else if(k==='tf')mOpenReader(s,'tf');
    else if(k==='fav'){const i=MZ.fav.indexOf(s);if(i<0){MZ.fav.push(s);MZ.fav.sort((x,y)=>x-y);toast(`${S[s-1].n} added to favourites.`)}else{MZ.fav.splice(i,1);toast(`${S[s-1].n} removed from favourites.`)}store.set('mfav',MZ.fav);mRenderList();return}
    else if(k==='listen'){mOpenReader(s,'tr');tpStart(trQueue(s,1),0,'Sahih International · English only')}
    return}
  const ms=e.target.closest('[data-ms]');
  if(ms){const open=ms.getAttribute('aria-expanded')==='true';document.querySelectorAll('#mList .mopts').forEach(x=>x.remove());document.querySelectorAll('#mList [data-ms]').forEach(x=>x.setAttribute('aria-expanded','false'));
    if(!open){const s=+ms.dataset.ms;ms.setAttribute('aria-expanded','true');ms.insertAdjacentHTML('afterend',`<div class="mopts"><button class="btn pri" type="button" data-mo="open" data-s="${s}">Open in Mushaf</button><button class="btn" type="button" data-mo="tr" data-s="${s}">Full translation</button><button class="btn" type="button" data-mo="tf" data-s="${s}">Full tafsir</button><button class="btn" type="button" data-mo="listen" data-s="${s}"><svg class="ico" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>Listen to translation</button><button class="btn mofav" type="button" data-mo="fav" data-s="${s}">${MZ.fav.includes(s)?'★ Remove from favourites':'☆ Add to favourites'}</button></div>`)}
    return}
  const r=e.target.closest('[data-mp]');if(r){closeSheets();mShow(+r.dataset.mp);window.scrollTo({top:0})}
});
$('#mGoForm').addEventListener('submit',async e=>{
  e.preventDefault();const v=$('#mFind').value.trim();
  const pm=v.match(/^(?:p|page|pg)\.?\s*(\d{1,3})$/i);
  if(pm){const p=+pm[1];if(p>=1&&p<=604){closeSheets();mShow(p);return}toast('Pages run from 1 to 604.');return}
  const vm=v.match(/^(\d{1,3})\s*:\s*(\d{1,3})$/);
  if(vm){const s=+vm[1],a=+vm[2];if(s>=1&&s<=114&&a>=1&&a<=S[s-1].c){const d=await mData();closeSheets();mShow(pageOf(d,s,a));return}toast('That verse does not exist.');return}
  const first=$('#mList [data-mp],#mList [data-ms]');if(first){const d=await mData();closeSheets();mShow(first.dataset.ms?d.surahPage[first.dataset.ms-1]:+first.dataset.mp)}else toast('Type a surah name, a surah number, a verse like 18:10, or a page like p 293.');
});


/* ---------- a surah's full translation and tafsir ---------- */
const MR={s:1,tab:'tr',tok:0,groups:[]};
async function mOpenReader(s,tab){
  MR.s=s;MR.tab=tab||'tr';closeSheets();openSheet('#mReadSheet');
  $('#mrh').textContent=`${s}. ${S[s-1].n}`;$('#mrsub').textContent='';
  try{const d=await mData();$('#mrsub').textContent=d.names[s-1]}catch(e){}
  mReaderRender();
}
async function mReaderRender(){
  const tok=++MR.tok,s=MR.s,body=$('#mrBody');
  document.querySelectorAll('[data-rt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rt===MR.tab));
  $('#mrTrTools').hidden=MR.tab!=='tr';$('#mrTfTools').hidden=MR.tab!=='tf';
  body.innerHTML='<p class="mempty">Loading…</p>';body.scrollTop=0;
  if(MR.tab==='tr'){
    let m;try{m=await loadSurah(s)}catch(e){if(tok===MR.tok)body.innerHTML='<p class="mempty">The translation needs the internet the first time you open this surah. Connect and try again.</p>';return}
    if(tok!==MR.tok)return;
    body.innerHTML=m.en.map((t,i)=>`<div class="trv" data-ta="${i+1}" data-tpk="tr:${s}:${i+1}" role="button" tabindex="0" aria-label="Listen from verse ${i+1}"><span class="n">${i+1}</span><p>${esc(t)}</p></div>`).join('');
  }else{
    const T=TAF(cfg.tafsir);$('#mrTaf').value=T.id;
    let m;try{m=await tafSurah(T.id,s)}catch(e){if(tok===MR.tok)body.innerHTML='<p class="mempty">The tafsir needs the internet the first time you open this surah. Connect and try again.</p>';return}
    if(tok!==MR.tok)return;
    const gs=[];for(let a=1;a<=S[s-1].c;a++){const t=m[a]||'',g=gs[gs.length-1];if(g&&(t===g.t||(!t&&T.g))){g.b=a}else gs.push({a,b:a,t})}
    MR.groups=gs.filter(g=>g.t);
    body.innerHTML=MR.groups.map((g,i)=>`<section class="tfg${T.l==='ar'?' ar':''}" data-tg="${i}" data-tpk="tf:${s}:${i}" role="button" tabindex="0"><h3>${g.a===g.b?`Verse ${g.a}`:`Verses ${g.a}–${g.b}`}<span class="tfgl">${ICON.play} Listen from here</span></h3>${g.t.split(/\n\s*\n/).map(x=>`<p${T.l==='ar'?' lang="ar" dir="rtl"':''}>${esc(x.trim())}</p>`).join('')}</section>`).join('')||'<p class="mempty">This tafsir has no commentary for this surah. Try another tafsir above.</p>';
    const ik=T.id==='en-tafisr-ibn-kathir'?((await loadIk())[s]||[]):[];
    $('#mrTfListen').hidden=!MR.groups.length;
    $('#mrTfListen').dataset.base=ik.length?'Listen to the tafsir (narrated)':'Listen to the tafsir (phone voice)';
  }
  tpShow();
}
async function tfQueue(s,fromA){ // the surah's tafsir as a listening list: recorded passages where they exist, otherwise the phone's voice
  const T=TAF(cfg.tafsir),ik=T.id==='en-tafisr-ibn-kathir'?((await loadIk())[s]||[]):[];
  if(ik.length)return ik.filter(([x,y])=>y>=fromA).map(([x,y])=>({url:`${NARR}tafsir-ik/${p3(s)}_${p3(x)}.mp3`,s,a:x,b:y,label:`Tafsir · ${S[s-1].n} ${s}:${x}${y>x?'–'+y:''}`,kind:'tf'}));
  const m=await tafSurah(T.id,s),gs=[];
  for(let a=1;a<=S[s-1].c;a++){const t=m[a]||'',g=gs[gs.length-1];if(g&&(t===g.t||(!t&&T.g)))g.b=a;else gs.push({a,b:a,t})}
  return gs.filter(g=>g.t&&g.b>=fromA).map(g=>({text:g.t,lang:T.l,s,a:g.a,b:g.b,label:`Tafsir · ${S[s-1].n} ${s}:${g.a}${g.b>g.a?'–'+g.b:''}`,kind:'tf'}));
}
const trQueue=(s,fromA)=>Array.from({length:S[s-1].c-fromA+1},(_,k)=>({url:NARR+'en/'+p3(s)+p3(fromA+k)+'.mp3',s,a:fromA+k,b:fromA+k,label:`Translation · ${S[s-1].n} ${s}:${fromA+k}`,kind:'tr'}));
$('#mrTaf').innerHTML=TAFS.map(t=>`<option value="${t.id}">${esc(t.n)}</option>`).join('');
$('#mrTaf').onchange=e=>{cfg.tafsir=e.target.value;save();try{$('#tafSel').value=cfg.tafsir}catch(x){}if(tp.on&&tp.q[tp.i]&&tp.q[tp.i].kind==='tf')tpStop();mReaderRender()};
document.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{MR.tab=b.dataset.rt;mReaderRender()});
$('#mrOpen').onclick=async()=>{const d=await mData();closeSheets();mShow(d.surahPage[MR.s-1])};
const mrPick=async el=>{
  const v=el.closest('[data-ta]');if(v){tpStart(trQueue(MR.s,+v.dataset.ta),0,'Sahih International · English only');return}
  const g=el.closest('[data-tg]');if(g){const G=MR.groups[+g.dataset.tg];try{const q=await tfQueue(MR.s,G.a);tpStart(q,0,TAF(cfg.tafsir).n)}catch(e){toast('The tafsir could not be loaded.')}}
};
$('#mrBody').addEventListener('click',e=>mrPick(e.target));
$('#mrBody').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();mrPick(e.target)}});
$('#mrListen').onclick=()=>{const it=tp.q[tp.i];if(tp.on&&it&&it.kind==='tr'&&it.s===MR.s){tpIsPaused()?tpResume():tpPause()}else tpStart(trQueue(MR.s,1),0,'Sahih International · English only')};
$('#mrTfListen').onclick=async()=>{const it=tp.q[tp.i];if(tp.on&&it&&it.kind==='tf'&&it.s===MR.s){tpIsPaused()?tpResume():tpPause();return}try{tpStart(await tfQueue(MR.s,1),0,TAF(cfg.tafsir).n)}catch(e){toast('The tafsir could not be loaded.')}};
$('#mTrBtn').onclick=async()=>{let s=1;try{const d=await mData();s=pageRange(d,MZ.p).s1}catch(e){}mOpenReader(s,'tr')};
$('#mTit').onclick=async()=>{let s=1;try{const d=await mData();s=pageRange(d,MZ.p).s1}catch(e){}mOpenReader(s,'tr')};

/* ---------- the listening bar: translation and tafsir, with full controls wherever you are ---------- */
const tp={au:new Audio(),on:false,q:[],i:0,sub:'',paused:false,chunks:[],ci:0,stok:0,tries:0,drag:false,owner:null};tp.au.preload='auto';
const tpIsPaused=()=>{const it=tp.q[tp.i];return !it||(it.url?tp.au.paused:tp.paused)};
const mmss=t=>{t=Math.max(0,Math.floor(t||0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
function tpStart(q,i,sub,owner){
  if(!q||!q.length){toast('Nothing to play here.');return}
  if(playing)pause();if(!ra.paused)rPause();tpHalt();
  tp.q=q;tp.i=i||0;tp.sub=sub||'';tp.owner=owner||null;tp.on=true;tp.userPaused=false;tpItem();
}
function tpHalt(){tp.stok++;tp.au.pause();if(synth)synth.cancel()}
function tpItem(){
  const it=tp.q[tp.i];tp.tries=0;tp.paused=false;tpHalt();
  if(it.url){tp.au.src=it.url;tp.au.play().catch(e=>{if(e.name==='NotAllowedError'){toast('Tap play to start.');tpShow()}})}
  else{tp.chunks=chunks(speechText(it.text,it.lang));tp.ci=0;tpSpeak()}
  tpShow();
}
function tpSpeak(){
  const it=tp.q[tp.i];if(!synth){toast('This phone cannot read text aloud.');tpNext();return}
  const tok=++tp.stok,v=pickVoice(it.lang);synth.cancel();
  const go=()=>{if(tok!==tp.stok||tp.paused||!tp.on)return;if(tp.ci>=tp.chunks.length){tpNext();return}
    const u=new SpeechSynthesisUtterance(tp.chunks[tp.ci]);u.lang=it.lang==='ar'?'ar-SA':'en-GB';if(v)u.voice=v;u.rate=Math.min(1.3,cfg.speed*0.95);
    u.onend=u.onerror=()=>{if(tok!==tp.stok)return;tp.ci++;tpShow();go()};synth.speak(u)};
  setTimeout(go,80);
}
function tpPause(){const it=tp.q[tp.i];if(!it)return;tp.userPaused=true;if(it.url)tp.au.pause();else{tp.paused=true;tp.stok++;synth.cancel()}tpShow()}
function tpResume(){const it=tp.q[tp.i];if(!it)return;tp.userPaused=false;if(playing)pause();if(!ra.paused)rPause();if(it.url)tp.au.play().catch(()=>{});else{tp.paused=false;tpSpeak()}tpShow()}
function tpNext(){if(tp.i<tp.q.length-1){tp.i++;tpItem()}else{const it=tp.q[tp.i];toast(it&&it.kind==='tr'?'Translation complete.':'Tafsir complete.');tpStop()}}
function tpPrev(){const it=tp.q[tp.i];if(it&&it.url&&tp.au.currentTime>3){tp.au.currentTime=0;return}if(it&&!it.url&&tp.ci>0){tp.ci=0;tp.paused=false;tpSpeak();tpShow();return}if(tp.i>0){tp.i--;tpItem()}else if(it&&it.url)tp.au.currentTime=0}
function tpStop(){if(!tp.on)return;tp.on=false;tpHalt();tp.au.removeAttribute('src');tp.au.load();const o=tp.owner;tp.owner=null;if(o&&o.reset)o.reset();tpShow()}
function tpPos(){const b=$('#tpBar');if(b)b.classList.toggle('insheet',!!document.querySelector('.sheet.on'))}
function tpShow(){
  const b=$('#tpBar');b.hidden=!tp.on;tpPos();try{keepAwakeAudio()}catch(e){}
  document.querySelectorAll('[data-tpk].now').forEach(x=>x.classList.remove('now'));
  if(!tp.on){mrBtns();return}
  const it=tp.q[tp.i],pz=tpIsPaused();
  $('#tpNow').textContent=it.label;
  $('#tpDet').textContent=it.url?`${tp.sub}${tp.q.length>1?` · ${tp.i+1} of ${tp.q.length}`:''}`:`${tp.sub} · read by your phone’s voice${tp.chunks.length?` · ${Math.min(tp.ci+1,tp.chunks.length)} of ${tp.chunks.length} sentences`:''}`;
  $('#tpPlay').innerHTML=pz?ICON.play:ICON.pause;$('#tpPlay').setAttribute('aria-label',pz?'Play':'Pause');
  $('#tpSeekRow').hidden=!it.url;$('#tpPrev').disabled=tp.i===0&&!(it.url||tp.ci>0);$('#tpNext').disabled=tp.i>=tp.q.length-1;
  // highlight what is being read in the reader
  let el=null;
  if(it.kind==='tr')el=document.querySelector(`#mrBody [data-tpk="tr:${it.s}:${it.a}"]`);
  else if(MR.s===it.s&&MR.tab==='tf'){const gi=MR.groups.findIndex(g=>g.b>=it.a&&g.a<=it.b);if(gi>=0)el=document.querySelector(`#mrBody [data-tg="${gi}"]`)}
  if(el){el.classList.add('now');if($('#mReadSheet').classList.contains('on')&&el.dataset.seen!==String(tp.i)){el.dataset.seen=tp.i;el.scrollIntoView({block:'center',behavior:'smooth'})}}
  mrBtns();
  if('mediaSession' in navigator)try{const ms=navigator.mediaSession;ms.metadata=new MediaMetadata({title:it.label,artist:tp.sub,album:'Qiyam'});
    [['play',tpResume],['pause',tpPause],['nexttrack',tpNext],['previoustrack',tpPrev]].forEach(([k,f])=>ms.setActionHandler(k,f))}catch(e){}
}
function mrBtns(){
  const it=tp.on&&tp.q[tp.i],pz=tpIsPaused(),on1=it&&it.kind==='tr'&&it.s===MR.s,on2=it&&it.kind==='tf'&&it.s===MR.s,tb=$('#mrTfListen');
  $('#mrListen').innerHTML=on1&&!pz?ICON.pause+'Pause':ICON.play+(on1?'Continue':'Listen to the translation');
  tb.innerHTML=on2?(pz?ICON.play+'Continue':ICON.pause+'Pause'):ICON.play+(tb.dataset.base||'Listen to the tafsir');
}
tp.au.onended=()=>tpNext();
tp.au.onerror=()=>{if(!tp.on||!tp.au.getAttribute('src'))return;if(tp.tries++<3){const t=tp.au.currentTime||0;setTimeout(()=>{if(!tp.on)return;tp.au.load();try{tp.au.currentTime=t}catch(e){}tp.au.play().catch(()=>{})},1500*tp.tries)}else tpNext()};
tp.au.onplay=tp.au.onpause=()=>{if(tp.on)tpShow()};
tp.au.ontimeupdate=tp.au.onloadedmetadata=()=>{if(!tp.on||tp.drag)return;const d=tp.au.duration||0;$('#tpSeek').value=d?Math.round(tp.au.currentTime/d*1000):0;$('#tpCur').textContent=mmss(tp.au.currentTime);$('#tpDur').textContent=mmss(d)};
$('#tpSeek').addEventListener('input',e=>{tp.drag=true;const d=tp.au.duration||0;$('#tpCur').textContent=mmss(d*e.target.value/1000)});
$('#tpSeek').addEventListener('change',e=>{const d=tp.au.duration||0;if(d)tp.au.currentTime=d*e.target.value/1000;tp.drag=false});
$('#tpPlay').onclick=()=>tpIsPaused()?tpResume():tpPause();
$('#tpPrev').onclick=tpPrev;$('#tpNext').onclick=tpNext;
$('#tpBack').onclick=()=>{const it=tp.q[tp.i];if(it&&it.url)tp.au.currentTime=Math.max(0,tp.au.currentTime-15)};
$('#tpFwd').onclick=()=>{const it=tp.q[tp.i];if(it&&it.url)tp.au.currentTime=Math.min((tp.au.duration||0)-.5,tp.au.currentTime+15)};
$('#tpStop').onclick=()=>tpStop();
$('#tpOpen').onclick=()=>{const it=tp.q[tp.i];if(it&&it.s&&!tp.owner)mOpenReader(it.s,it.kind==='tf'?'tf':'tr')};

window.QiyamDL={ALL,ITEMS,SEL,isText,isPage,savedSet,renderDownloads}; // used by the app's automated checks

/* ---------- keep playing with the screen locked ----------
   Between two recordings (the end of a surah, the gap between verses, a verse repeat) no sound is playing for a moment,
   and Android then lets the app fall asleep, so the next recording only starts when the phone is unlocked.
   A very quiet companion track (far below hearing, -67 dB) plays underneath while you listen, so the app never
   counts as silent and moves straight on to the next surah or verse. It stops whenever you pause or stop. */
const keeper=(()=>{
  const sr=8000,n=sr*2,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
  const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  // In the app this is pure silence (the phone's own player keeps Qiyam awake); in the browser a far-below-hearing hiss is needed.
  if(!NAT)for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.round((Math.random()*2-1)*14),true);
  const el=new Audio(URL.createObjectURL(new Blob([buf],{type:'audio/wav'})));el.loop=true;el.preload='auto';return el;
})();
let natAlive=false;
function keepAwakeAudio(){
  let want=false;try{want=playing||rWant||(tp.on&&!tpIsPaused())}catch(e){want=playing||rWant}
  if(NAT&&want!==natAlive){if(natAlive&&!want)natHold=Date.now()+15*60*1000;natAlive=want;NAT.keepAlive({on:want}).catch(()=>{})}
  // In the app, the silent companion track keeps going for the 15 minutes the lock-screen controls stay after a pause,
  // so Android keeps Qiyam fully awake and lock-screen Play can start the recitation again.
  let held=false;try{held=!!focusLost}catch(e){}
  const hold=!held&&(want||(NAT&&Date.now()<natHold));   // nothing at all plays while a call or an alarm has the sound
  if(hold&&keeper.paused)keeper.play().catch(()=>{});else if(!hold&&!keeper.paused)keeper.pause();
}
let natHold=0;
setInterval(keepAwakeAudio,4000);
window.QiyamT={keeper,ra,mShow,get rs(){return rs}}; // used by the app's automated checks
window.__qstate=()=>`focus ${playing?'on':'off'}/${au.paused?'paused':'playing'} · radio ${rWant?'on':'off'}/${ra.paused?'paused':'playing'} · keeper ${keeper.paused?'paused':'playing'}`;
// If Play was pressed but the sound did not start, start it again directly (and note what the phone said).
window.__qretry=()=>{
  const go=(el,name)=>el.play().then(()=>plog(name+' started on retry')).catch(e=>plog(name+' would not start: '+(e&&e.name)+' '+(e&&e.message||'')));
  if(playing&&au.paused&&au.getAttribute('src'))go(au,'focus');
  if(rWant&&ra.paused&&ra.getAttribute('src'))go(ra,'radio');
  try{if(tp.on&&!tpIsPaused()&&tp.au.paused&&tp.au.getAttribute('src'))go(tp.au,'listening')}catch(e){}
};

/* ---------- carry on after a phone call ----------
   When a call (or another app) takes over the sound, Android pauses Qiyam. If you had not paused it yourself,
   Qiyam notices, waits for the call to end, and carries on from exactly where it stopped. */
const resume={list:[]};
function watchInterruptions(el,wants,label){
  const own=el.pause.bind(el);el.pause=()=>{el._self=Date.now();own()};   // pauses Qiyam makes itself are not interruptions
  el.addEventListener('pause',()=>{
    if(el.ended||Date.now()-(el._self||0)<600||!wants())return;
    el._cut=Date.now();
  });
  el.addEventListener('playing',()=>{if(el._cut){el._cut=0}});
  resume.list.push({el,wants,label});
}
function tryResume(){
  if(focusLost)return;   // a call or an alarm still has the sound: wait for Android to give it back
  for(const r of resume.list){
    const el=r.el;if(!el._cut)continue;
    if(!r.wants()||Date.now()-el._cut>45*60*1000){el._cut=0;continue}   // you paused meanwhile, or it has been a long time
    if(el.paused&&el.getAttribute('src'))el.play().then(()=>{if(r.label)toast(`${r.label} continues.`)}).catch(()=>{});
  }
}
setInterval(tryResume,2500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(tryResume,300)});
addEventListener('focus',()=>setTimeout(tryResume,300));
watchInterruptions(au,()=>playing,'Recitation');
watchInterruptions(ra,()=>rWant,'Tilawah');
watchInterruptions(tp.au,()=>tp.on&&!tp.userPaused,'Listening');
// Inside the Android app: a phone call (incoming or outgoing) or an alarm pauses the recitation at once,
// and it carries on from the same moment as soon as the call or the alarm is over.
let focusLost=0,ducked=0,synthHeld=0;
function sysPause(){
  if(!keeper.paused)keeper.pause();
  for(const r of resume.list){const el=r.el;if(!el.paused&&r.wants()){el._cut=Date.now();HTMLMediaElement.prototype.pause.call(el)}}
  try{if(synth&&synth.speaking&&!synth.paused){synth.pause();synthHeld=1}}catch(e){}
}
function sysResume(){
  focusLost=0;
  for(const r of resume.list){const el=r.el;if(ducked)el.volume=1;if(!el._cut)continue;if(!r.wants()){el._cut=0;continue}
    if(el.paused&&el.getAttribute('src'))el.play().then(()=>{plog((r.label||'audio')+' resumed');if(r.label)toast(`${r.label} continues.`)}).catch(e=>plog((r.label||'audio')+' could not resume: '+(e&&e.name)))}
  ducked=0;try{if(synthHeld){synth.resume();synthHeld=0}}catch(e){}
}
if(NAT)NAT.addListener('focus',o=>{const s=o&&o.state;plog('sound '+s+(o&&o.why?' ('+o.why+')':''));
  if(s==='lost'||s==='stolen'){focusLost=Date.now();sysPause()}
  else if(s==='duck'){ducked=1;for(const r of resume.list)if(!r.el.paused)r.el.volume=0.3}
  else if(s==='gain')sysResume()});

/* ---------- the focus list: your own playlist of verses ----------
   Add surahs, verses or ranges; play the whole list straight through, or tap ▶ on one part to recite just that one,
   repeated as your listening plan says. */
const FL={items:store.get('flist',null),active:store.get('factive','all')};
function flParts(q){return String(q||'').split(',').map(x=>x.trim()).filter(x=>x&&parseFocus(x).refs.length)}
function flSave(){store.set('flist',FL.items);store.set('factive',FL.active)}
function flQ(which){return which==='all'?FL.items.join(', '):FL.items[which]}
function flActivate(which,playNow){
  if(!FL.items.length){stop();focus=[];focusQ='';store.set('focus','');FL.active='all';flSave();flRender();render();return}
  if(which!=='all'&&!(which>=0&&which<FL.items.length))which='all';
  FL.active=which;flSave();
  if(!applyFocus(flQ(which),true,true))return;
  if(playNow)setTimeout(()=>play0(),250);
}
function flAdd(q,playNow,select){
  const parts=flParts(q);
  if(!parts.length){$('#err').textContent='I could not read that. Use forms like 2:255, 2:1-5, 67 or Mulk.';return}
  if(parts.reduce((n,x)=>n+parseFocus(x).refs.length,0)+FL.items.reduce((n,x)=>n+parseFocus(x).refs.length,0)>1500){$('#err').textContent='The list would pass 1,500 verses. Remove something first.';return}
  let first=-1;parts.forEach(x=>{let i=FL.items.indexOf(x);if(i<0){FL.items.push(x);i=FL.items.length-1}if(first<0)first=i});
  closeSheets();
  if(playNow||select){flActivate(first,playNow);toast(playNow?`Playing ${describe(parseFocus(parts[0]).refs)}.`:'Added to your focus list.')}
  else{flActivate(FL.items.length===parts.length?'all':FL.active);toast(parts.length>1?`${parts.length} parts added to your focus list.`:'Added to your focus list.')}
}
function flRender(){
  const box=$('#flRows');if(!box)return;
  const n=FL.items.length;$('#flCount').textContent=n?`${n} part${n>1?'s':''}`:'';
  $('#flAll').hidden=n<2;$('#flClear').hidden=!n;
  $('#flAll').classList.toggle('on',FL.active==='all'&&n>1);
  box.innerHTML=n?FL.items.map((q,i)=>{const r=parseFocus(q).refs,on=FL.active===i||(FL.active==='all'&&n>1);
    return `<div class="flrow${FL.active===i?' cur':''}${on?' on':''}" data-fi="${i}">
      <button class="flpick" type="button" data-flsel="${i}"><span class="n">${i+1}</span><span class="t"><b>${esc(describe(r))}</b><span>${r.length} verse${r.length>1?'s':''}${FL.active===i?' · selected':''}</span></span></button>
      <button class="flb pl" type="button" data-flplay="${i}" aria-label="Play only this part">${ICON.play}</button>
      <button class="flb" type="button" data-flup="${i}" aria-label="Move up"${i===0?' disabled':''}>↑</button>
      <button class="flb" type="button" data-fldn="${i}" aria-label="Move down"${i===n-1?' disabled':''}>↓</button>
      <button class="flb x" type="button" data-flrm="${i}" aria-label="Remove from the list">✕</button></div>`}).join('')
    :'<p class="flempty">Your list is empty. Tap <b>Add verses</b> to choose a surah, a single verse or a range, such as Al-Mulk, 2:255 or 18:1-10.</p>';
}
$('#flRows').addEventListener('click',e=>{
  const g=(k)=>{const b=e.target.closest(`[data-${k}]`);return b?+b.dataset[k]:null};
  let i;
  if((i=g('flplay'))!==null){flActivate(i,true);return}
  if((i=g('flsel'))!==null){flActivate(i,false);window.scrollTo({top:0,behavior:'smooth'});return}
  if((i=g('flrm'))!==null){const was=FL.active;FL.items.splice(i,1);
    FL.active=was==='all'?'all':was===i?'all':was>i?was-1:was;flActivate(FL.items.length?FL.active:'all');toast('Removed from your list.');return}
  const mv=(i,d)=>{const j=i+d;[FL.items[i],FL.items[j]]=[FL.items[j],FL.items[i]];if(FL.active===i)FL.active=j;else if(FL.active===j)FL.active=i;flSave();flActivate(FL.active)};
  if((i=g('flup'))!==null&&i>0){mv(i,-1);return}
  if((i=g('fldn'))!==null&&i<FL.items.length-1){mv(i,1);return}
});
$('#flAll').onclick=()=>flActivate('all',true);
$('#flAdd').onclick=()=>openPicker();
$('#flClear').onclick=()=>{if(!confirm('Clear your whole focus list?'))return;FL.items=[];flActivate('all');toast('Your focus list is clear. Tap Add verses to start a new one.')};

/* ---------- app version: shown in Settings, and announced once after each update ---------- */
const APP_VERSION={n:46,date:'16 December 2026'};
const NEWS=[
  [46,'16 Dec 2026','“Quran Radio” is now “Tilawah”. App build 10: calls and alarms are detected directly, so the recitation pauses the moment the phone rings or an alarm sounds and carries on two seconds after it is over; the background keep-alive track is now pure silence (no more faint hiss) and stops during calls.'],
  [45,'16 Dec 2026','App build 9: closing Qiyam (swiping it away or backing out) stops the recitation and removes its lock-screen controls. Downloads still carry on.'],
  [44,'16 Dec 2026','Lock screen: after a pause Qiyam stays fully awake for the 15 minutes the controls are shown, so Play resumes; the Offline check lists recent lock-screen button presses.'],
  [43,'16 Dec 2026','App build 8: lock-screen Play now resumes after a pause; the Focus progress bar follows the recitation smoothly; Settings shows whether app updates install by themselves.'],
  [42,'16 Dec 2026','App build 7: play, pause, next and previous on the lock screen and in the notification, kept for 15 minutes after a pause. New reciter: Sheikh Abdullah Al-Musa, everywhere in the app (Radio, Focus verse by verse, Mushaf listening, Downloads). When new recordings are added, Qiyam offers them with one tap: “Download now”.'],
  [41,'16 Dec 2026','App build 6: from now on the app updates itself. New versions download quietly and install while Qiyam is closed or in the background, so reopening it is all you need to do.'],
  [40,'16 Dec 2026','App build 5: a phone call (incoming or outgoing) or an alarm pauses the recitation straight away, and it carries on as soon as the call or alarm is over.'],
  [39,'16 Dec 2026','Focus: your selected verses now flow one into the next without a pause. With Sheikh Asim the recitation plays on continuously. A short breath remains only between repeats of the same verse and when the selection starts again.'],
  [38,'14 Dec 2026','App build 4: long recordings no longer stop part-way, and jumping within a recording (seeking, changing reciter mid-surah) works. Offline check now tests a long recording.'],
  [37,'13 Dec 2026','Ready for the Qiyam Android app: downloads kept in your own folder (Internal storage/Qiyam), reciting and downloading with the screen locked, and updates that arrive by themselves.'],
  [36,'13 Dec 2026','A warning appears straight away if Chrome ever turns off the protection for your downloads.'],
  [35,'12 Dec 2026','Downloads safeguarded: app updates can never remove saved recitations, Mushaf pages, translation or tafsir; large downloads check that Chrome’s protection is on first.'],
  [34,'12 Dec 2026','Clearer wording on the Downloads screen.'],
  [33,'12 Dec 2026','Qiyam opens instantly from your phone, even when mobile data is weak or slow. Updates still arrive on their own and the app restarts into them.'],
  [32,'12 Dec 2026','Downloads made simple: one status and one button (Download / All saved), an Offline check that lists exactly what is on the phone, and saved files are found more reliably without the internet.'],
  [31,'12 Dec 2026','App version and “What’s new” in Settings, with a button to check for updates.'],
  [30,'12 Dec 2026','My focus list on the Focus page: add, reorder, remove or clear parts; play the whole list or one part on repeat.'],
  [29,'12 Dec 2026','Mushaf page turns can no longer leave the page out of line.'],
  [28,'12 Dec 2026','Recitation carries on by itself after a phone call.'],
  [27,'12 Dec 2026','Mushaf pages turn like a real book under your finger; new flower headings and paper-like pages.'],
  [23,'12 Dec 2026','Recitation keeps going with the screen locked — Radio moves on to the next surah.'],
  [21,'12 Dec 2026','Downloads protected from automatic clearing; storage panel; “See what is saved”; Mushaf favourites; instant play and pause for saved audio.'],
];
function verRender(){
  $('#verNo').textContent=`Version ${APP_VERSION.n}`;$('#verDate').textContent=`· ${APP_VERSION.date}`;
  $('#verNews').innerHTML=NEWS.map(([n,d,t])=>`<li><b>Version ${n} · ${esc(d)}</b>${esc(t)}</li>`).join('');
}
verRender();
(()=>{const seen=+store.get('verSeen',0);if(seen&&seen<APP_VERSION.n)setTimeout(()=>toast(`Qiyam updated to version ${APP_VERSION.n}. See what’s new in Settings.`),1500);store.set('verSeen',APP_VERSION.n)})();
$('#verCheck').onclick=async()=>{
  const st=$('#verState');
  if(NAT)return natCheckUpdates(true);
  if(!('serviceWorker' in navigator)){st.textContent='This browser cannot check for updates.';return}
  st.textContent='Checking…';
  try{
    const r=await navigator.serviceWorker.getRegistration();if(!r){st.textContent='Updates are not set up yet. Reopen Qiyam once while online.';return}
    await r.update();
    if(r.installing||r.waiting){st.textContent='A new version is being installed. Qiyam will reload in a moment.';
      navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!playing&&ra.paused&&!dl)location.reload();else showUpdate()},{once:true})}
    else st.textContent=navigator.onLine?`You have the newest version (${APP_VERSION.n}).`:'You are offline. Connect to the internet to check.';
  }catch(e){st.textContent=navigator.onLine?'Could not reach the update server. Try again shortly.':'You are offline. Connect to the internet to check.'}
};

/* ---------- Offline: one status, one button ---------- */
function offRender(){
  const st=$('#offStat');if(!st)return;
  const A=dlState.all||{},tot=(A.urls||[]).length,run=dl&&dl.id==='all',busy=dl&&dl.id!=='all';
  const have=run?dl.have:(A.n||0),miss=Math.max(0,tot-have),pc=tot?have/tot*100:0;
  $('#offBar').style.width=pc.toFixed(1)+'%';
  const go=$('#offGo'),set=(cls,icon,head,det)=>{st.className='offstat '+cls;$('#offIcon').textContent=icon;$('#offHead').textContent=head;$('#offDet').textContent=det};
  if(!tot){set('','…','Checking what is on your phone…','');go.disabled=true;go.textContent='Please wait…';return}
  if(run){set('run',Math.floor(pc)+'%',`Downloading… ${have.toLocaleString()} of ${tot.toLocaleString()} files`,NAT?'You can lock the screen or use other apps. Progress shows in a notification.':'Keep Qiyam open. If it is interrupted, it carries on by itself next time.');go.disabled=false;go.textContent='Stop';go.dataset.act='stop';return}
  if(busy){set('run','…','Another download is running','Wait for it to finish, or stop it under More download options.');go.disabled=true;go.textContent='Please wait…';return}
  if(!miss){set('ok','✓','Everything is on your phone','Qiyam works fully without the internet: all reciters, the Mushaf, translation and tafsir.');go.disabled=true;go.textContent='✓ All saved';go.dataset.act='';return}
  const first=!have;
  set('need','!',first?'Nothing saved for offline use yet':`${miss.toLocaleString()} file${miss>1?'s':''} missing`,first?'Download once and Qiyam works without the internet.':`${Math.floor(pc)}% is on your phone. ${miss<=40?'New content or a few missing files. ':''}Tap the button below to save the rest.`);
  go.disabled=!navigator.onLine;go.dataset.act='go';
  go.textContent=navigator.onLine?(first?'Download everything for offline use':`Download the ${miss.toLocaleString()} missing file${miss>1?'s':''}`):'Connect to the internet to download';
}
$('#offGo').onclick=()=>{const a2=$('#offGo').dataset.act;if(a2==='stop'){if(dl){dl.stop=true;dl.user=true;if(NAT)NAT.stopDownload()}}else if(a2==='go')startDownload('all')};
addEventListener('online',()=>offRender());addEventListener('offline',()=>offRender());
async function offStorage(){
  if(NAT){try{const s=await NAT.stats();
    $('#offStor').innerHTML=s.storage?`${gb(s.bytes)} saved in <b>Internal storage/Qiyam</b> · ${gb(s.free)} free<br><small>This folder is yours. Clearing Chrome, updating Qiyam or reinstalling it does not remove it.</small>`:'<span class="bad">Qiyam needs permission to use its folder.</span><button type="button" id="offProt">Allow</button>';
    const b=$('#offProt');if(b)b.onclick=()=>natSetup(true)}catch(e){}return}
  try{const e=await navigator.storage.estimate(),pr=navigator.storage.persisted?await navigator.storage.persisted():false;
    $('#offStor').innerHTML=`${gb(e.usage||0)} saved on this phone · ${pr?'<span class="good">protected ✓</span><br><small>Chrome will not clear these to free space. Only clearing Chrome’s data, clearing Qiyam’s site storage or uninstalling Qiyam would remove them.</small>':'<span class="bad">not protected</span><button type="button" id="offProt">Protect</button>'}`;
    const b=$('#offProt');if(b)b.onclick=()=>storProtect(true).then(offStorage);
  }catch(x){}
}
/* the offline check: exactly what is and isn't on the phone, and whether the app can find it */
$('#offChkGo').onclick=async()=>{
  const out=$('#offRep');out.textContent='Checking…';const L=[];
  if(NAT){try{
    const i=await NAT.info(),s=await NAT.stats(),have=await savedSet();haveCache=have;
    L.push(`Qiyam version ${APP_VERSION.n} · app ${i.appName} · screens version ${i.webVersion}`);
    L.push(`Folder: ${i.folder} · ${i.storage?'allowed':'NOT allowed'} · ${s.files.toLocaleString()} files, ${gb(s.bytes)} · ${gb(s.free)} free`);
    L.push(`Notifications ${i.notifications?'on':'off'} · background playback ${i.battery?'allowed':'limited by battery saver'}`);
    L.push(`App updates: ${i.selfUpdate?'install by themselves':'need a tap'}${i.selfNote?' · last: '+i.selfNote:''}`);
    try{const pl=JSON.parse(localStorage.getItem('qiyam.plog')||'[]');if(pl.length){L.push('');L.push('Lock-screen buttons (latest last):');pl.slice(-12).forEach(x=>L.push('  '+x))}}catch(e){}
    L.push('');L.push('By item:');
    for(const it of ITEMS){const urls=await it.urls(),n=urls.filter(u=>have.has(u)).length;L.push(`  ${n===urls.length?'✓':'✗'} ${it.title}: ${n} of ${urls.length}`)}
    L.push('');L.push('Sample files:');
    for(const u of [abs(mUrl(562)),abs(mUrl(1)),RECITERS[1].surah+'021.mp3',RECITERS[0].surah+'021.mp3',AUDIO+'Alafasy_128kbps/021001.mp3',abs(NARR+'en/021001.mp3')])
      L.push(`  ${have.has(u)?'✓ saved':'✗ not saved'} — ${u.replace(/^https?:\/\//,'').slice(0,70)}`);
    L.push('');L.push('Long recording test (Az-Zumar, Alafasy):');
    const lu=RECITERS[0].surah+'039.mp3';
    if(!have.has(lu))L.push('  – not saved, so not tested');
    else{
      out.textContent=L.join('\n')+'\n  testing…';
      try{const g=async(x,y)=>new Uint8Array(await (await fetch(lu,{headers:{Range:`bytes=${x}-${y}`}})).arrayBuffer());
        const x=await g(5000000,5000031),y=await g(5000016,5000031),ok=x.length===32&&y.length===16&&y.every((v,i)=>v===x[i+16]);
        L.push(`  ${ok?'✓':'✗'} reading from the middle of the file`)}catch(e){L.push('  ✗ reading from the middle: '+(e&&e.message||e))}
      L.push('  '+await new Promise(res=>{const el=new Audio();el.muted=true;el.preload='auto';let done=false;
        const fin=m=>{if(done)return;done=true;try{el.pause();el.removeAttribute('src');el.load()}catch(e){}res(m)};
        el.onerror=()=>fin('✗ the player reported an error');
        el.onloadedmetadata=()=>{const at=el.duration*0.8;el.currentTime=at;el.play().catch(()=>{});
          setTimeout(()=>fin(el.currentTime>at+1?`✓ jumped to ${fmt(at)} and kept playing`:`✗ stuck at ${fmt(el.currentTime)}`),5000)};
        el.src=lu;setTimeout(()=>fin('✗ did not start within 20 seconds'),20000)}));
    }
  }catch(x){L.push('The check stopped: '+(x&&x.message||x))}
  out.textContent=L.join('\n');return}
  try{
    const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
    L.push(`Qiyam version ${APP_VERSION.n} · offline helper ${reg&&reg.active?'running':'NOT running'}${navigator.serviceWorker&&navigator.serviceWorker.controller?'':' (not in control of this page)'}`);
    const pr=navigator.storage&&navigator.storage.persisted?await navigator.storage.persisted():false,e=navigator.storage?await navigator.storage.estimate():{};
    L.push(`Storage: ${gb(e.usage||0)} used · ${pr?'protected':'NOT protected'}`);
    const keys=(await caches.keys()).filter(k=>k.startsWith('qiyam-'));
    for(const k of keys){const n=(await (await caches.open(k)).keys()).length;L.push(`  ${k}: ${n.toLocaleString()} files`)}
    const have=await savedSet();haveCache=have;
    L.push('');L.push('By item:');
    for(const it of ITEMS){const urls=await it.urls(),n=urls.filter(u=>have.has(u)).length;L.push(`  ${n===urls.length?'✓':'✗'} ${it.title}: ${n} of ${urls.length}`)}
    L.push('');L.push('Can the app find saved files?');
    const samples=[abs(mUrl(562)),abs(mUrl(1)),RECITERS[1].surah+'021.mp3',RECITERS[0].surah+'021.mp3',AUDIO+'Alafasy_128kbps/021001.mp3',abs(NARR+'en/021001.mp3')];
    for(const u of samples){
      const plain=await caches.match(u),loose=plain||await caches.match(u,{ignoreVary:true,ignoreSearch:true});
      L.push(`  ${plain?'✓ found':loose?'⚠ found only loosely':'✗ not saved'} — ${u.replace(/^https?:\/\//,'').slice(0,70)}`);
    }
  }catch(x){L.push('The check stopped: '+(x&&x.message||x))}
  out.textContent=L.join('\n');
};
/* ---------- start ---------- */
applyLook();renderChips();ps.value=1;syncPick();renderRecChips();renderRList();
let start=store.get('focus','1');
const hm=location.hash.match(/^#f=(.+)$/);if(hm){try{start=decodeURIComponent(hm[1])}catch(e){}}
const fromList=Array.isArray(FL.items)&&FL.items.length&&(!hm||start.trim()===flQ(FL.active)||FL.items.includes(start.trim()));
if(hm&&!fromList){if(!applyFocus(start,true))applyFocus('1',true)}
else if(Array.isArray(FL.items)){FL.items=FL.items.filter(x=>parseFocus(x).refs.length);flActivate(FL.active)}
else if(!applyFocus(start,true))applyFocus('1',true);
if(synth&&synth.onvoiceschanged!==undefined)synth.onvoiceschanged=()=>{};
if(!NAT&&'serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname))){
  const had=!!navigator.serviceWorker.controller;
  setTimeout(autoResume,4000);
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update().catch(()=>{});setInterval(()=>r.update().catch(()=>{}),30*60*1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){wakeT=Date.now();r.update().catch(()=>{})}})}).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;
    // a fresh start or a return to the app: load the new version straight away, unless something is playing or downloading
    const idle=!playing&&ra.paused&&!dl&&!(typeof tp!=='undefined'&&tp.on);
    if(idle&&Date.now()-wakeT<30000)location.reload();else showUpdate()});
}
let wakeT=Date.now();
function showUpdate(){
  if(document.getElementById('updBar'))return;
  const b=document.createElement('button');b.id='updBar';b.type='button';b.className='updbar';
  b.textContent='Qiyam has been updated — tap here to load the new version';
  b.onclick=()=>{if(dl&&!NAT){toast('Finish or stop the download first.');return}if(NAT)NAT.applyWeb();else location.reload()};document.body.appendChild(b);
}
/* ---------- new recordings or pages added to Qiyam: one tap to bring the phone up to date ---------- */
async function newContentCheck(){
  if(dl||view==='downloads')return;
  let have,urls;try{have=await savedSet();urls=await ALL.urls()}catch(e){return}
  const miss=urls.filter(u=>!have.has(u));
  if(!miss.length||have.size<urls.length*0.6)return;              // all saved, or a first download not yet done (Downloads covers that)
  const key=miss.length,seen=store.get('newSeen',{});
  if(seen.n===key&&Date.now()-seen.t<3*86400000)return;            // "Later" was chosen for this same set recently
  const names=[];for(const it of ITEMS){const u=await it.urls();if(u.some(x=>!have.has(x)))names.push(it.title.replace(/^Tilawah — /,'').replace(/^Focus, verse by verse — /,''))}
  if(document.getElementById('newBar'))return;
  const b=document.createElement('div');b.id='newBar';b.className='updbar newbar';
  b.innerHTML=`<span><b>New to download:</b> ${esc(names.slice(0,2).join(', '))}${names.length>2?' and more':''} · ${miss.length.toLocaleString()} file${miss.length>1?'s':''}</span><span class="nbtns"><button type="button" data-nb="later">Later</button><button type="button" data-nb="go">Download now</button></span>`;
  b.onclick=e=>{const k=e.target.closest('[data-nb]');if(!k)return;b.remove();
    if(k.dataset.nb==='later'){store.set('newSeen',{n:key,t:Date.now()});return}
    setView('downloads');startDownload('all')};
  document.body.appendChild(b);
}
setTimeout(newContentCheck,9000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(newContentCheck,4000)});
/* ---------- the Qiyam Android app: its own folder, downloads that carry on with the screen off, and updates ---------- */
let natChecked=0;
function natPaint(){
  if(!dl)return;const it=[SEL,ALL,...ITEMS].find(x=>x.id===dl.id),b=document.querySelector(`[data-dl="${dl.id}"]`);
  if(b&&it)b.innerHTML=itemHTML(it,dl.have,dl.total,true);offRender();
  $('#pgTitle').textContent=view==='downloads'&&dl.total?`Downloads · ${Math.floor(dl.have/dl.total*100)}%`:VIEWS[view][1];
}
async function natDownload(id,it){
  let i;try{i=await NAT.info()}catch(e){toast('Qiyam could not reach its folder.');return}
  if(!i.storage){natSetup(true);toast('First allow Qiyam to use its folder (step 1 above).');return}
  if(!navigator.onLine){toast('Connect to the internet to download.');return}
  const urls=await it.urls();
  dl={id,stop:false,user:false,have:(dlState[id]&&dlState[id].n)||0,total:urls.length,fail:0};
  try{localStorage.setItem(RESUME,id)}catch(e){}
  document.querySelectorAll('[data-dlgo]').forEach(b=>b.disabled=true);natPaint();
  try{await NAT.download({id,urls})}catch(e){dl=null;toast('The download could not start: '+(e&&e.message||e));renderDownloads()}
}
function natProgress(o){
  if(!o||!o.id)return;
  if(!dl||dl.id!==o.id){if(!o.running)return;dl={id:o.id,stop:false,user:false,have:0,total:0,fail:0}}
  dl.have=o.have;dl.total=o.total;dl.fail=o.fail;
  if(o.running){natPaint();return}
  const r=dl,it=[SEL,ALL,...ITEMS].find(x=>x.id===r.id)||{title:'Download'};dl=null;lastEnd=Date.now();$('#pgTitle').textContent=VIEWS[view][1];
  const full=o.error==='full',perm=o.error==='storage';
  if(o.stopped||(!full&&!perm&&!r.fail&&r.have>=r.total)){try{localStorage.removeItem(RESUME)}catch(e){}}
  toast(perm?'Qiyam needs permission to use its folder. Open Downloads to allow it.':full?'Your phone is out of space. Free some up, then tap Continue download.':o.stopped?`Stopped at ${Math.floor(r.have/Math.max(1,r.total)*100)}%. Tap Continue download to carry on.`:r.fail?`${r.fail} file${r.fail===1?'':'s'} could not be saved even after 4 tries — tap Continue download to fetch just those.`:`${it.title}: 100% saved for offline use.`);
  renderDownloads();
}
async function natSetup(force){
  const card=$('#natSetup');if(!card)return;
  let i;try{i=await NAT.info()}catch(e){return}
  const ok={storage:i.storage,notifications:i.notifications,battery:i.battery};
  card.querySelectorAll('[data-ns]').forEach(r=>{const d=!!ok[r.dataset.ns];r.classList.toggle('done',d);r.querySelector('.nsi').textContent=d?'✓':r.dataset.n;r.querySelector('button').hidden=d});
  const need=!ok.storage||!ok.notifications||!ok.battery;card.hidden=!need;
  if(ok.storage&&!natSetup.had&&view==='downloads'&&!dl)renderDownloads();
  natSetup.had=ok.storage;
  if(need&&(force||!store.get('natSetupSeen',0))){store.set('natSetupSeen',1);setView('downloads')}
}
function natAppBar(r){
  if(document.getElementById('appBar'))return;
  const b=document.createElement('button');b.id='appBar';b.type='button';b.className='updbar';
  b.textContent='A new version of the Qiyam app is ready — tap to install. Your downloads stay.';
  b.onclick=async()=>{b.textContent='Downloading the update…';
    try{await NAT.installApp({url:r.appUrl});b.remove()}
    catch(e){const m=String(e&&e.message||e);b.textContent=m.includes('permission')?'Allow “Install unknown apps” for Qiyam, come back, then tap here again.':'The update could not be downloaded. Tap to try again.'}};
  document.body.appendChild(b);
}
async function natCheckUpdates(manual){
  natChecked=Date.now();const st=$('#verState');
  if(manual)st.textContent='Checking…';
  let r;try{r=await NAT.checkUpdates()}catch(e){if(manual)st.textContent='Could not check. Try again shortly.';return}
  const webNew=r.webReady>APP_VERSION.n,appNew=r.appLatest>r.appCode&&r.appUrl,quiet=r.selfUpdate&&!r.needsTap;
  if(appNew&&!quiet)natAppBar(r);   // from build 6 the app installs its own updates when you leave it; the bar is only a fallback
  if(webNew){if(manual){st.textContent=`Version ${r.webReady} is ready. Loading it now…`;setTimeout(()=>NAT.applyWeb(),1200)}else showUpdate()}
  else if(manual)st.textContent=!navigator.onLine?'You are offline. Connect to the internet to check.':appNew?(quiet?'A new version of the app is downloading. It installs itself the next time you leave Qiyam while nothing is playing; just reopen it.':'A new version of the app itself is ready. Tap the bar at the bottom to install it.'):`You have the newest version (${APP_VERSION.n}).`;
}
if(NAT){
  document.documentElement.classList.add('native');
  NAT.addListener('dl',natProgress);
  NAT.addListener('web',()=>{const idle=!playing&&ra.paused&&!dl&&!(typeof tp!=='undefined'&&tp.on);if(idle&&Date.now()-wakeT<30000)NAT.applyWeb();else showUpdate()});
  NAT.downloadState().then(o=>{if(o&&o.running)natProgress(o)}).catch(()=>{});
  NAT.info().then(i=>{$('#verDate').textContent=`· ${APP_VERSION.date} · app ${i.appName}`;
    $('#verState').textContent=(i.selfUpdate?'App updates install by themselves when you leave Qiyam.':'App updates need a tap: allow “Install unknown apps” for Qiyam to make them automatic.')+(i.selfNote?` Last: ${i.selfNote}`:'')}).catch(()=>{});
  $('#natSetup').addEventListener('click',e=>{const b=e.target.closest('[data-nsgo]');if(!b)return;const k=b.dataset.nsgo;
    (k==='storage'?NAT.requestStorage():k==='notifications'?NAT.requestNotifications():NAT.requestBattery()).then(()=>setTimeout(()=>natSetup(false),800)).catch(()=>{})});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;wakeT=Date.now();natSetup(false);if(Date.now()-natChecked>30*60*1000)natCheckUpdates(false)});
  setTimeout(()=>natSetup(false),600);setTimeout(autoResume,4000);setTimeout(()=>natCheckUpdates(false),8000);
}
setTimeout(prepText,2500);
setView('home'); // the app always opens on the Focus home page
window.Qiyam={parseFocus,buildSteps:()=>buildSteps(),get focus(){return focus},cfg,au};
}
