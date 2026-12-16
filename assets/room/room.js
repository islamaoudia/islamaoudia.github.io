"use strict";
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const sheet = $("#sheet"), art = $("#artwork"), sound = $("#sound");
const letters = {
  A:["01110","11011","11011","11111","11011","11011","11011"],
  o:["00000","00000","01110","11011","11011","11011","01110"],
  u:["00000","00000","11011","11011","11011","11011","01111"],
  d:["00011","00011","01111","11011","11011","11011","01111"],
  i:["11","00","11","11","11","11","11"],
  a:["00000","00000","01110","00011","01111","11011","01111"],
  I:["1111","0110","0110","0110","0110","0110","1111"],
  s:["00000","00000","01111","11000","01110","00011","11110"],
  l:["11","11","11","11","11","11","11"],
  m:["0000000","0000000","1111110","1101011","1101011","1101011","1101011"]
};
function drawName(){
  const svg = $("#wordmark");
  let x = 0, d = "";
  for(const ch of $("h1 span").textContent){
    if (ch === " "){ x+=3; continue; }
    letters[ch].forEach((line,y) => [...line].forEach((v,i) => {
      if (v === "1") d+="M"+(x+i)+" "+y+"h1v1h-1Z";
    }));
    x+=letters[ch][0].length+1;
  }
  svg.setAttribute("viewBox","0 0 "+(x+5)+" 7");
  svg.innerHTML='<path d="'+d+'"/><path fill="var(--mint)" d="M'+(x+1)+' 6h4v1h-4z"/>';
  document.documentElement.classList.add("ready");
}
drawName();

let audio, audible = true, lang = "en", active;
const pins=all(".pin");
const command=$("#command"), output=$("#output");
const tr = (en,fr) => lang === "fr" ? fr : en;
function getPref(key) { try {return localStorage.getItem("room-"+key)} catch {return null} }
function save(key,value) { try {localStorage.setItem("room-"+key,value)} catch {} }
function tick(){
  if (!audible || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(()=>{});
    const osc=audio.createOscillator(), env=audio.createGain(), t=audio.currentTime;
    osc.type="triangle";
    osc.frequency.setValueAtTime(1050,t);
    osc.frequency.exponentialRampToValueAtTime(360,t+.045);
    env.gain.setValueAtTime(.0001,t);
    env.gain.exponentialRampToValueAtTime(.08,t+.003);
    env.gain.exponentialRampToValueAtTime(.0001,t+.055);
    osc.connect(env).connect(audio.destination);
    osc.start(t); osc.stop(t+.06);
  } catch { /* Audio is optional on restricted devices. */ }
}
function label(el,text){ el.setAttribute("aria-label",text);el.title=text; }
function soundState(){
  sound.setAttribute("aria-pressed",String(audible));
  sound.querySelector("use").setAttribute("href",audible?"#speaker":"#muted");
  label(sound,tr("Navigation sound","Son de navigation"));
  sound.title=audible?tr("Mute","Couper le son"):tr("Enable sound","Activer le son");
}
function translate(value){
  lang=value;
  document.documentElement.lang=lang;
  document.title=tr("Aoudia Islam · Computer Science & CTF","Aoudia Islam · Informatique et CTF");
  all("[data-en]").forEach(el => el.textContent=el.dataset[lang]);
  all("[data-lang]").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.lang===lang)));
  all(".language").forEach(el=>el.setAttribute("aria-label",tr("Language","Langue")));
  all(".dismiss").forEach(el=>label(el,tr("Close","Fermer")));
  $(".room").setAttribute("aria-label",tr("Interactive room","Chambre interactive"));
  $(".pins").setAttribute("aria-label",tr("Explore","Explorer"));
  $(".art").alt=tr("Aoudia Islam at his desk at 3 a.m. with Leo, his orange cat, beside the rainy window.","Aoudia Islam à son bureau à 3 h du matin. Leo, son chat roux, se repose près de la fenêtre sous la pluie.");
  label($(".cat"),tr("Pet Leo","Caresser Leo"));
  label($("#expand"),tr("View full artwork","Agrandir l’illustration"));
  art.setAttribute("aria-label",tr("Room illustration","Illustration de la chambre"));
  $(".pan img").alt=$(".art").alt;
  label(command,tr("Portfolio command","Commande du portfolio"));
  label($("#prompt button"),tr("Enter","Valider"));
  if (active) updateHeading();
  soundState();
}
audible = getPref("sound") !== "off";
translate(getPref("lang")==="fr"?"fr":"en");
sound.onclick=()=>{audible=!audible; save("sound", audible?"on":"off");soundState();tick()};
all("[data-lang]").forEach(el=>el.onclick=()=>{translate(el.dataset.lang);save("lang",lang);tick()});
function updateHeading(){
  const index=pins.indexOf(active);
  $("#num").textContent=active.querySelector("b").textContent;
  $("#sheet-title").textContent=active.querySelector("[data-en]").textContent;
  for (const [id,step] of [["#prev",-1],["#next",1]]) {
    const target=pins[(index+step+pins.length)%pins.length];
    $(id).href=target.getAttribute("href");
    $(id+" .destination").textContent=target.querySelector("[data-en]").textContent;
  }
}

