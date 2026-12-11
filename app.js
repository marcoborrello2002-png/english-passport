{
const LV=["A1","A2","B1","B2","C1","C2"];
const SK={vocab:"Parole",listen:"Ascolto",speak:"Parlato"};
const STEPS=[["review","Ripasso"],["new","Parole nuove"],["listen","Ascolto"],["speak","Parlato"]];
const INT=[1,2,4,7,14,30,60];
const KEY="ep2_state";
const CODES={london:"LHR",edinburgh:"EDI",dublin:"DUB",liverpool:"LPL",newyork:"JFK",sanfrancisco:"SFO",sydney:"SYD",vancouver:"YVR",capetown:"CPT",auckland:"AKL"};
const RANKS=[[0,"Turista"],[300,"Viaggiatore"],[1000,"Esploratore"],[2500,"Giramondo"],[5000,"Cittadino del mondo"],[10000,"Ambasciatore"]];
const GOAL=100;
const GEAR=`<button class="gear" id="gear" aria-label="Impostazioni"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg><span>Impostazioni</span></button>`;
const app=document.getElementById("app");
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>fmt(new Date());
const addDays=(ds,n)=>{const [y,m,d]=ds.split("-").map(Number);return fmt(new Date(y,m-1,d+n))};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clampLv=l=>Math.max(0,Math.min(4,l));
const ICON_PLAY='<svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
const ICON_MIC='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;

let S=null,C=null,R={};
const fresh=()=>({v:4,weekly:[],placedAt:"",placed:false,lv:{vocab:1,listen:1,speak:1},hist:{vocab:[],listen:[],speak:[]},words:[],known:[],seen:{listen:[],talk:[],shadow:[]},days:{},today:null,
  city:{},cur:"",mist:[],xp:0,xpDay:{},freezes:0,freezeAt:0,badges:{},stats:{perfectListen:0,aiTalks:0,fixed:0,cities:0,dict:0},
  set:{key:"",model:"",voice:"",time:"20:00",rate:1,accents:true}});

/* ---------- storage ---------- */
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast("Non riesco a salvare: lo spazio del browser è pieno o bloccato.")}}
function merge(o){const f=fresh();const s=Object.assign(f,o,{set:Object.assign(f.set,o.set||{}),seen:Object.assign(f.seen,o.seen||{}),stats:Object.assign(f.stats,o.stats||{})});if((o.v||2)<4){s.seen.listen=[];s.seen.talk=[];s.v=4}if(!s.placedAt&&s.placed)s.placedAt=Object.keys(s.days).sort()[0]||today();return s}
function load(){try{const t=localStorage.getItem(KEY);if(t)return merge(JSON.parse(t))}catch(e){}return fresh()}
function toast(m){const t=document.createElement("div");t.className="toast";t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),3800)}
function download(name,text,type){const b=new Blob([text],{type});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}

/* ---------- sound ---------- */
let actx=null;
function thud(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;const o=actx.createOscillator(),g=actx.createGain();o.type="sine";o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(50,t+.18);g.gain.setValueAtTime(.6,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.26)}catch(e){}}
function ding(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;[660,880].forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.09);g.gain.exponentialRampToValueAtTime(.18,t+i*.09+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.09+.3);o.connect(g).connect(actx.destination);o.start(t+i*.09);o.stop(t+i*.09+.32)})}catch(e){}}

/* ---------- voice out ---------- */
let voices=[];
const NOVELTY=/\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley|pipe organ|hysterical|deranged|brutte notizie|buone notizie|campane|bollicine|violoncelli|tremolio|organo|giullare|sussurro|trinoidi|stelle|vibrato)\b/i;
function isNovelty(v){const u=v.voiceURI||"";return /speech\.synthesis\.voice\.|eloquence|\.effects?\./i.test(u)||NOVELTY.test(v.name)}
const vid=v=>v.voiceURI||v.name;
function loadVoices(){try{const seen=new Set();voices=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang)&&!isNovelty(v)).filter(v=>{const k=v.name+"|"+v.lang;if(seen.has(k))return false;seen.add(k);return true})}catch(e){voices=[]}}
try{loadVoices();speechSynthesis.onvoiceschanged=loadVoices;let tries=0;const iv=setInterval(()=>{loadVoices();if(voices.length||++tries>20)clearInterval(iv)},250)}catch(e){}
function tier(v){const n=v.name+" "+(v.voiceURI||"");
  if(/premium|neural|natural|online/i.test(n))return 3;
  if(/enhanced|siri|google/i.test(n))return 2;
  if(/compact|espeak|e-speak|mbrola/i.test(n))return 0;
  return 1}
function rank(v){let s=tier(v)*10;if(/en[-_]GB/i.test(v.lang))s+=3;else if(/en[-_]US/i.test(v.lang))s+=2;if(/samantha|daniel|serena|ava|zoe|evan|libby|sonia|ryan|aria|jenny|guy|kate|oliver/i.test(v.name))s+=2;if(v.localService)s+=1;return s}
const TIER_LABEL=["base","standard","buona","ottima"];
const sameLang=(v,l)=>v.lang.replace("_","-").toLowerCase().startsWith(l.toLowerCase());
function voicePair(accent){
  const sorted=[...voices].sort((a,b)=>rank(b)-rank(a));
  let main=voices.find(v=>vid(v)===S.set.voice||v.name===S.set.voice)||sorted[0]||null;
  if(accent&&S.set.accents!==false&&main){const loc=sorted.filter(v=>sameLang(v,accent)&&tier(v)>=tier(main));if(loc.length){const m=loc[0];return [m,loc[1]||sorted.find(v=>v!==m&&tier(v)>=tier(m)-1)||m]}}
  const other=sorted.find(v=>v!==main&&v.lang!==main?.lang&&tier(v)>=tier(main||{name:""})-1)||sorted.find(v=>v!==main)||main;return [main,other]
}
function chunks(text){const parts=String(text).match(/[^.!?;]+[.!?;]*\s*/g)||[String(text)];const out=[];let cur="";for(const p of parts){if((cur+p).length>180&&cur){out.push(cur);cur=p}else cur+=p}if(cur.trim())out.push(cur);return out}
function utter(text,v,rate,pitch){const u=new SpeechSynthesisUtterance(text);if(v){u.voice=v;u.lang=v.lang}else u.lang="en-GB";u.rate=Math.max(.5,Math.min(1.5,(rate||1)*(S.set.rate||1)));u.pitch=pitch||1;return u}
let AUD=null;const player=new Audio();player.preload="auto";let playSeq=0;
const natOn=()=>AUD&&S.set.natural!==false;
function stopVoice(){playSeq++;try{player.pause()}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
function playFiles(files,rate){const seq=++playSeq;try{speechSynthesis.cancel()}catch(e){}let i=0;
  const next=()=>{if(seq!==playSeq||i>=files.length)return;player.src="audio/"+files[i++];player.playbackRate=Math.max(.5,Math.min(1.5,(rate||1)/.95*(S.set.rate||1)));try{player.preservesPitch=true;player.webkitPreservesPitch=true}catch(e){}player.onended=()=>setTimeout(next,files.length>1?250:0);player.play().catch(()=>{})};next();return true}
function speakQ(list){try{speechSynthesis.cancel();if(speechSynthesis.paused)speechSynthesis.resume()}catch(e){}setTimeout(()=>list.forEach(u=>speechSynthesis.speak(u)),60)}
function say(text,rate,accent){const f=natOn()&&AUD["t|"+String(text).trim()];if(f)return playFiles([f],rate||.95);if(!("speechSynthesis" in window))return toast("La voce non è disponibile su questo browser.");loadVoices();const [v]=voicePair(accent);speakQ(chunks(text).map(t=>utter(t,v,rate||.95)))}
function sayLines(lines,rate,accent){if(natOn()){const fs=lines.map(l=>AUD[(l.s==="B"?"B|":"A|")+String(l.text).trim()]);if(fs.length&&fs.every(Boolean))return playFiles(fs,rate)}if(!("speechSynthesis" in window))return toast("La voce non è disponibile su questo browser.");loadVoices();const [a,b]=voicePair(accent);const same=!b||a===b;speakQ(lines.flatMap(l=>chunks(l.text).map(t=>utter(t,l.s==="A"?a:b,rate,same?(l.s==="A"?1.08:.92):1))))}

/* ---------- voice in ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,listening=false;
function micMsg(t){const p=$("#partial");if(p)p.textContent=t}
function micToggle(){
  if(!SR)return;
  if(listening&&rec){try{rec.stop()}catch(e){}return}
  stopVoice();
  try{
    rec=new SR();rec.lang="en-US";rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;
    const ta=$("#say");const base=ta?ta.value.trim():"";let fin="",tmp="",got=false,err="";
    const put=()=>{const t=$("#say");if(t)t.value=(base+" "+fin+" "+tmp).replace(/\s+/g," ").trim()};
    rec.onstart=()=>micMsg("Ti ascolto… parla in inglese, poi tocca di nuovo il microfono.");
    rec.onresult=e=>{fin="";tmp="";for(const r of e.results){if(r.isFinal)fin+=r[0].transcript+" ";else tmp+=r[0].transcript+" "}got=true;put()};
    rec.onend=()=>{listening=false;$("#mic")?.classList.remove("on");put();
      if(got)micMsg("Fatto. Se vuoi correggi il testo, poi premi il pulsante.");
      else if(!err)micMsg("Non ho ricevuto niente. Riprova parlando subito dopo il tocco, oppure tocca il riquadro e usa il microfono della tastiera (impostala in inglese).")};
    rec.onerror=e=>{err=e.error;listening=false;$("#mic")?.classList.remove("on");
      const m={"not-allowed":"Il microfono non è consentito per questo sito. Controlla i permessi del browser, oppure usa il microfono della tastiera.","service-not-allowed":"Il riconoscimento vocale non è disponibile qui (su iPhone serve Siri attivo). Tocca il riquadro e usa il microfono della tastiera.","no-speech":"Non ho sentito niente. Tocca il microfono e parla subito.","network":"Serve internet per il riconoscimento vocale.","audio-capture":"Non trovo il microfono."}[e.error];
      if(e.error!=="aborted")micMsg(m||"Non ho capito, riprova o usa il microfono della tastiera.")};
    rec.start();listening=true;$("#mic")?.classList.add("on");
  }catch(e){micMsg("Il riconoscimento vocale non parte su questo browser: tocca il riquadro e usa il microfono della tastiera.")}
}
function composer(ph){return `<div class="composer q">${SR?`<button class="mic" id="mic" aria-label="Parla">${ICON_MIC}</button>`:""}<textarea id="say" placeholder="${esc(ph)}" autocapitalize="sentences"></textarea><span></span></div><p class="partial" id="partial">${SR?"Premi il microfono e parla in inglese. Puoi anche scrivere.":"Tocca il campo e usa il microfono della tastiera (impostala in inglese) oppure scrivi."}</p>`}
function bindComposer(onSend){const m=$("#mic");if(m)m.onclick=micToggle;const ta=$("#say");if(onSend&&ta)ta.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();onSend()}}}
function stopMic(){if(listening&&rec){try{rec.stop()}catch(e){}}}

/* ---------- own-voice recorder ---------- */
const canRec=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
let mrec=null,mstream=null,lastRec=null;
function recorderHTML(){return canRec?`<div class="row recrow"><button class="ghost" id="recb">Registra la tua voce</button><audio id="recp" controls hidden></audio></div>`:""}
function bindRecorder(onRec){
  const b=$("#recb");if(!b)return;lastRec=null;
  b.onclick=async()=>{
    if(mrec&&mrec.state==="recording"){mrec.stop();return}
    stopMic();stopVoice();
    try{mstream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return toast("Microfono non consentito per la registrazione.")}
    const chunks=[];mrec=new MediaRecorder(mstream);
    mrec.ondataavailable=e=>chunks.push(e.data);
    mrec.onstop=()=>{mstream.getTracks().forEach(t=>t.stop());lastRec=new Blob(chunks,{type:mrec.mimeType||"audio/webm"});const a=$("#recp");if(a){a.src=URL.createObjectURL(lastRec);a.hidden=false;a.play().catch(()=>{})}if(onRec)onRec(lastRec);const bb=$("#recb");if(bb){bb.textContent="Registra di nuovo";bb.classList.remove("on")}};
    mrec.start();b.textContent="Stop registrazione";b.classList.add("on");setTimeout(()=>{if(mrec&&mrec.state==="recording")mrec.stop()},9000);
  };
}

const withTimeout=(pr,ms,code)=>Promise.race([pr,new Promise((_,rej)=>setTimeout(()=>rej({code:code||"timeout"}),ms))]);
const blobToB64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]||"");r.onerror=rej;r.readAsDataURL(blob)});
async function blobToWav64(blob){
  const buf=await blob.arrayBuffer();const AC=window.AudioContext||window.webkitAudioContext;const ac=new AC();
  const dec=await new Promise((res,rej)=>{const p=ac.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej)});
  const rate=22050,len=Math.max(1,Math.ceil(dec.duration*rate));const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;const off=new OAC(1,len,rate);const src=off.createBufferSource();src.buffer=dec;src.connect(off.destination);src.start();
  const out=await new Promise((res,rej)=>{off.oncomplete=e=>res(e.renderedBuffer);const p=off.startRendering();if(p&&p.then)p.then(res,rej)});ac.close&&ac.close();const d=out.getChannelData(0);
  const ab=new ArrayBuffer(44+d.length*2),v=new DataView(ab);const w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  w(0,"RIFF");v.setUint32(4,36+d.length*2,true);w(8,"WAVE");w(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,d.length*2,true);
  for(let i=0;i<d.length;i++){const x=Math.max(-1,Math.min(1,d[i]));v.setInt16(44+i*2,x<0?x*0x8000:x*0x7fff,true)}
  const bytes=new Uint8Array(ab);let bin="";for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));return btoa(bin);
}

