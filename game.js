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
const saveKey="tusgal.mn.game.v2";
const initial=()=>({page:"home",i:0,s:0,answers:[],editing:false});
const done=(q,a)=>!!(a?.choice && (!q.branches || (a.why&&a.extra)));
const fields=["choice","why","extra"];
const phrase=a=>[a?.choice,a?.why,a?.extra].filter(Boolean).join(" · ");
const symbols=[
'<path d="M20 57Q40 51 60 57T100 57M28 65Q45 60 62 65T92 65M42 72H78"/><circle cx="60" cy="38" r="12"/>',
'<path d="M15 70L45 30L75 70M56 45L71 25L103 70M34 45L45 41L54 43M61 39L71 45L81 39M15 70H103"/><circle cx="88" cy="21" r="4"/>',
'<path d="M17 67H102M26 67V50L47 32L68 50V67M41 67V51H53V67M19 56L47 30L74 56M82 68V47M82 26L68 53H74L66 60H98L90 53H96Z"/>',
'<path d="M15 64H105M35 64A25 25 0 0 1 85 64M60 15V28M26 30L35 40M94 30L85 40M18 47L25 50M102 47L95 50M38 73H82M50 81H70"/>'
];
function seal(c){
 return `<svg class="seal" viewBox="0 0 120 104" role="img" aria-label="Бүлэг ${c+1}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
 <circle cx="60" cy="51" r="48" opacity=".28"/><path d="M12 51a48 48 0 0 1 48-48M108 51a48 48 0 0 1-48 48" stroke-dasharray="1 5"/>
 ${symbols[c]}<path d="M30 18l2 5 5 2-5 1-2 5-1-5-5-1 5-2z" fill="currentColor" stroke="none"/></svg>`;
}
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
 const head=()=>`<header>${btn("home",icon("logo")+"ТУСГАЛ","brand")}<nav>${["play","reveal"].includes(state.page)?btn("map",icon("map")+"Асуултууд","help"):""}${btn("help",icon("help")+'<span>Хэрхэн тоглох вэ?</span>',"help")}</nav></header>`;
 const home=()=>`<main class="landing">
 <div class="intro">
 <div class="kicker">${icon("star")} ТӨСӨӨЛЛИЙН ТОГЛООМ <i></i></div>
 <h1>Өөрийгөө<br><em>таних аялал</em></h1>
 <p class="lead">Нуурын эргээс үүр цайтал аялж, сонголт бүрээрээ өөрийнхөө хөргийг бүтээгээрэй.</p>
 <div class="meta"><span>${icon("book")} 4 бүлэг</span><b>·</b><span>${icon("cards")} ${total} асуулт</span><b>·</b><span>${icon("clock")} 8–12 минут</span></div>
 <div class="actions">${start()}${state.answers.length?btn("reset","Шинээр эхлэх"):""}</div>
 </div></main>
 <div class="privacy">${icon("lock")} ${server?"Зөвшөөрөлгүйгээр хариултыг чинь илгээхгүй.":"Хариулт чинь зөвхөн энэ хөтөч дээр үлдэнэ."}</div>`;
 const helpText=`<h2>Хэрхэн тоглох вэ?</h2>
 <p>Нуурын эргээс үүр цайтал дөрвөн бүлгээр аялна. Бүлэг бүр таван асуулттай. Зарим хариултын чинь учрыг нэмж асууна.</p>
 <p>Өөрт ойр хариултыг сонгоорой. Эсвэл өөрийн үгээр бичээд сумтай товчийг дарна. Бүлэг бүрийн төгсгөлд хоёр хариултаа зэрэгцүүлж харна.</p>
 <p>Төгсгөлд давтагдсан санаа, мэдрэмжээ хариултуудтайгаа харьцуулж үзнэ. Энэ бол өөрийгөө танихад зориулсан тоглоом. Сэтгэл зүйн онош, баталгаажсан сорил биш.</p>
 ${server?"<p>Энгийн тайлал хөтөч дотор гарна. Хүсвэл төгсгөлд AI тайлал сонгож болно. Хариултдаа хүний нэр, утасны дугаар зэрэг хувийн мэдээлэл бүү оруулаарай.</p>":""}
 <p>${persistent?"Хариулт энэ хөтчийн одоогийн табад хадгалагдана.":"Түр хадгалах боломжгүй тул хуудсаа бүү сэргээгээрэй."} «Шинээр эхлэх» товчоор арилгаж болно.</p>${btn("close","Ойлголоо","gold")}`;
 function dialog(type){
   const modal=root.querySelector("dialog");
   let html=helpText;
   if(type==="reset") html=`<h2>Шинээр эхлэх үү?</h2><p>Энэ удаагийн бүх хариулт арилна. Хэрэгтэй бол эхлээд дүгнэлтээ татаж аваарай.</p><div class="actions">${btn("confirm","Шинээр эхлэх","gold")}${btn("close","Болих")}</div>`;
   if(type==="ai")html=`<h2>AI-д хариултаа илгээх үү?</h2>
     <p>20 асуултын хариулт, лавлах асуулт, бичсэн тайлбарыг тоглоомын серверт илгээнэ. Нэр, утас болон бусад хувийн мэдээллээ эхлээд арилгаарай.</p>
     <p><strong>Утгын холбоо · E5</strong><br>Сервер дээрх AI өөр өөр бүлгийн хариултуудыг утгаар нь харьцуулж, жишээ сонгоно. Тайлбарыг бэлэн өгүүлбэрээр нэгтгэнэ. Загварын нийлүүлэгчид хариулт очихгүй.</p>
     ${btn("send-e5","Зөвшөөрч E5-аар шинжлүүлэх","gold")}
     ${data.openai?`<p><strong>Дэлгэрэнгүй тайлал · OpenAI</strong><br>Хариултуудыг мөн OpenAI руу илгээнэ. Загвар өөрийн үгээр тайлбар бичнэ. Аюулгүй байдлын бүртгэлд өгөгдөл ердийн үед 30 хүртэл хоног хадгалагдаж болно.</p>${btn("send-openai","Зөвшөөрч OpenAI-д илгээх","gold")}`:""}
     ${btn("close","Илгээхгүй, энгийн тайллаа үзье")}`;
   if(type==="map") html='<h2>Аяллын зам</h2>'+qs.map((q,i)=>
     ([0,5,10,15].includes(i)?'<h4>'+chapters[chapter(i)]+'</h4>':"")+
     `<button class="row" data-act="jump-${i}" ${!done(q,state.answers[i])&&i!==nextIncomplete()&&i!==state.i?"disabled":""}>${pad(i+1)} · ${q.topic} ${done(q,state.answers[i])?icon("check"):""}</button>`).join("")+btn("reset","Шинээр эхлэх");
   modal.innerHTML=btn("close",icon("close"),"x")+html;
   modal.showModal();
   modal.scrollTop=0;
 }

 function play(){
   const {i,s}=state,q=qs[i],a=state.answers[i]||{},c=chapter(i);
   let prompt=q.title;
   options=q.choices;
   if(s===1){
     prompt=q.branches.prompt;
     options=branchOptions(q,a).map(pair=>pair[1]);
   }else if(s===2){
     [prompt,options]=probe(i,a);
   }
   const selected=a[fields[s]];
   const dots=Array.from({length:5},(_,j)=>'<i class="'+(j<=i%5?"on":"")+'"></i>').join("");
   const custom=s===2&&i<10?"":`<form><input aria-label="Өөрийн хариулт" maxlength="220" autocomplete="off" placeholder="${s===1?"Миний хувьд…":"Өөрийн үгээр хариулах…"}" value="${selected&&!options.includes(selected)?esc(selected):""}"><button type="submit" aria-label="Үргэлжлүүлэх" ${selected&&!options.includes(selected)?"":"disabled"}>${icon("right")}</button></form>`;
   const sub=s===0?"":`<div class="recall">${esc(a.choice)}${s===2?" · "+esc(a.why):""}</div>`;
   return `<main class="panel question">
     <div class="rail"><span>${icon("star")} ${c+1}-р бүлэг · ${chapters[c]}</span><span>${pad(i+1)} / ${total}</span></div>
     <div class="progress"><i style="width:${100*(i+s/3)/total}%"></i></div>
     <div class="steps">${dots} ${s===0?q.topic:s===1?"Шалтгаан":"Дахиад төсөөл дөө"}</div>
     ${sub}<h2 tabindex="-1">${esc(prompt)}</h2>
     ${s===1?custom:""}
     <div class="options ${i===0&&!s?"palette":q.branches&&!s?"object":""}">
       ${options.map((opt,k)=>btn("pick-"+k,(i===0&&!s?'<i style="background:'+swatches[k]+'"></i>':"")+esc(opt)+(opt===selected?icon("check"):""),"option"+(opt===selected?" chosen":""))).join("")}
     </div>
     ${s!==1?custom:""}
     <div class="bottom">${btn("back",icon("left")+"Буцах")}${state.editing?btn("review","Хариултууд руу буцах"):btn("home","Түр завсарлах")}</div>
   </main>`;
 }
 function submit(idx,free){
   const {i,s}=state,q=qs[i],value=idx===null?free:options[idx];
   if(!value)return;
   const a=state.answers[i]||{};
   if(value!==a[fields[s]]){
     delete state.ai;delete state.pending;
     if(!s){delete a.why;delete a.extra;delete a.prompt;a.key=q.keys[q.choices.indexOf(value)]||"O";}
     if(s===1){delete a.extra;a.key=branchOptions(q,a).find(p=>p[1]===value)?.[0]||"O";}
     a[fields[s]]=value;
     if(s===2)a.prompt=probe(i,a)[0];
   }
   state.answers[i]=a;
   if(q.branches&&s<2){state.s++;render();return;}
   if(state.editing){go("review");return;}
   if(i%5===4){go("reveal");return;}
   jump(i+1);
 }
 function evidence(i){
   const a=state.answers[i];
   return `<div class="evidence"><b>${pad(i+1)} · ${qs[i].topic}</b><br>${esc(a.choice)}${a.why?" · "+esc(a.why):""}${a.extra?"<br><small>"+esc(a.prompt)+" · "+esc(a.extra)+"</small>":""}</div>`;
 }
 function reveal(){
   const c=chapter(state.i),r=glimpse(c,qs,state.answers);
   return `<main class="panel discovery">
   ${seal(c)}<div class="kicker">${c+1}-Р БҮЛЭГ · ${chapters[c].toUpperCase()}</div>
   <h2 tabindex="-1">${r.first}</h2>
   <p class="leadIn">${esc(r.text)}</p><div class="pair">${r.refs.map(evidence).join("")}</div>
   <div class="actions">${btn("next",(c===3?"Хөргөө нээх":"Дараагийн бүлэг")+icon("right"),"gold")}${btn("back",icon("left")+"Буцах")}</div>
   </main>`;
 }
 function review(){
   const index=nextIncomplete();
   const finish=index<0?btn("result","Хөргөө харах"+icon("right"),"gold"):btn("edit-"+index,"Гүйцээж хариулах"+icon("right"),"gold");
   return `<main class="panel report"><div class="kicker">${icon("star")} АЯЛЛЫН ТЭМДЭГЛЭЛ</div>
     <h2>Хариултуудаа нягтлаарай</h2><p>Засах асуултаа сонгоорой. Хариулт өөрчлөгдвөл AI тайллыг дахин авах хэрэгтэй.</p>
     ${finish}${qs.map((q,i)=>{
       const a=state.answers[i];
       return (i%5===0?"<h3>"+chapters[chapter(i)]+"</h3>":"")+
         btn("edit-"+i,`<div><strong>${pad(i+1)} · ${q.topic}</strong><br>${done(q,a)?esc(phrase(a)):"Дутуу"}</div>${icon("edit")}`,"row");
     }).join("")}<br>${finish}</main>`;
 }

 function requestAnalysis(mode){
   if(!server || !persistent || state.pending || nextIncomplete()!==-1)return;
   const id=crypto.randomUUID();
   state.pending={id,at:Date.now()};
   delete state.ai;
   const rows=qs.map((q,i)=>{
     const a=state.answers[i];
     return {choice:a.choice,why:a.why,extra:a.extra,prompt:a.prompt};
   });
   render();
   setTriggerValue("analysis",{id,mode,consent:true,rows});
 }
 function aiBlock(){
   if(!server)return "";
   if(!persistent)return "<p>AI тайлал авахын тулд хөтчийн түр хадгалах тохиргоог идэвхжүүлээрэй.</p>";
   if(state.pending)return `<aside class="ai" role="status"><h3>Хариултуудыг харьцуулж байна…</h3><p>Анх удаа ачаалахад хэдэн минут шаардагдаж магадгүй. Доорх хөргөө уншиж болно.</p>${btn("dismiss","Хүлээхээ болих")}</aside>`;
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
 function starPoints(){
   // Each answer leaves one star, with a height fixed by that player's words.
   const points=state.answers.map((a,i)=>{
     const seed=[...phrase(a)].reduce((v,ch)=>(v*31+ch.codePointAt(0))%997,19);
     return [15+24*i,16+seed%56];
   });
   return points;
 }
 function constellation(){
   const points=starPoints();
   const stars=points.map(([x,y],i)=>i%5===0?`<path d="M${x} ${y-8}l1.6 6.4L${x+8} ${y}l-6.4 1.6L${x} ${y+8}l-1.6-6.4L${x-8} ${y}l6.4-1.6Z"/>`:`<circle cx="${x}" cy="${y}" r="${i%3===0?3:2}"/>`).join("");
   return `<svg class="constellation" role="img" aria-label="Хорин хариултаар зурсан оддын зураг" viewBox="0 0 486 90" fill="currentColor"><polyline fill="none" stroke="currentColor" opacity=".5" points="${points.map(p=>p.join(",")).join(" ")}"/>${stars}</svg>`;
 }
 function result(){
   const {title,intro,pages,patterns}=makePortrait(qs,state.answers);
   return `<main class="panel report">
     <article>
     <div class="storyHead"><div class="kicker">${icon("star")} ЧИНИЙ ТУСГАЛ</div>
     <h2>${title}</h2>${constellation()}<p class="portrait">${intro}</p>
     <p class="hint">Од бүр чиний нэг хариулт. Энэ тайлал бол өөрийгөө эргэцүүлэх тоглоомын нэг хэсэг.</p>
     ${btn("card",icon("download")+"Оддын зургаа хадгалах","gold")}
     <small class="cardhint" role="status">Карт дээр асуулт, хариултууд чинь гарахгүй.</small></div>
     ${aiBlock()}
     ${pages.map((p,i)=>`<section class="${p.letter?"letter":"reading"}">
      <div class="kicker">${pad(i+1)} / 10</div>
      <h3>${p.title}</h3>
      ${(p.letter||[p.text]).map(t=>"<p>"+esc(t)+"</p>").join("")}
      <details><summary>Юунд үндэслэв?</summary>${p.refs.map(evidence).join("")}</details>
     </section>`).join("")}
     <details class="method"><summary>Хөргийг яаж гаргасан бэ?</summary>
     <p>Хариултад давтагдсан санаа бүрийг тоолно. Эхний хоёр бүлгийн төсөөлөлд онцлог нь үгүй болсон ч сонголт хэвээр бол 0.5, эргэлзвэл 1, өөрчлөгдвөл 1.5 гэж тооцно. Бусад сонголт тус бүр нэг удаа тооцогдоно. Давтан гарсан санаанаас хамгийн өндөр дүнтэйг хөргийн нэрэнд ашиглана.</p>
     <p>Бичсэн хариултыг бэлэн ангилалд хүчээр оруулахгүй. Тэдгээрийг өөрийн чинь үгээр эшилнэ. AI тайллыг хүсвэл тусад нь авч болно. Оддын зураг бол хариултаар чинь бүтээсэн дурсгал.</p>
     ${patterns.map(p=>"<p>"+themes[p.k][0]+" · "+p.ids.map(i=>qs[i].topic).join(", ")+"</p>").join("")}
     </details></article>
     <div class="actions">${btn("download",icon("download")+"Бүрэн тайллаа татах","gold")}${btn("review","Хариултаа засах")}${btn("reset","Шинээр эхлэх")}</div>
     </main>`;
 }

 function render(){
   if(state.page==="result" && nextIncomplete()>=0)state.page="review";
   save();
   root.className=state.page;
   root.innerHTML=`<div class="world">${head()}${({home,play,review,result,reveal})[state.page]()}<dialog aria-label="Тусгал"></dialog></div>`;
   root.scrollTop=0;
   if(["play","reveal"].includes(state.page))root.querySelector("h2").focus({preventScroll:true});
 }
 async function saveCard(button){
   const status=root.querySelector(".cardhint");
   button.disabled=true;
   try{
     const {title,intro}=makePortrait(qs,state.answers);
     const art=new Image();
     art.src=getComputedStyle(root,"::before").backgroundImage.match(/data:image\/png;base64,[a-zA-Z0-9+/=]+/)[0];
     await art.decode();
     const canvas=document.createElement("canvas");
     canvas.width=1080; canvas.height=1350;
     const pen=canvas.getContext("2d");
     pen.fillStyle="#061329";pen.fillRect(0,0,1080,1350);
     const w=art.naturalWidth*812/art.naturalHeight;
     pen.drawImage(art,1080-w,0,w,812);
     const fade=pen.createLinearGradient(0,490,0,810);
     fade.addColorStop(0,"rgba(6,19,41,0)"); fade.addColorStop(1,"#061329");
     pen.fillStyle=fade;pen.fillRect(0,490,1080,330);
     pen.fillStyle="#ffda94";pen.font="600 32px 'Segoe UI',sans-serif";
     pen.fillText("✦   Т У С Г А Л",60,88);
     pen.textAlign="center";pen.font="italic 88px Georgia,serif";
     pen.fillText(title,540,777,950);
     const points=starPoints().map(([x,y])=>[81+1.89*x,812+y*1.65]);
     pen.strokeStyle="#cfad73";pen.lineWidth=1.8;pen.beginPath();
     points.forEach(([x,y])=>pen.lineTo(x,y));pen.stroke();
     pen.shadowColor="#ffcc66";pen.shadowBlur=12;
     points.forEach(([x,y],i)=>{pen.beginPath();pen.arc(x,y,i%5===0?8:4,0,2*Math.PI);pen.fill()});
     pen.shadowBlur=0;
     pen.font="42px Georgia,serif";pen.fillStyle="#fff7e7";
     let current="",y=1025;
     for(const word of intro.split(" ")){
       if(pen.measureText(current+" "+word).width>916){pen.fillText(current,540,y);current="";y+=55;}
       current+=(current?" ":"")+word;
     }
     pen.fillText(current,540,y);
     pen.fillStyle="#ffda94";pen.font="32px 'Segoe UI',sans-serif";pen.fillText("tusgal.streamlit.app",540,1272);
     const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
     const link=document.createElement("a");
     link.href=URL.createObjectURL(png);link.download="Тусгал.png";link.click();
     setTimeout(()=>URL.revokeObjectURL(link.href),30000);
     status.textContent="Зургийг татахаар бэлдлээ.";
   }catch{
     status.textContent="Карт үүсгэж чадсангүй. Дахин оролдоорой.";
   }finally{button.disabled=false;}
 }

 function download(){
   const journal=qs.map((q,i)=>{
     const a=state.answers[i];
     return (i+1)+". "+q.title+"\n"+[a.choice,a.why,a.prompt,a.extra].filter(Boolean).join(" · ");
   }).join("\n\n");
   const story=makePortrait(qs,state.answers);
   const text=[story.title,story.intro,...story.pages.map((p,i)=>(i+1)+". "+p.title+"\n"+(p.letter||[p.text]).join("\n\n")+"\n"+p.refs.map(n=>"№"+(n+1)).join(" · ")),root.querySelector("section.ai")?.innerText||""].join("\n\n");
   const file=new Blob(["\ufeff",text,"\n\nХАРИУЛТУУД\n\n",journal],{type:"text/plain;charset=utf-8"});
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
   if(act==="start"){if(nextIncomplete()<0){go("result");return;}if(state.i!==nextIncomplete())jump(nextIncomplete());else go("play");return;}
   if(act==="next"){if(state.i===total-1)go("result");else jump(state.i+1);return;}
   if(act==="jump"||act==="edit"){jump(+n,act==="edit" || state.page==="review" || state.editing);return;}
   if(act==="pick"){submit(+n);return;}
   if(act==="card"){saveCard(el);return;}
   if(act==="download"){download();return;}
   if(act==="back"){
     if(state.page==="reveal"){go("play");return;}
     if(state.s>0){state.s--;render();}
     else if(state.editing)go("review");
     else if(state.i>0){state.i--;state.s=qs[state.i].branches?2:0;render();}
     else go("home");
     return;
   }
   go(act);
 };
 root.oninput=e=>{if(e.target.tagName==="INPUT")e.target.form.querySelector("button").disabled=!e.target.value.trim();};
 root.onsubmit=e=>{e.preventDefault();submit(null,e.target.querySelector("input").value.trim());};
 render();
}