// Native fragment links also work when the preview is opened from disk.
function currentPin(){
  const path=location.hash==="#octoscan"?"#projects":location.hash;
  return pins.find(pin=>pin.getAttribute("href")===path);
}
function route(){
  const target=currentPin();
  if (!target) {
    if(sheet.open) sheet.close();
    return;
  }
  if(art.open) art.close();
  active=target;
  all(".copy").forEach(c=>c.hidden=c.id!==active.dataset.sheet);
  updateHeading();
  if(!sheet.open) sheet.showModal();
  sheet.scrollTop=location.hash==="#octoscan" ?
    $("#octoscan").offsetTop - $(".bar").offsetHeight : 0;
  if(active.dataset.sheet==="terminal" && matchMedia("(pointer:fine)").matches) command.focus();
  else $("#sheet .dismiss").focus({preventScroll:true});
}
window.addEventListener("hashchange",route);
document.addEventListener("click",event=>{
  if(event.target.closest("a")) tick();
});
$("#expand").onclick=()=>{
  art.showModal();
  const pan=$(".pan");
  pan.scrollLeft=(pan.scrollWidth-pan.clientWidth)/2;
  tick();
};
for(const dialog of [sheet,art]){
  dialog.querySelector(".dismiss").onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}
sheet.onclose=()=>{
  if(sheet.open) return;
  if(currentPin()) {
    try {history.replaceState(null,"",location.href.split("#")[0])}
    catch {location.hash=""}
  }
  active?.focus({preventScroll:true});
  active=null;
  tick();
};
art.onclose=()=>{if(!sheet.open) $("#expand").focus({preventScroll:true});tick()};
route();

function runCommand(value){
  const name=value.trim().toLowerCase();
  if(!name) return;
  command.value="";
  tick();
  const key=name==="whoami"?"about":name;
  const target=pins.find(pin=>pin.dataset.sheet===key && key!=="terminal");
  if(target) {
    location.hash=target.getAttribute("href");
    return;
  }
  if(name==="clear"){
    output.replaceChildren();
  } else {
    let en="Unknown command. Try help.", fr="Commande inconnue. Essaie help.";
    if(name==="leo"){
      en="Leo is asleep. You found his flag!  GOTcha{l3o_at_3am}";
      fr="Leo dort. Tu as trouvé son drapeau !  GOTcha{l3o_at_3am}";
    } else if(name==="help"){
      en="Open a section with whoami, projects, writeups, ctf or contact. Try leo or clear.";
      fr="Ouvre une rubrique avec whoami, projects, writeups, ctf ou contact. Essaie leo ou clear.";
    }
    const entry=document.createElement("div"), echo=document.createElement("strong"), reply=document.createElement("span");
    echo.textContent="~ $ "+name;
    reply.dataset.en=en;reply.dataset.fr=fr;reply.textContent=tr(en,fr);
    entry.append(echo,reply);
    output.append(entry);
    if(output.childElementCount>12) output.firstElementChild.remove();
    output.scrollTop=output.scrollHeight;
  }
  if(matchMedia("(pointer:fine)").matches) command.focus();
}
$("#prompt").onsubmit=e=>{e.preventDefault();runCommand(command.value)};
all(".commands button").forEach(button=>button.onclick=()=>runCommand(button.textContent));

let timer;
$(".cat").onclick=()=>{
  clearTimeout(timer);tick();
  $(".purr").textContent="Leo ♥";
  timer=setTimeout(()=>$(".purr").textContent="",1600);
};
// Use the same scene coordinates for pointer targets and taps above the mobile menu.
const zones=pins.map(pin=>[pin,...pin.dataset.zone.split(" ").map(Number)]);
zones.push([$(".projects"),13,54,16,24],[$(".ctf"),7,57,5,9]);
for(const [pin,x,y,w,h] of zones){
  const hit=document.createElement("span");
  hit.className="hit";
  hit.style.cssText="left:"+x+"%;top:"+y+"%;width:"+w+"%;height:"+h+"%";
  pin.append(hit);
}
$(".art").onclick=e=>{
  if(!matchMedia("(max-width:700px)").matches)return;
  const px=e.offsetX/e.target.clientWidth*100, py=e.offsetY/e.target.clientHeight*100;
  const zone=zones.find(([,x,y,w,h])=>px>=x && px<=x+w && py>=y && py<=y+h);
  if(zone) zone[0].click();
};

// Draw only a narrow strip of rain over the two panes at 20 frames per second.
const canvas=$("#rain"), ctx=canvas.getContext("2d");
const drops=Array.from({length:84},()=>({x:Math.random()*730,y:Math.random()*180,v:2+Math.random()*6}));
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let rainTimer;
function rain(){
  ctx.clearRect(0,0,708,164);
  ctx.strokeStyle="rgba(188,216,255,.47)";
  ctx.beginPath();
  for(const d of drops){
    d.y+=d.v; d.x-=d.v*.28;
    if(d.y>179 || d.x<0){d.y=-9;d.x=Math.random()*750}
    ctx.moveTo(d.x,d.y);ctx.lineTo(d.x+d.v*.42,d.y-d.v*1.5);
  }
  ctx.stroke();
}
function syncRain(){
  clearInterval(rainTimer);
  ctx.clearRect(0,0,708,164);
  if (!reduced.matches&&!document.hidden&&!sheet.open&&!art.open) rainTimer=setInterval(rain,50);
}
document.addEventListener("visibilitychange",syncRain);
reduced.addEventListener("change",syncRain);
const observer=new MutationObserver(syncRain);
for(const d of [sheet,art]) observer.observe(d,{attributes:true,attributeFilter:["open"]});
syncRain();
