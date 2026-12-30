// Routezoeker. Draait in een worker: krijgt OSM-data binnen, geeft de leukste legale lijn terug.
const PAVED=new Set(['asphalt','paved','concrete','paving_stones','sett','cobblestone','concrete:plates','concrete:lanes','metal','unhewn_cobblestone']);
const ROADS=new Set(['primary','secondary','tertiary','unclassified','residential','living_street','service','track','road','primary_link','secondary_link','tertiary_link']);
const BAD=new Set(['no','private','agricultural','forestry','agricultural;forestry','delivery','customers','permit','military']);
const COST={primary:9,primary_link:9,secondary:6,secondary_link:6,tertiary:4,tertiary_link:4,residential:4,living_street:5,unclassified:2.6,track:2,service:3.5,road:3};
const HARD=new Set(['bollard','block','cycle_barrier','jersey_barrier']),FREE=new Set(['toll_booth','entrance','kerb','cattle_grid','height_restrictor','border_control']);
// Voetweg/pad: enkel onverhard en zonder verbod, eigen bord (designated) of park. Null = niet gebruiken.
function footOk(t){if(!/^(path|footway)$/.test(t.highway)||t.footway||t.indoor||PAVED.has(t.surface)||(t.highway=='footway'&&!t.surface))return false;
  if([t.access,t.vehicle,t.motor_vehicle,t.motorcycle,t.foot].some(v=>BAD.has(v))||t.foot=='designated'||t.bicycle=='designated'||t.horse=='designated'||t.traffic_sign)return false;
  return !(parseInt(t['mtb:scale'])>=4)&&!/horrible|impassable/.test(t.smoothness||'')}