/* ---------- text matching ---------- */
const norm=s=>" "+String(s).toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9' ]+/g," ").replace(/\s+/g," ").trim()+" ";
const words=s=>norm(s).trim().split(" ").filter(Boolean);
const NUM={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
function hasKey(text,k){const t=norm(text);const kk=norm(k).trim();if(!kk)return true;if(/^\d+$/.test(kk))return t.includes(" "+kk+" ")||t.replace(/ /g,"").includes(kk)||Object.entries(NUM).some(([w,n])=>String(n)===kk&&t.includes(" "+w+" "));return t.includes(kk.length<=3?" "+kk+" ":kk)}
function keyScore(text,groups){let hit=0;const miss=[];groups.forEach(g=>{if(g.some(k=>hasKey(text,k)))hit++;else miss.push(g[0])});return{sc:groups.length?hit/groups.length:1,miss}}
function lcsMatch(a,b){const dp=Array(a.length+1).fill(0).map(()=>Array(b.length+1).fill(0));for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=a[i-1]===b[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);const hit=new Set();let i=a.length,j=b.length;while(i>0&&j>0){if(a[i-1]===b[j-1]){hit.add(j-1);i--;j--}else if(dp[i-1][j]>=dp[i][j-1])i--;else j--}return{l:dp[a.length][b.length],hit}}
function similarity(said,target){const a=words(said),b=words(target);if(!b.length)return 0;const {l}=lcsMatch(a,b);return Math.round(2*l/(a.length+b.length)*100)}
function wordDiff(said,target){
  const raw=String(target).split(/\s+/).filter(Boolean);const b=raw.map(w=>norm(w).trim());const {hit}=lcsMatch(words(said),b);
  const miss=raw.filter((w,i)=>b[i]&&!hit.has(i)).map(w=>w.replace(/[^\w']/g,""));
  return{html:raw.map((w,i)=>`<span class="${!b[i]||hit.has(i)?"w-ok":"w-miss"}">${esc(w)}</span>`).join(" "),miss}
}

/* ---------- optional AI (Gemini, user's own free key) ---------- */
const MODELS=["gemini-flash-latest","gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite","gemini-3.1-flash-lite","gemini-2.5-flash"];
const aiOn=()=>!!S.set.key;
const cleanKey=k=>String(k||"").replace(/[\s"'“”‘’]/g,"");
async function ask(prompt,extra){
  if(!aiOn())throw{code:"no_ai"};
  const list=S.set.model?[S.set.model,...MODELS.filter(m=>m!==S.set.model)]:MODELS;
  let last=null,keyErr=null;
  for(const m of list){
    let r;
    const ctl=window.AbortController?new AbortController():null;const tmo=setTimeout(()=>ctl&&ctl.abort(),extra?40000:30000);
    try{r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,{method:"POST",signal:ctl?ctl.signal:undefined,headers:{"Content-Type":"application/json","x-goog-api-key":cleanKey(S.set.key)},body:JSON.stringify({contents:[{role:"user",parts:[...(extra||[]),{text:prompt+"\nReply with valid JSON only."}]}],generationConfig:{responseMimeType:"application/json",temperature:.9}})})}
    catch(e){clearTimeout(tmo);throw{code:e&&e.name==="AbortError"?"timeout":"network"}}
    clearTimeout(tmo);
    if(!r.ok){
      const j=await r.json().catch(()=>({}));const msg=j?.error?.message||"";const st=j?.error?.status||"";
      const reasons=JSON.stringify(j?.error?.details||[]);
      const isKey=r.status===401||/API_KEY_INVALID|API key not valid|API_KEY_|ACCESS_TOKEN|unregistered callers|SERVICE_DISABLED/i.test(msg+reasons);
      if(isKey){keyErr={code:"key",message:msg};break}
      if(r.status===429){last={code:"rate_limited",message:msg};continue}
      if(r.status===404||r.status===403||r.status===400||st==="NOT_FOUND"){last={code:"model",message:msg};continue}
      last={code:"http"+r.status,message:msg};continue;
    }
    const j=await r.json();const txt=j?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
    if(S.set.model!==m){S.set.model=m;save()}
    const clean=txt.replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/,"").trim();
    try{return JSON.parse(clean)}catch(e){const mm=clean.match(/\{[\s\S]*\}/);if(mm)try{return JSON.parse(mm[0])}catch(_){}throw{code:"parse"}}
  }
  throw keyErr||last||{code:"model"};
}
function aiErr(e){return e?.code==="timeout"?"L'AI non ha risposto in tempo. Controlla la connessione e riprova.":e?.code==="key"?"La chiave Gemini non è valida o non è attiva. Controllala nelle Impostazioni.":e?.code==="rate_limited"?"Hai raggiunto il limite gratuito di richieste per ora. Riprova tra qualche minuto.":e?.code==="network"?"Sembri offline: la modalità AI ha bisogno di internet.":e?.code==="model"?"Google non ha accettato nessuno dei modelli AI provati con questa chiave.":"L'AI non ha risposto bene. Riprova tra poco."}

/* ---------- AI prompts ---------- */
const THEMES=["checking in at a hotel","ordering food at a restaurant","asking for directions","a gate change at the airport","renting a car","buying train tickets","chatting with a stranger at a bar","at the pharmacy","booking a guided tour","small talk with a new colleague","changing a booking on the phone","lost luggage","making weekend plans with a friend","a problem with the hotel room","shopping for clothes","talking about hobbies at a party"];
const P={
 words:n=>`You are an English teacher for an Italian adult whose goal is to speak fluently and travel. Generate ${n} useful English vocabulary items at CEFR ${LV[S.lv.vocab]} level (words, collocations, phrasal verbs useful when speaking). Do NOT use any of: ${[...S.words.map(w=>w.w),...S.known].slice(-400).join(", ")}.
Format: {"words":[{"w":"word or phrase","it":"short Italian translation","ex":"natural English example sentence","exIt":"Italian translation of the example"}]}`,
 listen:()=>{const l=S.lv.listen;return `Write a short realistic spoken dialogue for an Italian learner at CEFR ${LV[l]} listening level. Situation: ${pick(THEMES)}. Two speakers, A and B, ${l<2?6:l<4?8:10} lines, natural spoken English. Then 3 multiple-choice comprehension questions in English (4 options each, the correct one FIRST).
Format: {"title":"short Italian title","lines":[["A","..."],["B","..."]],"qs":[["question",["correct","wrong","wrong","wrong"]]]}`},
 start:(sc,lv)=>`You are role-playing to help an Italian learner practise SPEAKING English at CEFR ${LV[lv]}. Scenario: ${sc}. You play the other person in the scene (never a teacher). Open with one short natural line (max 2 sentences) at ${LV[lv]}.
Format: {"title_it":"short Italian title","role_it":"who you are, in Italian","goal_it":"what the learner should try to achieve, one Italian sentence","line":"your first line in English"}`,
 turn:(m,tr,last)=>`Role-play to help an Italian learner practise speaking English at CEFR ${LV[m.lv]}. Scenario: ${m.sc}. You are: ${m.role}. Transcript:\n${tr}\nStay in character, reply in 1-2 short sentences at ${LV[m.lv]} level, usually ending with a question. Don't correct mistakes now. If the learner writes Italian or seems stuck, help gently in simple English. ${last?"This is your LAST line: wrap up naturally and say goodbye.":""}
Format: {"line":"..."}`,
 feedback:(m,tr)=>`You are an encouraging English teacher. Evaluate only the LEARNER lines (target CEFR ${LV[m.lv]}). Text may come from speech recognition: ignore punctuation and capitalisation. Transcript:\n${tr}
Format: {"score":0-100 integer (80+ means this level is easy for them),"summary_it":"two Italian sentences: one strength, one thing to improve","corrections":[{"you":"learner sentence","better":"more natural version","why_it":"short Italian reason"}],"phrases":[{"en":"useful phrase for this situation","it":"Italian"}]}
At most 4 corrections (only real mistakes), exactly 3 phrases.`
};

/* ---------- gamification ---------- */
const rankOf=xp=>{let r=RANKS[0],n=RANKS[1];for(let i=0;i<RANKS.length;i++){if(xp>=RANKS[i][0]){r=RANKS[i];n=RANKS[i+1]||null}}return{name:r[1],from:r[0],next:n}};
function addXP(n){if(!n)return;const before=rankOf(S.xp).name;S.xp+=n;S.xpDay[today()]=(S.xpDay[today()]||0)+n;save();floatXP(n);const after=rankOf(S.xp).name;if(after!==before)R.rankUp=after}
function floatXP(n){const t=document.createElement("div");t.className="xpfly";t.textContent="+"+n;document.body.appendChild(t);setTimeout(()=>t.remove(),1200)}
const BADGES=[
 ["first","Primo volo","Completa la prima sessione",s=>Object.values(s.days).some(d=>d.done)],
 ["streak3","Tre di fila","3 giorni consecutivi",s=>streak(s)>=3],
 ["streak7","Una settimana","7 giorni consecutivi",s=>streak(s)>=7],
 ["streak30","Un mese intero","30 giorni consecutivi",s=>streak(s)>=30],
 ["w50","50 parole","50 parole nel ripasso",s=>s.words.length>=50],
 ["w200","200 parole","200 parole nel ripasso",s=>s.words.length>=200],
 ["w500","500 parole","500 parole nel ripasso",s=>s.words.length>=500],
 ["strong100","Memoria d'acciaio","100 parole consolidate",s=>s.words.filter(w=>w.box>=3).length>=100],
 ["city1","Primo timbro","Completa la prima città",s=>s.stats.cities>=1],
 ["city5","Mezzo mondo","Completa 5 città",s=>s.stats.cities>=5],
 ["city10","Giro del mondo","Completa tutte le 10 città",s=>s.stats.cities>=10],
 ["ear","Orecchio fino","5 ascolti perfetti",s=>s.stats.perfectListen>=5],
 ["fix10","Errori battuti","Correggi 10 errori del quaderno",s=>s.stats.fixed>=10],
 ["ai","Chiacchierone","Prima conversazione con AI",s=>s.stats.aiTalks>=1],
 ["b1","Livello B1","Arriva a B1 in tutte le abilità",s=>Math.min(s.lv.vocab,s.lv.listen,s.lv.speak)>=2],
 ["b2","Livello B2","Arriva a B2 in tutte le abilità",s=>Math.min(s.lv.vocab,s.lv.listen,s.lv.speak)>=3],
 ["dict","Scriba","10 frasi di dettato",s=>s.stats.dict>=10],
 ["week1","Primo bilancio","Completa il ripasso settimanale",s=>(s.weekly||[]).length>=1],
 ["week4","Un mese di bilanci","4 ripassi settimanali",s=>(s.weekly||[]).length>=4]
];
function checkBadges(){const got=[];BADGES.forEach(([id,name,,fn])=>{if(!S.badges[id]&&fn(S)){S.badges[id]=today();got.push(name)}});if(got.length){save();got.forEach((n,i)=>setTimeout(()=>{toast("Nuova medaglia: "+n);ding()},600+i*900))}}
function celebrate(kicker,title,sub,onClose){
  const o=document.createElement("div");o.className="overlay";
  o.innerHTML=`<div class="stampbox"><div class="bigstamp ${reduced?"":"anim"}"><span>${esc(kicker)}</span><b>${esc(title)}</b><span>${esc(today().split("-").reverse().join("."))}</span></div><p class="ex">${esc(sub)}</p><button class="primary" id="ovc">Continua</button></div>`;
  document.body.appendChild(o);setTimeout(thud,reduced?0:380);
  o.querySelector("#ovc").onclick=()=>{o.remove();onClose&&onClose()};
}
const isActive=d=>!!(S.days[d]?.done||S.days[d]?.frozen);
function streak(s){s=s||S;let d=today(),n=0;const act=x=>!!(s.days[x]?.done||s.days[x]?.frozen);if(!act(d))d=addDays(d,-1);while(act(d)){if(s.days[d].done)n++;d=addDays(d,-1)}return n}
function applyFreezes(){
  const y=addDays(today(),-1);if(isActive(y)||!S.freezes)return;
  let d=y;const gap=[];while(!isActive(d)&&gap.length<=S.freezes){gap.push(d);d=addDays(d,-1)}
  if(isActive(d)&&gap.length<=S.freezes){gap.forEach(g=>S.days[g]={frozen:true});S.freezes-=gap.length;save();setTimeout(()=>toast(`Salva-serie usato per ${gap.length} giorn${gap.length>1?"i":"o"}: la tua serie è salva!`),800)}
}
function awardFreeze(){const st=streak();if(st>0&&st%7===0&&S.freezeAt!==st&&S.freezes<2){S.freezes++;S.freezeAt=st;save();setTimeout(()=>toast("7 giorni di fila: hai guadagnato un salva-serie!"),1500)}}

/* ---------- missions ---------- */
const cityById=id=>C.missions.find(c=>c.id===id);
function cityScenes(c){
  const L=C.listen.map((x,i)=>i).filter(i=>C.listen[i].lv===c.lv).slice(c.k*3,c.k*3+3);
  const T=C.talks.map((x,i)=>i).filter(i=>C.talks[i].lv===c.lv).slice(c.k*3,c.k*3+3);
  const out=[];for(let j=0;j<3;j++){if(L[j]!=null)out.push({t:"listen",i:L[j]});if(T[j]!=null)out.push({t:"talk",i:T[j]})}return out;
}
const cityDone=c=>(S.city[c.id]||[]).length>=cityScenes(c).length;
const targetLv=()=>clampLv(Math.round((S.lv.listen+S.lv.speak)/2));
function unlocked(c){const i=C.missions.indexOf(c);return c.lv<=targetLv()||c.id===S.cur||cityDone(c)||(i>0&&cityDone(C.missions[i-1]))}
function currentCity(){
  const cur=cityById(S.cur);const t=targetLv();
  if(cur&&!cityDone(cur)&&Math.abs(cur.lv-t)<=1)return cur;
  const order=C.missions.filter(c=>!cityDone(c)).sort((a,b)=>Math.abs(a.lv-t)-Math.abs(b.lv-t)||(a.lv>t)-(b.lv>t)||a.lv-b.lv||a.k-b.k);
  const c=order[0]||C.missions[C.missions.length-1];if(S.cur!==c.id){S.cur=c.id;save()}return c;
}
function nextScene(c,type){const done=S.city[c.id]||[];return cityScenes(c).map((s,j)=>({...s,j})).find(s=>s.t===type&&!done.includes(s.j))||null}
function sceneDone(cid,j){const c=cityById(cid);if(!c)return;const a=S.city[cid]=S.city[cid]||[];if(a.includes(j))return;a.push(j);addXP(25);
  if(cityDone(c)){S.stats.cities++;addXP(200);R.cityJustDone=c.id;pendingCity=c.id}save()}
let pendingCity=null;
function skyline(c,h){
  h=h||140;const [s1,s2]=c.sky;let seed=c.id.length*977+7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  let b="";for(let x=0;x<620;){const w=24+rnd()*40,hh=20+rnd()*50;b+=`<rect x="${x.toFixed(0)}" y="${(h-hh).toFixed(0)}" width="${w.toFixed(0)}" height="${hh.toFixed(0)}" rx="2"/>`;x+=w+4}
  const L={
   bigben:`<rect x="282" y="${h-118}" width="30" height="118"/><polygon points="278,${h-118} 297,${h-150} 316,${h-118}"/><circle cx="297" cy="${h-98}" r="9" fill="${s2}"/>`,
   castle:`<path d="M200 ${h-40} Q300 ${h-70} 400 ${h-40} V${h} H200Z"/><rect x="250" y="${h-100}" width="100" height="45"/>${[0,1,2,3,4].map(i=>`<rect x="${250+i*22}" y="${h-112}" width="12" height="14"/>`).join("")}<rect x="285" y="${h-130}" width="22" height="35"/>`,
   harp:`<path d="M180 ${h-20} Q300 ${h-80} 420 ${h-20}" fill="none" stroke="currentColor" stroke-width="8"/><rect x="180" y="${h-22}" width="240" height="22"/>`,
   docks:`<rect x="180" y="${h-90}" width="8" height="90"/><path d="M184 ${h-90} H260 V${h-84} H184Z"/><line x1="250" y1="${h-84}" x2="250" y2="${h-50}" stroke="currentColor" stroke-width="2"/><rect x="380" y="${h-100}" width="8" height="100"/><path d="M384 ${h-100} H460 V${h-94} H384Z"/>`,
   skyline:`<rect x="260" y="${h-125}" width="34" height="125"/><rect x="268" y="${h-140}" width="18" height="16"/><rect x="275" y="${h-152}" width="4" height="12"/><rect x="310" y="${h-100}" width="40" height="100"/><rect x="220" y="${h-90}" width="30" height="90"/>`,
   bridge:`<g fill="#c0392b" stroke="#c0392b"><rect x="220" y="${h-120}" width="10" height="120"/><rect x="380" y="${h-120}" width="10" height="120"/><path d="M120 ${h-30} Q225 ${h-30} 225 ${h-118} Q305 ${h-40} 385 ${h-118} Q385 ${h-30} 500 ${h-30}" fill="none" stroke-width="3"/><rect x="100" y="${h-32}" width="420" height="6"/></g>`,
   opera:`<path d="M220 ${h-16} Q250 ${h-90} 290 ${h-16}Z"/><path d="M270 ${h-16} Q310 ${h-110} 350 ${h-16}Z"/><path d="M330 ${h-16} Q360 ${h-80} 390 ${h-16}Z"/><rect x="200" y="${h-18}" width="210" height="18"/>`,
   mountains:`<polygon points="120,${h} 260,${h-120} 400,${h}" opacity=".7"/><polygon points="260,${h} 400,${h-100} 540,${h}" opacity=".55"/><polygon points="236,${h-96} 260,${h-120} 284,${h-96}" fill="#fff" opacity=".8"/>`,
   table:`<polygon points="100,${h} 180,${h-100} 440,${h-100} 520,${h}" opacity=".75"/>`,
   tower:`<rect x="296" y="${h-150}" width="8" height="150"/><ellipse cx="300" cy="${h-110}" rx="20" ry="8"/><polygon points="292,${h-150} 300,${h-175} 308,${h-150}"/>`
  }[c.shapes]||"";
  return `<svg viewBox="0 0 600 ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="g-${c.id}-${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs><rect width="600" height="${h}" fill="url(#g-${c.id}-${h})"/><circle cx="480" cy="${h*.35}" r="${h*.16}" fill="#fff" opacity=".22"/><g fill="#000" opacity=".22">${b}</g><g fill="#120a10" color="#120a10" opacity=".75">${L}</g></svg>`;
}

/* ---------- mistakes notebook ---------- */
function addMistake(kind,en,it,src){
  en=String(en||"").trim();if(!en)return;const k=en.toLowerCase();
  const m=S.mist.find(x=>x.en.toLowerCase()===k);
  if(m){m.n++;m.ok=0;m.fixed=false;m.last=today()}else{S.mist.push({kind,en,it:String(it||""),src,n:1,ok:0,fixed:false,last:today()});if(S.mist.length>300)S.mist.shift()}
  save();
}
const openMistakes=()=>S.mist.filter(m=>!m.fixed);
function drillQueue(n){return openMistakes().sort((a,b)=>b.n-a.n||(a.last<b.last?-1:1)).slice(0,n)}
function drillRun(items,onDone,title,stepKey){
  let k=0,ok=0;
  const grade=(m,good)=>{if(good){ok++;m.ok++;addXP(5);if(m.ok>=2&&!m.fixed){m.fixed=true;S.stats.fixed++;toast("Errore battuto: "+m.en)}}else{m.ok=0;m.n++}m.last=today();save()};
  const next=()=>{
    if(k>=items.length)return onDone(ok,items.length);
    const m=items[k];
    if(m.kind==="word"||words(m.en).length<3){
      const others=shuffle([...new Set([...S.words.map(w=>w.it),...C.words[clampLv(S.lv.vocab)].map(w=>w[1])])].filter(x=>x&&x!==m.it)).slice(0,3);
      const opts=shuffle([m.it,...others]);
      shell(title,`<div class="card"><p class="meta">Quaderno degli errori · ${k+1} di ${items.length}</p><div class="word">${esc(m.en)}</div><div class="row"><button class="ghost" id="h">Ascolta</button></div><div class="opts">${opts.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join("")}</div></div>`,stepKey);
      $("#h").onclick=()=>say(m.en);
      $$(".opts button").forEach(b=>b.onclick=()=>{const good=opts[+b.dataset.i]===m.it;grade(m,good);b.classList.add(good?"right":"wrong");if(!good)$$(".opts button").find(x=>opts[+x.dataset.i]===m.it)?.classList.add("right");$$(".opts button").forEach(x=>x.disabled=true);setTimeout(()=>{k++;next()},good?700:1600)});
    }else{
      const toks=String(m.en).split(/\s+/).filter(Boolean);const pool=shuffle(toks.map((t,i)=>({t,i})));const ans=[];
      shell(title,`<div class="card"><p class="meta">Quaderno degli errori · ${k+1} di ${items.length} · Ricostruisci la frase</p><p class="tr">${esc(m.it||"Rimetti in ordine la frase corretta")}</p><div class="toks ans q" id="ans"></div><div class="toks q" id="pool"></div><div id="fb"></div><div class="row"><button class="primary" id="chk" disabled>Controlla</button></div></div>`,stepKey);
      const draw=()=>{$("#ans").innerHTML=ans.length?ans.map((x,i)=>`<button class="tok sel" data-a="${i}">${esc(x.t)}</button>`).join(""):`<span class="meta">Tocca le parole nell'ordine giusto</span>`;$("#pool").innerHTML=pool.map((x,i)=>ans.includes(x)?"":`<button class="tok" data-p="${i}">${esc(x.t)}</button>`).join("");
        $$("[data-a]").forEach(b=>b.onclick=()=>{if($("#chk").dataset.done)return;ans.splice(+b.dataset.a,1);draw()});$$("[data-p]").forEach(b=>b.onclick=()=>{if($("#chk").dataset.done)return;ans.push(pool[+b.dataset.p]);draw()});if(!$("#chk").dataset.done)$("#chk").disabled=ans.length!==toks.length};
      draw();
      $("#chk").onclick=()=>{if($("#chk").dataset.done){k++;return next()}const good=norm(ans.map(x=>x.t).join(" "))===norm(m.en);grade(m,good);$("#fb").innerHTML=`<div class="hint">${good?`<span class="ok-t">Perfetto!</span>`:`<span class="bad-t">Non ancora.</span> Corretto: <b>${esc(m.en)}</b>`}</div>`;say(m.en);$("#chk").textContent="Avanti";$("#chk").dataset.done="1";$("#chk").disabled=false};
    }
  };
  next();
}
function notebook(){
  const open=openMistakes(),fixed=S.mist.filter(m=>m.fixed);
  shell("Quaderno degli errori",`<div class="card"><h2>Il tuo quaderno degli errori</h2><p class="ex">Qui finiscono le parole che dimentichi, le frasi che ti mancano nelle conversazioni, i dettati sbagliati e le correzioni. Ogni errore sparisce dopo due risposte giuste di fila.</p>
   <div class="stats q"><div><p class="big-n">${open.length}</p><p class="meta">da allenare</p></div><div><p class="big-n">${fixed.length}</p><p class="meta">battuti</p></div></div>
   <div class="row"><button class="primary" id="go" ${open.length?"":"disabled"}>Allenati su ${Math.min(6,open.length)||6} errori</button></div>
   <div class="q">${open.slice().sort((a,b)=>b.n-a.n).slice(0,60).map(m=>`<div class="fix"><p><b>${esc(m.en)}</b> <span class="tag">${m.n}×</span></p><p class="meta">${esc(m.it)} · ${esc(m.src)}</p></div>`).join("")||`<p class="meta">Nessun errore aperto. Ottimo!</p>`}</div>
   <div class="row"><button class="link" id="hm">← Torna al passaporto</button></div></div>`);
  $("#hm").onclick=home;if(open.length)$("#go").onclick=()=>drillRun(drillQueue(6),(ok,n)=>{checkBadges();shell("Quaderno",`<div class="card"><h2>${ok} su ${n} giuste</h2><p class="ex">${ok===n?"Perfetto, stai chiudendo i tuoi punti deboli.":"Gli errori rimasti torneranno nei prossimi giorni."}</p><div class="row"><button class="primary" id="nb">Torna al quaderno</button><button id="hm">Passaporto</button></div></div>`);$("#nb").onclick=notebook;$("#hm").onclick=home},"Quaderno");
}

/* ---------- learning logic ---------- */
function ensureToday(){if(!S.today||S.today.date!==today())S.today={date:today(),steps:{},scores:{}}}
const dueWords=()=>S.words.filter(w=>w.due<=today()).sort((a,b)=>a.due<b.due?-1:1);
const dayDone=()=>!!S.days[today()]?.done;
function adapt(k,score){
  const h=S.hist[k];h.push(score);if(h.length>4)h.shift();
  const l=h.slice(-2);let msg="";
  if(l.length===2&&l.every(x=>x>=80)&&S.lv[k]<5){S.lv[k]++;S.hist[k]=[];msg=`Livello ${SK[k]} salito a ${LV[S.lv[k]]}!`}
  else if(l.length===2&&l.every(x=>x<55)&&S.lv[k]>0){S.lv[k]--;S.hist[k]=[];msg=`Ho abbassato ${SK[k]} a ${LV[S.lv[k]]} per farti lavorare meglio.`}
  save();return msg;
}
const known=w=>S.words.some(x=>x.w.toLowerCase()===w.toLowerCase())||S.known.some(x=>x.toLowerCase()===w.toLowerCase());
function addWord(w){if(!w?.w||S.words.some(x=>x.w.toLowerCase()===String(w.w).toLowerCase()))return false;S.words.push({w:String(w.w),it:String(w.it||""),ex:String(w.ex||""),exIt:String(w.exIt||""),box:0,due:addDays(today(),1),added:today()});return true}
function markStep(k){ensureToday();const was=dayDone();S.today.steps[k]=true;addXP(20);const n=STEPS.filter(([s])=>S.today.steps[s]).length;const d=S.days[today()]||{};S.days[today()]={...d,done:n===4||!!d.done,n};save();if(!was&&dayDone())dayComplete()}
function dayComplete(){addXP(50);awardFreeze();checkBadges();R.celebrateDay=true;pendingDay=true}
let pendingDay=false;
function bankWords(lv,n){const out=[];for(const l of [lv,lv+1,lv-1,lv+2].map(clampLv)){for(const a of shuffle(C.words[l]||[])){if(out.length>=n)break;if(!known(a[0])&&!out.some(o=>o.w===a[0]))out.push({w:a[0],it:a[1],ex:a[2],exIt:a[3]})}if(out.length>=n)break}return out}
function pickFrom(list,kind,lv){
  const ids=list.map((x,i)=>i);const seen=S.seen[kind];
  for(const l of [lv,lv-1,lv+1].map(clampLv)){const c=ids.filter(i=>list[i].lv===l&&!seen.includes(i));if(c.length)return pick(c)}
  const atLv=ids.filter(i=>list[i].lv===clampLv(lv));if(!atLv.length)return pick(ids);
  return atLv.sort((a,b)=>seen.indexOf(a)-seen.indexOf(b))[0];
}
function markSeen(kind,i){const s=S.seen[kind];const p=s.indexOf(i);if(p>=0)s.splice(p,1);s.push(i);save()}

/* ---------- placement test data ---------- */
const VQ=[
 [0,"kitchen",["cucina","camera da letto","giardino","tetto"]],[0,"cheap",["economico","costoso","pulito","veloce"]],[0,"to forget",["dimenticare","ricordare","perdere","trovare"]],
 [1,"luggage",["bagaglio","biglietto","ritardo","corridoio"]],[1,"to borrow",["prendere in prestito","prestare","comprare","restituire"]],[1,"neighbour",["vicino di casa","parente","collega","ospite"]],
 [2,"to complain",["lamentarsi","spiegare","confermare","rimandare"]],[2,"reliable",["affidabile","disponibile","riconoscibile","vulnerabile"]],[2,"to look forward to",["non vedere l'ora di","guardare avanti","cercare","prevedere"]],
 [3,"to cope with",["far fronte a","coprire","copiare","accompagnare"]],[3,"thorough",["accurato","attraverso","faticoso","superficiale"]],[3,"to outweigh",["superare in importanza","ingrassare","sopravvalutare","bilanciare"]],
 [4,"to dwindle",["diminuire a poco a poco","esitare","vagare","aggrapparsi"]],[4,"conspicuous",["evidente","ingente","sospettoso","prudente"]],[4,"to relish",["gustarsi","rilassarsi","rinunciare","rimpiangere"]]
];
const LQ=[
 [1,"Hi, it's Tom. I'm at the station now. My train leaves at half past six, so I'll be home at about eight.","Quando arriva a casa Tom?",["Verso le otto","Alle sei e mezza","Alle sei","Verso le nove"]],
 [2,"I'm sorry, we're fully booked tonight. But if you don't mind waiting, a table by the window should be free in about forty minutes.","Cosa propone il cameriere?",["Aspettare circa 40 minuti per un tavolo","Tornare domani sera","Sedersi fuori subito","Prenotare per le otto"]],
 [3,"To be honest, the hotel itself was fine, but what really let us down was the location. We ended up spending a fortune on taxis.","Qual è stato il problema principale?",["La posizione, che li ha costretti a spendere molto in taxi","L'hotel era sporco","Il taxi è arrivato in ritardo","Hanno perso il portafoglio"]],
 [4,"Had we known the ferry would be cancelled, we'd have taken the earlier flight instead of gambling on the weather holding up.","Cosa dice la persona?",["Avrebbero preso il volo prima se avessero saputo della cancellazione","Hanno perso il volo per colpa del traghetto","Il traghetto è partito in anticipo","Hanno scommesso soldi sul meteo"]]
];
const SPQ=[[0,"I would like a coffee, please."],[1,"Could you tell me where the station is?"],[2,"I've been looking forward to this trip for months."],[3,"Had I known about the strike, I would have booked another flight."]];

/* ---------- shell ---------- */
function shell(title,inner,stepKey){
  try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}
  const pips=stepKey?`<div class="pips">${STEPS.map(([k])=>`<i class="pip ${S.today?.steps[k]?"ok":k===stepKey?"on":""}"></i>`).join("")}</div>`:"";
  app.innerHTML=`<div class="head"><button class="link" id="out">← Passaporto</button>${pips}<span class="meta">${esc(title)}</span></div>${sessBar()}<div class="stage" id="stage">${inner}</div>`;
  $("#out").onclick=()=>{stopVoice();stopMic();if(SESS){SESS=null;clearInterval(sessTick)}home()};
  window.scrollTo(0,0);
}
const loading=t=>`<div class="loader"><div class="spin"></div>${esc(t)}</div>`;

/* ---------- home ---------- */
function home(){
  if(!S.placed)return intro();
  ensureToday();
  let cel=null;
  if(pendingCity){const c=cityById(pendingCity);pendingCity=null;checkBadges();S.cur="";const nx=currentCity();cel=["Città completata",c.name,`Timbro di ${c.name} sul passaporto, +200 punti. Prossima meta: ${nx.name}.`]}
  else if(pendingDay){pendingDay=false;cel=["Giorno completato",streak()+" di fila","Timbro di oggi sul passaporto. "+(S.xpDay[today()]||0)+" punti oggi."]}
  else if(R.rankUp){const r=R.rankUp;R.rankUp=null;cel=["Nuovo grado",r,"Hai raggiunto "+S.xp+" punti. Continua così!"]}
  const t=S.today,due=dueWords().length,st=streak(),next=STEPS.find(([k])=>!t.steps[k]),c=currentCity(),scs=cityScenes(c),done=S.city[c.id]||[];
  const rk=rankOf(S.xp),xpT=S.xpDay[today()]||0,pct=Math.min(100,Math.round(xpT/GOAL*100));
  const sub=dayDone()?"Sessione di oggi completata. Se vuoi, allenati ancora con gli extra.":`Oggi circa 15 minuti, oppure 5 se vai di fretta.${due?` ${due} parol${due==1?"a":"e"} da ripassare.`:""}`;
  const days=[];const start=addDays(today(),-83);for(let i=0;i<84;i++){const d=addDays(start,i);const r=S.days[d];days.push(`<i class="st ${r?.done?"d":r?.frozen?"f":r?.n?"p":""} ${d===today()?"t":""}" title="${d}"></i>`)}
  app.innerHTML=`
  <section class="band top">${GEAR}<div class="wrap toprow">
    <div><h1>${st?`${st} giorn${st==1?"o":"i"} di fila`:"Si parte!"}</h1><p class="sub">${esc(sub)}</p>
      <div class="xpbar"><div class="ring" style="--p:${pct}"><span>${xpT}</span></div><div><b>${esc(rk.name)}</b> · ${S.xp} punti<br><span>${rk.next?`${rk.next[0]-S.xp} al grado ${esc(rk.next[1])}`:"Grado massimo"} · obiettivo di oggi ${GOAL}${S.freezes?` · salva-serie ${S.freezes}`:""}</span></div></div></div>
    <div class="visas">${Object.keys(SK).map(k=>`<div class="visa"><b>${LV[S.lv[k]]}</b><span>${SK[k]}</span></div>`).join("")}</div>
  </div></section>
  <section class="band"><div class="wrap">
    <div class="pass">
      <div class="main">
        <div class="sky">${skyline(c)}</div>
        <p class="meta">Carta d'imbarco di oggi · ${new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})}</p>
        <div class="codes">ITA <i>✈</i> ${CODES[c.id]||"ENG"}</div>
        <p class="ex cityline"><b>${esc(c.name)}</b>, ${esc(c.country)} · ${LV[c.lv]} · scena ${Math.min(done.length+1,scs.length)} di ${scs.length}</p>
        <div class="route">${STEPS.map(([k,n],i)=>`<div class="stop ${t.steps[k]?"done":next&&next[0]===k?"next":""}"><div class="dot">${t.steps[k]?"✓":i+1}</div><b>${n}</b><span>${k==="review"?`${due} parole`:k==="new"?"5 parole":k==="listen"?LV[S.lv.listen]:LV[S.lv.speak]}</span></div>`).join("")}</div>
      </div>
      <div class="stub">
        <div><p class="meta">Durata</p><p class="big-n">15′</p></div>
        <button class="primary" id="go">${dayDone()?"Fatto per oggi ✓":Object.keys(t.steps).length?"Continua":"Parti"}</button>
        ${dayDone()?"":`<button id="quick">Ho solo 5 minuti</button>`}
      </div>
    </div>
    ${weeklyDue()?`<div class="panel weekcard q"><div><h3>Il bilancio della settimana è pronto</h3><p class="meta">Mini-test di 5 minuti: parole, ascolto e parlato. Vedi quanto sei migliorato.</p></div><button class="primary" id="wk">Fai il bilancio</button></div>`:""}
    ${backupDue()?`<div class="panel weekcard q"><div><h3>Metti al sicuro i tuoi progressi</h3><p class="meta">Sono salvati su questo telefono, ma se svuoti i dati del browser si perdono. Un backup richiede 5 secondi.</p></div><button id="bk-now">Fai un backup</button></div>`:""}
    ${phraseCard()}
    <div class="grid2">
      <div class="panel"><h3>Il tuo giro del mondo</h3><p class="meta">${S.stats.cities} città su ${C.missions.length} · 6 scene per città</p>
        <div class="minimap">${C.missions.map(m=>`<button class="mm ${cityDone(m)?"done":m.id===c.id?"cur":unlocked(m)?"":"lock"}" data-c="${m.id}"><b>${CODES[m.id]}</b><span>${LV[m.lv]}</span></button>`).join("")}</div>
        <div class="row"><button id="x-map">Apri la mappa</button></div>
        <h3 class="q">I tuoi timbri</h3><p class="meta">Ultime 12 settimane. Azzurro = salva-serie.</p><div class="stamps">${days.join("")}</div></div>
      <div class="panel"><h3>Allenamento extra</h3>
        <div class="extras">
          <button id="x-sp">Sprint a tempo <span class="meta">5 minuti misti</span></button>
          <button id="x-nb">Quaderno degli errori <span class="meta">${openMistakes().length} da allenare</span></button>
          <button id="x-talk">Conversazione <span class="meta">${aiOn()?"con AI":"guidata"}</span></button>
          <button id="x-shadow">Ripeti dopo di me <span class="meta">Pronuncia</span></button>
          <button id="x-dict">Dettato <span class="meta">Scrivi ciò che senti</span></button>
          <button id="x-listen">Un altro ascolto <span class="meta">${LV[S.lv.listen]}</span></button>
          <button id="x-prog">Progressi e medaglie <span class="meta">${Object.keys(S.badges).length}/${BADGES.length}</span></button>
          ${aiOn()?"":`<button id="x-ai">Attiva l'AI gratis <span class="meta">Guida in 4 passi</span></button>`}
          <button id="x-set">Impostazioni, AI e backup <span class="meta">${aiOn()?"AI attiva":"AI spenta"}</span></button>
        </div>
      </div>
    </div>
  </div></section>`;
  $("#go").onclick=()=>{if(dayDone())return toast("Hai già finito la sessione di oggi. Prova un extra!");runStep(next[0])};
  if($("#quick"))$("#quick").onclick=quickRun;
  $$(".mm").forEach(b=>b.onclick=()=>cityView(b.dataset.c));
  $("#x-map").onclick=mapView;$("#x-sp").onclick=()=>sprint(5,"Sprint 5 minuti",r=>sprintSummary(r,"Sprint 5 minuti"));$("#x-nb").onclick=notebook;$("#x-talk").onclick=talkMenu;$("#x-shadow").onclick=()=>{R={};shadowRun(false)};$("#x-dict").onclick=()=>dictRun(false);
  $("#x-listen").onclick=()=>stepListen(true);$("#x-prog").onclick=progress;$("#x-set").onclick=settings;$("#gear").onclick=settings;
  if($("#x-ai"))$("#x-ai").onclick=()=>aiGuide(0);if($("#wk"))$("#wk").onclick=weeklyRun;if($("#bk-now"))$("#bk-now").onclick=()=>{S.lastBackup=today();save();download("english-passport-backup-"+today()+".json",JSON.stringify({...S,set:{...S.set,key:""}},null,1),"application/json");home()};bindPhrase();
  window.scrollTo(0,0);
  if(cel)celebrate(cel[0],cel[1],cel[2],()=>{if(pendingCity||pendingDay||R.rankUp)home()});
}
function runStep(k){ensureToday();if(!S.today.startedAt){S.today.startedAt=Date.now();save()}({review:stepReview,new:stepNew,listen:()=>stepListen(false),speak:stepSpeak})[k]()}
function extraLeft(){const st=S.today?.startedAt;if(!st)return 0;return Math.max(0,15-Math.round((Date.now()-st)/60000))}
function finishStep(k,html,skill){
  markStep(k);
  const next=STEPS.find(([s])=>!S.today.steps[s]);
  shell("Tappa completata",`<div class="card"><h2>${dayDone()?"Sessione completata!":"Tappa completata"}</h2><div class="ex">${html}</div>
   ${skill?`<p class="q meta">Com'era la difficoltà?</p><div class="chips" id="fb"><button data-v="95">Troppo facile</button><button data-v="70">Giusta</button><button data-v="40">Troppo difficile</button></div>`:""}
   ${!next&&extraLeft()>=2?`<div class="hint q"><b>Hai finito in ${15-extraLeft()} minuti.</b> Ti restano ${extraLeft()} minuti dei 15: vuoi riempirli con esercizi misti sui tuoi punti deboli?<div class="row"><button class="primary" id="fill">Continua per ${extraLeft()} minuti</button></div></div>`:""}
   <div class="row">${next?`<button class="primary" id="nx">Avanti: ${next[1]}</button>`:""}<button id="hm" class="${next||extraLeft()>=2?"":"primary"}">${next?"Torna al passaporto":"Timbra il passaporto"}</button></div></div>`,k);
  if($("#fill"))$("#fill").onclick=()=>{const m=extraLeft();sprint(m,"Tempo extra",r=>sprintSummary(r,"Tempo extra"))};
  if(skill)$$("#fb button").forEach(b=>b.onclick=()=>{const v=+b.dataset.v;$("#fb").innerHTML=`<span class="meta">Grazie, ne terrò conto.</span>`;if(v!==70){const m=adapt(skill,v);if(m)toast(m)}});
  if(next)$("#nx").onclick=()=>runStep(next[0]);
  $("#hm").onclick=home;
}

/* ---------- map ---------- */
function mapView(){
  const cur=currentCity();
  shell("Giro del mondo",`<h2>Il tuo giro del mondo</h2><p class="ex">Ogni città ha 6 scene: ascolti e conversazioni. Le città si sbloccano con il tuo livello o completando quella prima.</p>
  <div class="cities q">${C.missions.map(m=>{const n=(S.city[m.id]||[]).length,tot=cityScenes(m).length,ul=unlocked(m);return `<button class="city ${ul?"":"lock"} ${m.id===cur.id?"cur":""}" data-c="${m.id}"><div class="sky">${skyline(m,110)}</div><div class="cb"><b>${esc(m.name)}</b><span class="meta">${esc(m.country)} · ${LV[m.lv]}</span><div class="dots">${Array.from({length:tot},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</div>${cityDone(m)?`<span class="tag">Timbrata</span>`:!ul?`<span class="tag">Bloccata</span>`:m.id===cur.id?`<span class="tag">In corso</span>`:""}</div></button>`}).join("")}</div>`);
  $$(".city").forEach(b=>b.onclick=()=>cityView(b.dataset.c));
}
function cityView(id){
  const c=cityById(id);const ul=unlocked(c);const done=S.city[c.id]||[];
  shell(c.name,`<div class="card"><div class="sky big">${skyline(c,160)}</div><h2 class="q">${esc(c.name)} <span class="meta">${LV[c.lv]}</span></h2><p class="ex">${esc(c.intro)}</p>
  ${ul?"":`<p class="hint">Si sblocca quando arrivi al livello ${LV[c.lv]} o completi la città precedente.</p>`}
  <div class="q">${cityScenes(c).map((s,j)=>{const x=s.t==="listen"?C.listen[s.i]:C.talks[s.i];return `<div class="fix scene"><div><b>${j+1}. ${esc(x.title)}</b><p class="meta">${s.t==="listen"?"Ascolto":"Conversazione"}${done.includes(j)?" · fatta ✓":""}</p></div>${ul?`<button data-j="${j}">${done.includes(j)?"Rifai":"Gioca"}</button>`:""}</div>`}).join("")}</div>
  <div class="row">${ul&&!cityDone(c)&&S.cur!==c.id?`<button class="primary" id="setc">Rendila la mia meta attuale</button>`:""}<button id="bk">← Mappa</button></div></div>`);
  $("#bk").onclick=mapView;
  if($("#setc"))$("#setc").onclick=()=>{S.cur=c.id;save();toast("Nuova meta: "+c.name);home()};
  $$("[data-j]").forEach(b=>b.onclick=()=>{const j=+b.dataset.j;const s=cityScenes(c)[j];R={};if(s.t==="listen"){const d=prepListen(C.listen[s.i],c.accent);d.city=c.name;R.scene={cid:c.id,j};playListen(d,true)}else{guidedStart(false,s.i,{cid:c.id,j})}});
}

/* ---------- placement ---------- */
function intro(){
  app.innerHTML=`<section class="band top">${GEAR}<div class="wrap intro-top"><h1>Il tuo passaporto per l'inglese</h1><p class="sub">Prima di partire capiamo il tuo livello: parole, ascolto e parlato. Da qui nasce tutto: la città da cui parti, le parole che impari, i dialoghi e le conversazioni. Ci vogliono circa 8 minuti.</p></div></section>
  <section class="band"><div class="wrap"><div class="pass"><div class="main"><div class="route">${[["Parole","15 domande"],["Ascolto","4 frasi"],["Parlato","4 frasi"],["Visto","la tua partenza"]].map((s,i)=>`<div class="stop"><div class="dot">${i+1}</div><b>${s[0]}</b><span>${s[1]}</span></div>`).join("")}</div></div>
  <div class="stub">${S.testR?`<button class="primary" id="res">Riprendi il test</button><p class="meta">Eri a: ${S.testR.phase==="v"?"Parole, domanda "+(S.testR.i+1):S.testR.phase==="l"?"Ascolto, frase "+(S.testR.li+1):"Parlato, frase "+(S.testR.si+1)}</p>`:""}<button class="${S.testR?"link":"primary"}" id="go">${S.testR?"Ricomincia da capo":"Inizia il test"}</button><button class="link" id="skip">Salta, parto da A2</button><button class="link" id="imp">Ho un backup da importare</button></div></div></div></section>`;
  $("#go").onclick=()=>{R={i:0,score:[0,0,0,0,0],qs:VQ.map(q=>({lv:q[0],w:q[1],right:q[2][0],opts:shuffle(q[2])}))};testVocab()};
  $("#skip").onclick=()=>{S.placed=true;S.testR=null;S.placedAt=today();S.cur="";save();home()};
  $("#imp").onclick=settings;$("#gear").onclick=settings;
  if($("#res"))$("#res").onclick=()=>{R=JSON.parse(JSON.stringify(S.testR));({v:testVocab,l:testListen,s:testSpeak})[R.phase]()};
}
function testVocab(){
  R.phase="v";S.testR=JSON.parse(JSON.stringify(R));save();
  if(R.i>=R.qs.length){let l=0;for(let k=0;k<5;k++){if(R.score[k]>=2)l=k+1;else break}R.vocab=Math.min(4,l);R.li=0;R.lok=[];return testListen()}
  const q=R.qs[R.i];
  shell("Test · Parole",`<div class="card"><p class="meta">Domanda ${R.i+1} di ${R.qs.length} · Cosa significa?</p><div class="word">${esc(q.w)}</div><div class="opts">${q.opts.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join("")}<button class="ghost" data-i="-1">Non lo so</button></div></div>`);
  $$(".opts button").forEach(b=>b.onclick=()=>{if(+b.dataset.i>=0&&q.opts[+b.dataset.i]===q.right)R.score[q.lv]++;R.i++;testVocab()});
}
function testListen(){
  R.phase="l";S.testR=JSON.parse(JSON.stringify(R));save();
  if(R.li>=LQ.length){let l=0;for(const ok of R.lok){if(ok)l++;else break}R.listen=l;R.si=0;R.sok=[];return testSpeak()}
  const [lv,text,q,o]=LQ[R.li];const opts=shuffle(o);let plays=0;
  shell("Test · Ascolto",`<div class="card"><p class="meta">Frase ${R.li+1} di ${LQ.length} · Puoi ascoltarla due volte</p><div class="player q"><button class="play" id="pl" aria-label="Ascolta">${ICON_PLAY}</button><p id="pc" class="meta">Premi play</p></div><h3 class="q">${esc(q)}</h3><div class="opts">${opts.map((x,i)=>`<button data-i="${i}">${esc(x)}</button>`).join("")}<button class="ghost" data-i="-1">Non ho capito</button></div></div>`);
  $("#pl").onclick=()=>{if(plays>=2)return;plays++;$("#pc").textContent=plays>=2?"Ascolti finiti":"Puoi riascoltarla una volta";if(plays>=2)$("#pl").disabled=true;say(text,lv<2?.9:1)};
  $$(".opts button").forEach(b=>b.onclick=()=>{R.lok.push(+b.dataset.i>=0&&opts[+b.dataset.i]===o[0]);R.li++;testListen()});
}
function testSpeak(){
  R.phase="s";S.testR=JSON.parse(JSON.stringify(R));save();
  if(R.si>=SPQ.length){let l=0;for(const s of R.sok){if(s>=70)l++;else break}return testDone(l)}
  const [lv,text]=SPQ[R.si];
  shell("Test · Parlato",`<div class="card"><p class="meta">Frase ${R.si+1} di ${SPQ.length} · Leggila ad alta voce</p><h2 class="q">${esc(text)}</h2>${composer("Quello che hai detto apparirà qui")}<div class="row"><button class="primary" id="ok">Avanti</button><button class="link" id="skip">Non riesco</button></div></div>`);
  bindComposer(null);
  $("#ok").onclick=()=>{const v=$("#say").value.trim();stopMic();R.sok.push(v?similarity(v,text):0);R.si++;testSpeak()};
  $("#skip").onclick=()=>{stopMic();R.sok.push(0);R.si++;testSpeak()};
}
function testDone(sp){
  sp=Math.min(sp,Math.max(R.vocab,R.listen));
  S.lv={vocab:R.vocab,listen:R.listen,speak:sp};S.placed=true;S.testR=null;if(!S.placedAt)S.placedAt=today();S.cur="";save();
  const c=currentCity();
  shell("Il tuo visto",`<div class="card"><h2>Ecco il tuo punto di partenza</h2><div class="visas q">${Object.keys(SK).map(k=>`<div class="visa" style="border-color:var(--pass);color:var(--ink)"><b>${LV[S.lv[k]]}</b><span style="color:var(--mute)">${SK[k]}</span></div>`).join("")}</div>
  <div class="sky big q">${skyline(c,150)}</div><h3 class="q">Si parte da ${esc(c.name)}</h3><p class="ex">${esc(c.intro)}</p>
  <p class="meta q">Parole, dialoghi e conversazioni sono scelti in base a questi livelli, che si aggiornano da soli: salgono quando va tutto liscio, scendono se fai fatica.</p><div class="row"><button class="primary" id="go">Inizia la prima sessione</button></div></div>`);
  $("#go").onclick=()=>{ensureToday();runStep("review")};
}

/* ---------- step 1: review (+ mistakes) ---------- */
function stepReview(){
  ensureToday();const q=dueWords().slice(0,25);
  if(!q.length){R={};return reviewMistakes(null)}
  R={q:q.map(w=>w.w),i:0,ok:0,n:0,again:new Set()};reviewCard();
}
function reviewMistakes(sc){
  const items=drillQueue(3);const okW=R.ok,nW=R.n;
  const fin=extra=>{S.today.scores.review=sc;save();finishStep("review",(sc==null?`<p>Nessuna parola da ripassare oggi${S.words.length?": la tua memoria è in pari":". Le parole nuove di oggi torneranno qui domani"}.</p>`:`<p>Hai ricordato bene <b>${Math.round(okW)}</b> parole su ${nW} (${sc}%). Quelle difficili torneranno presto, quelle facili più avanti.</p>`)+(extra||""))};
  if(!items.length)return fin();
  drillRun(items,(ok,n)=>fin(`<p>Dal quaderno degli errori: ${ok} su ${n} giuste.</p>`),"Ripasso","review");
}
function reviewCard(){
  if(R.i>=R.q.length){const sc=R.n?Math.round(R.ok/R.n*100):100;return reviewMistakes(sc)}
  const w=S.words.find(x=>x.w===R.q[R.i]);if(!w){R.i++;return reviewCard()}
  const rev=Math.random()<.35&&w.box>=2;
  shell("Ripasso",`<div class="card"><p class="meta">${R.i+1} di ${R.q.length}${R.again.has(w.w)?" · di nuovo":""}${rev?" · come si dice in inglese?":""}</p><div class="word">${esc(rev?w.it:w.w)}</div>${rev?"":`<div class="row"><button class="ghost" id="hear">Ascolta</button></div>`}
   <div id="back" hidden>${rev?`<p class="tr">${esc(w.w)}</p>`:`<p class="tr">${esc(w.it)}</p>`}<p class="ex">${esc(w.ex)}</p><p class="exit">${esc(w.exIt)}</p><div class="row"><button class="ghost" id="hear2">Ascolta la frase</button></div></div>
   <div class="row" id="front"><button class="primary" id="show">Mostra</button></div>
   <div class="row" id="grade" hidden><button class="bad" data-g="0">Non la sapevo</button><button class="mid" data-g="1">Più o meno</button><button class="good" data-g="2">La sapevo</button></div></div>`,"review");
  if($("#hear"))$("#hear").onclick=()=>say(w.w);$("#hear2").onclick=()=>say(w.ex);
  $("#show").onclick=()=>{$("#back").hidden=false;$("#front").hidden=true;$("#grade").hidden=false;if(rev)say(w.w)};
  $$("#grade button").forEach(b=>b.onclick=()=>{const g=+b.dataset.g;
    if(!R.again.has(w.w)){R.n++;R.ok+=g===2?1:g===1?.5:0;
      if(g===2){w.box=Math.min(6,w.box+1);w.due=addDays(today(),INT[w.box]);addXP(3)}else if(g===1){w.due=addDays(today(),1);addXP(1)}else{w.box=0;w.due=addDays(today(),1);addMistake("word",w.w,w.it,"ripasso")}
      if(g===0){R.again.add(w.w);R.q.push(w.w)}save()}
    R.i++;reviewCard()});
}

/* ---------- step 2: new words ---------- */
async function stepNew(){
  ensureToday();const t=S.today;
  if(!t.newWords){
    let ws=bankWords(S.lv.vocab,5);
    if(aiOn()&&(ws.length<5||Math.random()<.4)){shell("Parole nuove",loading(`Preparo parole di livello ${LV[S.lv.vocab]} per te…`),"new");try{const r=await ask(P.words(5));const ai=(r.words||[]).filter(x=>x&&x.w&&x.it&&!known(x.w)).slice(0,5);if(ai.length>=3)ws=[...ai,...ws].slice(0,5)}catch(e){console.warn(e)}}
    if(!ws.length)ws=bankWords(4,5);
    t.newWords=ws;save();
  }
  if(!t.newWords.length)return finishStep("new","<p>Hai già visto tutte le parole disponibili. Attiva la modalità AI nelle Impostazioni per averne sempre di nuove.</p>");
  R={i:S.today.newI||0,known:S.today.newKnown||[]};newCard();
}
function newCard(){
  const ws=S.today.newWords;S.today.newI=R.i;S.today.newKnown=R.known;save();if(R.i>=ws.length)return newQuiz();
  const w=ws[R.i];
  shell("Parole nuove",`<div class="card"><p class="meta">Parola ${R.i+1} di ${ws.length} · ${LV[S.lv.vocab]}</p><div class="word">${esc(w.w)}</div><p class="tr">${esc(w.it)}</p><p class="ex">${esc(w.ex)}</p><p class="exit">${esc(w.exIt)}</p>
   <div class="row"><button class="ghost" id="h1">Ascolta la parola</button><button class="ghost" id="h2">Ascolta la frase</button></div>
   <div class="row"><button id="kn">La conoscevo già</button><button class="primary" id="nw">Nuova per me →</button></div></div>`,"new");
  $("#h1").onclick=()=>say(w.w);$("#h2").onclick=()=>say(w.ex,.9);
  $("#kn").onclick=()=>{R.known.push(w.w);R.i++;newCard()};$("#nw").onclick=()=>{R.i++;newCard()};
}
function newQuiz(){
  const ws=S.today.newWords,fr=ws.filter(w=>!R.known.includes(w.w));
  if(fr.length<2)return newDone(null,fr);
  R.qq=shuffle(fr);R.qi=0;R.qok=0;
  const quizQ=()=>{
    if(R.qi>=R.qq.length)return newDone(Math.round(R.qok/R.qq.length*100),fr);
    const w=R.qq[R.qi];const others=shuffle(ws.filter(x=>x!==w).map(x=>x.it));const opts=shuffle([w.it,...others.slice(0,3)]);
    shell("Verifica veloce",`<div class="card"><p class="meta">Verifica ${R.qi+1} di ${R.qq.length} · Cosa significa?</p><div class="word">${esc(w.w)}</div><div class="opts">${opts.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join("")}</div></div>`,"new");
    $$(".opts button").forEach(b=>b.onclick=()=>{const ok=opts[+b.dataset.i]===w.it;if(ok){R.qok++;addXP(3)}else addMistake("word",w.w,w.it,"parole nuove");b.classList.add(ok?"right":"wrong");if(!ok)$$(".opts button").find(x=>opts[+x.dataset.i]===w.it)?.classList.add("right");$$(".opts button").forEach(x=>x.disabled=true);setTimeout(()=>{R.qi++;quizQ()},ok?600:1500)});
  };
  quizQ();
}
function newDone(sc,fr){
  fr.forEach(addWord);R.known.forEach(k=>{if(!S.known.includes(k))S.known.push(k)});let msg="";
  if(R.known.length>=4&&S.lv.vocab<5){S.lv.vocab++;S.hist.vocab=[];msg=`Le conoscevi quasi tutte: livello Parole salito a ${LV[S.lv.vocab]}.`}
  else if(S.today.scores.review!=null)msg=adapt("vocab",S.today.scores.review);
  save();checkBadges();
  finishStep("new",`<p>${fr.length} parole nuove aggiunte al tuo ripasso${sc!=null?`, verifica al ${sc}%`:""}. Le rivedrai domani.</p>${msg?`<p class="q"><b>${esc(msg)}</b></p>`:""}`,"vocab");
}

/* ---------- step 3: listening ---------- */
function prepListen(raw,accent){return{title:String(raw.title||"Dialogo"),accent:accent||"",lines:(raw.lines||[]).filter(l=>l&&l[1]).map(l=>({s:l[0]==="B"?"B":"A",text:String(l[1])})),qs:(raw.qs||[]).slice(0,3).map(q=>{const o=(q[1]||[]).map(String);const opts=shuffle(o);return{q:String(q[0]||""),opts,a:opts.indexOf(o[0])}})}}
async function stepListen(extra){
  ensureToday();let data=extra?null:S.today.listen;let scene=extra?null:(S.today.listenScene||null);
  if(!data){
    const c=currentCity();const ns=extra?null:nextScene(c,"listen");
    if(ns){data=prepListen(C.listen[ns.i],c.accent);data.city=c.name;scene={cid:c.id,j:ns.j}}
    else{
      const lv=S.lv.listen;const unseen=C.listen.some((x,i)=>x.lv===clampLv(lv)&&!S.seen.listen.includes(i));
      if(aiOn()&&(!unseen||lv>4||(extra&&Math.random()<.5))){shell("Ascolto",loading(`Preparo un dialogo di livello ${LV[lv]}…`),extra?null:"listen");try{const r=await ask(P.listen());const d=prepListen(r,pick(["en-GB","en-US","en-AU","en-IE"]));if(d.lines.length&&d.qs.length)data=d}catch(e){console.warn(e)}}
      if(!data){const i=pickFrom(C.listen,"listen",lv);markSeen("listen",i);data=prepListen(C.listen[i],pick(["en-GB","en-US","en-AU","en-IE","en-CA"]))}
    }
    if(!extra){S.today.listen=data;S.today.listenScene=scene;save()}
  }
  R={scene};playListen(data,extra);
}
function playListen(d,extra){
  R.d=d;R.ans={};R.rate=1;R.extra=extra;R.checked=false;
  const acc={"en-GB":"britannico","en-US":"americano","en-AU":"australiano","en-IE":"irlandese","en-CA":"canadese","en-ZA":"sudafricano","en-NZ":"neozelandese"}[d.accent];
  shell(extra?"Ascolto extra":"Ascolto",`<div class="card"><p class="meta">Livello ${LV[S.lv.listen]}${d.city?` · ${esc(d.city)}`:""}${acc?` · accento ${acc}`:""}</p><h2>${esc(d.title)}</h2>
   <div class="player q"><button class="play" id="pl" aria-label="Ascolta il dialogo">${ICON_PLAY}</button><div><div class="chips" id="rt"><button data-r="1" class="pick">Normale</button><button data-r="0.8">Più lento</button></div><p class="meta" style="margin-top:6px">Puoi riascoltarlo quante volte vuoi.</p></div></div>
   ${d.qs.map((q,i)=>`<div class="q"><h3>${i+1}. ${esc(q.q)}</h3><div class="opts" data-q="${i}">${q.opts.map((o,j)=>`<button data-j="${j}">${esc(o)}</button>`).join("")}</div></div>`).join("")}
   <div class="row"><button class="primary" id="chk" disabled>Controlla le risposte</button></div><div id="tr"></div></div>`,extra?null:"listen");
  $("#pl").onclick=()=>sayLines(d.lines,R.rate,d.accent);
  $$("#rt button").forEach(b=>b.onclick=()=>{R.rate=+b.dataset.r;$$("#rt button").forEach(x=>x.classList.toggle("pick",x===b))});
  $$(".opts[data-q] button").forEach(b=>b.onclick=()=>{if(R.checked)return;const qi=+b.parentNode.dataset.q;R.ans[qi]=+b.dataset.j;b.parentNode.querySelectorAll("button").forEach(x=>x.classList.toggle("pick",x===b));$("#chk").disabled=Object.keys(R.ans).length<d.qs.length});
  $("#chk").onclick=()=>{
    if(R.checked){stopVoice();if(R.onFinish)return R.onFinish(R.sc);if(R.scene)sceneDone(R.scene.cid,R.scene.j);if(R.extra)return R.scene?(pendingCity?home():cityView(R.scene.cid)):home();const m=adapt("listen",R.sc);return finishStep("listen",`<p>Hai risposto bene a <b>${R.ok}</b> domande su ${d.qs.length}.</p>${m?`<p class="q"><b>${esc(m)}</b></p>`:""}`,"listen")}
    R.checked=true;R.ok=0;
    d.qs.forEach((q,i)=>{$$(`.opts[data-q="${i}"] button`).forEach(b=>{b.classList.remove("pick");const j=+b.dataset.j;if(j===q.a)b.classList.add("right");else if(j===R.ans[i])b.classList.add("wrong")});if(R.ans[i]===q.a)R.ok++});
    R.sc=Math.round(R.ok/d.qs.length*100);addXP(R.ok*5);if(R.ok===d.qs.length){S.stats.perfectListen++;save()}
    $("#tr").innerHTML=`<div class="q"><h3>Trascrizione</h3>${d.lines.map((l,i)=>`<p class="ex"><b>${l.s}:</b> ${esc(l.text)} <button class="link" data-l="${i}">ascolta</button></p>`).join("")}</div>`;
    $$("[data-l]").forEach(b=>b.onclick=()=>say(d.lines[+b.dataset.l].text,R.rate,d.accent));
    $("#chk").textContent=R.extra?"Fatto":"Concludi la tappa";
  };
}

/* ---------- dictation ---------- */
function dictRun(counted,onDone,n){
  const lv=clampLv(S.lv.listen);const pool=C.shadow[lv]||[];const items=shuffle(pool).slice(0,n||3);let k=0;const scores=[];
  const next=()=>{
    if(k>=items.length){const avg=Math.round(scores.reduce((a,b)=>a+b,0)/Math.max(1,scores.length));S.stats.dict+=items.length;save();checkBadges();if(onDone)return onDone(avg);
      shell("Dettato",`<div class="card"><h2>Dettato: ${avg}%</h2><p class="ex">${avg>=80?"Orecchio finissimo!":"Riascolta le frasi sbagliate: è così che l'orecchio si allena."}</p><div class="row"><button class="primary" id="ag">Altre 3 frasi</button><button id="hm">Torna al passaporto</button></div></div>`);$("#ag").onclick=()=>dictRun(false);$("#hm").onclick=home;return}
    const [en,it]=items[k];
    shell(onDone?"5 minuti":"Dettato",`<div class="card"><p class="meta">Dettato · ${k+1} di ${items.length} · Scrivi esattamente ciò che senti</p><div class="player q"><button class="play" id="pl" aria-label="Ascolta">${ICON_PLAY}</button><button class="ghost" id="sl">Più lento</button></div><textarea id="dt" class="q" placeholder="Scrivi qui in inglese…" autocapitalize="sentences" autocorrect="off" spellcheck="false"></textarea><div id="fb"></div><div class="row"><button class="primary" id="chk">Controlla</button></div></div>`);
    $("#pl").onclick=()=>say(en,.95);$("#sl").onclick=()=>say(en,.7);
    $("#chk").onclick=()=>{if($("#chk").dataset.done){k++;return next()}const v=$("#dt").value.trim();if(!v)return toast("Ascolta e scrivi la frase.");const s=similarity(v,en);scores.push(s);const d=wordDiff(v,en);
      if(s<70)addMistake("phrase",en,it,"dettato");else addXP(5);
      $("#fb").innerHTML=`<div class="hint"><span class="sim">${s}%</span><p class="ex">${d.html}</p><p class="meta">${esc(it)}</p></div>`;$("#chk").textContent="Avanti";$("#chk").dataset.done="1"};
  };
  next();
}

/* ---------- step 4: speaking ---------- */
function stepSpeak(){
  ensureToday();const c=currentCity();const ns=nextScene(c,"talk");const t=ns?C.talks[ns.i]:null;
  shell("Parlato",`<div class="card">${t?`<div class="sky">${skyline(c,110)}</div><p class="meta q">${esc(c.name)} · scena ${ns.j+1}</p><h2>${esc(t.title)}</h2>`:`<h2>Ultima tappa: parlare</h2>`}<p class="ex">Prima ripeti 3 frasi per scaldare la voce, poi la conversazione.</p>
  <div class="opts q"><button id="g">Conversazione guidata <span class="meta">· con suggerimenti</span></button>${aiOn()?`<button id="a">Conversazione libera con AI <span class="meta">· risposte e correzioni su misura</span></button>`:""}</div>
  ${aiOn()?"":`<p class="meta q">Puoi attivare la conversazione libera con AI, gratis, dalle Impostazioni.</p>`}</div>`,"speak");
  $("#g").onclick=()=>{R={mode:"guided"};shadowRun(true)};
  if($("#a"))$("#a").onclick=()=>{R={mode:"ai"};shadowRun(true)};
}
function shadowRun(counted){
  const lv=clampLv(S.lv.speak);const pool=C.shadow[lv]||[];
  const mode=R.mode;const ids=pool.map((x,i)=>i);
  R={mode,counted,items:[...new Set(shuffle(ids.filter(i=>!S.seen.shadow.includes(lv*100+i))).concat(shuffle(ids)))].slice(0,3).map(i=>({i,en:pool[i][0],it:pool[i][1]})),k:0,scores:[]};
  shadowCard();
}
function shadowCard(){
  const lv=clampLv(S.lv.speak);
  if(R.k>=R.items.length){const avg=Math.round(R.scores.reduce((a,b)=>a+b,0)/Math.max(1,R.scores.length));R.shadowAvg=avg;
    if(R.onDone)return R.onDone(avg);
    if(!R.counted){shell("Ripeti dopo di me",`<div class="card"><h2>Pronuncia: ${avg}%</h2><p class="ex">${avg>=80?"Ottimo, suoni molto naturale.":avg>=55?"Bene! Riascolta le frasi e cura il ritmo.":"Continua così: rallenta e ripeti a pezzi."}</p><div class="row"><button class="primary" id="ag">Altre 3 frasi</button><button id="hm">Torna al passaporto</button></div></div>`);$("#ag").onclick=()=>{R={};shadowRun(false)};$("#hm").onclick=home;return}
    const c=currentCity();const ns=nextScene(c,"talk");const scene=ns?{cid:c.id,j:ns.j}:null;
    if(R.mode==="ai")return talkStart(ns?`${C.talks[ns.i].title} (scene set in ${c.name}); you are the ${C.talks[ns.i].role}`:null,true,scene);
    return guidedStart(true,ns?ns.i:undefined,scene)}
  const it=R.items[R.k];R.aiScore=null;
  shell(R.counted?"Parlato":"Ripeti dopo di me",`<div class="card"><p class="meta">Frase ${R.k+1} di ${R.items.length} · Ascolta e ripeti</p><h2 class="q" id="tgt">${esc(it.en)}</h2><p class="exit">${esc(it.it)}</p>
   <div class="row"><button class="ghost" id="h">Ascolta</button><button class="ghost" id="hs">Più lenta</button></div>${composer("Quello che dici apparirà qui")}${recorderHTML()}${canRec?`<div class="row" id="aiprow" hidden><button class="primary" id="aip">${aiOn()?"Valuta la mia pronuncia":"Valuta la pronuncia con l'AI"}</button></div><div id="aifb"></div>`:""}
   <div id="res"></div><div class="row"><button class="primary" id="chk">Controlla</button><button class="link" id="sk">Salta</button></div></div>`,R.counted?"speak":null);
  $("#h").onclick=()=>say(it.en,.95);$("#hs").onclick=()=>say(it.en,.7);bindComposer(null);
  bindRecorder(()=>{const r=$("#aiprow");if(r)r.hidden=false;if(aiOn())aiPron(it)});
  if($("#aip"))$("#aip").onclick=()=>aiOn()?aiPron(it):aiGuide(0);
  $("#sk").onclick=()=>{stopMic();R.scores.push(40);R.k++;shadowCard()};
  $("#chk").onclick=()=>{stopMic();if($("#chk").dataset.done){R.k++;return shadowCard()}const v=$("#say").value.trim();if(!v)return toast("Prima ripeti la frase a voce o scrivila.");
    const s0=similarity(v,it.en);const s=R.aiScore!=null?Math.round((s0+R.aiScore)/2):s0;R.aiScore=null;R.scores.push(s);S.seen.shadow.push(lv*100+it.i);if(S.seen.shadow.length>200)S.seen.shadow.shift();if(s<60)addMistake("phrase",it.en,it.it,"pronuncia");else addXP(s>=85?6:3);save();
    const d=wordDiff(v,it.en);$("#tgt").innerHTML=d.html;
    $("#res").innerHTML=`<div class="hint"><span class="sim">${s}%</span> <span class="${s>=80?"ok-t":s>=55?"":"bad-t"}">${s>=80?"Perfetto!":s>=55?"Quasi! Le parole in rosso non sono state capite.":"Riascolta con calma: le parole in rosso non sono state capite."}</span>${d.miss.length?`<p class="meta" style="margin-top:8px">Tocca una parola per sentirla da sola:</p><div class="chips">${d.miss.slice(0,6).map(w=>`<button data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div>`:""}${$("#aifb .sim")?"":compareHTML()}</div>`;
    $$("[data-w]").forEach(b=>b.onclick=()=>say(b.dataset.w,.75));bindCompare(it.en);
    $("#chk").textContent="Avanti";$("#chk").dataset.done="1"};
}
async function aiPron(it){
  if(!lastRec)return toast("Prima registra la tua voce.");
  const fb=$("#aifb");if(!fb)return;fb.innerHTML=loading("Ascolto la tua registrazione…");$("#aip")&&($("#aip").disabled=true);
  try{
    let part;
    try{part={inline_data:{mime_type:"audio/wav",data:await withTimeout(blobToWav64(lastRec),10000)}}}
    catch(e){const mt=(lastRec.type||"audio/mp4").split(";")[0].replace("audio/x-m4a","audio/mp4");part={inline_data:{mime_type:mt,data:await withTimeout(blobToB64(lastRec),8000)}}}
    const r=await withTimeout(ask(`You are a friendly English pronunciation coach for an Italian learner (level ${LV[S.lv.speak]}). The attached audio is the learner reading this target sentence aloud: "${it.en}".
Listen carefully to the AUDIO (not the text). Transcribe exactly what you hear, then judge pronunciation, rhythm and intonation compared with natural English.
Format: {"heard":"exact transcription of what was said","score":0-100 integer,"words":[{"w":"word from the target sentence","ok":true or false,"tip_it":"if not ok: short Italian tip on how to pronounce it, e.g. sounds like..."}],"overall_it":"two short Italian sentences: what was good, the main thing to improve"}
Include every word of the target sentence in "words", in order. Be honest but encouraging; typical Italian accent alone is not an error if the word is clearly understandable.`,[part]),60000);
    const sc=Math.max(0,Math.min(100,Math.round(+r.score||0)));const ws=Array.isArray(r.words)?r.words:[];
    if(r.heard&&$("#say")&&!$("#say").value.trim())$("#say").value=String(r.heard);
    R.aiScore=sc;
    fb.innerHTML=`<div class="hint"><p><span class="sim">${sc}</span> <b>Pronuncia valutata dall'AI</b></p><p class="ex q">${ws.length?ws.map(x=>`<span class="${x.ok===false?"w-miss":"w-ok"}">${esc(x.w)}</span>`).join(" "):""}</p><p class="ex">${esc(r.overall_it||"")}</p>${ws.filter(x=>x.ok===false&&x.tip_it).slice(0,5).map(x=>`<div class="fix"><p><b>${esc(x.w)}</b> <button class="link" data-pw="${esc(x.w)}">ascolta</button></p><p class="meta">${esc(x.tip_it)}</p></div>`).join("")}<p class="meta q">Ho sentito: “${esc(r.heard||"")}”</p>${compareHTML()}</div>`;
    $$("[data-pw]").forEach(b=>b.onclick=()=>say(b.dataset.pw,.7));bindCompare(it.en);
    if(sc>=85)addXP(5);
  }catch(e){console.warn(e);fb.innerHTML=`<div class="hint">${esc(e?.code==="timeout"?"L'AI ci sta mettendo troppo. Controlla la connessione e premi di nuovo \"Valuta la mia pronuncia\".":e?.code?aiErr(e):"Non riesco a leggere la registrazione su questo browser.")}</div>${compareHTML()}`;bindCompare(it.en)}
  $("#aip")&&($("#aip").disabled=false);
}
function compareHTML(){return `<div class="chips q"><button data-cmp="good">▶ Ascolta come si dice</button><button data-cmp="slow">Più lenta</button>${lastRec?`<button data-cmp="mine">La mia voce</button><button data-cmp="both">Confronta</button>`:""}</div>`}
function bindCompare(text){
  const mine=()=>new Promise(res=>{const a=$("#recp");if(!a||!a.src)return res();stopVoice();a.currentTime=0;a.onended=()=>res();a.play().catch(()=>res())});
  const good=(r)=>{const a=$("#recp");if(a)a.pause();say(text,r)};
  $$("[data-cmp]").forEach(b=>b.onclick=async()=>{const k=b.dataset.cmp;if(k==="good")good(.95);else if(k==="slow")good(.7);else if(k==="mine")mine();else{await mine();setTimeout(()=>good(.95),300)}});
}
function speakDone(convScore,html){
  const sc=Math.round(((R.shadowAvg??convScore)+convScore)/2);
  const m=adapt("speak",sc);
  finishStep("speak",`<p>Punteggio parlato di oggi: <b>${sc}</b> (pronuncia ${R.shadowAvg??"-"}%, conversazione ${convScore}%).</p>${html||""}${m?`<p class="q"><b>${esc(m)}</b></p>`:""}`,"speak");
}

/* guided conversation (no AI) */
function guidedStart(counted,idx,scene){
  const lv=S.lv.speak;const i=idx??pickFrom(C.talks,"talk",lv);markSeen("talk",i);
  const shadowAvg=R.shadowAvg;const c=scene?cityById(scene.cid):null;
  R={t:C.talks[i],k:0,scores:[],tries:0,counted,shadowAvg,log:[],scene,accent:c?.accent||""};
  guidedView();say(R.t.turns[0].bot,null,R.accent);
}
function guidedView(fb){
  const t=R.t,tu=t.turns[R.k];
  shell(R.counted?"Parlato":"Conversazione guidata",`<div class="card"><p class="meta">Livello ${LV[t.lv]} · Battuta ${R.k+1} di ${t.turns.length} · Io sono: ${esc(t.role)}</p><h2>${esc(t.title)}</h2>
   <div class="chat">${R.log.map(x=>`<div class="msg ${x.c?"c":"u"}">${esc(x.t)}</div>`).join("")}<div class="msg c">${esc(tu.bot)}<br><button class="say" id="rb">Riascolta</button></div></div>
   <div class="hint"><b>Tocca a te:</b> ${esc(tu.hint)}</div>${composer("Rispondi in inglese…")}<div id="fb">${fb||""}</div>
   <div class="row"><button class="primary" id="send">Invia</button><button class="link" id="help">Mostrami un esempio</button></div></div>`,R.counted?"speak":null);
  $("#rb").onclick=()=>say(tu.bot,null,R.accent);bindComposer(()=>$("#send").click());
  $("#help").onclick=()=>{$("#fb").innerHTML=`<div class="hint">Per esempio: <b>${esc(tu.model)}</b> <button class="link" id="hm2">ascolta</button></div>`;$("#hm2").onclick=()=>say(tu.model);R.helped=true};
  $("#send").onclick=()=>{stopMic();const v=$("#say").value.trim();if(!v)return toast("Rispondi a voce o per iscritto.");
    const {sc,miss}=keyScore(v,tu.keys);
    if(sc<1&&R.tries<1){R.tries++;return guidedView(`<div class="hint"><span class="bad-t">Quasi!</span> Prova a includere: <b>${miss.map(esc).join(", ")}</b>. Esempio: <i>${esc(tu.model)}</i></div>`)}
    const pts=Math.round(sc*100*(R.helped?.8:1));R.scores.push(pts);if(pts<70)addMistake("phrase",tu.model,tu.hint,"conversazione");else addXP(pts>=100?8:4);
    R.tries=0;R.helped=false;R.log.push({c:1,t:tu.bot},{c:0,t:v});R.k++;
    if(R.k>=t.turns.length)return guidedEnd();
    guidedView(sc>=1?`<div class="hint ok-t">Perfetto!</div>`:`<div class="hint">Si poteva dire: <b>${esc(tu.model)}</b></div>`);say(t.turns[R.k].bot,null,R.accent)};
}
function guidedEnd(){
  const t=R.t;const sc=Math.round(R.scores.reduce((a,b)=>a+b,0)/R.scores.length);say(t.end,null,R.accent);
  if(R.scene)sceneDone(R.scene.cid,R.scene.j);
  const html=`<div class="hint"><i>${esc(t.end)}</i></div><h3 class="q">Le frasi modello di questa scena</h3>${t.turns.map((u,i)=>`<div class="fix"><p><b>${esc(u.model)}</b></p><div class="chips"><button data-h="${i}">Ascolta</button><button data-a="${i}">Aggiungi al ripasso</button></div></div>`).join("")}`;
  const bind=()=>{$$("[data-h]").forEach(b=>b.onclick=()=>say(t.turns[+b.dataset.h].model));$$("[data-a]").forEach(b=>b.onclick=()=>{const u=t.turns[+b.dataset.a];if(addWord({w:u.model,it:u.hint,ex:u.model,exIt:u.hint}))save();b.textContent="Aggiunta ✓";b.disabled=true})};
  if(R.counted){speakDone(sc,html);bind()}
  else{const sc2=R.scene;shell("Conversazione guidata",`<div class="card"><h2>Scena completata: ${sc}%</h2>${html}<div class="row"><button class="primary" id="again">${sc2?"Torna alla città":"Un'altra conversazione"}</button><button id="hm">Torna al passaporto</button></div></div>`);bind();$("#again").onclick=()=>sc2&&!pendingCity?cityView(sc2.cid):sc2?home():talkMenu();$("#hm").onclick=home}
}

/* AI conversation */
const SCEN=[["Check-in in hotel","checking in at a hotel, you are the receptionist"],["Al ristorante","ordering dinner at a restaurant, you are the waiter"],["In aeroporto","at the airport check-in desk, you are the airline agent"],["Chiedere indicazioni","a tourist asks for directions in London, you are a local"],["Al pub con uno sconosciuto","chatting with a friendly stranger at a pub while travelling"],["Un problema in camera","complaining about a problem with a hotel room, you are the manager"],["Noleggio auto","renting a car, you are the rental agent"],["Colloquio di lavoro","a job interview in English, you are the interviewer"]];
function talkMenu(){
  shell("Conversazione",`<div class="card"><h2>Dove andiamo oggi?</h2><p class="meta">Questa conversazione non cambia i tuoi livelli.</p>
  ${aiOn()?`<h3 class="q">Con AI, risposte libere</h3><div class="opts">${SCEN.map((s,i)=>`<button data-i="${i}">${esc(s[0])}</button>`).join("")}</div><h3 class="q">Oppure una situazione tua</h3><input id="own" placeholder="Es. compro un biglietto per un concerto a Dublino"><div class="row"><button class="primary" id="ownb">Inizia</button></div>`:`<p class="hint">Per conversare liberamente attiva la modalità AI gratuita nelle Impostazioni. <button class="link" id="toset">Vai alle impostazioni</button></p>`}
  <h3 class="q">Conversazioni guidate</h3><div class="opts">${C.talks.map((t,i)=>`<button data-g="${i}">${esc(t.title)} <span class="meta">· ${LV[t.lv]}${S.seen.talk.includes(i)?" · già fatta":""}</span></button>`).join("")}</div></div>`);
  $$("[data-i]").forEach(b=>b.onclick=()=>{R={};talkStart(SCEN[+b.dataset.i][1],false)});
  $$("[data-g]").forEach(b=>b.onclick=()=>{R={};guidedStart(false,+b.dataset.g)});
  if($("#ownb"))$("#ownb").onclick=()=>{const v=$("#own").value.trim();if(v){R={};talkStart(v,false)}};
  if($("#toset"))$("#toset").onclick=settings;
}
async function talkStart(sc,counted,scene){
  ensureToday();sc=sc||pick(SCEN)[1];const lv=S.lv.speak;const shadowAvg=R.shadowAvg;
  shell("Parlato",loading("Preparo la scena…"),counted?"speak":null);
  let r;try{r=await ask(P.start(sc,lv))}catch(e){
    if(counted){toast(aiErr(e)+" Passo alla conversazione guidata.");R.shadowAvg=shadowAvg;const c=currentCity();const ns=nextScene(c,"talk");return guidedStart(true,ns?ns.i:undefined,scene)}
    return aiFail(e,()=>talkStart(sc,counted,scene))}
  const c=scene?cityById(scene.cid):null;
  R={m:{sc,lv,role:String(r.role_it||"l'altra persona"),title:String(r.title_it||"Role-play"),goal:String(r.goal_it||"")},tr:[{c:1,t:String(r.line||"Hello!")}],turns:0,max:5,counted,busy:false,shadowAvg,scene,accent:c?.accent||""};
  talkView();say(R.tr[0].t,null,R.accent);
}
function aiFail(e,retry){shell("Un attimo",`<div class="card"><h3>Qualcosa non è andato</h3><p class="ex">${esc(aiErr(e))}</p><div class="row"><button class="primary" id="retry">Riprova</button><button id="hm">Torna al passaporto</button></div></div>`);$("#retry").onclick=retry;$("#hm").onclick=home}
const transcript=()=>R.tr.map(x=>(x.c?"PARTNER: ":"LEARNER: ")+x.t).join("\n");
function talkView(){
  shell("Parlato",`<div class="card"><p class="meta">Livello ${LV[R.m.lv]} · Battuta ${Math.min(R.turns+1,R.max)} di ${R.max}</p><h2>${esc(R.m.title)}</h2><p class="ex">Io sono: ${esc(R.m.role)}. <b>${esc(R.m.goal)}</b></p>
   <div class="chat" id="chat">${R.tr.map((x,i)=>`<div class="msg ${x.c?"c":"u"}">${esc(x.t)}${x.c?`<br><button class="say" data-i="${i}">Riascolta</button>`:""}</div>`).join("")}${R.busy?`<div class="msg c meta">…</div>`:""}</div>
   ${R.turns<R.max&&!R.ended?composer("Rispondi in inglese…")+`<div class="row"><button class="primary send" id="send" ${R.busy?"disabled":""}>Invia</button><button id="end" ${R.busy||R.turns<1?"disabled":""}>Ho finito, correggimi</button></div>`:`<div class="row"><button class="primary" id="end">Vedi le correzioni</button></div>`}</div>`,R.counted?"speak":null);
  $$(".say").forEach(b=>b.onclick=()=>say(R.tr[+b.dataset.i].t,null,R.accent));
  const send=async()=>{const ta=$("#say");const v=ta?.value.trim();if(!v||R.busy)return;stopMic();
    R.tr.push({c:0,t:v});R.turns++;R.busy=true;talkView();
    try{const r=await ask(P.turn(R.m,transcript(),R.turns>=R.max));R.tr.push({c:1,t:String(r.line||"")});if(R.turns>=R.max)R.ended=true}catch(e){toast(aiErr(e));R.tr.pop();R.turns--}
    R.busy=false;talkView();const last=R.tr[R.tr.length-1];if(last.c)say(last.t,null,R.accent)};
  if($("#send"))$("#send").onclick=send;bindComposer(send);
  $("#end").onclick=talkFeedback;
  $("#chat").lastElementChild?.scrollIntoView({block:"nearest"});
}
async function talkFeedback(){
  stopVoice();
  shell("Parlato",loading("Rileggo quello che hai detto…"),R.counted?"speak":null);
  let r;try{r=await ask(P.feedback(R.m,transcript()))}catch(e){return aiFail(e,talkFeedback)}
  const sc=Math.max(0,Math.min(100,Math.round(+r.score||0)));const cor=(r.corrections||[]).slice(0,4),ph=(r.phrases||[]).slice(0,3);
  cor.forEach(c=>addMistake("phrase",c.better,c.why_it,"conversazione AI"));S.stats.aiTalks++;addXP(30);if(R.scene)sceneDone(R.scene.cid,R.scene.j);save();checkBadges();
  R.ph=ph;
  const html=`<div class="player q"><div class="score">${sc}</div><p class="ex" style="margin:0">${esc(r.summary_it||"")}</p></div>
   ${cor.length?`<h3 class="q">Come dirlo meglio</h3><p class="meta">Le ho aggiunte al tuo quaderno degli errori.</p>${cor.map(c=>`<div class="fix"><p><s>${esc(c.you)}</s></p><p><b>${esc(c.better)}</b></p><p class="meta">${esc(c.why_it)}</p></div>`).join("")}`:`<p class="q">Nessun errore da segnalare, ottimo!</p>`}
   ${ph.length?`<h3 class="q">Frasi utili per questa situazione</h3>${ph.map((p,i)=>`<div class="fix"><p><b>${esc(p.en)}</b> · <span class="meta">${esc(p.it)}</span></p><div class="chips"><button data-h="${i}">Ascolta</button><button data-a="${i}">Aggiungi al ripasso</button></div></div>`).join("")}`:""}`;
  const bind=()=>{$$("[data-h]").forEach(b=>b.onclick=()=>say(R.ph[+b.dataset.h].en));$$("[data-a]").forEach(b=>b.onclick=()=>{const p=R.ph[+b.dataset.a];if(addWord({w:p.en,it:p.it,ex:p.en,exIt:p.it}))save();b.textContent="Aggiunta ✓";b.disabled=true})};
  if(R.counted){speakDone(sc,html);bind()}
  else{shell("Conversazione",`<div class="card"><h2>Com'è andata</h2><div class="ex">${html}</div><div class="row"><button class="primary" id="again">Un'altra conversazione</button><button id="hm">Torna al passaporto</button></div></div>`);bind();$("#again").onclick=talkMenu;$("#hm").onclick=home}
}

/* ---------- 5-minute mode ---------- */
/* ---------- timed sessions (sprint) ---------- */
let SESS=null,sessTick=null;
const fmtT=ms=>{const t=Math.max(0,Math.round(ms/1000));return Math.floor(t/60)+":"+String(t%60).padStart(2,"0")};
function sessLeft(){return SESS?SESS.target-(Date.now()-SESS.start):0}
function sessBar(){if(!SESS)return"";const l=sessLeft();const pct=Math.min(100,Math.max(0,(1-l/SESS.target)*100));return `<div class="timer"><div class="tbar"><i style="width:${pct}%"></i></div><span id="tleft">${l>0?fmtT(l):"tempo!"}</span>${SESS.combo>=2?`<span class="combo">x${Math.min(4,1+Math.floor(SESS.combo/3))} combo ${SESS.combo}</span>`:""}</div>`}
function sessUpdate(){if(!SESS){clearInterval(sessTick);sessTick=null;return}const el=$(".timer");if(!el)return;const l=sessLeft();const pct=Math.min(100,Math.max(0,(1-l/SESS.target)*100));el.querySelector("i").style.width=pct+"%";el.querySelector("#tleft").textContent=l>0?fmtT(l):"tempo!"}
function sessResult(ok,n){if(!SESS)return;n=n||1;SESS.n+=n;SESS.ok+=ok;
  if(ok>=n){SESS.combo+=n;const mult=Math.min(4,1+Math.floor(SESS.combo/3));if(mult>1){addXP(2*(mult-1)*n);if(SESS.combo%3===0){ding();toast(`Combo x${mult}! ${SESS.combo} giuste di fila`)}}}
  else{if(SESS.combo>=3)toast("Combo interrotta, ricomincia!");SESS.combo=0}
  SESS.best=Math.max(SESS.best,SESS.combo)}
function sprint(minutes,label,onEnd){
  ensureToday();stopVoice();
  SESS={start:Date.now(),target:minutes*60000,minutes,label:label||`${minutes} minuti`,n:0,ok:0,combo:0,best:0,xp0:S.xp,w0:S.words.length,acts:[],last:"",onEnd};
  clearInterval(sessTick);sessTick=setInterval(sessUpdate,1000);
  sessNext();
}
function sessNext(){
  if(!SESS)return home();
  if(sessLeft()<=0)return sessEnd();
  const due=dueWords().length,mist=openMistakes().length,lv=S.lv;
  const weak=Object.keys(SK).sort((a,b)=>lv[a]-lv[b])[0];
  const W={due:due?4:0,drill:mist?3:0,new:2,listen:weak==="listen"?4:2.5,dict:weak==="listen"?3:2,shadow:weak==="speak"?4:2.5,quiz:S.words.length>=4?2:0};
  if(SESS.acts.length===0&&due)W.due=50;
  if(sessLeft()<60000){W.listen=0;W.new=0}
  delete W[SESS.last];const ks=Object.keys(W).filter(k=>W[k]>0);let r=Math.random()*ks.reduce((a,k)=>a+W[k],0);let k=ks[0];for(const x of ks){r-=W[x];if(r<=0){k=x;break}}
  SESS.last=k;SESS.acts.push(k);
  ({due:actDue,drill:actDrill,new:actNew,listen:actListen,dict:actDict,shadow:actShadow,quiz:actQuiz})[k]();
}
function actDue(){const ws=dueWords().slice(0,4);let i=0;const card=()=>{if(i>=ws.length)return sessNext();const w=ws[i];
  shell(SESS.label,`<div class="card"><p class="meta">Ripasso lampo · ${i+1} di ${ws.length}</p><div class="word">${esc(w.w)}</div><div id="back" hidden><p class="tr">${esc(w.it)}</p><p class="ex">${esc(w.ex)}</p></div><div class="row" id="front"><button class="primary" id="show">Mostra</button><button class="ghost" id="h">Ascolta</button></div><div class="row" id="grade" hidden><button class="bad" data-g="0">Non la sapevo</button><button class="good" data-g="2">La sapevo</button></div></div>`);
  $("#h").onclick=()=>say(w.w);$("#show").onclick=()=>{$("#back").hidden=false;$("#front").hidden=true;$("#grade").hidden=false;say(w.w)};
  $$("#grade button").forEach(b=>b.onclick=()=>{const g=+b.dataset.g;if(g===2){w.box=Math.min(6,w.box+1);w.due=addDays(today(),INT[w.box]);addXP(3)}else{w.box=0;w.due=addDays(today(),1);addMistake("word",w.w,w.it,"ripasso")}save();sessResult(g===2?1:0);i++;card()})};card()}
function actDrill(){drillRun(drillQueue(2),(ok,n)=>{sessResult(ok,n);sessNext()},SESS.label)}
function actQuiz(){const pool=shuffle(S.words).slice(0,3);let i=0;const q=()=>{if(i>=pool.length)return sessNext();const w=pool[i];const rev=Math.random()<.5;
  const others=shuffle(S.words.filter(x=>x!==w)).slice(0,3);const opts=shuffle([w,...others]);
  shell(SESS.label,`<div class="card"><p class="meta">Quiz veloce · ${rev?"come si dice in inglese?":"cosa significa?"}</p><div class="word">${esc(rev?w.it:w.w)}</div><div class="opts">${opts.map((o,j)=>`<button data-j="${j}">${esc(rev?o.w:o.it)}</button>`).join("")}</div></div>`);
  if(!rev)say(w.w);
  $$(".opts button").forEach(b=>b.onclick=()=>{const good=opts[+b.dataset.j]===w;sessResult(good?1:0);if(good)addXP(3);else addMistake("word",w.w,w.it,"quiz");b.classList.add(good?"right":"wrong");if(!good)$$(".opts button").find(x=>opts[+x.dataset.j]===w)?.classList.add("right");$$(".opts button").forEach(x=>x.disabled=true);if(rev)say(w.w);setTimeout(()=>{i++;q()},good?700:1500)})};q()}
function actNew(){const ws=bankWords(S.lv.vocab,2);if(!ws.length)return sessNext();let i=0;
  const teach=()=>{if(i>=ws.length){i=0;return quiz()}const w=ws[i];
    shell(SESS.label,`<div class="card"><p class="meta">Parola nuova · ${LV[S.lv.vocab]}</p><div class="word">${esc(w.w)}</div><p class="tr">${esc(w.it)}</p><p class="ex">${esc(w.ex)}</p><p class="exit">${esc(w.exIt)}</p><div class="row"><button class="ghost" id="h">Ascolta</button><button class="primary" id="nx">Avanti</button></div></div>`);
    say(w.w);$("#h").onclick=()=>say(w.ex,.9);$("#nx").onclick=()=>{addWord(w);save();i++;teach()}};
  const quiz=()=>{if(i>=ws.length){checkBadges();return sessNext()}const w=ws[i];const opts=shuffle([w.it,...shuffle(C.words[clampLv(S.lv.vocab)].map(x=>x[1]).filter(x=>x!==w.it)).slice(0,3)]);
    shell(SESS.label,`<div class="card"><p class="meta">Te la ricordi?</p><div class="word">${esc(w.w)}</div><div class="opts">${opts.map((o,j)=>`<button data-j="${j}">${esc(o)}</button>`).join("")}</div></div>`);
    $$(".opts button").forEach(b=>b.onclick=()=>{const good=opts[+b.dataset.j]===w.it;sessResult(good?1:0);if(good)addXP(3);else addMistake("word",w.w,w.it,"parole nuove");b.classList.add(good?"right":"wrong");$$(".opts button").forEach(x=>x.disabled=true);setTimeout(()=>{i++;quiz()},good?600:1400)})};
  teach()}
function actListen(){const i=pickFrom(C.listen,"listen",S.lv.listen);markSeen("listen",i);const d=prepListen(C.listen[i],pick(["en-GB","en-US"]));d.qs=d.qs.slice(0,2);d.title="Mini-ascolto · "+d.title;
  R={onFinish:sc=>{sessResult(Math.round(sc/50),2);sessNext()}};playListen(d,true)}
function actDict(){dictRun(true,avg=>{sessResult(avg>=70?1:0);sessNext()},1)}
function actShadow(){const lv=clampLv(S.lv.speak);const pool=C.shadow[lv]||[];const i=Math.floor(Math.random()*pool.length);
  R={mode:"sprint",counted:false,items:[{i,en:pool[i][0],it:pool[i][1]}],k:0,scores:[],onDone:avg=>{sessResult(avg>=70?1:0);sessNext()}};shadowCard()}
function sessEnd(){
  const ss=SESS;SESS=null;clearInterval(sessTick);sessTick=null;stopVoice();
  const mins=Math.max(1,Math.round((Date.now()-ss.start)/60000));const acc=ss.n?Math.round(ss.ok/ss.n*100):0;const gained=S.xp-ss.xp0;const nw=S.words.length-ss.w0;
  S.stats.sprints=(S.stats.sprints||0)+1;S.stats.sprintMin=(S.stats.sprintMin||0)+mins;save();
  if(ss.onEnd)return ss.onEnd({mins,acc,gained,nw,best:ss.best,n:ss.n});
  const was=dayDone();const d=S.days[today()]||{};S.days[today()]={...d,done:true,quick:true,n:d.n||0};save();addXP(15);if(!was)dayComplete();
  sprintSummary({mins,acc,gained:S.xp-ss.xp0,nw,best:ss.best,n:ss.n},ss.label);
}
function sprintSummary(r,label){
  const weak=Object.keys(SK).sort((a,b)=>S.lv[a]-S.lv[b])[0];
  shell(label,`<div class="card summary"><p class="meta">Sessione completata</p><h2>${r.acc>=85?"Sessione da campione!":r.acc>=65?"Ottimo lavoro!":"Allenamento fatto!"}</h2>
   <div class="stats q"><div><p class="big-n">${r.mins}′</p><p class="meta">di pratica</p></div><div><p class="big-n">${r.acc}%</p><p class="meta">precisione su ${r.n}</p></div><div><p class="big-n">+${r.gained}</p><p class="meta">punti</p></div><div><p class="big-n">${r.best}</p><p class="meta">combo migliore</p></div>${r.nw?`<div><p class="big-n">${r.nw}</p><p class="meta">parole nuove</p></div>`:""}</div>
   <p class="ex q">Domani ti allenerò soprattutto su: <b>${SK[weak]}</b>${openMistakes().length?` e sui <b>${openMistakes().length}</b> errori del quaderno`:""}.</p>
   <div class="row"><button class="primary" id="hm">Timbra il passaporto</button><button id="more">Altri 5 minuti</button></div></div>`);
  $("#hm").onclick=home;$("#more").onclick=()=>sprint(5,"5 minuti extra",r2=>sprintSummary(r2,"5 minuti extra"));
}
function quickRun(){sprint(5,"5 minuti")}

function backupDue(){const n=Object.values(S.days).filter(d=>d.done).length;return n>=3&&(!S.lastBackup||addDays(S.lastBackup,14)<=today())}
/* ---------- phrase of the day ---------- */
function dayNum(){const [y,m,d]=today().split("-").map(Number);return Math.floor(Date.UTC(y,m-1,d)/864e5)}
function phraseToday(){const lv=clampLv(S.lv.speak);let pool=C.phrases.filter(p=>p[0]===lv||p[0]===clampLv(lv+1));if(!pool.length)pool=C.phrases;return pool[dayNum()%pool.length]}
function phraseCard(){const p=phraseToday();const has=S.words.some(w=>w.w===p[1]);return `<div class="panel phrase q"><p class="meta">Frase di viaggio del giorno · ${esc(p[3])}</p><p class="pen">${esc(p[1])}</p><p class="exit">${esc(p[2])}</p><div class="chips"><button id="ph-h">Ascolta</button><button id="ph-s">Più lenta</button><button id="ph-a" ${has?"disabled":""}>${has?"Nel ripasso ✓":"Aggiungi al ripasso"}</button></div></div>`}
function bindPhrase(){const p=phraseToday();if(!$("#ph-h"))return;$("#ph-h").onclick=()=>say(p[1]);$("#ph-s").onclick=()=>say(p[1],.7);$("#ph-a").onclick=e=>{if(addWord({w:p[1],it:p[2],ex:p[1],exIt:p[2]})){save();addXP(2)}e.target.textContent="Nel ripasso ✓";e.target.disabled=true}}

/* ---------- weekly review ---------- */
function weekStart(){return S.weekly.length?S.weekly[S.weekly.length-1].date:(S.placedAt||Object.keys(S.days).sort()[0]||today())}
function activeSince(d){return Object.keys(S.days).filter(k=>k>d&&S.days[k].done).length}
function weeklyDue(){if(!S.placed)return false;const st=weekStart();return addDays(st,7)<=today()&&activeSince(st)>=3}
function weekStats(){const from=addDays(today(),-7);let xp=0;for(const [d,n] of Object.entries(S.xpDay))if(d>from)xp+=n;return{days:Object.keys(S.days).filter(d=>d>from&&S.days[d].done).length,words:S.words.filter(w=>w.added>from).length,xp,fixed:S.stats.fixed}}
function weeklyRun(){
  const from=addDays(today(),-7);
  let pool=S.words.filter(w=>w.added>from);if(pool.length<8)pool=pool.concat(shuffle(S.words.filter(w=>!pool.includes(w))));
  let qs=shuffle(pool).slice(0,8).map(w=>({w:w.w,it:w.it}));
  if(qs.length<6)qs=qs.concat(bankWords(S.lv.vocab,8-qs.length).map(w=>({w:w.w,it:w.it})));
  const W={qs,i:0,ok:0,res:{}};
  const vocab=()=>{
    if(W.i>=W.qs.length){W.res.vocab=Math.round(W.ok/W.qs.length*100);return listen()}
    const q=W.qs[W.i];const others=shuffle([...new Set([...S.words.map(x=>x.it),...C.words[clampLv(S.lv.vocab)].map(x=>x[1])])].filter(x=>x&&x!==q.it)).slice(0,3);const opts=shuffle([q.it,...others]);
    shell("Bilancio settimanale",`<div class="card"><p class="meta">Bilancio · 1 di 3 · Parole · ${W.i+1} di ${W.qs.length}</p><div class="word">${esc(q.w)}</div><div class="opts">${opts.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join("")}<button class="ghost" data-i="-1">Non lo so</button></div></div>`);
    $$(".opts button").forEach(b=>b.onclick=()=>{const good=+b.dataset.i>=0&&opts[+b.dataset.i]===q.it;if(good)W.ok++;else addMistake("word",q.w,q.it,"bilancio");W.i++;vocab()});
  };
  const listen=()=>{
    const lv=S.lv.listen;const i=pickFrom(C.listen,"listen",lv);markSeen("listen",i);
    const d=prepListen(C.listen[i],pick(["en-GB","en-US","en-AU","en-IE","en-CA"]));d.title="Bilancio · 2 di 3 · "+d.title;
    R={onFinish:sc=>{W.res.listen=sc;speak()}};playListen(d,true);
  };
  const speak=()=>{
    const lv=clampLv(S.lv.speak);const pool=C.shadow[lv]||[];const ids=shuffle(pool.map((x,i)=>i)).slice(0,2);
    R={mode:"weekly",counted:false,items:ids.map(i=>({i,en:pool[i][0],it:pool[i][1]})),k:0,scores:[],onDone:avg=>{W.res.speak=avg;weeklyDone(W.res)}};
    shadowCard();
  };
  vocab();
}
function weeklyDone(res){
  const prev=S.weekly[S.weekly.length-1]||null;const ws=weekStats();
  const msgs=[];Object.keys(SK).forEach(k=>{const m=adapt(k,res[k]);if(m)msgs.push(m)});
  const rec={date:today(),vocab:res.vocab,listen:res.listen,speak:res.speak,lv:{...S.lv},days:ws.days,words:ws.words,xp:ws.xp};
  S.weekly.push(rec);if(S.weekly.length>60)S.weekly.shift();save();addXP(40);checkBadges();
  const delta=(k)=>prev?res[k]-prev[k]:null;
  const avg=Math.round((res.vocab+res.listen+res.speak)/3);
  shell("Bilancio settimanale",`<div class="card"><h2>${avg>=80?"Settimana da campione!":avg>=60?"Bella settimana!":"Settimana di allenamento"}</h2><p class="ex">${prev?"Ecco come sei andato rispetto al bilancio precedente.":"Questo è il tuo primo bilancio: da qui misureremo i progressi."}</p>
   <div class="q">${Object.keys(SK).map(k=>{const dl=delta(k);return `<div class="wrow"><b>${SK[k]}</b><div class="wbar"><i style="width:${res[k]}%"></i></div><span>${res[k]}%</span><span class="${dl==null?"meta":dl>=0?"ok-t":"bad-t"}">${dl==null?"":(dl>=0?"+":"")+dl}</span></div>`}).join("")}</div>
   <div class="stats q"><div><p class="big-n">${ws.days}/7</p><p class="meta">giorni di studio</p></div><div><p class="big-n">${ws.words}</p><p class="meta">parole nuove</p></div><div><p class="big-n">${ws.xp}</p><p class="meta">punti</p></div></div>
   <p class="q ex">Livelli ora: ${Object.keys(SK).map(k=>`${SK[k]} <b>${LV[S.lv[k]]}</b>`).join(" · ")}</p>
   ${msgs.length?`<div class="hint">${msgs.map(m=>`<p><b>${esc(m)}</b></p>`).join("")}</div>`:""}
   <p class="meta q">${ws.days<5?"Consiglio per la prossima settimana: punta ad almeno 5 giorni, anche con la sessione da 5 minuti.":"Costanza ottima: continua così."} ${res.listen<res.vocab-20?"Il tuo punto debole è l'ascolto: prova gli ascolti extra.":res.speak<res.vocab-20?"Il tuo punto debole è il parlato: prova «Ripeti dopo di me».":""}</p>
   <div class="row"><button class="primary" id="hm">Torna al passaporto</button></div></div>`);
  $("#hm").onclick=home;
}
function weeklyHistory(){
  if(!S.weekly.length)return `<p class="meta">Il primo bilancio arriva dopo 7 giorni e almeno 3 sessioni.</p>`;
  return `<div class="whist">${S.weekly.slice(-8).map(w=>`<div><span class="meta">${w.date.slice(8)}/${w.date.slice(5,7)}</span><div class="wcols">${Object.keys(SK).map(k=>`<i title="${SK[k]} ${w[k]}%" style="height:${Math.max(4,w[k])}%" class="c-${k}"></i>`).join("")}</div></div>`).join("")}</div><p class="meta">Barre: <span class="c-vocab lg"></span> Parole · <span class="c-listen lg"></span> Ascolto · <span class="c-speak lg"></span> Parlato</p>`;
}

/* ---------- AI setup guide ---------- */
function aiGuide(step){
  const N=4;
  const steps=[
   [`Cosa ottieni`,`<p class="ex">Con una chiave gratuita di Google Gemini l'app diventa un insegnante che risponde davvero:</p><ul class="ex"><li>conversazioni libere su qualsiasi situazione, con correzioni su misura;</li><li>parole e dialoghi sempre nuovi, anche oltre il livello C1.</li></ul><p class="ex">Costa zero: serve solo un account Google, non la carta di credito. La chiave resta solo su questo telefono.</p><p class="meta">Nel piano gratuito Google può usare i testi inviati per migliorare i suoi servizi: non scrivere dati personali nelle conversazioni.</p>`],
   [`Apri Google AI Studio`,`<p class="ex">Tocca il pulsante qui sotto: si apre la pagina di Google in una nuova scheda.</p><div class="row"><a class="btn primary" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Apri aistudio.google.com</a></div><p class="ex q">Accedi con il tuo account Google. Se è la prima volta, accetta i termini d'uso. Poi torna qui e premi Avanti.</p>`],
   [`Crea e copia la chiave`,`<ol class="ex"><li>Nella pagina, premi <b>"Create API key"</b> (o "Crea chiave API").</li><li>Se ti chiede un progetto, accetta quello proposto.</li><li>Apri la chiave appena creata e premi <b>"Copy key"</b> (Copia chiave). Le chiavi nuove iniziano con <b>AQ.</b>, quelle vecchie con <b>AIza</b>: vanno bene tutte e due.</li></ol><p class="meta">Attenzione: nell'elenco la chiave appare accorciata con dei puntini. Copiala sempre con il pulsante, non selezionando il testo, altrimenti non funziona.</p>`],
   [`Incolla e prova`,`<div class="field"><label for="gk">La tua chiave</label><input id="gk" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="AQ.… oppure AIza…" value="${esc(S.set.key)}"></div><div class="row">${navigator.clipboard?.readText?`<button id="paste">Incolla</button>`:""}<button class="primary" id="test">Attiva e prova</button></div><p class="ex" id="gr"></p>`]
  ];
  const [t,body]=steps[step];
  shell("Attiva l'AI",`<div class="card"><p class="meta">Passo ${step+1} di ${N}</p><div class="pips" style="margin:6px 0 12px">${steps.map((_,i)=>`<i class="pip ${i<step?"ok":i===step?"on":""}"></i>`).join("")}</div><h2>${t}</h2><div class="q">${body}</div>
   <div class="row">${step>0?`<button id="bk">← Indietro</button>`:""}${step<N-1?`<button class="primary" id="nx">Avanti</button>`:""}</div></div>`);
  if($("#bk"))$("#bk").onclick=()=>aiGuide(step-1);if($("#nx"))$("#nx").onclick=()=>aiGuide(step+1);
  if($("#paste"))$("#paste").onclick=async()=>{try{$("#gk").value=(await navigator.clipboard.readText()).trim()}catch(e){toast("Tieni premuto nel campo e scegli Incolla.")}};
  if($("#test"))$("#test").onclick=async()=>{
    const k=cleanKey($("#gk").value);if(!k)return toast("Incolla prima la chiave.");if(/…|\.\.\./.test($("#gk").value)||k.length<30){$("#gr").textContent="La chiave sembra incompleta: copiala con il pulsante \"Copy key\" di Google, non dall'elenco.";return}
    S.set.key=k;S.set.model="";save();$("#gr").textContent="Provo la chiave…";
    try{const r=await ask('Say hello to an Italian learner of English in one short English sentence. Format: {"line":"..."}');
      shell("AI attiva",`<div class="card"><h2>Fatto, l'AI è attiva!</h2><p class="ex">Ti ha appena scritto: <b>${esc(r.line||"Hello!")}</b></p><p class="ex q">Da ora nel Parlato trovi la <b>conversazione libera</b>, e parole e dialoghi si rinnovano da soli. Se un giorno raggiungi il limite gratuito, aspetta qualche minuto: l'app passa da sola ai contenuti inclusi.</p><div class="row"><button class="primary" id="tk">Prova una conversazione</button><button id="hm">Torna al passaporto</button></div></div>`);
      $("#tk").onclick=talkMenu;$("#hm").onclick=home;
    }catch(e){if(e?.code==="key"){S.set.key="";save()}$("#gr").innerHTML=esc(e?.code==="key"?"Google dice che questa chiave non è valida.":aiErr(e))+(e?.message?` <span class="meta">(${esc(e.message)})</span>`:"")+`<br><span class="meta">Se non funziona, ricontrolla di aver copiato tutta la chiave o creane una nuova.</span>`}
  };
}

/* ---------- progress ---------- */
function progress(){
  const strong=S.words.filter(w=>w.box>=3).length,done=Object.values(S.days).filter(d=>d.done).length,rk=rankOf(S.xp);
  shell("Progressi",`<div class="card"><h2>Il tuo viaggio finora</h2>
   <div class="stats q"><div><p class="big-n">${S.xp}</p><p class="meta">punti · ${esc(rk.name)}</p></div><div><p class="big-n">${done}</p><p class="meta">giorni completati</p></div><div><p class="big-n">${S.words.length}</p><p class="meta">parole nel ripasso</p></div><div><p class="big-n">${strong}</p><p class="meta">consolidate</p></div><div><p class="big-n">${S.stats.cities}</p><p class="meta">città timbrate</p></div></div>
   ${Object.keys(SK).map(k=>`<div class="q"><h3>${SK[k]} · ${LV[S.lv[k]]}</h3><div class="lvbar">${LV.map((_,i)=>`<i class="${i<=S.lv[k]?"on":""}"></i>`).join("")}</div><div class="lvl">${LV.map(l=>`<span>${l}</span>`).join("")}</div></div>`).join("")}
   <h3 class="q">Bilanci settimanali</h3>${weeklyHistory()}<div class="row"><button id="wk2">${weeklyDue()?"Fai il bilancio della settimana":"Rifai il mini-test ora"}</button></div>
   <h3 class="q">Medaglie</h3><div class="badges">${BADGES.map(([id,name,desc])=>`<div class="badge ${S.badges[id]?"on":""}"><b>${esc(name)}</b><span>${esc(desc)}</span></div>`).join("")}</div>
   <h3 class="q">Le tue parole</h3><input id="find" class="q" placeholder="Cerca una parola"><div class="wl q" id="wl"></div>
   <div class="row"><button id="retest">Rifai il test di livello</button><button id="hm">Torna al passaporto</button></div></div>`);
  const draw=()=>{const f=$("#find").value.trim().toLowerCase();const ws=S.words.filter(w=>!f||w.w.toLowerCase().includes(f)||w.it.toLowerCase().includes(f)).slice().reverse().slice(0,300);$("#wl").innerHTML=ws.length?ws.map(w=>`<div><b>${esc(w.w)}</b> <span>${esc(w.it)}</span></div><span>${w.box>=3?"consolidata":"ripasso "+esc(w.due.slice(8)+"/"+w.due.slice(5,7))}</span>`).join(""):`<p class="meta">Ancora nessuna parola: arriveranno con la prima sessione.</p>`};
  $("#find").oninput=draw;draw();$("#wk2").onclick=weeklyRun;$("#hm").onclick=home;$("#retest").onclick=()=>{S.placed=false;save();intro()};
}

/* ---------- settings ---------- */
function settings(){
  shell("Impostazioni",`<div class="card"><h2>Impostazioni</h2>
   <h3 class="q">Modalità AI (facoltativa, gratis)</h3>
   <p class="ex">Con una chiave gratuita di Google Gemini l'app ti propone conversazioni libere con correzioni su misura e contenuti sempre nuovi. Senza chiave funziona tutto lo stesso, con i contenuti già inclusi.</p>
   <div class="row"><button class="primary" id="guide">Guida passo passo</button></div>
   <p class="meta">La chiave resta solo su questo dispositivo. Nel piano gratuito Google può usare i testi inviati per migliorare i suoi servizi: non scrivere dati personali nelle conversazioni.</p>
   <div class="field"><label for="k">Chiave Gemini</label><input id="k" type="password" autocomplete="off" value="${esc(S.set.key)}" placeholder="AQ.… oppure AIza…"></div>
   <div class="row"><button class="primary" id="ks">Salva e prova</button>${S.set.key?`<button id="kd">Rimuovi chiave</button>`:""}</div><p class="meta" id="kr"></p>
   <h3 class="q">Voce inglese</h3><label class="chk"><input type="checkbox" id="vnat" ${S.set.natural!==false?"checked":""} ${AUD?"":"disabled"}> <span><b>Voci naturali registrate</b> (consigliato)<br><span class="meta">${AUD?"Parole, frasi e dialoghi dell'app hanno un audio naturale già registrato. La voce del telefono si usa solo per i testi nuovi dell'AI.":"Audio naturale non ancora disponibile: arriva a breve."}</span></span></label><p class="ex q">Voce del telefono, usata per il resto: Qui sotto trovi le voci inglesi, dalla migliore. Tocca una voce per sentirla e sceglierla.</p>
   <div class="vlist" id="vl"></div>
   <div class="field q"><label for="vr">Velocità: <span id="vrv">${Math.round((S.set.rate||1)*100)}%</span></label><input id="vr" type="range" min="0.7" max="1.2" step="0.05" value="${S.set.rate||1}"></div>
   <label class="chk"><input type="checkbox" id="vacc" ${S.set.accents!==false?"checked":""}> Usa gli accenti locali nelle città (solo se la voce è di buona qualità)</label>
   <details class="hint q"><summary><b>Voci molto più naturali, gratis</b></summary><p class="ex">Il telefono può scaricare voci di qualità superiore, che poi l'app usa da sola:</p><p class="ex"><b>iPhone:</b> Impostazioni › Accessibilità › Contenuti letti ad alta voce › Voci › Inglese. Scarica una voce <b>Premium</b> o <b>Migliorata</b>, per esempio Ava, Zoe, Evan (USA), Serena o Daniel (UK).</p><p class="ex"><b>Android:</b> Impostazioni › Accessibilità › Sintesi vocale › Motore Google › Installa dati vocali › Inglese, e scegli una voce.</p><p class="ex">Poi chiudi e riapri l'app e scegli la nuova voce qui sopra.</p><p class="meta">Nota: su iPhone i browser (Safari e Chrome) spesso non mostrano le voci Premium scaricate, per una scelta di Apple. Se non compaiono, scegli Daniel o Samantha.</p></details>
   <h3 class="q">Promemoria giornaliero</h3>
   <p class="ex">Scarica un evento ricorrente per il calendario del telefono: ti avvisa ogni giorno all'ora che scegli.</p>
   <div class="field"><label for="tm">Orario</label><input id="tm" type="time" value="${esc(S.set.time)}"></div>
   <div class="row"><button id="ics">Aggiungi al calendario</button></div>
   <h3 class="q">Backup dei progressi</h3>
   <p class="ex">I progressi sono salvati in questo browser. Esporta un backup ogni tanto, o per passare a un altro dispositivo.</p>
   <div class="row"><button id="ex">Esporta backup</button><button id="im">Importa backup</button><input id="imf" type="file" accept="application/json,.json" hidden></div>
   <div class="row"><button class="link" id="hm">← Torna al passaporto</button></div></div>`);
  $("#hm").onclick=home;$("#guide").onclick=()=>aiGuide(0);
  $("#ks").onclick=async()=>{S.set.key=cleanKey($("#k").value);S.set.model="";save();if(!S.set.key){$("#kr").textContent="Chiave rimossa.";return}$("#kr").textContent="Provo la chiave…";try{const r=await ask('Say hello to an Italian learner of English in one short English sentence. Format: {"line":"..."}');$("#kr").textContent="Funziona! "+String(r.line||"")}catch(e){$("#kr").textContent=aiErr(e)+(e?.message?" ("+e.message+")":"")}};
  if($("#kd"))$("#kd").onclick=()=>{S.set.key="";S.set.model="";save();settings()};
  const drawV=()=>{loadVoices();const cur=voicePair()[0];const list=[...voices].sort((a,b)=>rank(b)-rank(a)).slice(0,14);
    $("#vl").innerHTML=list.length?list.map((x,i)=>`<button class="vopt ${cur&&vid(x)===vid(cur)?"pick":""}" data-v="${i}"><b>${esc(x.name.replace(/\s*\(.*?\)\s*/g," ").trim()||x.name)}</b><span class="meta">${esc(x.lang.replace("_","-"))} · qualità ${TIER_LABEL[tier(x)]}</span></button>`).join(""):`<p class="meta">Il telefono non ha ancora caricato le voci. Riprova tra un attimo.</p>`;
    $$(".vopt").forEach(b=>b.onclick=()=>{const x=list[+b.dataset.v];S.set.voice=vid(x);save();drawV();say("Hi! This is how I sound. Shall we practise some English today?")})};
  drawV();setTimeout(drawV,800);
  $("#vr").oninput=e=>{S.set.rate=+e.target.value;$("#vrv").textContent=Math.round(S.set.rate*100)+"%";save()};
  $("#vr").onchange=()=>say("This is my new speed.");
  $("#vacc").onchange=e=>{S.set.accents=e.target.checked;save()};
  $("#vnat").onchange=e=>{S.set.natural=e.target.checked;save();say("Hello! Shall we practise some English today?")};
  $("#ics").onclick=()=>{const t=$("#tm").value||"20:00";S.set.time=t;save();const [h,m]=t.split(":");const d=today().replace(/-/g,"");const url=location.href.split("#")[0];
    const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//English Passport//IT","BEGIN:VEVENT","UID:ep-daily-"+Date.now()+"@english-passport","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").slice(0,15)+"Z","DTSTART:"+d+"T"+h+m+"00","DURATION:PT15M","RRULE:FREQ=DAILY","SUMMARY:Inglese: sessione di 15 minuti","DESCRIPTION:Apri English Passport: "+url,"URL:"+url,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:È ora di inglese!","TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
    download("promemoria-inglese.ics",ics,"text/calendar")};
  $("#ex").onclick=()=>{S.lastBackup=today();save();download("english-passport-backup-"+today()+".json",JSON.stringify({...S,set:{...S.set,key:""}},null,1),"application/json");}
  $("#im").onclick=()=>$("#imf").click();
  $("#imf").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(!o||!o.lv||!Array.isArray(o.words))throw 0;const key=S.set.key;S=merge(o);S.set.key=key;save();toast("Backup importato!");home()}catch(err){toast("Questo file non sembra un backup di English Passport.")}};
}

/* ---------- boot ---------- */
async function boot(){
  S=load();
  try{
    const [w,l,t,s,m,ph]=await Promise.all(["words","listen","talks","shadow","missions","phrases"].map(n=>fetch("content/"+n+".json").then(r=>{if(!r.ok)throw new Error(n);return r.json()})));
    C={words:w,listen:l,talks:t,shadow:s,missions:m,phrases:ph};
  }catch(e){app.innerHTML=`<div class="stage"><div class="card"><h3>Non riesco a caricare i contenuti</h3><p class="ex">Controlla la connessione e ricarica la pagina.</p></div></div>`;return}
  fetch("audio/index.json").then(r=>r.ok?r.json():null).then(j=>{if(j&&Object.keys(j).length)AUD=j}).catch(()=>{});
  applyFreezes();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  home();
  if("serviceWorker" in navigator){
    let had=!!navigator.serviceWorker.controller,reloaded=false;
    navigator.serviceWorker.addEventListener("controllerchange",()=>{if(had&&!reloaded){reloaded=true;location.reload()}had=true});
    navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{reg.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")reg.update().catch(()=>{})})}).catch(()=>{});
  }
}
boot();
}
