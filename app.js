{
const LV=["A1","A2","B1","B2","C1","C2"];
const SK={vocab:"Parole",listen:"Ascolto",speak:"Parlato"};
const STEPS=[["review","Ripasso"],["new","Parole nuove"],["listen","Ascolto"],["speak","Parlato"]];
const INT=[1,2,4,7,14,30,60];
const KEY="ep2_state";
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

let S=null,C=null,R={};
const fresh=()=>({v:2,placed:false,lv:{vocab:1,listen:1,speak:1},hist:{vocab:[],listen:[],speak:[]},words:[],known:[],seen:{listen:[],talk:[],shadow:[]},days:{},today:null,set:{key:"",model:"",voice:"",time:"20:00",aiTalk:true}});

/* ---------- storage ---------- */
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast("Non riesco a salvare: lo spazio del browser è pieno o bloccato.")}}
function load(){try{const t=localStorage.getItem(KEY);if(t){const o=JSON.parse(t);const f=fresh();return Object.assign(f,o,{set:Object.assign(f.set,o.set||{}),seen:Object.assign(f.seen,o.seen||{})})}}catch(e){}return fresh()}
function toast(m){const t=document.createElement("div");t.className="toast";t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),3800)}
function download(name,text,type){const b=new Blob([text],{type});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}

/* ---------- voice out ---------- */
let voices=[];
function loadVoices(){try{voices=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang))}catch(e){voices=[]}}
try{loadVoices();speechSynthesis.onvoiceschanged=loadVoices}catch(e){}
function rank(v){let s=0;if(/en[-_]GB/i.test(v.lang))s+=3;if(/en[-_]US/i.test(v.lang))s+=2;if(/google|natural|neural|premium|enhanced|siri|samantha|daniel|serena/i.test(v.name))s+=4;if(v.localService)s+=1;return s}
function voicePair(){const sorted=[...voices].sort((a,b)=>rank(b)-rank(a));const main=voices.find(v=>v.name===S.set.voice)||sorted[0]||null;const other=sorted.find(v=>v!==main&&v.lang!==main?.lang)||sorted.find(v=>v!==main)||main;return [main,other]}
function utter(text,v,rate,pitch){const u=new SpeechSynthesisUtterance(text);if(v){u.voice=v;u.lang=v.lang}else u.lang="en-GB";u.rate=rate||1;u.pitch=pitch||1;return u}
function stopVoice(){try{speechSynthesis.cancel()}catch(e){}}
function say(text,rate){if(!("speechSynthesis" in window))return toast("La voce non è disponibile su questo browser.");stopVoice();const [v]=voicePair();speechSynthesis.speak(utter(text,v,rate||.95))}
function sayLines(lines,rate){if(!("speechSynthesis" in window))return toast("La voce non è disponibile su questo browser.");stopVoice();const [a,b]=voicePair();lines.forEach(l=>speechSynthesis.speak(utter(l.text,l.s==="A"?a:b,rate,a===b?(l.s==="A"?1.15:.85):1)))}

