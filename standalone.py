"""Bundle all required game assets into a file that works without a web server."""
from pathlib import Path
from base64 import b64encode
import re,sys
D=Path(__file__).resolve().parent/'dist'
def uri(name,mime):
    return 'data:'+mime+';base64,'+b64encode((D/name).read_bytes()).decode('ascii')
html=(D/'index.html').read_text(encoding="utf-8")
html=re.sub('<link rel="(manifest|apple-touch-icon)"[^>]+>', '', html)
html=html.replace('./icon-192.png',uri('icon-192.png','image/png'))
html=html.replace('<link rel="stylesheet" href="./ui.css">','<style>'+(D/'ui.css').read_text(encoding='utf-8')+'</style>')
for n in ('engine.js','art.js','app.js'):
    html=html.replace(f'<script src="./{n}"></script>','<script>'+(D/n).read_text(encoding='utf-8')+'</script>')
html=html.replace("if('serviceWorker' in navigator&&location.protocol!=='file:'){","if(false){")
for name,mime in [('castle.webp','image/webp'),('kingdom.webp','image/webp'),('bold.woff','font/woff'),('sea.mp3','audio/mpeg')]:
    html=html.replace('./'+name,uri(name,mime))
html=html.replace('/* offline */','')
Path(sys.argv[1] if len(sys.argv)>1 else 'TerritoryWars.html').write_text(html,encoding='utf-8')
