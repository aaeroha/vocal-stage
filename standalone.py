"""Build a network-independent browser version. Python 3.9+ and esbuild CLI."""
from pathlib import Path
import base64, re, sys, subprocess

root=Path(__file__).resolve().parent
output=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'Vocal-Stage-v2.7.html'
esbuild=sys.argv[2] if len(sys.argv)>2 else 'esbuild'
def read(p): return (root/p).read_text('utf-8')
def encode(p): return base64.b64encode((root/p).read_bytes()).decode('ascii')
def safe(script):
    return re.sub(r'//# sourceMappingURL=.*','',script).replace('</script','<\\/script')
bundle=subprocess.check_output([esbuild,'src/main.js','--bundle','--alias:three=./vendor/three.module.js',
    '--format=esm','--minify','--legal-comments=inline'],cwd=root).decode('utf-8')
assert './model/stage_mic.glb' in bundle
bundle=bundle.replace('./model/stage_mic.glb','data:model/gltf-binary;base64,'+encode('model/stage_mic.glb'))
assert './model/radiance.png' in bundle
bundle=bundle.replace('./model/radiance.png','data:image/png;base64,'+encode('model/radiance.png'))
css=read('src/style.css')
css=re.sub(r'\.\./fonts/([\w.-]+\.woff2)',lambda m:'data:font/woff2;base64,'+encode('fonts/'+m.group(1)),css)
html=read('index.html').replace('<link rel="stylesheet" href="./src/style.css">','<style>'+css+'</style>')
html=re.sub(r'<script type="importmap">.*?</script>','',html)
html=re.sub(r'<script src="\./(vendor/[^"]+)"></script>',lambda m:'<script>'+safe(read(m.group(1)))+'\n</script>',html)
html=html.replace('<script type="module" src="./src/main.js"></script>','<script type="module">'+safe(bundle)+'\n</script>')
licenses='\n'.join(read(p) for p in ['vendor/THREE-LICENSE.txt','vendor/Lenis-LICENSE.txt','fonts/OFL-Cormorant.txt','fonts/OFL-Manrope.txt'])
html=html.replace('</body>','<!--\n'+licenses.replace('--','—')+'\n-->\n</body>')
output.write_text(html,encoding='utf-8')
print(output,output.stat().st_size)
