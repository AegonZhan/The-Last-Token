from pathlib import Path
import hashlib
import tempfile
import unittest
import wave

from scripts.restore02 import parse, restore


def response(raw):
    payload = (32).to_bytes(32, 'big') + (346).to_bytes(32, 'big') + raw + bytes(6)
    return b'0x' + payload.hex().encode('ascii')


class ArchiveReader(unittest.TestCase):
    def test_invalid_framing(self):
        good = response(bytes(346))
        self.assertEqual(parse(good.upper()+b'\r\n'), bytes(346))
        for bad in (good[2:], good[:-1], good+b'aa', good[:-1]+b'1', good.replace(b'20',b'40'),
                    good.replace(b'15a',b'159'), b'\xef\xbb\xbf'+good):
            with self.assertRaises(ValueError):
                parse(bad)

    def test_first_last_and_silence(self):
        raw = bytearray(346)
        raw[0],raw[1],raw[89] = 128,2,1
        raw[90],raw[-1] = 128,1
        for data in (raw, bytes(346)):
            with tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                source = root/'response.hex'
                source.write_bytes(response(data))
                dest = root/'restored'
                restore(source,dest)
                with self.assertRaises(FileExistsError):
                    restore(source,dest)
                self.assertEqual((dest/'work.tlt').read_bytes(), data)
                prefix = b'TLT2'+data
                self.assertEqual((dest/'work.tl2').read_bytes(), prefix+hashlib.sha256(prefix).digest())
                score = (dest/'score.csv').read_text().splitlines()
                self.assertEqual(len(score),49)
                self.assertEqual(score[1], '1,0,'+('C6 C4' if any(data) else ''))
                self.assertEqual(score[-1], '48,11750,'+('C4' if any(data) else ''))
                for i in range(8):
                    frame = (dest/f'frame-{i+1:02}.pbm').read_bytes()
                    self.assertEqual(frame,b'P4\n16 16\n'+bytes(255-v for v in data[90+32*i:122+32*i]))
                with wave.open(str(dest/'sound.wav'),'rb') as sound:
                    self.assertEqual(sound.getparams()[:4], (1,2,22050,264600))
                    self.assertEqual(any(sound.readframes(264600)),any(data))