/* ---------- voice in ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,listening=false;
function micToggle(){
  if(!SR)return;
  if(listening&&rec){rec.stop();return}
  stopVoice();
  try{
    rec=new SR();rec.lang="en-US";rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;
    const ta=$("#say");const base=ta?ta.value.trim():"";
    rec.onresult=e=>{let fin="",tmp="";for(const r of e.results){if(r.isFinal)fin+=r[0].transcript;else tmp+=r[0].transcript}const t=$("#say");if(t)t.value=(base+" "+fin).trim();const p=$("#partial");if(p)p.textContent=tmp};
    rec.onend=()=>{listening=false;$("#mic")?.classList.remove("on");const p=$("#partial");if(p)p.textContent=""};
    rec.onerror=e=>{listening=false;$("#mic")?.classList.remove("on");if(e.error==="not-allowed"||e.error==="service-not-allowed")toast("Microfono non consentito. Puoi usare il microfono della tastiera.");else if(e.error!=="no-speech"&&e.error!=="aborted")toast("Non ho sentito bene, riprova.")};
    rec.start();listening=true;$("#mic")?.classList.add("on");
  }catch(e){toast("Il riconoscimento vocale non parte su questo browser.")}
}
function composer(ph){return `<div class="composer q">${SR?`<button class="mic" id="mic" aria-label="Parla">${ICON_MIC}</button>`:""}<textarea id="say" placeholder="${esc(ph)}" autocapitalize="sentences"></textarea><span></span></div><p class="partial" id="partial">${SR?"Premi il microfono e parla in inglese. Puoi anche scrivere.":"Tocca il campo e usa il microfono della tastiera (impostala in inglese) oppure scrivi."}</p>`}
function bindComposer(onSend){const m=$("#mic");if(m)m.onclick=micToggle;const ta=$("#say");if(onSend&&ta)ta.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();onSend()}}}
function stopMic(){if(listening&&rec){try{rec.stop()}catch(e){}}}

/* ---------- text matching ---------- */
const norm=s=>" "+String(s).toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9' ]+/g," ").replace(/\s+/g," ").trim()+" ";
const NUM={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
function hasKey(text,k){const t=norm(text);const kk=norm(k).trim();if(!kk)return true;if(/^\d+$/.test(kk))return t.includes(" "+kk+" ")||t.replace(/ /g,"").includes(kk)||Object.entries(NUM).some(([w,n])=>String(n)===kk&&t.includes(" "+w+" "));return t.includes(kk.length<=3?" "+kk+" ":kk)}
function keyScore(text,groups){let hit=0;const miss=[];groups.forEach(g=>{if(g.some(k=>hasKey(text,k)))hit++;else miss.push(g[0])});return{sc:groups.length?hit/groups.length:1,miss}}
function similarity(said,target){const a=norm(said).trim().split(" ").filter(Boolean),b=norm(target).trim().split(" ").filter(Boolean);if(!b.length)return 0;const dp=Array(a.length+1).fill(0).map(()=>Array(b.length+1).fill(0));for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=a[i-1]===b[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);const l=dp[a.length][b.length];return Math.round(2*l/(a.length+b.length)*100)}

/* ---------- optional AI (Gemini, user's own free key) ---------- */
const MODELS=["gemini-flash-latest","gemini-2.5-flash","gemini-2.0-flash"];
const aiOn=()=>!!S.set.key;
async function ask(prompt){
  if(!aiOn())throw{code:"no_ai"};
  const list=S.set.model?[S.set.model,...MODELS.filter(m=>m!==S.set.model)]:MODELS;
  let last=null;
  for(const m of list){
    let r;
    try{r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":S.set.key},body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt+"\nReply with valid JSON only."}]}],generationConfig:{responseMimeType:"application/json",temperature:.9}})})}
    catch(e){throw{code:"network"}}
    if(r.status===404){last={code:"model"};continue}
    if(r.status===429)throw{code:"rate_limited"};
    if(r.status===400||r.status===401||r.status===403){const j=await r.json().catch(()=>({}));throw{code:"key",message:j?.error?.message||""}}
    if(!r.ok)throw{code:"http"+r.status};
    const j=await r.json();const txt=j?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
    if(S.set.model!==m){S.set.model=m;save()}
    const clean=txt.replace(/^```(?:json)?\s*/i,"").replace(/```\s*$/,"").trim();
    try{return JSON.parse(clean)}catch(e){throw{code:"parse"}}
  }
  throw last||{code:"model"};
}
function aiErr(e){return e?.code==="key"?"La chiave Gemini non è valida o non è attiva. Controllala nelle Impostazioni.":e?.code==="rate_limited"?"Hai raggiunto il limite gratuito di richieste per ora. Riprova tra qualche minuto.":e?.code==="network"?"Sembri offline: la modalità AI ha bisogno di internet.":"L'AI non ha risposto bene. Riprova tra poco."}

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

/* ---------- learning logic ---------- */
function ensureToday(){if(!S.today||S.today.date!==today())S.today={date:today(),steps:{},scores:{}}}
const dueWords=()=>S.words.filter(w=>w.due<=today()).sort((a,b)=>a.due<b.due?-1:1);
const dayDone=()=>!!S.days[today()]?.done;
function streak(){let d=today(),n=0;if(!S.days[d]?.done)d=addDays(d,-1);while(S.days[d]?.done){n++;d=addDays(d,-1)}return n}
function adapt(k,score){
  const h=S.hist[k];h.push(score);if(h.length>4)h.shift();
  const l=h.slice(-2);let msg="";
  if(l.length===2&&l.every(x=>x>=80)&&S.lv[k]<5){S.lv[k]++;S.hist[k]=[];msg=`Livello ${SK[k]} salito a ${LV[S.lv[k]]}!`}
  else if(l.length===2&&l.every(x=>x<55)&&S.lv[k]>0){S.lv[k]--;S.hist[k]=[];msg=`Ho abbassato ${SK[k]} a ${LV[S.lv[k]]} per farti lavorare meglio.`}
  save();return msg;
}
const known=w=>S.words.some(x=>x.w.toLowerCase()===w.toLowerCase())||S.known.some(x=>x.toLowerCase()===w.toLowerCase());
function addWord(w){if(!w?.w||S.words.some(x=>x.w.toLowerCase()===String(w.w).toLowerCase()))return false;S.words.push({w:String(w.w),it:String(w.it||""),ex:String(w.ex||""),exIt:String(w.exIt||""),box:0,due:addDays(today(),1),added:today()});return true}
function markStep(k){ensureToday();S.today.steps[k]=true;const n=STEPS.filter(([s])=>S.today.steps[s]).length;S.days[today()]={done:n===4,n};save()}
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
  const pips=stepKey?`<div class="pips">${STEPS.map(([k])=>`<i class="pip ${S.today?.steps[k]?"ok":k===stepKey?"on":""}"></i>`).join("")}</div>`:"";
  app.innerHTML=`<div class="head"><button class="link" id="out">← Passaporto</button>${pips}<span class="meta">${esc(title)}</span></div><div class="stage" id="stage">${inner}</div>`;
  $("#out").onclick=()=>{stopVoice();stopMic();home()};
  window.scrollTo(0,0);
}
const loading=t=>`<div class="loader"><div class="spin"></div>${esc(t)}</div>`;

/* ---------- home ---------- */
function home(){
  if(!S.placed)return intro();
  ensureToday();
  const t=S.today,due=dueWords().length,st=streak(),next=STEPS.find(([k])=>!t.steps[k]);
  const sub=dayDone()?"Sessione di oggi completata. Se vuoi, allenati ancora con gli extra.":`Oggi ti aspettano circa 15 minuti.${due?` Hai ${due} parol${due==1?"a":"e"} da ripassare.`:""}`;
  const days=[];const start=addDays(today(),-83);for(let i=0;i<84;i++){const d=addDays(start,i);const r=S.days[d];days.push(`<i class="st ${r?.done?"d":r?.n?"p":""} ${d===today()?"t":""}" title="${d}"></i>`)}
  app.innerHTML=`
  <section class="band top"><div class="wrap toprow">
    <div><h1>${st?`${st} giorn${st==1?"o":"i"} di fila`:"Si parte!"}</h1><p class="sub">${esc(sub)}</p></div>
    <div class="visas">${Object.keys(SK).map(k=>`<div class="visa"><b>${LV[S.lv[k]]}</b><span>${SK[k]}</span></div>`).join("")}</div>
  </div></section>
  <section class="band"><div class="wrap">
    <div class="pass">
      <div class="main">
        <p class="meta">Carta d'imbarco di oggi · ${new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})}</p>
        <div class="codes">ITA <i>✈</i> ENG</div>
        <div class="route">${STEPS.map(([k,n],i)=>`<div class="stop ${t.steps[k]?"done":next&&next[0]===k?"next":""}"><div class="dot">${t.steps[k]?"✓":i+1}</div><b>${n}</b><span>${k==="review"?`${due} parole`:k==="new"?"5 parole":k==="listen"?LV[S.lv.listen]:LV[S.lv.speak]}</span></div>`).join("")}</div>
      </div>
      <div class="stub">
        <div><p class="meta">Durata</p><p class="big-n">15′</p></div>
        <button class="primary" id="go">${dayDone()?"Fatto per oggi ✓":Object.keys(t.steps).length?"Continua":"Parti"}</button>
      </div>
    </div>
    <div class="grid2">
      <div class="panel"><h3>I tuoi timbri</h3><p class="meta">Ultime 12 settimane: un timbro per ogni giorno completato.</p><div class="stamps">${days.join("")}</div></div>
      <div class="panel"><h3>Allenamento extra</h3>
        <div class="extras">
          <button id="x-talk">Conversazione <span class="meta">${aiOn()?"con AI":"guidata"}</span></button>
          <button id="x-shadow">Ripeti dopo di me <span class="meta">Pronuncia</span></button>
          <button id="x-listen">Un altro ascolto <span class="meta">${LV[S.lv.listen]}</span></button>
          <button id="x-prog">Progressi e parole <span class="meta">${S.words.length}</span></button>
          <button id="x-set">Impostazioni, AI e backup <span class="meta">${aiOn()?"AI attiva":"AI spenta"}</span></button>
        </div>
      </div>
    </div>
  </div></section>`;
  $("#go").onclick=()=>{if(dayDone())return toast("Hai già finito la sessione di oggi. Prova un extra!");runStep(next[0])};
  $("#x-talk").onclick=talkMenu;$("#x-shadow").onclick=()=>shadowRun(false);$("#x-listen").onclick=()=>stepListen(true);$("#x-prog").onclick=progress;$("#x-set").onclick=settings;
}
function runStep(k){({review:stepReview,new:stepNew,listen:()=>stepListen(false),speak:stepSpeak})[k]()}
function finishStep(k,html,skill){
  markStep(k);
  const next=STEPS.find(([s])=>!S.today.steps[s]);
  shell("Tappa completata",`<div class="card"><h2>${dayDone()?"Sessione completata!":"Tappa completata"}</h2><div class="ex">${html}</div>
   ${skill?`<p class="q meta">Com'era la difficoltà?</p><div class="chips" id="fb"><button data-v="95">Troppo facile</button><button data-v="70">Giusta</button><button data-v="40">Troppo difficile</button></div>`:""}
   <div class="row">${next?`<button class="primary" id="nx">Avanti: ${next[1]}</button>`:""}<button id="hm">Torna al passaporto</button></div></div>`,k);
  if(skill)$$("#fb button").forEach(b=>b.onclick=()=>{const v=+b.dataset.v;$("#fb").innerHTML=`<span class="meta">Grazie, ne terrò conto.</span>`;if(v!==70){const m=adapt(skill,v);if(m)toast(m)}});
  if(next)$("#nx").onclick=()=>runStep(next[0]);
  $("#hm").onclick=home;
}

/* ---------- placement ---------- */
function intro(){
  app.innerHTML=`<section class="band top"><div class="wrap"><h1>Il tuo passaporto per l'inglese</h1><p class="sub">Prima di partire capiamo il tuo livello: parole, ascolto e parlato. Ci vogliono circa 8 minuti. Non c'è niente da sbagliare: serve solo a darti esercizi né troppo facili né troppo difficili.</p></div></section>
  <section class="band"><div class="wrap"><div class="pass"><div class="main"><div class="route">${[["Parole","15 domande"],["Ascolto","4 frasi"],["Parlato","4 frasi"],["Visto","il tuo livello"]].map((s,i)=>`<div class="stop"><div class="dot">${i+1}</div><b>${s[0]}</b><span>${s[1]}</span></div>`).join("")}</div></div>
  <div class="stub"><button class="primary" id="go">Inizia il test</button><button class="link" id="skip">Salta, parto da A2</button><button class="link" id="imp">Ho un backup da importare</button></div></div></div></section>`;
  $("#go").onclick=()=>{R={i:0,score:[0,0,0,0,0],qs:VQ.map(q=>({lv:q[0],w:q[1],right:q[2][0],opts:shuffle(q[2])}))};testVocab()};
  $("#skip").onclick=()=>{S.placed=true;save();home()};
  $("#imp").onclick=settings;
}
function testVocab(){
  if(R.i>=R.qs.length){let l=0;for(let k=0;k<5;k++){if(R.score[k]>=2)l=k+1;else break}R.vocab=Math.min(4,l);R.li=0;R.lok=[];return testListen()}
  const q=R.qs[R.i];
  shell("Test · Parole",`<div class="card"><p class="meta">Domanda ${R.i+1} di ${R.qs.length} · Cosa significa?</p><div class="word">${esc(q.w)}</div><div class="opts">${q.opts.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join("")}<button class="ghost" data-i="-1">Non lo so</button></div></div>`);
  $$(".opts button").forEach(b=>b.onclick=()=>{if(+b.dataset.i>=0&&q.opts[+b.dataset.i]===q.right)R.score[q.lv]++;R.i++;testVocab()});
}
function testListen(){
  if(R.li>=LQ.length){let l=0;for(const ok of R.lok){if(ok)l++;else break}R.listen=l;R.si=0;R.sok=[];return testSpeak()}
  const [lv,text,q,o]=LQ[R.li];const opts=shuffle(o);let plays=0;
  shell("Test · Ascolto",`<div class="card"><p class="meta">Frase ${R.li+1} di ${LQ.length} · Puoi ascoltarla due volte</p><div class="player q"><button class="play" id="pl" aria-label="Ascolta">${ICON_PLAY}</button><p id="pc" class="meta">Premi play</p></div><h3 class="q">${esc(q)}</h3><div class="opts">${opts.map((x,i)=>`<button data-i="${i}">${esc(x)}</button>`).join("")}<button class="ghost" data-i="-1">Non ho capito</button></div></div>`);
  $("#pl").onclick=()=>{if(plays>=2)return;plays++;$("#pc").textContent=plays>=2?"Ascolti finiti":"Puoi riascoltarla una volta";if(plays>=2)$("#pl").disabled=true;say(text,lv<2?.9:1)};
  $$(".opts button").forEach(b=>b.onclick=()=>{R.lok.push(+b.dataset.i>=0&&opts[+b.dataset.i]===o[0]);R.li++;testListen()});
}
function testSpeak(){
  if(R.si>=SPQ.length){let l=0;for(const s of R.sok){if(s>=70)l++;else break}return testDone(l)}
  const [lv,text]=SPQ[R.si];
  shell("Test · Parlato",`<div class="card"><p class="meta">Frase ${R.si+1} di ${SPQ.length} · Leggila ad alta voce</p><h2 class="q">${esc(text)}</h2>${composer("Quello che hai detto apparirà qui")}<div class="row"><button class="primary" id="ok">Avanti</button><button class="link" id="skip">Non riesco</button></div></div>`);
  bindComposer(null);
  $("#ok").onclick=()=>{const v=$("#say").value.trim();stopMic();R.sok.push(v?similarity(v,text):0);R.si++;testSpeak()};
  $("#skip").onclick=()=>{stopMic();R.sok.push(0);R.si++;testSpeak()};
}
function testDone(sp){
  sp=Math.min(sp,Math.max(R.vocab,R.listen));
  S.lv={vocab:R.vocab,listen:R.listen,speak:sp};S.placed=true;save();
  shell("Il tuo visto",`<div class="card"><h2>Ecco il tuo punto di partenza</h2><div class="visas q">${Object.keys(SK).map(k=>`<div class="visa" style="border-color:var(--pass);color:var(--ink)"><b>${LV[S.lv[k]]}</b><span style="color:var(--mute)">${SK[k]}</span></div>`).join("")}</div><p class="meta q">I livelli si aggiornano da soli mentre ti alleni: salgono quando va tutto liscio, scendono se fai fatica.</p><div class="row"><button class="primary" id="go">Inizia la prima sessione</button></div></div>`);
  $("#go").onclick=()=>{ensureToday();runStep("review")};
}

/* ---------- step 1: review ---------- */
function stepReview(){
  ensureToday();const q=dueWords().slice(0,25);
  if(!q.length){S.today.scores.review=null;return finishStep("review",`<p>Nessuna parola da ripassare oggi${S.words.length?": la tua memoria è in pari":". Le parole nuove di oggi torneranno qui domani"}.</p>`)}
  R={q:q.map(w=>w.w),i:0,ok:0,n:0,again:new Set()};reviewCard();
}
function reviewCard(){
  if(R.i>=R.q.length){const sc=R.n?Math.round(R.ok/R.n*100):100;S.today.scores.review=sc;save();return finishStep("review",`<p>Hai ricordato bene <b>${Math.round(R.ok)}</b> parole su ${R.n} (${sc}%). Quelle difficili torneranno presto, quelle facili più avanti.</p>`)}
  const w=S.words.find(x=>x.w===R.q[R.i]);if(!w){R.i++;return reviewCard()}
  const rev=Math.random()<.35&&w.box>=2;
  shell("Ripasso",`<div class="card"><p class="meta">${R.i+1} di ${R.q.length}${R.again.has(w.w)?" · di nuovo":""}${rev?" · come si dice in inglese?":""}</p><div class="word">${esc(rev?w.it:w.w)}</div>${rev?"":`<div class="row"><button class="ghost" id="hear">Ascolta</button></div>`}
   <div id="back" hidden>${rev?`<p class="tr">${esc(w.w)}</p>`:`<p class="tr">${esc(w.it)}</p>`}<p class="ex">${esc(w.ex)}</p><p class="exit">${esc(w.exIt)}</p><div class="row"><button class="ghost" id="hear2">Ascolta la frase</button></div></div>
   <div class="row" id="front"><button class="primary" id="show">Mostra</button></div>
   <div class="row" id="grade" hidden><button class="bad" data-g="0">Non la sapevo</button><button class="mid" data-g="1">Più o meno</button><button class="good" data-g="2">La sapevo</button></div></div>`,"review");
  $("#hear")&&($("#hear").onclick=()=>say(w.w));$("#hear2").onclick=()=>say(w.ex);
  $("#show").onclick=()=>{$("#back").hidden=false;$("#front").hidden=true;$("#grade").hidden=false;if(rev)say(w.w)};
  $$("#grade button").forEach(b=>b.onclick=()=>{const g=+b.dataset.g;
    if(!R.again.has(w.w)){R.n++;R.ok+=g===2?1:g===1?.5:0;
      if(g===2){w.box=Math.min(6,w.box+1);w.due=addDays(today(),INT[w.box])}else if(g===1){w.due=addDays(today(),1)}else{w.box=0;w.due=addDays(today(),1)}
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
  R={i:0,known:[]};newCard();
}
function newCard(){
  const ws=S.today.newWords;if(R.i>=ws.length)return newQuiz();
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
  R.qq=shuffle(fr);R.qi=0;R.qok=0;quizQ();
  function quizQ(){
    if(R.qi>=R.qq.length)return newDone(Math.round(R.qok/R.qq.length*100),fr);
    const w=R.qq[R.qi];const others=shuffle(ws.filter(x=>x!==w).map(x=>x.it));const opts=shuffle([w.it,...others.slice(0,3)]);
    shell("Verifica veloce",`<div class="card"><p class="meta">Verifica ${R.qi+1} di ${R.qq.length} · Cosa significa?</p><div class="word">${esc(w.w)}</div><div class="opts">${opts.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join("")}</div></div>`,"new");
    $$(".opts button").forEach(b=>b.onclick=()=>{const ok=opts[+b.dataset.i]===w.it;if(ok)R.qok++;b.classList.add(ok?"right":"wrong");if(!ok)$$(".opts button").find(x=>opts[+x.dataset.i]===w.it)?.classList.add("right");$$(".opts button").forEach(x=>x.disabled=true);setTimeout(()=>{R.qi++;quizQ()},ok?600:1500)});
  }
}
function newDone(sc,fr){
  fr.forEach(addWord);R.known.forEach(k=>{if(!S.known.includes(k))S.known.push(k)});let msg="";
  if(R.known.length>=4&&S.lv.vocab<5){S.lv.vocab++;S.hist.vocab=[];msg=`Le conoscevi quasi tutte: livello Parole salito a ${LV[S.lv.vocab]}.`}
  else if(S.today.scores.review!=null)msg=adapt("vocab",S.today.scores.review);
  save();
  finishStep("new",`<p>${fr.length} parole nuove aggiunte al tuo ripasso${sc!=null?`, verifica al ${sc}%`:""}. Le rivedrai domani.</p>${msg?`<p class="q"><b>${esc(msg)}</b></p>`:""}`,"vocab");
}

/* ---------- step 3: listening ---------- */
function prepListen(raw){return{title:String(raw.title||"Dialogo"),lines:(raw.lines||[]).filter(l=>l&&l[1]).map(l=>({s:l[0]==="B"?"B":"A",text:String(l[1])})),qs:(raw.qs||[]).slice(0,3).map(q=>{const o=(q[1]||[]).map(String);const opts=shuffle(o);return{q:String(q[0]||""),opts,a:opts.indexOf(o[0])}})}}
async function stepListen(extra){
  ensureToday();let data=extra?null:S.today.listen;
  if(!data){
    const lv=S.lv.listen;const unseen=C.listen.some((x,i)=>Math.abs(x.lv-clampLv(lv))<=0&&!S.seen.listen.includes(i));
    if(aiOn()&&(!unseen||lv>4||(extra&&Math.random()<.5))){shell("Ascolto",loading(`Preparo un dialogo di livello ${LV[lv]}…`),extra?null:"listen");try{const r=await ask(P.listen());const d=prepListen(r);if(d.lines.length&&d.qs.length)data=d}catch(e){console.warn(e)}}
    if(!data){const i=pickFrom(C.listen,"listen",lv);markSeen("listen",i);data=prepListen(C.listen[i])}
    if(!extra){S.today.listen=data;save()}
  }
  R={d:data,ans:{},rate:1,extra,checked:false};listenView();
}
function listenView(){
  const d=R.d;
  shell(R.extra?"Ascolto extra":"Ascolto",`<div class="card"><p class="meta">Livello ${LV[S.lv.listen]} · Ascolta il dialogo e rispondi</p><h2>${esc(d.title)}</h2>
   <div class="player q"><button class="play" id="pl" aria-label="Ascolta il dialogo">${ICON_PLAY}</button><div><div class="chips" id="rt"><button data-r="1" class="pick">Normale</button><button data-r="0.8">Più lento</button></div><p class="meta" style="margin-top:6px">Puoi riascoltarlo quante volte vuoi.</p></div></div>
   ${d.qs.map((q,i)=>`<div class="q"><h3>${i+1}. ${esc(q.q)}</h3><div class="opts" data-q="${i}">${q.opts.map((o,j)=>`<button data-j="${j}">${esc(o)}</button>`).join("")}</div></div>`).join("")}
   <div class="row"><button class="primary" id="chk" disabled>Controlla le risposte</button></div><div id="tr"></div></div>`,R.extra?null:"listen");
  $("#pl").onclick=()=>sayLines(d.lines,R.rate);
  $$("#rt button").forEach(b=>b.onclick=()=>{R.rate=+b.dataset.r;$$("#rt button").forEach(x=>x.classList.toggle("pick",x===b))});
  $$(".opts[data-q] button").forEach(b=>b.onclick=()=>{if(R.checked)return;const qi=+b.parentNode.dataset.q;R.ans[qi]=+b.dataset.j;b.parentNode.querySelectorAll("button").forEach(x=>x.classList.toggle("pick",x===b));$("#chk").disabled=Object.keys(R.ans).length<d.qs.length});
  $("#chk").onclick=()=>{
    if(R.checked){stopVoice();if(R.extra)return home();const m=adapt("listen",R.sc);return finishStep("listen",`<p>Hai risposto bene a <b>${R.ok}</b> domande su ${d.qs.length}.</p>${m?`<p class="q"><b>${esc(m)}</b></p>`:""}`,"listen")}
    R.checked=true;R.ok=0;
    d.qs.forEach((q,i)=>{$$(`.opts[data-q="${i}"] button`).forEach(b=>{b.classList.remove("pick");const j=+b.dataset.j;if(j===q.a)b.classList.add("right");else if(j===R.ans[i])b.classList.add("wrong")});if(R.ans[i]===q.a)R.ok++});
    R.sc=Math.round(R.ok/d.qs.length*100);
    $("#tr").innerHTML=`<div class="q"><h3>Trascrizione</h3>${d.lines.map((l,i)=>`<p class="ex"><b>${l.s}:</b> ${esc(l.text)} <button class="link" data-l="${i}">ascolta</button></p>`).join("")}</div>`;
    $$("[data-l]").forEach(b=>b.onclick=()=>say(d.lines[+b.dataset.l].text,R.rate));
    $("#chk").textContent=R.extra?"Torna al passaporto":"Concludi la tappa";
  };
}

/* ---------- step 4: speaking = shadowing + conversation ---------- */
function stepSpeak(){
  ensureToday();
  shell("Parlato",`<div class="card"><h2>Ultima tappa: parlare</h2><p class="ex">Prima ripeti 3 frasi per scaldare la voce, poi una conversazione.</p>
  <div class="opts q"><button id="g">Conversazione guidata <span class="meta">· situazione con suggerimenti</span></button>${aiOn()?`<button id="a">Conversazione libera con AI <span class="meta">· risposte e correzioni su misura</span></button>`:""}</div>
  ${aiOn()?"":`<p class="meta q">Puoi attivare la conversazione libera con AI, gratis, dalle Impostazioni.</p>`}</div>`,"speak");
  $("#g").onclick=()=>{R.mode="guided";shadowRun(true)};
  if($("#a"))$("#a").onclick=()=>{R.mode="ai";shadowRun(true)};
}
function shadowRun(counted){
  const lv=clampLv(S.lv.speak);const pool=C.shadow[lv]||[];
  const mode=R.mode;R={mode,counted,items:shuffle(pool.map((x,i)=>i).filter(i=>!S.seen.shadow.includes(lv*100+i))).concat(shuffle(pool.map((x,i)=>i))).slice(0,3).map(i=>({i,en:pool[i][0],it:pool[i][1]})),k:0,scores:[]};
  shadowCard();
}
function shadowCard(){
  const lv=clampLv(S.lv.speak);
  if(R.k>=R.items.length){const avg=Math.round(R.scores.reduce((a,b)=>a+b,0)/Math.max(1,R.scores.length));R.shadowAvg=avg;
    if(!R.counted){shell("Ripeti dopo di me",`<div class="card"><h2>Pronuncia: ${avg}%</h2><p class="ex">${avg>=80?"Ottimo, suoni molto naturale.":avg>=55?"Bene! Riascolta le frasi e cura il ritmo.":"Continua così: rallenta e ripeti a pezzi."}</p><div class="row"><button class="primary" id="ag">Altre 3 frasi</button><button id="hm">Torna al passaporto</button></div></div>`);$("#ag").onclick=()=>shadowRun(false);$("#hm").onclick=home;return}
    return R.mode==="ai"?talkStart(null,true):guidedStart(true)}
  const it=R.items[R.k];
  shell(R.counted?"Parlato":"Ripeti dopo di me",`<div class="card"><p class="meta">Frase ${R.k+1} di ${R.items.length} · Ascolta e ripeti</p><h2 class="q">${esc(it.en)}</h2><p class="exit">${esc(it.it)}</p>
   <div class="row"><button class="ghost" id="h">Ascolta</button><button class="ghost" id="hs">Più lenta</button></div>${composer("Quello che dici apparirà qui")}
   <div id="res"></div><div class="row"><button class="primary" id="chk">Controlla</button><button class="link" id="sk">Salta</button></div></div>`,R.counted?"speak":null);
  $("#h").onclick=()=>say(it.en,.95);$("#hs").onclick=()=>say(it.en,.7);bindComposer(null);
  $("#sk").onclick=()=>{stopMic();R.scores.push(40);R.k++;shadowCard()};
  $("#chk").onclick=()=>{stopMic();const v=$("#say").value.trim();if(!v)return toast("Prima ripeti la frase a voce o scrivila.");
    if($("#chk").dataset.done){R.k++;return shadowCard()}
    const s=similarity(v,it.en);R.scores.push(s);S.seen.shadow.push(lv*100+it.i);if(S.seen.shadow.length>200)S.seen.shadow.shift();save();
    $("#res").innerHTML=`<div class="hint"><span class="sim">${s}%</span> <span class="${s>=80?"ok-t":s>=55?"":"bad-t"}">${s>=80?"Perfetto!":s>=55?"Quasi, riascolta e riprova.":"Riascolta con calma e riprova."}</span></div>`;
    $("#chk").textContent="Avanti";$("#chk").dataset.done="1"};
}
function speakDone(convScore,html){
  const sc=Math.round(((R.shadowAvg??convScore)+convScore)/2);
  const m=adapt("speak",sc);
  finishStep("speak",`<p>Punteggio parlato di oggi: <b>${sc}</b> (pronuncia ${R.shadowAvg??"-"}%, conversazione ${convScore}%).</p>${html||""}${m?`<p class="q"><b>${esc(m)}</b></p>`:""}`,"speak");
}

/* guided conversation (no AI) */
function guidedStart(counted,idx){
  const lv=S.lv.speak;const i=idx??pickFrom(C.talks,"talk",lv);markSeen("talk",i);
  const shadowAvg=R.shadowAvg;
  R={t:C.talks[i],k:0,scores:[],tries:0,counted,shadowAvg,log:[]};
  guidedView();say(R.t.turns[0].bot);
}
function guidedView(fb){
  const t=R.t,tu=t.turns[R.k];
  shell(R.counted?"Parlato":"Conversazione guidata",`<div class="card"><p class="meta">Livello ${LV[t.lv]} · Battuta ${R.k+1} di ${t.turns.length} · Io sono: ${esc(t.role)}</p><h2>${esc(t.title)}</h2>
   <div class="chat">${R.log.map(x=>`<div class="msg ${x.c?"c":"u"}">${esc(x.t)}</div>`).join("")}<div class="msg c">${esc(tu.bot)}<br><button class="say" id="rb">Riascolta</button></div></div>
   <div class="hint"><b>Tocca a te:</b> ${esc(tu.hint)}</div>${composer("Rispondi in inglese…")}<div id="fb">${fb||""}</div>
   <div class="row"><button class="primary" id="send">Invia</button><button class="link" id="help">Mostrami un esempio</button></div></div>`,R.counted?"speak":null);
  $("#rb").onclick=()=>say(tu.bot);bindComposer(()=>$("#send").click());
  $("#help").onclick=()=>{$("#fb").innerHTML=`<div class="hint">Per esempio: <b>${esc(tu.model)}</b> <button class="link" id="hm2">ascolta</button></div>`;$("#hm2").onclick=()=>say(tu.model);R.helped=true};
  $("#send").onclick=()=>{stopMic();const v=$("#say").value.trim();if(!v)return toast("Rispondi a voce o per iscritto.");
    const {sc,miss}=keyScore(v,tu.keys);
    if(sc<1&&R.tries<1){R.tries++;return guidedView(`<div class="hint"><span class="bad-t">Quasi!</span> Prova a includere: <b>${miss.map(esc).join(", ")}</b>. Esempio: <i>${esc(tu.model)}</i></div>`)}
    R.scores.push(Math.round(sc*100*(R.helped?.8:1)));R.tries=0;R.helped=false;
    R.log.push({c:1,t:tu.bot},{c:0,t:v});R.k++;
    if(R.k>=t.turns.length)return guidedEnd();
    guidedView(sc>=1?`<div class="hint ok-t">Perfetto!</div>`:`<div class="hint">Si poteva dire: <b>${esc(tu.model)}</b></div>`);say(t.turns[R.k].bot)};
}
function guidedEnd(){
  const t=R.t;const sc=Math.round(R.scores.reduce((a,b)=>a+b,0)/R.scores.length);say(t.end);
  const html=`<div class="hint"><i>${esc(t.end)}</i></div><h3 class="q">Le frasi modello di questa scena</h3>${t.turns.map((u,i)=>`<div class="fix"><p><b>${esc(u.model)}</b></p><div class="chips"><button data-h="${i}">Ascolta</button><button data-a="${i}">Aggiungi al ripasso</button></div></div>`).join("")}`;
  const bind=()=>{$$("[data-h]").forEach(b=>b.onclick=()=>say(t.turns[+b.dataset.h].model));$$("[data-a]").forEach(b=>b.onclick=()=>{const u=t.turns[+b.dataset.a];if(addWord({w:u.model,it:u.hint,ex:u.model,exIt:u.hint}))save();b.textContent="Aggiunta ✓";b.disabled=true})};
  if(R.counted){speakDone(sc,html);bind()}
  else{shell("Conversazione guidata",`<div class="card"><h2>Scena completata: ${sc}%</h2>${html}<div class="row"><button class="primary" id="again">Un'altra conversazione</button><button id="hm">Torna al passaporto</button></div></div>`);bind();$("#again").onclick=talkMenu;$("#hm").onclick=home}
}

/* AI conversation */
const SCEN=[["Check-in in hotel","checking in at a hotel, you are the receptionist"],["Al ristorante","ordering dinner at a restaurant, you are the waiter"],["In aeroporto","at the airport check-in desk, you are the airline agent"],["Chiedere indicazioni","a tourist asks for directions in London, you are a local"],["Al pub con uno sconosciuto","chatting with a friendly stranger at a pub while travelling"],["Un problema in camera","complaining about a problem with a hotel room, you are the manager"],["Noleggio auto","renting a car, you are the rental agent"],["Colloquio di lavoro","a job interview in English, you are the interviewer"]];
function talkMenu(){
  shell("Conversazione",`<div class="card"><h2>Dove andiamo oggi?</h2><p class="meta">Questa conversazione non cambia i tuoi livelli.</p>
  ${aiOn()?`<h3 class="q">Con AI, risposte libere</h3><div class="opts">${SCEN.map((s,i)=>`<button data-i="${i}">${esc(s[0])}</button>`).join("")}</div><h3 class="q">Oppure una situazione tua</h3><input id="own" placeholder="Es. compro un biglietto per un concerto a Dublino"><div class="row"><button class="primary" id="ownb">Inizia</button></div>`:`<p class="hint">Per conversare liberamente attiva la modalità AI gratuita nelle Impostazioni. <button class="link" id="toset">Vai alle impostazioni</button></p>`}
  <h3 class="q">Conversazioni guidate</h3><div class="opts">${C.talks.map((t,i)=>`<button data-g="${i}">${esc(t.title)} <span class="meta">· ${LV[t.lv]}${S.seen.talk.includes(i)?" · già fatta":""}</span></button>`).join("")}</div></div>`);
  $$("[data-i]").forEach(b=>b.onclick=()=>talkStart(SCEN[+b.dataset.i][1],false));
  $$("[data-g]").forEach(b=>b.onclick=()=>guidedStart(false,+b.dataset.g));
  if($("#ownb"))$("#ownb").onclick=()=>{const v=$("#own").value.trim();if(v)talkStart(v,false)};
  if($("#toset"))$("#toset").onclick=settings;
}
async function talkStart(sc,counted){
  ensureToday();sc=sc||pick(SCEN)[1];const lv=S.lv.speak;const shadowAvg=R.shadowAvg;
  shell("Parlato",loading("Preparo la scena…"),counted?"speak":null);
  let r;try{r=await ask(P.start(sc,lv))}catch(e){
    if(counted){toast(aiErr(e)+" Passo alla conversazione guidata.");R.shadowAvg=shadowAvg;return guidedStart(true)}
    return aiFail(e,()=>talkStart(sc,counted))}
  R={m:{sc,lv,role:String(r.role_it||"l'altra persona"),title:String(r.title_it||"Role-play"),goal:String(r.goal_it||"")},tr:[{c:1,t:String(r.line||"Hello!")}],turns:0,max:5,counted,busy:false,shadowAvg};
  talkView();say(R.tr[0].t);
}
function aiFail(e,retry){shell("Un attimo",`<div class="card"><h3>Qualcosa non è andato</h3><p class="ex">${esc(aiErr(e))}</p><div class="row"><button class="primary" id="retry">Riprova</button><button id="hm">Torna al passaporto</button></div></div>`);$("#retry").onclick=retry;$("#hm").onclick=home}
const transcript=()=>R.tr.map(x=>(x.c?"PARTNER: ":"LEARNER: ")+x.t).join("\n");
function talkView(){
  shell("Parlato",`<div class="card"><p class="meta">Livello ${LV[R.m.lv]} · Battuta ${Math.min(R.turns+1,R.max)} di ${R.max}</p><h2>${esc(R.m.title)}</h2><p class="ex">Io sono: ${esc(R.m.role)}. <b>${esc(R.m.goal)}</b></p>
   <div class="chat" id="chat">${R.tr.map((x,i)=>`<div class="msg ${x.c?"c":"u"}">${esc(x.t)}${x.c?`<br><button class="say" data-i="${i}">Riascolta</button>`:""}</div>`).join("")}${R.busy?`<div class="msg c meta">…</div>`:""}</div>
   ${R.turns<R.max&&!R.ended?composer("Rispondi in inglese…")+`<div class="row"><button class="primary send" id="send" ${R.busy?"disabled":""}>Invia</button><button id="end" ${R.busy||R.turns<1?"disabled":""}>Ho finito, correggimi</button></div>`:`<div class="row"><button class="primary" id="end">Vedi le correzioni</button></div>`}</div>`,R.counted?"speak":null);
  $$(".say").forEach(b=>b.onclick=()=>say(R.tr[+b.dataset.i].t));
  const send=async()=>{const ta=$("#say");const v=ta?.value.trim();if(!v||R.busy)return;stopMic();
    R.tr.push({c:0,t:v});R.turns++;R.busy=true;talkView();
    try{const r=await ask(P.turn(R.m,transcript(),R.turns>=R.max));R.tr.push({c:1,t:String(r.line||"")});if(R.turns>=R.max)R.ended=true}catch(e){toast(aiErr(e));R.tr.pop();R.turns--}
    R.busy=false;talkView();const last=R.tr[R.tr.length-1];if(last.c)say(last.t)};
  if($("#send"))$("#send").onclick=send;bindComposer(send);
  $("#end").onclick=talkFeedback;
  $("#chat").lastElementChild?.scrollIntoView({block:"nearest"});
}
async function talkFeedback(){
  stopVoice();
  shell("Parlato",loading("Rileggo quello che hai detto…"),R.counted?"speak":null);
  let r;try{r=await ask(P.feedback(R.m,transcript()))}catch(e){return aiFail(e,talkFeedback)}
  const sc=Math.max(0,Math.min(100,Math.round(+r.score||0)));const cor=(r.corrections||[]).slice(0,4),ph=(r.phrases||[]).slice(0,3);
  R.ph=ph;
  const html=`<div class="player q"><div class="score">${sc}</div><p class="ex" style="margin:0">${esc(r.summary_it||"")}</p></div>
   ${cor.length?`<h3 class="q">Come dirlo meglio</h3>${cor.map(c=>`<div class="fix"><p><s>${esc(c.you)}</s></p><p><b>${esc(c.better)}</b></p><p class="meta">${esc(c.why_it)}</p></div>`).join("")}`:`<p class="q">Nessun errore da segnalare, ottimo!</p>`}
   ${ph.length?`<h3 class="q">Frasi utili per questa situazione</h3>${ph.map((p,i)=>`<div class="fix"><p><b>${esc(p.en)}</b> · <span class="meta">${esc(p.it)}</span></p><div class="chips"><button data-h="${i}">Ascolta</button><button data-a="${i}">Aggiungi al ripasso</button></div></div>`).join("")}`:""}`;
  const bind=()=>{$$("[data-h]").forEach(b=>b.onclick=()=>say(R.ph[+b.dataset.h].en));$$("[data-a]").forEach(b=>b.onclick=()=>{const p=R.ph[+b.dataset.a];if(addWord({w:p.en,it:p.it,ex:p.en,exIt:p.it}))save();b.textContent="Aggiunta ✓";b.disabled=true})};
  if(R.counted){speakDone(sc,html);bind()}
  else{shell("Conversazione",`<div class="card"><h2>Com'è andata</h2><div class="ex">${html}</div><div class="row"><button class="primary" id="again">Un'altra conversazione</button><button id="hm">Torna al passaporto</button></div></div>`);bind();$("#again").onclick=talkMenu;$("#hm").onclick=home}
}

/* ---------- progress ---------- */
function progress(){
  const strong=S.words.filter(w=>w.box>=3).length,due=dueWords().length,done=Object.values(S.days).filter(d=>d.done).length;
  shell("Progressi",`<div class="card"><h2>Il tuo viaggio finora</h2>
   <div class="stats q"><div><p class="big-n">${done}</p><p class="meta">giorni completati</p></div><div><p class="big-n">${S.words.length}</p><p class="meta">parole nel ripasso</p></div><div><p class="big-n">${strong}</p><p class="meta">parole consolidate</p></div><div><p class="big-n">${due}</p><p class="meta">da ripassare oggi</p></div></div>
   ${Object.keys(SK).map(k=>`<div class="q"><h3>${SK[k]} · ${LV[S.lv[k]]}</h3><div class="lvbar">${LV.map((_,i)=>`<i class="${i<=S.lv[k]?"on":""}"></i>`).join("")}</div><div class="lvl">${LV.map(l=>`<span>${l}</span>`).join("")}</div></div>`).join("")}
   <h3 class="q">Le tue parole</h3><input id="find" class="q" placeholder="Cerca una parola"><div class="wl q" id="wl"></div>
   <div class="row"><button id="retest">Rifai il test di livello</button><button id="hm">Torna al passaporto</button></div></div>`);
  const draw=()=>{const f=$("#find").value.trim().toLowerCase();const ws=S.words.filter(w=>!f||w.w.toLowerCase().includes(f)||w.it.toLowerCase().includes(f)).slice().reverse().slice(0,300);$("#wl").innerHTML=ws.length?ws.map(w=>`<div><b>${esc(w.w)}</b> <span>${esc(w.it)}</span></div><span>${w.box>=3?"consolidata":"ripasso "+esc(w.due.slice(8)+"/"+w.due.slice(5,7))}</span>`).join(""):`<p class="meta">Ancora nessuna parola: arriveranno con la prima sessione.</p>`};
  $("#find").oninput=draw;draw();$("#hm").onclick=home;$("#retest").onclick=()=>{S.placed=false;save();intro()};
}

/* ---------- settings ---------- */
function settings(){
  const [v]=voicePair();
  shell("Impostazioni",`<div class="card"><h2>Impostazioni</h2>
   <h3 class="q">Modalità AI (facoltativa, gratis)</h3>
   <p class="ex">Con una chiave gratuita di Google Gemini l'app ti propone conversazioni libere con correzioni su misura e contenuti sempre nuovi. Senza chiave funziona tutto lo stesso, con i contenuti già inclusi.</p>
   <ol class="ex"><li>Apri <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> e accedi con Google.</li><li>Premi "Create API key" e copiala.</li><li>Incollala qui sotto e premi Prova.</li></ol>
   <p class="meta">La chiave resta solo su questo dispositivo. Nel piano gratuito Google può usare i testi inviati per migliorare i suoi servizi: non scrivere dati personali nelle conversazioni.</p>
   <div class="field"><label for="k">Chiave Gemini</label><input id="k" type="password" autocomplete="off" value="${esc(S.set.key)}" placeholder="AIza…"></div>
   <div class="row"><button class="primary" id="ks">Salva e prova</button>${S.set.key?`<button id="kd">Rimuovi chiave</button>`:""}</div><p class="meta" id="kr"></p>
   <h3 class="q">Voce inglese</h3>
   <div class="field"><select id="vs">${voices.length?[...voices].sort((a,b)=>rank(b)-rank(a)).map(x=>`<option value="${esc(x.name)}" ${v&&x.name===v.name?"selected":""}>${esc(x.name)} (${esc(x.lang)})</option>`).join(""):`<option>Voce predefinita</option>`}</select></div>
   <div class="row"><button id="vt">Prova la voce</button></div>
   <h3 class="q">Promemoria giornaliero</h3>
   <p class="ex">Scarica un evento ricorrente per il calendario del telefono: ti avvisa ogni giorno all'ora che scegli.</p>
   <div class="field"><label for="tm">Orario</label><input id="tm" type="time" value="${esc(S.set.time)}"></div>
   <div class="row"><button id="ics">Aggiungi al calendario</button></div>
   <h3 class="q">Backup dei progressi</h3>
   <p class="ex">I progressi sono salvati in questo browser. Esporta un backup ogni tanto, o per passare a un altro dispositivo.</p>
   <div class="row"><button id="ex">Esporta backup</button><button id="im">Importa backup</button><input id="imf" type="file" accept="application/json,.json" hidden></div>
   <div class="row"><button class="link" id="hm">← Torna al passaporto</button></div></div>`);
  $("#hm").onclick=home;
  $("#ks").onclick=async()=>{S.set.key=$("#k").value.trim();S.set.model="";save();if(!S.set.key){$("#kr").textContent="Chiave rimossa.";return}$("#kr").textContent="Provo la chiave…";try{const r=await ask('Say hello to an Italian learner of English in one short English sentence. Format: {"line":"..."}');$("#kr").textContent="Funziona! "+String(r.line||"")}catch(e){$("#kr").textContent=aiErr(e)+(e?.message?" ("+e.message+")":"")}};
  if($("#kd"))$("#kd").onclick=()=>{S.set.key="";S.set.model="";save();settings()};
  $("#vs").onchange=e=>{S.set.voice=e.target.value;save()};
  $("#vt").onclick=()=>say("Hi! This is how I sound. Shall we practise some English today?");
  $("#ics").onclick=()=>{const t=$("#tm").value||"20:00";S.set.time=t;save();const [h,m]=t.split(":");const d=today().replace(/-/g,"");const url=location.href.split("#")[0];
    const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//English Passport//IT","BEGIN:VEVENT","UID:ep-daily-"+Date.now()+"@english-passport","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").slice(0,15)+"Z","DTSTART:"+d+"T"+h+m+"00","DURATION:PT15M","RRULE:FREQ=DAILY","SUMMARY:Inglese: sessione di 15 minuti","DESCRIPTION:Apri English Passport: "+url,"URL:"+url,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:È ora di inglese!","TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
    download("promemoria-inglese.ics",ics,"text/calendar")};
  $("#ex").onclick=()=>download("english-passport-backup-"+today()+".json",JSON.stringify({...S,set:{...S.set,key:""}},null,1),"application/json");
  $("#im").onclick=()=>$("#imf").click();
  $("#imf").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());if(!o||!o.lv||!Array.isArray(o.words))throw 0;const key=S.set.key;S=Object.assign(fresh(),o);S.set=Object.assign(fresh().set,o.set||{},{key});S.seen=Object.assign(fresh().seen,o.seen||{});save();toast("Backup importato!");home()}catch(err){toast("Questo file non sembra un backup di English Passport.")}};
}

/* ---------- boot ---------- */
async function boot(){
  S=load();
  try{
    const [w,l,t,s]=await Promise.all(["words","listen","talks","shadow"].map(n=>fetch("content/"+n+".json").then(r=>{if(!r.ok)throw new Error(n);return r.json()})));
    C={words:w,listen:l,talks:t,shadow:s};
  }catch(e){app.innerHTML=`<div class="stage"><div class="card"><h3>Non riesco a caricare i contenuti</h3><p class="ex">Controlla la connessione e ricarica la pagina.</p></div></div>`;return}
  home();
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
boot();
}
