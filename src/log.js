// ---- Logboek: ritten terugkijken, en delen tussen je toestellen via een privérepo op GitHub ----
const LOG='vdewillem/omweg-logboek',SY=['spot','track','stretch','route'],gV=L.layerGroup().addTo(map);
let view='home',back=home,syT,busy=false,again=false,syMsg='';
const okId=s=>typeof s=='string'&&/^[\w.-]{2,60}$/.test(s),num=Number.isFinite,okP=p=>Array.isArray(p)&&num(p[0])&&num(p[1]);
const valid=o=>o&&okId(o.id)&&SY.includes(o.kind)&&(o.kind=='spot'?!!K[o.k]&&okP(o.p)&&(!o.pts||Array.isArray(o.pts)&&o.pts.length>1&&o.pts.every(okP))&&(!o.img||/^data:image\/jpeg;base64,[\w+/=]+$/.test(o.img)):Array.isArray(o.pts)&&o.pts.length>1&&o.pts.every(okP)&&(o.kind!='route'||num(o.km)&&(o.off==null||num(o.off))&&num(o.foot)&&num(o.unk)&&Array.isArray(o.wps)&&o.wps.every(q=>q&&okP(q.p))));
const len=p=>{let d=0;for(let i=1;i<p.length;i++)d+=dist(p[i-1],p[i]);return d/1000};
const tracks=()=>Object.values(all).filter(x=>x.kind=='track'&&x.id!=ride?.id&&x.pts.length>1).sort((a,b)=>b.pts[0][2]-a.pts[0][2]);
const day=t=>num(t)?new Date(t).toLocaleString('nl-BE',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Rit',dur=m=>m<60?Math.round(m)+' min':(m/60|0)+' u '+String(Math.round(m%60)).padStart(2,'0');
// spots die tijdens deze rit gezet zijn
const during=t=>{const a=t.pts[0][2],b=t.pts.at(-1)[2];return spots().filter(s=>!s.man&&s.t>=a-6e4&&s.t<=b+3e5&&t.pts.some(p=>dist(p,s.p)<150))};
function stats(t){const p=t.pts;let mv=0;for(let i=1;i<p.length;i++){const s=(p[i][2]-p[i-1][2])/1000;if(s>0&&dist(p[i-1],p[i])/s>1)mv+=s}return{km:len(p),min:(p.at(-1)[2]-p[0][2])/6e4,mv:mv/60}}
function logbook(){view='log';clearGo();back=home;gV.clearLayers();gR.clearLayers();ways=[];const T=tracks(),c=all.sync;
 $('#sheet').innerHTML=`<h2>Logboek</h2>${T.length?T.map(t=>{const s=stats(t),n=during(t).length;return`<button class="card tr" data-id="${t.id}"><b>${esc(day(t.pts[0][2]))}</b><br>${s.km.toFixed(1)} km, ${dur(s.min)}${n?', '+n+(n==1?' spot':' spots'):''}</button>`}).join(''):'<p id="und">Nog geen ritten op dit toestel.</p>'}
 <p id="und">${c?'Gekoppeld met je andere toestellen. '+esc(syMsg):'Je ritten staan nu alleen op dit toestel.'}</p><div class="r"><button id="bk">Terug</button>${c?'<button id="nu">Nu bijwerken</button>':''}<button id="kp"${c?'':' class="p"'}>${c?'Koppeling':'Andere toestellen koppelen'}</button></div>`;
 document.querySelectorAll('.tr').forEach(b=>b.onclick=()=>rideView(b.dataset.id));$('#bk').onclick=home;$('#kp').onclick=pairView;if(c)$('#nu').onclick=()=>sync(true);
 const P=T.flatMap(t=>{L.polyline(t.pts.map(p=>[p[0],p[1]]),{color:'#1677ff',weight:4,opacity:.7}).addTo(gV);return t.pts});if(P.length)map.fitBounds(P.map(p=>[p[0],p[1]]),{padding:[24,24],animate:false})}
function rideView(id){const t=all[id];if(!t)return logbook();view='ride:'+id;back=()=>rideView(id);gV.clearLayers();gR.clearLayers();const pl=L.polyline(t.pts.map(p=>[p[0],p[1]]),{color:'#1677ff',weight:6}).addTo(gV);
 for(const [i,h] of[[0,'🏁'],[t.pts.length-1,'🛑']])L.marker(t.pts[i].slice(0,2),{icon:ico(h)}).addTo(gV);const s=stats(t),S=during(t).sort((a,b)=>a.t-b.t);
 $('#sheet').innerHTML=`<h2>${esc(day(t.pts[0][2]))}</h2><div id="big"><div><b>${s.km.toFixed(1)}</b> <span>km</span></div><div><b>${dur(s.min)}</b> <span>onderweg</span></div>${s.mv>1?`<div><b>${Math.round(s.km/s.mv*60)}</b> <span>km/u rijdend</span></div>`:''}</div>${S.map(q=>`<button class="card sq" data-id="${q.id}">${q.img?`<img alt="" src="${esc(q.img)}">`:''}<span><b>${K[q.k][0]} ${esc(q.note||K[q.k][1])}</b><br>${esc(new Date(q.t).toLocaleTimeString('nl-BE',{hour:'2-digit',minute:'2-digit'}))}</span></button>`).join('')}
 <div class="r"><button id="bk">Terug</button><button class="p" id="rj">Opnieuw rijden</button></div><div class="r"><button id="dl">Rit verwijderen</button></div>`;
 map.invalidateSize({animate:false});map.fitBounds(pl.getBounds(),{padding:[30,30],animate:false});
 document.querySelectorAll('.sq').forEach(b=>b.onclick=()=>{map.setView(all[b.dataset.id].p,17,{animate:false});spotView(b.dataset.id)});$('#bk').onclick=logbook;
 $('#rj').onclick=()=>{ways=[{name:'Rit van '+day(t.pts[0][2]),km:s.km,off:null,pts:t.pts.map(p=>[p[0],p[1],0])}];sel=0;gV.clearLayers();view='kies';choice();map.invalidateSize({animate:false});drawRoute(true);addSurface()};
 let sure;$('#dl').onclick=e=>{if(!sure){sure=1;e.target.textContent=all.sync?'Zeker? Verdwijnt op al je toestellen':'Zeker?';return}del(id);delete all[id];logbook()}}
// ---- koppelen ----
const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),unb=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
const code=c=>'OMWEG-'+b64(JSON.stringify([c.repo,c.token]));
function readCode(s){s=s.trim();const m=s.match(/OMWEG-([\w-]+)/);if(m)try{const [repo,token]=JSON.parse(unb(m[1]));if(/^[\w.-]+\/[\w.-]+$/.test(repo)&&/^\w{20,}$/.test(token))return{repo,token}}catch(e){}if(/^github_pat_\w{20,}$/.test(s))return{repo:LOG,token:s};return null}
const api=(c,p,o={})=>fetch('https://api.github.com/repos/'+c.repo+p,{cache:'no-store',...o,headers:{Authorization:'Bearer '+c.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...o.headers}});
async function pair(c){say('Koppeling controleren…',0);let r;try{r=await api(c,'')}catch(e){return say('Geen verbinding met GitHub. Check je internet.')}
 if(r.status==401)return say('GitHub aanvaardt deze sleutel niet. Is hij volledig gekopieerd, of verlopen?',9000);if(!r.ok)return say('Ik kan '+c.repo+' niet openen. Bestaat de repo, en mag de sleutel eraan?',9000);
 const j=await r.json();if(!j.private)return say('Deze repo is openbaar. Je ritten tonen waar je woont, dus maak hem eerst privé.',9000);
 all.sync={id:'sync',kind:'sync',repo:c.repo,token:c.token,base:{},gone:[]};await put(all.sync);say('Gekoppeld.');logbook();sync(true)}