function dist(a,b){const k=Math.cos((a[0]+b[0])/2*Math.PI/180);return Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*k)}
const key=p=>p.lat.toFixed(7)+','+p.lon.toFixed(7);
function inRings(la,lo,rings){let c=false;for(const r of rings)for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i];if(!a||!b)continue;if((a.lat>la)!=(b.lat>la)&&lo<(b.lon-a.lon)*(la-a.lat)/(b.lat-a.lat)+a.lon)c=!c}return c}
function despur(p){const o=[];for(const e of p){o.push(e);while(o.length>1&&o[o.length-1][1]===o[o.length-2][0]){o.pop();o.pop()}}return o}
function build(els,opt){
  const areas=[],parks=[],bar={},adj=new Map(),pos=new Map();
  for(const e of els){const t=e.tags||{};
    if(e.type=='node'&&t.barrier&&e.lat!=null){if(!['yes','permissive','designated'].includes(t.motorcycle||t.motor_vehicle||t.access)&&!FREE.has(t.barrier))bar[key(e)]=t.barrier}
    const res=t.leisure=='nature_reserve'||t.boundary=='protected_area';if(res||/^(park|garden|playground|golf_course|pitch|sports_centre)$/.test(t.leisure||'')||/^(cemetery|military)$/.test(t.landuse||'')||/^(school|grave_yard)$/.test(t.amenity||'')){const rings=e.geometry?[e.geometry]:(e.members||[]).filter(m=>m.geometry).map(m=>m.geometry);
      let b=[90,180,-90,-180];for(const r of rings)for(const q of r)if(q){b[0]=Math.min(b[0],q.lat);b[1]=Math.min(b[1],q.lon);b[2]=Math.max(b[2],q.lat);b[3]=Math.max(b[3],q.lon)}
      (res?areas:parks).push({rings,b})}}
  const within=(l,q)=>l.some(a=>q.lat>=a.b[0]&&q.lat<=a.b[2]&&q.lon>=a.b[1]&&q.lon<=a.b[3]&&inRings(q.lat,q.lon,a.rings)),reserve=q=>within(areas,q);
  // leuke stukken: vakjes van ~20 m rond de lijn
  const nice=new Set(),cell=(la,lo)=>Math.round(la/2e-4)+'_'+Math.round(lo/3e-4);
  for(const l of opt.nice||[])for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],n=Math.ceil(dist(a,b)/10)||1;if(n>60)continue;for(let j=0;j<=n;j++){const x=Math.round((a[0]+(b[0]-a[0])*j/n)/2e-4),y=Math.round((a[1]+(b[1]-a[1])*j/n)/3e-4);for(const u of[-1,0,1])for(const v of[-1,0,1])nice.add((x+u)+'_'+(y+v))}}
  const add=(a,b,o)=>{let l=adj.get(a);if(!l)adj.set(a,l=[]);l.push([b,o]);if(!adj.has(b))adj.set(b,[])};
  for(const e of els){const t=e.tags||{},h=t.highway;if(e.type!='way'||!h||!e.geometry)continue;const foot=!!opt.foot&&footOk(t);if(!foot&&!ROADS.has(h))continue;
    const acc=t.motorcycle||t.motor_vehicle||t.vehicle||t.access;
    if(BAD.has(acc)||(t.traffic_sign&&/C3|F99/.test(t.traffic_sign)))continue;
    if(h=='service'&&['driveway','parking_aisle'].includes(t.service))continue;
    const unp=foot||(h=='track'?!(PAVED.has(t.surface)||(!t.surface&&t.tracktype=='grade1')):!!(t.surface&&!PAVED.has(t.surface)));
    const g=e.geometry;if(unp&&(foot?g.some(q=>reserve(q)||within(parks,q)):[g[0],g[g.length>>1],g[g.length-1]].some(reserve)))continue;
    const rough=/grade[45]/.test(t.tracktype||'')||/^(mud|grass|dirt|earth|ground|sand)$/.test(t.surface||'')||/bad|horrible/.test(t.smoothness||'');
    let w=unp?1:COST[h];
    if(unp&&rough)w=opt.mode=='braaf'?2.2:(opt.mud?.5:.75);
    if(foot)w=.7;
    if(acc=='destination')w=Math.max(w,2.6)*5;
    const ow=t.oneway=='yes'||t.junction=='roundabout'||t.junction=='circular',rev=t.oneway=='-1';
    for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],ka=key(a),kb=key(b);
      if((unp&&(bar[ka]||bar[kb]))||HARD.has(bar[ka])||HARD.has(bar[kb]))continue;
      pos.set(ka,[a.lat,a.lon]);pos.set(kb,[b.lat,b.lon]);
      const A=[a.lat,a.lon],o={d:dist(A,[b.lat,b.lon]),unp,rough,foot,id:e.id,n:t.name||'',w};
      if(nice.size&&nice.has(cell((a.lat+b.lat)/2,(a.lon+b.lon)/2))){o.nice=1;o.w*=.4}
      if(opt.nogo.some(q=>dist(q,A)<80||dist(q,[b.lat,b.lon])<80)){if(unp)continue;o.w*=10;o.ng=1}
      if(!rev)add(ka,kb,o);if(!ow)add(kb,ka,o)}}
  // grootste samenhangende net
  const comp=new Map();let best,bn=0;for(const s of adj.keys()){if(comp.has(s))continue;const st=[s];comp.set(s,s);let n=0;while(st.length){const u=st.pop();n++;for(const [v] of adj.get(u))if(!comp.has(v)){comp.set(v,s);st.push(v)}}if(n>bn){bn=n;best=s}}
  const near=p=>{let b,d=1e9;for(const [k,q] of pos){if(comp.get(k)!=best)continue;const x=dist(p,q);if(x<d){d=x;b=k}}return[b,d]};
  return{adj,pos,near}}
function path(G,s,t,used){const D=new Map([[s,0]]),prev=new Map(),H=[[0,s]],done=new Set();
  const push=x=>{H.push(x);let i=H.length-1;while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}};
  const pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[c],H[i]]=[H[i],H[c]];i=c}}return r};
  while(H.length){const [d,u]=pop();if(done.has(u))continue;done.add(u);if(u==t)break;
    for(const [v,o] of G.adj.get(u)){const nd=d+o.d*o.w*(used.has(o.id)?5:1);if(nd<(D.get(v)??1e18)){D.set(v,nd);prev.set(v,[u,o]);push([nd,v])}}}
  const p=[];let c=t;while(c!=s){const q=prev.get(c);if(!q)return null;p.push([q[0],c,q[1]]);c=q[0]}return p.reverse()}
