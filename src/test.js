const {plan,dist}=require('./engine.js');
// nagebootst raster van 21x21 wegen, elk 500 m, met verboden/reservaat/paaltje erin
const els=[],N=21,la=i=>50.85+i*.0045,lo=j=>4.6+j*.0071;let id=1;
for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(const [a,b] of[[i,j+1],[i+1,j]]){if(a>=N||b>=N)continue;const trk=(i*7+j*3+a)%5<2;const t=trk?{highway:'track',tracktype:'grade'+(2+(i+j)%4)}:{highway:'unclassified',surface:'asphalt'};if((i*j)%11==3)t.motor_vehicle='no';
els.push({type:'way',id:id++,tags:t,geometry:[{lat:la(i),lon:lo(j)},{lat:la(a),lon:lo(b)}]})}
const R=[[50.88,4.66],[50.88,4.69],[50.90,4.69],[50.90,4.66],[50.88,4.66]].map(p=>({lat:p[0],lon:p[1]}));
els.push({type:'way',id:9999,tags:{leisure:'nature_reserve'},geometry:R});els.push({type:'node',id:1,lat:la(4),lon:lo(4),tags:{barrier:'bollard'}});
const o={from:[50.851,4.601],to:[50.93,4.735],km:30,mode:'stout',mud:false,nogo:[[la(8),lo(3)]],top:[[la(15),lo(5)]]};
for(const q of[o,{...o,to:o.from,km:25},{...o,mode:'braaf',km:18}]){const r=plan(els,q,()=>{},2500);
for(const m of r){let bad=0,d=0;m.pts.forEach((p,i)=>{if(i)d+=dist(m.pts[i-1],p);if(p[2]&&p[0]>50.8801&&p[0]<50.8999&&p[1]>4.6601&&p[1]<4.6899)bad++;if(dist(p,[la(4),lo(4)])<5)bad+=100;if(dist(p,[la(8),lo(3)])<5)bad+=1000});console.log(m.km.toFixed(1),(d/1e3).toFixed(1),m.off.toFixed(1),'top',m.tops,'fout',bad)}}

// voetwegen: enkel met opt.foot, nooit in park/reservaat of met verbod
const assert=require('assert'),{footOk}=require('./engine.js');
for(const [x,w] of[[{highway:'path'},1],[{highway:'footway'},0],[{highway:'footway',surface:'dirt'},1],[{highway:'path',motor_vehicle:'no'},0],[{highway:'path',vehicle:'no'},0],[{highway:'path',access:'private'},0],[{highway:'path',foot:'designated'},0],[{highway:'path',surface:'asphalt'},0],[{highway:'path',traffic_sign:'BE:C3'},0],[{highway:'steps'},0],[{highway:'cycleway'},0],[{highway:'path','mtb:scale':'5'},0]])assert.equal(!!footOk(x),!!w,JSON.stringify(x));
const L=(id,tags,...g)=>({type:'way',id,tags,geometry:g.map(q=>({lat:q[0],lon:q[1]}))}),A=[50.85,4.6],B=[50.85,4.63];
const base=[L(1,{highway:'unclassified'},A,[50.86,4.615],B)],pad=L(2,{highway:'path'},A,[50.85,4.615],B),q={from:A,to:B,km:6,mode:'stout',mud:false,nogo:[],top:[]};
const f=(e,o)=>plan(e,{...q,...o},()=>{},50)[0].foot;
assert(f([...base,pad],{foot:true})>2);assert.equal(f([...base,pad],{foot:false}),0);
assert.equal(f([...base,pad],{foot:true,nogo:[[50.85,4.615]]}),0);
for(const t of[{leisure:'park'},{leisure:'nature_reserve'},{amenity:'school'}])assert.equal(f([...base,pad,L(3,t,[50.849,4.61],[50.849,4.62],[50.851,4.62],[50.851,4.61],[50.849,4.61])],{foot:true}),0,JSON.stringify(t));
console.log('voetwegen ok');

// leuke stukken trekken de route aan, aan beide kanten getest
for(const la of[50.8472,50.8528]){const M=[la,4.615],um=[L(1,{highway:'unclassified'},A,[50.8528,4.615],B),L(2,{highway:'unclassified'},A,[50.8472,4.615],B)],lijn=Array.from({length:21},(_,j)=>[A[0]+(M[0]-A[0])*j/20,A[1]+(M[1]-A[1])*j/20]);
  assert(plan(um,{...q,nice:[lijn]},()=>{},50)[0].pts.some(p=>Math.abs(p[0]-la)<1e-6),'leuk stuk '+la)}
console.log('leuke stukken ok');

// ondergrond van een gpx: verhard, track, pad, geen weg; met 8 m gps-afwijking en een kruisende weg
const {surface,dist:dd}=require('./engine.js'),W4=[[{highway:'residential'},4.600,4.605],[{highway:'track'},4.605,4.610],[{highway:'path'},4.610,4.615]].map(([t,a,b],i)=>L(10+i,t,[50.85,a],[50.85,b]));
W4.push(L(20,{highway:'primary',surface:'asphalt'},[50.849,4.6075],[50.851,4.6075]));
const gp=Array.from({length:81},(_,i)=>[50.85+(i%2?7e-5:-7e-5),4.6+i*.00025]),sf=surface(W4,gp);
assert.equal([...new Set(sf.pts.slice(1).map(p=>p[2]))].join(),'0,1,2,3');
const len=p=>p.slice(1).reduce((s,q,i)=>s+dd(p[i],q),0);assert(Math.abs(len(sf.pts)-len(gp))<1);for(const v of[sf.off-sf.foot,sf.foot,sf.unk])assert(Math.abs(v*1000/len(gp)-.25)<.03,'ondergrond '+v);console.log('ondergrond ok');