async function pairView(){view='koppel';gV.clearLayers();const c=all.sync;if(!c){$('#sheet').innerHTML=`<h2>Toestellen koppelen</h2><p class="st">Heb je al een toestel gekoppeld? Scan daar de QR-code, of plak hieronder de koppelcode.</p>
  <input type="password" id="kc" autocomplete="off" aria-label="Koppelcode of sleutel" placeholder="Koppelcode of sleutel"><div class="r"><button id="bk">Terug</button><button class="p" id="ok">Koppel</button></div>
  <details><summary>Eerste toestel? Zo maak je de sleutel</summary><ol class="st"><li><a target="_blank" rel="noopener" href="https://github.com/new?name=omweg-logboek&visibility=private&description=Mijn%20ritten%20uit%20Omweg">Maak de privérepo</a>. Laat hem op Private staan.</li><li><a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=Omweg&description=Ritten%20bewaren&expires_in=365&contents=write">Maak een sleutel</a>. Kies bij Repository access: Only select repositories, omweg-logboek.</li><li>Kopieer de sleutel (github_pat_…) en plak hem hierboven.</li></ol></details>`;
  $('#bk').onclick=logbook;$('#ok').onclick=()=>{const q=readCode($('#kc').value);q?pair(q):say('Dit is geen geldige koppelcode of sleutel.')};return}
 $('#sheet').innerHTML=`<h2>Nog een toestel koppelen</h2><p class="st">Scan met de camera van het andere toestel. Staat Omweg daar op het beginscherm van een iPhone, kopieer dan de code en plak ze in die app.</p><div id="qr"></div><div class="r"><button id="cp">Koppelcode kopiëren</button></div><p id="und">Hou deze code voor jezelf: wie ze heeft, kan je ritten zien. Bewaard in ${esc(c.repo)}.</p><div class="r"><button id="bk">Terug</button><button id="ux">Ontkoppelen</button></div>`;
 $('#bk').onclick=logbook;$('#cp').onclick=()=>navigator.clipboard.writeText(code(c)).then(()=>say('Gekopieerd.')).catch(()=>say('Kopiëren lukte niet. Gebruik de QR-code.'));
 let sure;$('#ux').onclick=e=>{if(!sure){sure=1;e.target.textContent='Zeker? Ritten blijven staan';return}delete all.sync;del('sync');logbook()};
 try{if(!window.qrcode)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='qr.js';s.onload=ok;s.onerror=no;document.head.append(s)});const q=qrcode(0,'M');q.addData(location.origin+location.pathname+'#k='+code(c));q.make();const e=$('#qr');if(e)e.innerHTML=q.createSvgTag({cellSize:4,margin:16,scalable:true})}catch(e){const x=$('#qr');if(x)x.textContent='De QR-code laadt niet. Kopieer de code.'}}