function plan(els,opt,progress,ms){
  const G=build(els,opt);if(!G.pos.size)throw Error('Geen wegen gevonden in dit gebied.');
  const [S,ds]=G.near(opt.from),[T,dt]=G.near(opt.to),A=G.pos.get(S),B=G.pos.get(T),loop=S==T;
  if(ds>1500||dt>1500)throw Error('Start of bestemming ligt te ver van een weg waar je mag rijden.');
  const cells={};for(const [k,es] of G.adj){const p=G.pos.get(k);for(const [,o] of es)if(o.unp&&o.w<4){const c=Math.round(p[0]/.008)+'_'+Math.round(p[1]/.0125);cells[c]=(cells[c]||0)+o.d/2}}
  const max=opt.km*1000,cand=Object.entries(cells).filter(x=>x[1]>700).sort((a,b)=>b[1]-a[1]).slice(0,80).map(([c])=>{const [a,b]=c.split('_').map(Number);return G.near([a*.008,b*.0125])[0]}).concat(opt.top.map(q=>G.near(q)[0]))
    .filter((k,i,a)=>k!=S&&k!=T&&a.indexOf(k)==i&&dist(A,G.pos.get(k))+dist(B,G.pos.get(k))<max*.9);
  const make=vs=>{const used=new Set(),pts=[S,...vs,T];let p=[],crow=0;for(let i=1;i<pts.length;i++)crow+=dist(G.pos.get(pts[i-1]),G.pos.get(pts[i]));if(crow>max)return null;
    for(let i=1;i<pts.length;i++){if(pts[i]==pts[i-1])continue;const q=path(G,pts[i-1],pts[i],used);if(!q)return null;q.forEach(e=>used.add(e[2].id));p=p.concat(q)}
    p=despur(p);if(!p.length)return null;let d=0,u=0,f=0,nc=0,rep=0,ng=0;const seen=new Set();for(const [a,b,o] of p){d+=o.d;if(o.unp)u+=o.d;if(o.foot)f+=o.d;if(o.nice)nc+=o.d;if(o.ng)ng+=o.d;const id=a<b?a+b:b+a;if(seen.has(id))rep+=o.d;seen.add(id)}
    const tops=opt.top.filter(q=>p.some(e=>dist(q,G.pos.get(e[1]))<60)).length;
    const sc=u-.28*(d-u)-3*rep-20*ng+.8*Math.min(nc,6000)+1500*tops-Math.max(0,d-max*1.05)*4-(loop?Math.abs(d-max)*.35:0);return{p,vs,d,u,f,sc,tops}};
  let best=[];const keep=m=>{if(m&&!best.some(b=>Math.abs(b.sc-m.sc)<1e-6)){best.push(m);best.sort((a,b)=>b.sc-a.sc);best.length>10&&best.pop()}};
  if(!loop)keep(make([]));const t0=Date.now(),pick=a=>a[Math.random()*a.length|0];let n=0,tick=0;
  while(cand.length&&Date.now()-t0<ms){let vs;n++;
    if(best.length>3&&Math.random()<.7){vs=pick(best).vs.slice();const r=Math.random(),i=Math.random()*(vs.length+1)|0;if(r<.45||!vs.length)vs.splice(i,0,pick(cand));else if(r<.8)vs[Math.min(i,vs.length-1)]=pick(cand);else vs.splice(Math.min(i,vs.length-1),1)}
    else vs=Array.from({length:1+(Math.random()*3|0)},()=>pick(cand));
    if(vs.length>6||new Set(vs).size<vs.length)continue;keep(make(vs));
    if(Date.now()-tick>250){tick=Date.now();progress(Math.min(1,(tick-t0)/ms))}}
  // twee voorstellen die echt verschillen
  const same=(a,b)=>{const s=new Set(a.p.map(e=>e[2].id));let x=0;for(const e of b.p)if(s.has(e[2].id))x+=e[2].d;return x/b.d};
  if(!best.length)throw Error('Geen route gevonden. Probeer een ander punt of een langere rit.');
  const out=[best[0]];const alt=best.slice(1).find(b=>same(best[0],b)<.75);if(alt)out.push(alt);
  return out.map(m=>({km:m.d/1000,off:m.u/1000,foot:m.f/1000,tops:m.tops,pts:[[...G.pos.get(m.p[0][0]),0],...m.p.map(e=>[...G.pos.get(e[1]),e[2].foot?2:e[2].unp?1:0])]}))}
