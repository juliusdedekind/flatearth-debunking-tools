"""Make an offline single-file edition. Uses the Python standard library."""
from pathlib import Path
from base64 import b64encode
import re
root=Path(__file__).resolve().parent.parent
def read(name):return (root/name).read_text(encoding='utf-8')
def url(name,mime):
    return 'data:'+mime+';base64,'+b64encode((root/name).read_bytes()).decode('ascii')
doc=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
doc=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>\n'+read(m[1])+'\n</script>',doc)
for name,mime in [('assets/mark.svg','image/svg+xml'),('assets/ISS029-E-31270.jpg','image/jpeg'),('assets/flight.mp4','video/mp4')]:
    doc=doc.replace(name,url(name,mime))
out=root/'Sunlight and Shadow.html'
out.write_text(doc,encoding='utf-8')
print(out,out.stat().st_size)
