"""Build a network-independent browser version. Python 3.9+ and esbuild CLI."""
from pathlib import Path
import base64, json, re, sys, subprocess

root=Path(__file__).resolve().parent
output=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'Vocal-Stage-v2.14.html'
esbuild=sys.argv[2] if len(sys.argv)>2 else 'esbuild'
def read(p): return (root/p).read_text('utf-8')
def encode(p): return base64.b64encode((root/p).read_bytes()).decode('ascii')
def safe(script):
    return re.sub(r'//# sourceMappingURL=.*','',script).replace('</script','<\\/script')
bundle=subprocess.check_output([esbuild,'src/main.js','--bundle','--alias:three=./vendor/three.module.js',
    '--format=esm','--minify','--legal-comments=inline'],cwd=root).decode('utf-8')
mime={
    '.glb':'model/gltf-binary', '.png':'image/png', '.webp':'image/webp',
    '.mp3':'audio/mpeg', '.wasm':'application/wasm', '.js':'text/javascript',
}
asset_paths=[root/'model/stage_mic.glb',root/'model/radiance.png']
for folder in ('media','models','draco'):
    asset_paths.extend(p for p in (root/folder).rglob('*') if p.is_file() and p.suffix in mime)
assets={}
for path in sorted(asset_paths):
    name=path.relative_to(root).as_posix()
    assets[name]=f'data:{mime[path.suffix]};base64,{encode(name)}'
def embed_fonts(css, prefix):
    return re.sub(prefix+r'fonts/([\w.-]+\.woff2)',lambda m:'data:font/woff2;base64,'+encode('fonts/'+m.group(1)),css)
tool_css=embed_fonts(read('instrument.css'),r'\./')
tool_html=read('instrument.html').replace('<link rel="stylesheet" href="./instrument.css">','<style>'+tool_css+'</style>')
tool_html=tool_html.replace('<script defer src="./instrument.js"></script>','<script>'+safe(read('instrument.js'))+'</script>')
bundle='globalThis.vocalStageInstrument='+json.dumps(tool_html,ensure_ascii=False).replace('<','\\u003c')+';\n'+bundle
bundle='globalThis.vocalStageAssets='+json.dumps(assets,separators=(',',':'))+';\n'+bundle
css=read('src/style.css')+'\n'+read('src/interface.css')
css=embed_fonts(css,r'\.\./')
html=read('index.html').replace('<link rel="stylesheet" href="./src/style.css">','<style>'+css+'</style>')
html=html.replace('  <link rel="stylesheet" href="./src/interface.css">\n','')
html=re.sub(r'<script type="importmap">.*?</script>','',html)
html=re.sub(r'<script src="\./(vendor/[^"]+)"></script>',lambda m:'<script>'+safe(read(m.group(1)))+'\n</script>',html)
html=html.replace('<script type="module" src="./src/main.js"></script>','<script type="module">'+safe(bundle)+'\n</script>')
licenses='\n'.join(read(p) for p in ['vendor/THREE-LICENSE.txt','vendor/Lenis-LICENSE.txt','fonts/OFL-Cormorant.txt','fonts/OFL-Manrope.txt'])
html=html.replace('</body>','<!--\n'+licenses.replace('--','—')+'\n-->\n</body>')
output.write_text(html,encoding='utf-8')
print(output,output.stat().st_size)
