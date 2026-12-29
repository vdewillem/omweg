import os,re,base64
from PIL import Image,ImageDraw
os.makedirs('./',exist_ok=True)
h=open('src/ui.html').read();r=lambda p:open(p).read()
h=h.replace('/*LEAFLETCSS*/',re.sub(r'url\(images/([^)]+)\)',lambda m:'url(data:image/png;base64,'+base64.b64encode(open('src/leaflet/images/'+m[1],'rb').read()).decode()+')',r('src/leaflet/leaflet.css'))).replace('/*LEAFLETJS*/',r('src/leaflet/leaflet.js').replace('//# sourceMappingURL=leaflet.js.map','')).replace('/*LOG*/',r('src/log.js')).replace('/*ENGINE*/',r('src/engine.js'))
open('./index.html','w').write(h)
for f in('sw.js','manifest.json','qr.js'):open('./'+f,'w').write(r('src/'+f))
i=Image.new('RGB',(512,512),'#1c2321');d=ImageDraw.Draw(i);d.line([(90,410),(190,250),(270,320),(420,110)],fill='#ff6a13',width=44,joint='curve')
for x,y in((90,410),(420,110)):d.ellipse([x-38,y-38,x+38,y+38],fill='#f3f1e8')
i.save('./icon.png')