// Ondergrond van een bestaande lijn: elk stukje van ~20 m krijgt de dichtste, meest evenwijdige weg
// 0 verhard, 1 onverhard, 2 voetweg/pad, 3 geen weg gevonden
function kindOf(t){const h=t.highway;if(t.surface?PAVED.has(t.surface)||/^(paved|asphalt|concrete)/.test(t.surface):t.tracktype=='grade1')return 0;
  if(/^(path|bridleway)$/.test(h)||(h=='footway'&&t.surface))return 2;return h=='track'||t.surface?1:0}
function surface(els,pts){const G=new Map(),D=.0005,L=.0008,put=(i,j,s)=>{const k=i+'_'+j,l=G.get(k);l?l.push(s):G.set(k,[s])};
  for(const e of els){const t=e.tags||{};if(!t.highway||!e.geometry||/^(proposed|construction|corridor|elevator|platform)$/.test(t.highway))continue;const k=kindOf(t);
    for(let i=1;i<e.geometry.length;i++){const a=e.geometry[i-1],b=e.geometry[i];if(!a||!b)continue;const s=[a.lat,a.lon,b.lat,b.lon,k];
      const n=Math.ceil(Math.max(Math.abs(a.lat-b.lat)/D,Math.abs(a.lon-b.lon)/L)*2)||1,seen=new Set();for(let j=0;j<=n;j++){const u=Math.floor((a.lat+(b.lat-a.lat)*j/n)/D),v=Math.floor((a.lon+(b.lon-a.lon)*j/n)/L),q=u+'_'+v;if(!seen.has(q)){seen.add(q);put(u,v,s)}}}}
  const st=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=dist(a,b),n=Math.max(1,Math.ceil(d/20)),kx=Math.cos(a[0]*Math.PI/180),dx=(b[1]-a[1])*kx,dy=b[0]-a[0],dl=Math.hypot(dx,dy)||1;
    for(let j=0;j<n;j++){const f=(j+.5)/n,la=a[0]+(b[0]-a[0])*f,lo=a[1]+(b[1]-a[1])*f,u=Math.floor(la/D),v=Math.floor(lo/L);let best=1e9,k=3;
      for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(const s of G.get((u+x)+'_'+(v+y))||[]){const X=(s[3]-s[1])*kx,Y=s[2]-s[0],l=X*X+Y*Y,t=l?Math.max(0,Math.min(1,((lo-s[1])*kx*X+(la-s[0])*Y)/l)):0,m=Math.hypot((s[1]+t*(s[3]-s[1])-lo)*kx,s[0]+t*Y-la)*111195;
        if(m>25)continue;const c=l?Math.abs(X*dx+Y*dy)/(Math.sqrt(l)*dl):1,sc=m+(1-c)*25;if(sc<best){best=sc;k=s[4]}}
      st.push({p:[a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n],end:j==n-1,k,d:d/n})}}
  // losse uitschieters gladstrijken: meerderheid over 5 stukjes
  const K=st.map((x,i)=>{const c=[0,0,0,0];for(let j=Math.max(0,i-2);j<=Math.min(st.length-1,i+2);j++)c[st[j].k]+=st[j].d;const m=c.indexOf(Math.max(...c));return c[x.k]>=c[m]*.9?x.k:m});
  const out=[[pts[0][0],pts[0][1],0]],s=[0,0,0,0];st.forEach((x,i)=>{s[K[i]]+=x.d/1000;if(x.end||K[i]!=K[i+1])out.push([x.p[0],x.p[1],K[i]])});
  return{pts:out,off:s[1]+s[2],foot:s[2],unk:s[3]}}
if(typeof module!='undefined')module.exports={surface,footOk,plan,build,dist,despur};
