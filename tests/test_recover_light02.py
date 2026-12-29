"""Run from the repository root with python -B -m unittest discover -s tests."""
import io
import unittest
import zlib

from PIL import Image, ImageDraw, ImageFilter, ImageOps
from scripts.recover_light02 import recover, read_scans


def sheet(data, page):
    im = Image.new('L', (1782,1260), 'white')
    draw = ImageDraw.Draw(im)
    for x in [8,289]:
        for y in [8,201]:
            draw.rectangle((6*x-9,6*y-9,6*x+8,6*y+8),fill=20)
    dots = ''.join(f'{v:08b}' for v in data)
    for i,value in enumerate(dots):
        if page == 1:
            col, row = divmod(i,15)
            x, y = 31+5*col, 51+6*row
        else:
            frame, cell = divmod(i,256)
            row, col = divmod(cell,16)
            x, y = 23.25+68*(frame%4)+3.1*col,47+76*(frame//4)+3.1*row
        r = 5.8 if value=='1' else 3.2
        draw.ellipse((x*6-r,y*6-r,x*6+r,y*6+r),fill=25 if value=='1' else 255,outline=150)
    return im


def compressed(im):
    buf = io.BytesIO()
    im.save(buf,'JPEG',quality=80)
    buf.seek(0)
    return buf


class RecoveryTest(unittest.TestCase):
    def setUp(self):
        self.data = bytes((i*97+11)%256 for i in range(346))
        self.crc = f'{zlib.crc32(self.data):08X}'
        self.a = sheet(self.data[:90],1)
        self.b = sheet(self.data[90:],2)

    def test_rotated_reordered_compressed_pair(self):
        first = self.b.transpose(Image.Transpose.ROTATE_90)
        last = self.a.rotate(181,expand=True,fillcolor=255)
        last = ImageOps.expand(last,12,fill=255).filter(ImageFilter.GaussianBlur(.7))
        self.assertEqual(recover([compressed(first),compressed(last)],self.crc),self.data)

    def test_silent_and_empty_does_not_make_orientation_ambiguous(self):
        raw = bytes(346)
        pages = [compressed(sheet(raw[:90],1)),compressed(sheet(raw[90:],2))]
        self.assertEqual(recover(pages,f'{zlib.crc32(raw):08X}'),raw)

    def test_mirrored_faint_and_single_bit_repair(self):
        changed = bytearray(self.data)
        changed[-1] ^= 1
        a = ImageOps.mirror(self.a).point(lambda v: 160+v*.32)
        b = ImageOps.flip(sheet(changed[90:],2)).point(lambda v: 20+v*.46)
        self.assertEqual(read_scans([compressed(b),compressed(a)],self.crc),(self.data,True))

    def test_rejects_bad_pairs_edited_punch_and_incomplete_registration(self):
        for a,b,crc in [(self.a,self.b,'1234ABCD'),(self.a,self.a,self.crc),
                        (self.a.crop((100,100,1782,1260)),self.b,self.crc)]:
            with self.assertRaises(ValueError):
                recover([compressed(a),compressed(b)],crc)
        ImageDraw.Draw(self.a).ellipse((180,300,192,312),fill=0)
        self.assertEqual(recover([compressed(self.a),compressed(self.b)],self.crc),self.data)
        ImageDraw.Draw(self.a).ellipse((180,336,192,348),fill=0)
        with self.assertRaises(ValueError):
            recover([compressed(self.a),compressed(self.b)],self.crc)
