const icons={
 logo:'<circle cx="12" cy="12" r="8.4"/><path d="M12 0v4m0 16v4M0 12h4m16 0h4M12 4l1.65 6.35L20 12l-6.35 1.65L12 20l-1.65-6.35L4 12l6.35-1.65Z"/><path d="m4 4 2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.2c-1.4 1-2 1.3-2 2.8m0 3v.1"/>',
 right:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 left:'<path d="M21 12H4m7 7-7-7 7-7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 book:'<path d="M12 6C8 3 5 4 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3 0-6-1-10 2v14"/>',
 cards:'<rect x="7" y="6" width="13" height="15" rx="2"/><path d="M15 3H5Q3 3 3 5v11m10-6v7m-3-4 3 1 3-1"/>',
 close:'<path d="M5 5l14 14m0-14L5 19"/>',
 map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6m6-3v15m6-12v15"/>',
 download:'<path d="M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5"/>',
 edit:'<path d="M4 20l1-5L17 3l4 4-12 12-5 1m10-14 4 4"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 star:'<path fill="currentColor" stroke="none" d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const pad=n=>String(n).padStart(2,"0");
const swatches=["#9ea8b4","#4d9bee","#6bc59d","#090c15","#f7f4ec","#f45d62","#ffd25a","#f6a8c3","#aa85e6","#ff924a"];
const stageNames=["Сонголт","Шалтгаан","Гол шинж","Мэдрэмж","Эргэцүүлэл"];
const chapter=i=>i<5?0:i<10?1:i<20?2:3;
const keyList=Object.keys(themes);
const saveKey="tusgal.mn.game.v1";
const initial=()=>({page:"home",i:0,s:0,answers:[],editing:false});
const done=(q,a)=>Boolean(a?.choice && a.key && (q.keys || (a.why && a.feel && counter[a.change])));
const label=a=>a.key==="O" ? a.other || themes.O[0] : themes[a.key]?.[0];
const fields=["choice","why","key","feel","change"];

export default function({parentElement,data,setTriggerValue}){
 const root=parentElement.querySelector("#game");
 const {questions:qs,chapters}=data;
 const total=qs.length;
 let state=initial(), options=[], persistent=true;
 try{
   const old=JSON.parse(sessionStorage.getItem(saveKey));
   if(old && qs[old.i] && Array.isArray(old.answers)) state=old;
 }catch{persistent=false;}
 const server=!!(data.ai && setTriggerValue);
 if(data.response && state.pending?.id===data.response.id){
   state.ai=data.response;
   delete state.pending;
 }
 if(state.pending && Date.now()-state.pending.at>180000)delete state.pending;
 function save(){
   try{sessionStorage.setItem(saveKey,JSON.stringify(state))}catch{persistent=false;}
 }
 function nextIncomplete(){return qs.findIndex((q,i)=>!done(q,state.answers[i]));}
 function go(page){state.page=page;render();}
 function jump(i,editing=false){state.i=i;state.s=0;state.editing=editing;go("play");}
 const btn=(act,txt,cls="plain")=>`<button type="button" class="${cls}" data-act="${act}">${txt}</button>`;
 const start=()=>btn("start",(state.answers.length?"Аяллаа үргэлжлүүлэх":"Аяллаа эхлэх")+icon("right"),"gold");
 const head=()=>`<header>${btn("home",icon("logo")+"ТУСГАЛ","brand")}<nav>${state.page==="play"?btn("map",icon("map")+"Асуултууд","help"):""}${btn("help",icon("help")+'<span>Хэрхэн тоглох вэ?</span>',"help")}</nav></header>`;
 const home=()=>`<main class="landing">
 <div class="intro">
 <div class="kicker">${icon("star")} ТӨСӨӨЛЛИЙН ТОГЛООМ <i></i></div>
 <h1>Өөрийгөө<br><em>таних аялал</em></h1>
 <p class="lead">Дуртай өнгө, хайртай амьтан, төсөөлсөн ертөнц чинь чиний тухай юу өгүүлэх бол?</p>
 <div class="meta"><span>${icon("book")} 4 бүлэг</span><b>·</b><span>${icon("cards")} ${total} асуулт</span><b>·</b><span>${icon("clock")} 15–25 минут</span></div>
 <div class="actions">${start()}${state.answers.length?btn("reset","Шинээр эхлэх"):""}</div>
 </div></main>
 <div class="privacy">${icon("lock")} ${server?"Зөвшөөрөлгүйгээр хариултыг чинь илгээхгүй.":"Хариулт чинь зөвхөн энэ хөтөч дээр үлдэнэ."}</div>`;
 const helpText=`<h2>Хэрхэн тоглох вэ?</h2>
 <p>Эхний 20 асуултад төсөөллөөрөө хариулаарай. Сонголт бүрийн дараа шалтгаан, хамгийн чухал шинж, мэдрэмж, тэр шинж үгүй бол сонголт чинь өөрчлөгдөх эсэхийг асууна.</p>
 <p>Өөрийн үгээр бичиж болно. Бичсэн зүйлийнхээ утгыг дараагийн алхамд өөрөө сонгоно. Тохирох утга байхгүй бол өөрөөр нэрлээрэй.</p>
 <p>Дараагийн 24 асуулт нь өдөр тутмын амьдралын тухай. Хамгийн ойр хариултаа сонгоорой. Зөв, буруу хариулт байхгүй.</p>
 <p>Төгсгөлд давтагдсан санаа, мэдрэмжээ хариултуудтайгаа харьцуулж үзнэ. Энэ бол өөрийгөө танихад зориулсан тоглоом. Сэтгэл зүйн онош, баталгаажсан сорил биш.</p>
 ${server?"<p>Энгийн тайлал хөтөч дотор гарна. Хүсвэл төгсгөлд AI тайлал сонгож болно. Хариултдаа хүний нэр, утасны дугаар зэрэг хувийн мэдээлэл бүү оруулаарай.</p>":""}
 <p>${persistent?"Хариулт энэ хөтчийн одоогийн табад хадгалагдана.":"Түр хадгалах боломжгүй тул хуудсаа бүү сэргээгээрэй."} «Шинээр эхлэх» товчоор арилгаж болно.</p>${btn("close","Ойлголоо","gold")}`;
 function dialog(type){
   const modal=root.querySelector("dialog");
   let html=helpText;
   if(type==="reset") html=`<h2>Шинээр эхлэх үү?</h2><p>Энэ удаагийн бүх хариулт арилна. Хэрэгтэй бол эхлээд дүгнэлтээ татаж аваарай.</p><div class="actions">${btn("confirm","Шинээр эхлэх","gold")}${btn("close","Болих")}</div>`;
   if(type==="ai")html=`<h2>AI-д хариултаа илгээх үү?</h2>
     <p>44 хариулт, бичсэн тайлбар, мэдрэмж, онцолсон шинжүүдийг тоглоомын серверт илгээнэ. Нэр, утас болон бусад хувийн мэдээллээ эхлээд арилгаарай.</p>
     <p><strong>Утгын холбоо · E5</strong><br>Сервер дээрх AI ижил сэдвийн хариултуудыг утгаар нь харьцуулж, жишээ сонгоно. Тайлбарыг бэлэн өгүүлбэрээр нэгтгэнэ. Загварын нийлүүлэгчид хариулт очихгүй.</p>
     ${btn("send-e5","Зөвшөөрч E5-аар шинжлүүлэх","gold")}
     ${data.openai?`<p><strong>Дэлгэрэнгүй тайлал · OpenAI</strong><br>Хариултуудыг мөн OpenAI руу илгээнэ. Загвар өөрийн үгээр тайлбар бичнэ. Аюулгүй байдлын бүртгэлд өгөгдөл ердийн үед 30 хүртэл хоног хадгалагдаж болно.</p>${btn("send-openai","Зөвшөөрч OpenAI-д илгээх","gold")}`:""}
     ${btn("close","Илгээхгүй, энгийн тайллаа үзье")}`;
   if(type==="map") html='<h2>Аяллын зам</h2>'+qs.map((q,i)=>
     ([0,5,10,20].includes(i)?'<h4>'+chapters[chapter(i)]+'</h4>':"")+
     `<button class="row" data-act="jump-${i}" ${!done(q,state.answers[i])&&i!==nextIncomplete()&&i!==state.i?"disabled":""}>${pad(i+1)} · ${q.topic} ${done(q,state.answers[i])?icon("check"):""}</button>`).join("")+btn("reset","Шинээр эхлэх");
   modal.innerHTML=btn("close",icon("close"),"x")+html;
   modal.showModal();
   modal.scrollTop=0;
 }
 function play(){
   const {i,s}=state,q=qs[i],a=state.answers[i]||{},c=chapter(i);
   const meaning=s===2 || (q.keys&&s===1);
   const prompts=[q.title,q.why||"Яагаад заавал тэр гэж?",q.focus||"Яг юу нь чамд тэгж их таалагддаг юм бэ?","Тэр нь чамд ямар мэдрэмж төрүүлдэг вэ?",q.without||"Хэрвээ тэр шинж нь байхгүй байсан бол чи дуртай хэвээрээ байх байсан уу?"];
   const prompt=q.keys && meaning?"Чиний хувьд энэ хариултын гол утга нь юу вэ?":prompts[s];
   const sub=s===0 ? (i===12?"Саяын амьтан · "+esc(state.answers[11]?.choice):"") :
   `<div class="recall">${esc(a.choice)}${s>=2&&a.why?" · "+esc(a.why):""}${s>=3?"<br><strong>"+esc(label(a))+"</strong>":""}${s===4?" · "+esc(a.feel):""}</div>`;
   options=meaning?keyList.slice(0,-1).map(k=>themes[k][0]):[q.choices,q.reasons,[],feelings,counter][s];
   let selected=meaning?label(a):s===4?counter[a.change]:a[fields[s]];
   const hint=meaning?"Хамгийн ойр утгыг сонгоорой. Яг тохирохгүй бол өөрийн үгээр нэрлээрэй.":s===4?"Сая онцолсон шинжээ байхгүйгээр төсөөлөөд үзээрэй.":s===1?"Өөрийн үгээр бичээрэй. Эсвэл ойр санагдсан хариултаа сонгоорой.":"Нэгийг сонгох эсвэл өөрийн хариултыг бичээрэй.";
   const progress=(i+(q.keys?0:s/5))/total*100;
   const text=selected&&!options.includes(selected)?esc(selected):"";
   const custom=s===4?"":`<form><input aria-label="Өөрийн хариулт" maxlength="220" autocomplete="off" placeholder="${meaning?"Өөр утга байвал энд бичээрэй":s===1?"Яагаад гэвэл…":"Өөрийн хариултыг бичих…"}" value="${text}"><button type="submit" aria-label="Үргэлжлүүлэх" ${text?"":"disabled"}>${icon("right")}</button></form>`;
   return `<main class="panel">
     <div class="rail"><span>${icon("star")} ${c+1}-р бүлэг · ${chapters[c]}</span><span>${pad(i+1)} / ${total}</span></div>
     <div class="progress"><i style="width:${progress}%"></i></div>
     <div class="steps">${q.keys?"ШУУРХАЙ СОНГОЛТ":stageNames.map((_,j)=>'<i class="'+(j<=s?"on":"")+'"></i>').join("")+" "+stageNames[s]}</div>
     <h2 tabindex="-1">${prompt}</h2>${sub}
     <p class="hint">${hint}</p>
     ${s===1&&!meaning?custom:""}
     <div class="options ${meaning?"values":i===0&&s===0?"palette":""}">
       ${options.map((opt,k)=>btn("pick-"+k,(i===0&&s===0?'<i style="background:'+swatches[k]+'"></i>':"")+esc(opt)+(opt===selected?icon("check"):""),"option"+(opt===selected?" chosen":""))).join("")}
     </div>
     ${s!==1||meaning?custom:""}
     <div class="bottom">${btn("back",icon("left")+"Буцах")}${state.editing?btn("review","Хариултууд руу буцах"):btn("home","Түр завсарлах")}</div>
   </main>`;
 }
 function submit(idx,free){
   const {i,s}=state, q=qs[i], a=state.answers[i]||{};
   const custom=idx===null, value=custom?free:options[idx];
   if(!value)return;
   delete state.ai;delete state.pending;
   if(s===0){
     if(a.choice!==value) {
       for(const k of Object.keys(a))delete a[k];
       if(i===11)state.answers[12]=undefined;
     }
     a.choice=value;
     if(q.keys && !custom)a.key=q.keys[idx];
   } else if(s===2||q.keys){
     if(label(a)!==value){delete a.feel;delete a.change;}
     a.key=custom?"O":keyList[idx]; a.other=custom?value:null;
   } else if(s===4)a.change=idx;
   else {
     if(s===1 && a.why!==value){delete a.key;delete a.other;delete a.feel;delete a.change;}
     a[fields[s]]=value;
   }
   state.answers[i]=a;
   if(q.keys?(!custom||s===1):s===4){
     if(state.editing) {go("review");return;}
     if(i+1===total){go("review");return;}
     jump(i+1);return;
   }
   state.s++;render();
 }
 function review(){
   const index=nextIncomplete();
   const finish=index<0?btn("result","Дүгнэлтээ харах"+icon("right"),"gold"):btn("jump-"+index,"Гүйцээж хариулах"+icon("right"),"gold");
   return `<main class="panel report"><div class="kicker">${icon("star")} АЯЛЛЫН ТЭМДЭГЛЭЛ</div>
     <h2>Хариултуудаа нягтлаарай</h2><p>Засахыг хүссэн асуултаа сонгоорой. ${index<0?"Бүх асуултад хариулсан байна.":"Дутуу хариултаа гүйцээгээрэй."}</p>
     ${finish}${qs.map((q,i)=>{
       const a=state.answers[i];
       return ([0,5,10,20].includes(i)?"<h3>"+chapters[chapter(i)]+"</h3>":"")+
         btn("edit-"+i,`<div><strong>${pad(i+1)} · ${q.topic}</strong><br>${done(q,a)?esc([a.choice,a.why,label(a),a.feel,counter[a.change]].filter(Boolean).join(" · ")):"Дутуу"}</div>${icon("edit")}`,"row");
     }).join("")}<br>${finish}</main>`;
 }

 function requestAnalysis(mode){
   if(!server || !persistent || state.pending || nextIncomplete()!==-1)return;
   const id=crypto.randomUUID();
   state.pending={id,at:Date.now()};
   delete state.ai;
   const rows=qs.map((q,i)=>{
     const a=state.answers[i];
     return {choice:a.choice,value:label(a),why:a.why,feel:a.feel,change:a.change};
   });
   render();
   setTriggerValue("analysis",{id,mode,consent:true,rows});
 }
 function aiBlock(){
   if(!server)return "";
   if(!persistent)return "<p>AI тайлал авахын тулд хөтчийн түр хадгалах тохиргоог идэвхжүүлээрэй.</p>";
   if(state.pending)return `<aside class="ai" role="status"><h3>Хариултуудыг харьцуулж байна…</h3><p>Анх удаа ачаалахад хэдэн минут шаардагдаж магадгүй. Энгийн тайллаа доороос уншаарай.</p>${btn("dismiss","Хүлээхээ болих")}</aside>`;
   const ai=state.ai;
   if(ai?.parts){
     return `<section class="ai"><div class="kicker">${icon("star")} AI ТАЙЛАЛ · ${esc(ai.engine)}</div>
      ${ai.parts.map(part=>`<h3>${esc(part.title)}</h3><p>${esc(part.text)}</p>${part.refs.map(n=>{
        const a=state.answers[n-1];return `<div class="evidence"><b>${pad(n)} · ${qs[n-1].topic}</b> · ${esc(a.choice)} ${a.why?"<br>«"+esc(a.why)+"»":""}</div>`;
      }).join("")}`).join("")}
      <p class="quote">${esc(ai.reflect)}</p><p class="hint">AI алдаж болно. Чамд юу нь нийцэж байгааг жишээнүүдтэй тулгаж үзээрэй.</p>
      ${data.openai?btn("ai","Өөр загвар сонгох"):""}</section>`;
   }
   return `<aside class="ai"><div class="kicker">${icon("star")} AI ТАЙЛАЛ</div>
     <p>${ai?.error?esc(ai.error):"Өөр өөр асуултад өгсөн хариултууд чинь юугаараа холбоотойг жишээтэй нь үзээрэй."}</p>
     ${btn("ai","AI дүгнэлт авах"+icon("right"),"gold")}
     <small>Сонголттой · Зөвшөөрвөл хариултыг серверт илгээнэ.</small></aside>`;
 }
 function result(){
   const {overall,sections,recurring,rows}=summarize(qs,state.answers);
   const evidence=({q,a})=>`<div class="evidence"><b>${q.topic}</b> · ${esc(a.choice)}${q.keys?"":`<br>«${esc(a.why)}»<br>${esc(a.feel)} · ${["Энэ шинжгүй байсан ч сонголт хэвээрээ.","Энэ шинжгүй бол сонирхол бага зэрэг буурна.","Энэ шинжгүй бол сонголт өөрчлөгдөнө.","Энэ шинжгүй бол яахаа шийдээгүй."][a.change]}`}</div>`;
   const top=overall.slice(0,3);
   const details=sections.map(({id,ranked})=>{
     let body="";
     const matched=ranked.filter(t=>t.hits.length>=2);
     if(!matched.length)body="Энд нэг санаа давтагдаагүй тул ганц хариултаар дүгнэхэд эрт байна.";
     for(const t of matched.slice(0,2)){
       const [title,desc,rel]=themes[t.key];
       let lead=id==="bond"?"Чамд "+rel+" нь чухал байж мэднэ.":desc;
       if(id==="need")lead="Ойрын үед чамд хэрэгтэй байж болох зүйл бол "+title.toLowerCase()+".";
       if(id==="action")lead="Нөхцөл бүр өөр ч «"+title.toLowerCase()+"» гэсэн санаа шийдвэрт чинь хэд хэдэн удаа нөлөөлжээ.";
       body+=`<h4>${title} · ${t.hits.length} хариулт</h4><p>${lead}</p>${t.examples.map(evidence).join("")}`;
     }
     return `<section><h3>${contexts[id]}</h3>${body}</section>`;
   }).join("");
   const r=rows[1], animal=r.a;
   const bondMatch=rows.filter(x=>x.q.keys && x.q.domain==="bond" && x.key===animal.key && x.key!=="O");
   const color=rows[0];
   const comparison=top.find(t=>t.both);
   const mixed=[["B","E","Бусадтай дотно байхын зэрэгцээ өөрийн сонголтоо хадгалахыг хүсдэг байж мэднэ. Хамтдаа юу хийхээ ярилцахдаа тус тусдаа өнгөрүүлэх цагаа ч тохирч үзээрэй."],
     ["K","E","Чамд дотнын хүнтэйгээ цагийг өнгөрөөх ч, ганцаараа байх ч хэрэгтэй байж мэднэ. Чимээгүй болох үедээ зай хэрэгтэй байгаагаа яаж ойлгуулдаг вэ?"],
     ["D","L","Тогтуун хэмнэл дунд хааяа гэнэтийн зүйл тохиохыг хүсдэг байж мэднэ. Чамд хэзээ амралт, хэзээ догдлол хэрэгтэй болдог вэ?"],
     ["C","F","Найдвартай хүнтэй хамт байхдаа шинэ зүйл туршихад илүү амар байдаг уу?"]]
     .find(([x,y])=>[x,y].every(k=>top.some(t=>t.key===k)));
   const free=rows.filter(x=>x.key==="O");
   const repeats=repeatedFreeText(free,"other");
   const feelingsByText=repeatedFreeText(rows.filter(x=>!feelings.includes(x.a.feel)),"feel");
   const moods=recurring.concat(feelingsByText.map(list=>[list[0].feel,list.map(a=>({a}))]))
     .sort((a,b)=>b[1].length-a[1].length);
   const animalNote=animalInsight(r);
   return `<main class="panel report">
    ${state.ai?.parts?"":aiBlock()}
    <article>${state.ai?.parts?aiBlock():""}<div class="kicker">${icon("star")} ЧИНИЙ ТУСГАЛ</div>
    <h2>${top.length?"Хариултаас чинь харахад…":"Чиний сонголтууд"}</h2>
    ${top.length?'<p class="portrait">'+portrait(top)+'</p>':""}
    ${repeats.map(list=>`<p>Чи «${esc(list[0].other)}» гэж өөрийн үгээр ${list.length} удаа онцолжээ.</p>`).join("")}
    ${top.map(t=>`<h4>${themes[t.key][0]} · ${t.hits.length} хариулт</h4><p>${themes[t.key][1]}</p>`).join("")||"<p>Тодорхой нэг сэдэв давтагдсангүй. Өөрийн үгээр өгсөн тайлбаруудаа эргээд хараарай.</p>"}
    ${mixed?"<p class='quote'>"+mixed[2]+"</p>":""}
    ${comparison?`<p>«${themes[comparison.key][0]}» гэсэн санаа төсөөлөл болон бодит сонголтын аль алинд гарчээ.</p>${comparison.examples.map(evidence).join("")}`:""}
    <p class="hint">Энэ бол хариултаа эргэцүүлэхэд зориулсан тайлал. Зан чанарыг тогтоох баталгаажсан сорил биш.</p>
    <section><h3>Өнгө, амьтны цаадах утга</h3>
    ${evidence(color)}
    <p>Өнгөө тайлбарлахдаа чи «${esc(label(color.a))}» гэдгийг онцолсон. ${color.a.key==="O"?"Энэ нь өөрийн чинь ямар занг санагдуулдаг вэ?":themes[color.a.key][1]}</p>
    ${evidence(r)}
    <p>Амьтны тухайд «${esc(label(animal))}» гэж онцолсон байна. ${animalNote}
    ${bondMatch.length?"Харилцааны тухай дараах хариулттай чинь энэ санаа нийцэж байна. "+(animalNote?"":"Чамд "+themes[animal.key][2]+" нь чухал байж магадгүй."):"Харилцааны шууд асуултад энэ утга давтагдаагүй. Чи хүнд ч бас ийм занг үнэлдэг үү?"}</p>
    ${bondMatch.slice(0,1).map(evidence).join("")}</section>
    ${details}
    <section><h3>Мэдрэмж ба сонголт</h3>
    ${moods.slice(0,2).map(([m,list])=>`<p>«${esc(m)}» гэж ${list.length} удаа хариулсан байна. Жишээ нь «${esc(list[0].a.choice)}», «${esc(list[1].a.choice)}».</p>`).join("")||"Нэг мэдрэмж олон удаа давтагдсангүй."}
    <p>Төсөөллийн 20 асуултаас ${rows.filter(x=>x.a.change===2).length} удаа онцолсон шинж нь байхгүй бол сонголтоо өөрчилнө гэжээ.</p>
    ${rows.filter(x=>x.a.change===2).slice(0,3).map(x=>`<div class="evidence">${x.q.topic} · ${esc(x.a.choice)} → ${esc(label(x.a))}</div>`).join("")}
    </section>
    ${free.length?`<section><h3>Өөрийн үгээр онцолсон зүйлс</h3><p>Эдгээр утгыг бэлэн ангилалд оруулж тоолоогүй.</p>${free.map(x=>`<p>${x.q.topic} · ${esc(label(x.a))}</p>`).join("")}</section>`:""}
    <h3>Цааш бодож үзэхэд</h3><p class="quote">${top.length?themes[top[0].key][3]:"Чиний бичсэн тайлбаруудыг юу холбож байна вэ?"}</p>
    <details><summary>Дүгнэлтийг яаж гаргасан бэ?</summary><p>Асуулт бүр нэг утгад тооцогдоно. Төсөөллийн хэсэгт чиний онцолсон утгыг, шуурхай хэсэгт хариултад оноосон утгыг ашиглав. Өнгө, амьтны нэр эсвэл бичсэн өгүүлбэрээс утгыг автоматаар таагаагүй.</p>
    <p>Доод тал нь хоёр удаа давтагдсан санааг давтамжаар нь эрэмбэлэв. Давтамж тэнцвэл сонголт өөрчлөгдөх хариултад 3, сонирхол буурах болон шуурхай хариултад 2, бусад хариултад 1 оноо өгч эрэмбэлнэ. Мэдрэмжийг тусад нь тоолно.</p>
    ${overall.map(t=>`<p><b>${themes[t.key][0]}</b> · ${t.hits.length}<br>${t.hits.map(x=>x.q.topic).join(", ")}</p>`).join("")}</details>
    </article><div class="actions">${btn("download",icon("download")+"Татаж авах","gold")}${btn("review","Хариултаа засах")}${btn("reset","Шинээр эхлэх")}</div></main>`;
 }
 function render(){
   if(state.page==="result" && nextIncomplete()>=0)state.page="review";
   save();
   root.className=state.page;
   root.innerHTML=`<div class="world">${head()}${({home,play,review,result})[state.page]()}<dialog aria-label="Тусгал"></dialog></div>`;
   root.scrollTop=0;
   if(state.page==="play")root.querySelector("h2").focus({preventScroll:true});
 }
 function download(){
   const journal=qs.map((q,i)=>{
     const a=state.answers[i];
     return (i+1)+". "+q.title+"\n"+[a.choice,a.why,label(a),a.feel,counter[a.change]].filter(Boolean).join(" · ");
   }).join("\n\n");
   const file=new Blob(["\ufeff",root.querySelector("article").innerText,"\n\nХАРИУЛТУУД\n\n",journal],{type:"text/plain;charset=utf-8"});
   const a=document.createElement("a");
   a.href=URL.createObjectURL(file);a.download="Тусгал.txt";a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 }
 root.onclick=e=>{
   const el=e.target.closest("button[data-act]"); if(!el||!root.contains(el))return;
   const [act,n]=el.dataset.act.split("-");
   if(["help","map","reset","ai"].includes(act)){dialog(act);return;}
   if(act==="send"){requestAnalysis(n);return;}
   if(act==="dismiss"){delete state.pending;render();return;}
   if(act==="close"){root.querySelector("dialog").close();return;}
   if(act==="confirm"){state=initial();render();return;}
   if(act==="start"){go(nextIncomplete()<0?"review":"play");return;}
   if(act==="jump"||act==="edit"){jump(+n,act==="edit" || state.page==="review" || state.editing);return;}
   if(act==="pick"){submit(+n);return;}
   if(act==="download"){download();return;}
   if(act==="back"){
     if(state.s>0){state.s--;render();}
     else if(state.editing)go("review");
     else if(state.i>0){state.i--;state.s=qs[state.i].keys?0:4;render();}
     else go("home");
     return;
   }
   go(act);
 };
 root.oninput=e=>{if(e.target.tagName==="INPUT")e.target.form.querySelector("button").disabled=!e.target.value.trim();};
 root.onsubmit=e=>{e.preventDefault();submit(null,e.target.querySelector("input").value.trim());};
 render();
}


