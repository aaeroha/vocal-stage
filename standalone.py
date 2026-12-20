"""Build the offline HTML with Python 3.9+ and the esbuild CLI."""
from pathlib import Path
import base64
import re
import subprocess
import sys

root = Path(__file__).resolve().parent
output = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'Vocal-Stage-v2.26.html'
esbuild = sys.argv[2] if len(sys.argv) > 2 else 'esbuild'


def read(path):
    return (root / path).read_text('utf-8')


def encode(path):
    return base64.b64encode((root / path).read_bytes()).decode('ascii')


def safe(script):
    return re.sub(r'//# sourceMappingURL=.*', '', script).replace('</script', '<\\/script')


def bundle(path, *options):
    return subprocess.check_output([
        esbuild, path, '--bundle', '--alias:three=./vendor/three.module.js',
        '--format=esm', '--minify', '--legal-comments=inline', *options,
    ], cwd=root).decode('utf-8')


def embedded(identifier, content):
    return f'<script type="text/plain" id="{identifier}">{safe(content)}</script>'


def embed_fonts(css, prefix):
    return re.sub(
        prefix + r'fonts/([\w.-]+\.woff2)',
        lambda match: 'data:font/woff2;base64,' + encode('fonts/' + match.group(1)),
        css,
    )


mime = {
    '.glb': 'model/gltf-binary', '.gz': 'application/gzip', '.webp': 'image/webp',
    '.png': 'image/png', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.js': 'text/javascript',
}
asset_paths = [root / 'model/stage_mic.glb.gz', root / 'model/stage_lod.gz', root / 'model/radiance.webp']
for name in ['Apron.webp', 'Beam.png', 'Bulbs.png', 'Floor.webp', 'Drivers.webp', 'Gallery.webp', 'Hall.webp',
             'Props.gz', 'Valance.webp', 'Velvet.webp', 'Wire.webp']:
    asset_paths.append(root / 'model/baked' / name)
brand_images = ('media/favicon.png', 'media/vocal-mark.png')


def embed_brand(html):
    for image in brand_images:
        html = html.replace('./' + image, 'data:image/png;base64,' + encode(image))
    return html


for folder in ('media', 'models', 'draco'):
    asset_paths.extend(p for p in (root / folder).rglob('*') if p.is_file() and p.suffix in mime
                       and p.relative_to(root).as_posix() not in brand_images)

payload = []
for path in sorted(asset_paths):
    name = path.relative_to(root).as_posix()
    payload.append(embedded('asset:' + name, f'data:{mime[path.suffix]};base64,{encode(name)}'))

tool_css = embed_fonts(read('instrument.css'), r'\./')
tool_html = embed_brand(read('instrument.html')).replace(
    '<link rel="stylesheet" href="./instrument.css">', '<style>' + tool_css + '</style>',
).replace('<script defer src="./instrument.js"></script>', '<!-- instrument entry -->')
payload.append(embedded('instrument:shell', tool_html))
for tool in ('piano', 'test', 'anatomy'):
    payload.append(embedded('instrument:' + tool, read(f'instruments/runtime/{tool}.js')))

payload.append(embedded('stage:scene', bundle('src/scene.js')))
bootstrap = """
const embedded=id=>document.getElementById(id)?.textContent
globalThis.vocalStageAssets=new Proxy(Object.create(null),{
  get:(_,path)=>embedded('asset:'+path)
})
globalThis.vocalStageLoadScene=async()=>{
  const url=URL.createObjectURL(new Blob([embedded('stage:scene')],{type:'text/javascript'}))
  try{return await import(url)}
  finally{URL.revokeObjectURL(url)}
}
globalThis.vocalStageInstrument=tool=>embedded('instrument:shell').replace(
  '<!-- instrument entry -->',
  ()=>'<script>'+embedded('instrument:'+tool)+'</'+'script>'
)
"""
css = embed_fonts(read('src/style.css') + '\n' + read('src/interface.css'), r'\.\./')
html = embed_brand(read('index.html')).replace(
    '<link rel="stylesheet" href="./src/style.css">', '<style>' + css + '</style>',
).replace('  <link rel="stylesheet" href="./src/interface.css">\n', '')
html = re.sub(r'<script type="importmap">.*?</script>', '', html)
libraries = []


def collect_library(match):
    libraries.append('<script>' + safe(read(match.group(1))) + '</script>')
    return ''


html = re.sub(r'<script defer src="\./(vendor/[^"]+)"></script>', collect_library, html)
main = bundle('src/main.js', '--external:./scene.js')
html = html.replace(
    '<script type="module" src="./src/main.js"></script>',
    '\n'.join(libraries + ['<script type="module">\n' + safe(bootstrap + main) + '\n</script>'] + payload),
)
licenses = '\n'.join(read(path) for path in [
    'vendor/THREE-LICENSE.txt', 'vendor/Lenis-LICENSE.txt',
    'fonts/OFL-Cormorant.txt', 'fonts/OFL-Manrope.txt',
])
html = html.replace('</body>\n</html>', '<!--\n' + licenses.replace('--', '—') + '\n-->\n</body>\n</html>')
output.write_text(html, encoding='utf-8')
print(output, output.stat().st_size)
