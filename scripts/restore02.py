"""A standalone reader for the Light02Archive.read(address) ABI result.

Python 3.10+ standard library only. No wallet, RPC endpoint or original files.
Usage: python restore02.py response.hex new-output-directory
"""
import argparse
from array import array
import hashlib
import math
from pathlib import Path
import re
import sys
import wave


def parse(data):
    text = data.strip()
    if not re.fullmatch(rb'0[xX][0-9a-fA-F]{832}',text):
        raise ValueError('Expected a single 416-byte hex result')
    payload = bytes.fromhex(text[2:].decode('ascii'))
    if int.from_bytes(payload[:32],'big') != 32 or int.from_bytes(payload[32:64],'big') != 346:
        raise ValueError('Unexpected ABI offset or length')
    if any(payload[-6:]):
        raise ValueError('Unexpected ABI padding')
    return payload[64:-6]


def restore(source, folder):
    with source.open('rb') as stream:
        data = stream.read(4097)
    if len(data)>4096:
        raise ValueError('Expected one hex response')
    raw = parse(data)
    folder.mkdir(exist_ok=False)
    (folder/'work.tlt').write_bytes(raw)
    prefix = b'TLT2'+raw
    (folder/'work.tl2').write_bytes(prefix+hashlib.sha256(prefix).digest())
    notes = 'C6 B5 A5 G5 F5 E5 D5 C5 B4 A4 G4 F4 E4 D4 C4'.split()
    semitones = [15,14,12,10,8,7,5,3,2,0,-2,-4,-5,-7,-9]
    score = ''.join(f'{byte:08b}' for byte in raw[:90])
    rate = 22050
    audio = array('d',[0])*int(12*rate)
    lines = ['step,start_ms,pitches']
    for column in range(48):
        keys = [k for k in range(15) if score[15*column+k]=='1']
        chord = ' '.join(notes[k] for k in keys)
        lines.append(f'{column+1},{250*column},{chord}')
        start = round(column*rate/4)
        for k in keys:
            freq = 440*2**(semitones[k]/12)
            for i in range(min(rate,len(audio)-start)):
                t = i/rate
                envelope = min(1,t*160)*math.exp(-6*t)*min(1,(len(audio)-start-i)/200)
                audio[start+i] += math.sin(2*math.pi*freq*t)*envelope/len(keys)
    (folder/'score.csv').write_text('\n'.join(lines)+'\n',encoding='ascii')
    samples = array('h',(int(15000*value) for value in audio))
    if sys.byteorder!='little':
        samples.byteswap()
    with wave.open(str(folder/'sound.wav'),'wb') as out:
        out.setparams((1,2,rate,0,'NONE',''))
        out.writeframes(samples.tobytes())
    for n in range(8):
        pixels = raw[90+n*32:122+n*32]
        # PBM uses 1 for black. The print uses 1 for a lit, punched dot.
        (folder/f'frame-{n+1:02}.pbm').write_bytes(b'P4\n16 16\n'+bytes(b^255 for b in pixels))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('folder',type=Path)
    args=parser.parse_args()
    try:
        restore(args.source,args.folder)
    except (OSError,ValueError) as exc:
        parser.error(str(exc))
