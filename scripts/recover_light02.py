"""Recover a Light 02 print using only Python, Pillow and the printed CRC.

Usage: python recover_light02.py page1.png page2.jpg 1234ABCD work.tlt
Use a flat, bright scan of each whole page including all four corner squares.
If punched, put dark paper behind the sheet. No network or OCR is used.
"""
import argparse
import json
import re
import zlib
from pathlib import Path

from PIL import Image, ImageOps


def corner(view, right, bottom):
    """Locate one solid 3 mm square in an outer corner of a scaled scan."""
    w, h = view.size
    x0, y0 = (w - 142 if right else 0), (h - 110 if bottom else 0)
    crop = view.crop((x0, y0, x0 + 142, y0 + 110))
    # A registration square covers about 0.9% of a corner.
    pixels = sorted(crop.tobytes())
    threshold = (pixels[len(pixels)//250] + pixels[len(pixels)//2])/2
    dark = {(i % 142, i // 142) for i, v in enumerate(crop.tobytes()) if v < threshold}
    candidates = []
    while dark:
        seed = dark.pop()
        queue = [seed]
        for x, y in queue:
            for q in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
                if q in dark:
                    dark.remove(q)
                    queue.append(q)
        xs, ys = zip(*queue)
        dx, dy = max(xs)-min(xs)+1, max(ys)-min(ys)+1
        if not (8 <= dx <= 20 and 8 <= dy <= 20 and .7 < dx / dy < 1.42):
            continue
        density = len(queue)/(dx*dy)
        if density < .72:
            continue
        cx = x0 + sum(xs)/len(xs) + .5
        cy = y0 + sum(ys)/len(ys) + .5
        candidates.append((abs(dx-12)+abs(dy-12)+10*(1-density), cx/w, cy/h))
    if not candidates:
        raise ValueError('Missing corner square. Keep all four marks and use a brighter, flatter scan.')
    _, x, y = min(candidates)
    return x, y, threshold


def projector(points):
    # Unit square to quadrilateral. Points are clockwise from the top left.
    (x0,y0),(x1,y1),(x2,y2),(x3,y3) = points
    ax, ay = x1-x2, y1-y2
    bx, by = x3-x2, y3-y2
    cx, cy = x0-x1+x2-x3, y0-y1+y2-y3
    det = ax*by-bx*ay
    if abs(det) < .4:
        raise ValueError('Invalid corner geometry')
    g, h = (cx*by-bx*cy)/det, (ax*cy-cx*ay)/det

    def project(x, y):
        u, v = (x-8)/281, (y-8)/193
        scale = 1+g*u+h*v
        return ((x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/scale,
                (y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/scale)
    return project


def read_page(path):
    with Image.open(path, formats=['PNG','JPEG']) as src:
        if src.width*src.height > 32_000_000:
            raise ValueError('Scan exceeds 32 megapixels')
        im = ImageOps.exif_transpose(src).convert('L')
    if im.height > im.width:
        im = im.transpose(Image.Transpose.ROTATE_90)
    if im.width < 1100 or im.height < 750:
        raise ValueError('Use a larger scan, preferably 200 dpi or higher')
    view = im.resize((1188,840), Image.Resampling.LANCZOS)
    marks = [corner(view,r,b) for r,b in ((0,0),(1,0),(1,1),(0,1))]
    xy = projector([(x,y) for x,y,_ in marks])
    t0,t1,t2,t3 = [t for _,_,t in marks]
    def dark(x,y):
        # A hollow dot has a 0.47 mm white centre. Sample a small cross.
        values = []
        for dx,dy in ((0,0),(-.14,0),(.14,0),(0,.14),(0,-.14)):
            u,v = xy(x+dx,y+dy)
            values.append(im.getpixel((int(u*im.width),int(v*im.height))))
        u,v = (x-8)/281,(y-8)/193
        threshold = (1-v)*((1-u)*t0+u*t1)+v*((1-u)*t3+u*t2)
        return sorted(values)[2] < threshold
    return dark


def read_bits(sample, points, orientation):
    result = bytearray()
    value = 0
    for index,(x,y) in enumerate(points):
        flag = sample(297-x if orientation & 1 else x, 209-y if orientation & 2 else y)
        value = (value << 1) | flag
        if index%8 == 7:
            result.append(value)
            value = 0
    return bytes(result)


def read_scans(paths, crc):
    if not re.fullmatch('[0-9A-Fa-f]{8}', crc):
        raise ValueError('Enter the eight printed CRC32 digits')
    score = [(31+5*x,51+6*y) for x in range(48) for y in range(15)]
    frames = [(23.25+68*(n%4)+3.1*x,47+76*(n//4)+3.1*y)
              for n in range(8) for y in range(16) for x in range(16)]
    pages = [read_page(path) for path in paths]
    target = int(crc,16)
    results = set()
    corrected = True
    corrections = {}
    probe = bytearray(346)
    base = zlib.crc32(probe)
    for i in range(2768):
        probe[i//8] = 128 >> (i%8)
        delta = base ^ zlib.crc32(probe)
        if delta in corrections:
            raise ValueError('Ambiguous single-bit correction')
        corrections[delta] = i
        probe[i//8] = 0
    for a,b in (pages,pages[::-1]):
        first = [read_bits(a,score,flip) for flip in range(4)]
        last = [read_bits(b,frames,flip) for flip in range(4)]
        for music in first:
            for film in last:
                data = music+film
                bit = corrections.get(target ^ zlib.crc32(data))
                if bit is not None:
                    fixed = bytearray(data)
                    fixed[bit//8] ^= 128 >> (bit%8)
                    data = bytes(fixed)
                if zlib.crc32(data) == target:
                    if bit is None:
                        corrected = False
                    results.add(data)
    if len(results)!=1:
        raise ValueError('No unique CRC match. Check the page pair, printed code and scan quality.')
    return results.pop(), corrected


def recover(paths, crc):
    return read_scans(paths, crc)[0]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pages', type=Path, nargs=2)
    parser.add_argument('crc32')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    try:
        if args.output.suffix.lower() != '.tlt':
            raise ValueError('Choose a new .tlt output file')
        data, corrected = read_scans(args.pages,args.crc32)
        with args.output.open('xb') as out:
            out.write(data)
        print(json.dumps(dict(bytes=len(data),crc32=args.crc32.upper(),corrected=corrected)))
    except (ValueError,OSError,Image.DecompressionBombError) as exc:
        parser.error(str(exc))