function askPair(){const g=location.hash&&!/^#k=/.test(location.hash)&&readLL(location.hash);if(g&&!ride)return goTo(g);const q=readCode(decodeURIComponent(location.hash));if(!/^#k=/.test(location.hash))return;history.replaceState(null,'',location.pathname);if(!q||ride)return say('Deze koppelcode klopt niet.');view='koppel';
 $('#sheet').innerHTML=`<h2>Dit toestel koppelen?</h2><p class="st">Je ritten, spots en foto's van dit toestel gaan naar <b>${esc(q.repo)}</b>, en die van daar komen hierheen.</p><div class="r"><button id="bk">Nee</button><button class="p" id="ok">Koppel</button></div>`;$('#bk').onclick=home;$('#ok').onclick=()=>pair(q)}
// ---- bijwerken: eerst binnenhalen, dan wegschrijven; één bestand per rit of spot ----
const later=(ms=8000)=>{if(!all.sync)return;clearTimeout(syT);syT=setTimeout(()=>sync(),ms)};
async function sync(loud){const c=all.sync;if(!c)return;if(busy){again=true;return}if(!navigator.onLine){if(loud)say('Geen internet. Ik werk bij zodra het kan.');return}
 busy=true;again=false;if(loud)say('Bijwerken…',0);const live=()=>all.sync===c;let inn=0,out=0;
 const bad=r=>{const e=Error(r.status==401?'De sleutel is verlopen of ingetrokken. Koppel opnieuw.':r.status==403||r.status==429?'GitHub weigert even. Ik probeer later opnieuw.':'GitHub gaf fout '+r.status+'.');e.st=r.status;return e};
 try{const r=await api(c,'/git/trees/HEAD?recursive=1');let rem={};if(r.ok)for(const f of(await r.json()).tree){const m=f.path.match(/^data\/([\w.-]+)\.json$/);if(m)rem[m[1]]=f.sha}else if(r.status!=409)throw bad(r);
  // weg op een ander toestel
  for(const id in c.base)if(!rem[id]){if(all[id]&&!all[id].d&&id!=ride?.id){await tx('readwrite',s=>s.delete(id));delete all[id]}delete c.base[id]}
  const get=Object.keys(rem).filter(id=>c.base[id]!=rem[id]&&!all[id]?.d&&!c.gone.includes(id));
  await Promise.all([0,1,2,3].map(async()=>{while(get.length&&live()){const id=get.pop(),q=await api(c,'/contents/data/'+id+'.json',{headers:{Accept:'application/vnd.github.raw+json'}});if(!q.ok)throw bad(q);let o;try{o=await q.json()}catch(e){}if(!valid(o)||o.id!=id)continue;delete o.d;
   if(o.kind=='spot')for(const x of spots())if(x.id!=id&&!c.base[x.id]&&!rem[x.id]&&!x.img&&x.k==o.k&&dist(x.p,o.p)<2){await tx('readwrite',s=>s.delete(x.id));delete all[x.id]}
   await put(o,true);all[id]=o;c.base[id]=rem[id];inn++}}));
  for(const id of c.gone.slice()){if(rem[id]){const q=await api(c,'/contents/data/'+id+'.json',{method:'DELETE',body:JSON.stringify({message:'Verwijderd',sha:rem[id]})});if(!q.ok&&q.status!=404)throw bad(q)}c.gone=c.gone.filter(x=>x!=id);delete c.base[id];delete rem[id]}
  for(const o of Object.values(all)){if(!live())break;if(!SY.includes(o.kind)||o.id==ride?.id||o.id==all.ride?.rid||(!o.d&&c.base[o.id])||!valid(o))continue;const d=o.d,{d:_,...body}=o,u=new TextEncoder().encode(JSON.stringify(body));let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));
   const q=await api(c,'/contents/data/'+o.id+'.json',{method:'PUT',body:JSON.stringify({message:{spot:'Spot',track:'Rit',stretch:'Leuk stuk',route:'Route'}[o.kind],content:btoa(s),...(rem[o.id]?{sha:rem[o.id]}:{})})});if(!q.ok)throw bad(q);c.base[o.id]=(await q.json()).content.sha;out++;if(all[o.id]===o&&o.d==d){delete o.d;await put(o,true)}else again=true;await put(c)}
  if(live())await put(c);syMsg='Bijgewerkt om '+new Date().toLocaleTimeString('nl-BE',{hour:'2-digit',minute:'2-digit'})+'.';if(loud)say(inn||out?inn+' binnengehaald, '+out+' verstuurd.':'Alles is al bijgewerkt.')}
 catch(e){syMsg=e.st?e.message:'Bijwerken lukte niet.';if(e.st==409||e.st==422)again=true;if(loud||e.st==401)say(syMsg,8000);if(live())put(c)}
 finally{busy=false;if(inn||out||loud){drawSpots();if(view=='log')logbook();else if(view=='routes')routesView()}if(again)later(5000)}}
addEventListener('online',()=>later(2000));document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ride)later(1500)});
