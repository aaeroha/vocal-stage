"""Bake touch lighting from the original materials. Python 3.9+, Playwright, Chrome."""
import base64
import gzip
import math
import os
import struct
import sys
import threading
import zlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
output = root / 'model/baked'
os.chdir(root)


def smooth(a, b, x):
    t = min(1, max(0, (x-a)/(b-a)))
    return t*t*(3-2*t)


def png(w, h, rgb):
    def chunk(tag, data):
        return struct.pack('>I', len(data))+tag+data+struct.pack('>I', zlib.crc32(tag+data))
    # PNG Sub filtering keeps the cumulative profile small and lossless.
    scanlines = bytearray()
    for i in range(0, len(rgb), w*3):
        row = rgb[i:i+w*3]
        scanlines.append(1)
        scanlines.extend(row[:3])
        scanlines.extend((x-y) & 255 for x,y in zip(row[3:], row))
    return (b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
            +chunk(b'IDAT', zlib.compress(scanlines, 9))+chunk(b'IEND', b''))


def profiles():
    # The first row contains the vertical falloffs and lens halo. Remaining
    # rows hold the integrated radial density up to each possible depth.
    rgb = bytearray(256*257*3)
    for j in range(256):
        f = j/255
        gain = .155+.178*math.exp(-3.2*f)
        upper = gain*smooth(0, .017, f)*(1-smooth(.75, 1.10, f))
        lower = gain*smooth(0, .006, f)*(1-smooth(.22, 1, f))
        r = f*.53
        halo = (.64*math.exp(-r*r*132)+.17*math.exp(-r*r*19))*(1-smooth(.31, .52, r))
        rgb[j*3:j*3+3] = bytes([round(upper*700), round(lower*700), round(halo*255)])
        total = 0
        for i in range(256):
            if i:
                r = math.hypot(f*1.7, ((i-.5)/255-.5)*3.4)
                total += (.56*math.exp(-1.5*r*r)+.44*(1-smooth(.48, 1.18, r)))*3.4/255
            v = round(total*32767)
            at = ((j+1)*256+i)*3
            rgb[at:at+3] = bytes([v >> 8, v & 255, 0])
    beam = png(256, 257, rgb)
    rgb = bytearray()
    for j in range(128):
        for i in range(128):
            r = math.hypot(i-63.5, j-63.5)/128
            base = .84*math.exp(-r*r*64)+.25*math.exp(-r*r*14)
            core = 2.1*(1-smooth(.033, .073, r))
            rgb.extend(round(255*(a*base+b*core)*(1-smooth(.41, .5, r))/4)
                       for a, b in zip((1, .61, .28), (1, .94, .78)))
    return {'Beam.png':beam, 'Bulbs.png':png(128, 128, rgb)}


class Local(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def render():
    only_hall = '--hall' in sys.argv
    maps = {} if only_hall else profiles()
    with ThreadingHTTPServer(('127.0.0.1', 0), Local) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel=os.getenv('STAGE_BROWSER', 'chrome'), headless=True,
                                     args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.route('**/bake.html', lambda route: route.fulfill(content_type='text/html', body=
                   '<script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script>'))
        page.goto(f'http://127.0.0.1:{server.server_port}/bake.html')
        data = page.evaluate("""async onlyHall=>{
          const {bakeHall}=await import('./tools/hall.js')
          const maps={}
          const save=(name,encoded)=>{maps[name]=encoded}
          await bakeHall(save)
          if(!onlyHall)await (await import('./tools/bake.js')).bake(save)
          return maps
        }""", only_hall)
        browser.close()
        server.shutdown()
    for name, encoded in data.items():
        raw = base64.b64decode(encoded)
        maps[name] = gzip.compress(raw, mtime=0) if name=='Props.gz' else raw
    output.mkdir(exist_ok=True)
    for name, buf in maps.items():
        (output/name).write_bytes(buf)
        print(name, len(buf))


if __name__ == '__main__':
    render()
