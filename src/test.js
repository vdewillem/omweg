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
