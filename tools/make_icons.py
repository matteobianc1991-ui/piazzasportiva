#!/usr/bin/env python3
"""Genera le icone PNG originali PiazzaSportiva (solo libreria standard).

Il connettore GitHub usato per le release accetta file di testo: le icone PNG
vengono generate da questo script in GitHub Actions e committate sul branch.
Uso: python3 tools/make_icons.py
"""
import os, struct, zlib

# Font bitmap 5x7 per le lettere P e S
GLYPHS = {
    "P": ["11110","10001","10001","11110","10000","10000","10000"],
    "S": ["01111","10000","10000","01110","00001","00001","11110"],
}
BLACK = (20, 20, 20); YELLOW = (255, 219, 39)

def png_bytes(size, maskable=False):
    pad = int(size * (0.18 if maskable else 0.08))
    skew = int(size * 0.06)
    rows = []
    # area lettere: due glifi 5x7 con 1 colonna di spazio
    scale = max(1, int(size * 0.42 / 7))
    text_w = 11 * scale; text_h = 7 * scale
    tx = (size - text_w) // 2; ty = (size - text_h) // 2
    def letter_on(x, y):
        if not (tx <= x < tx + text_w and ty <= y < ty + text_h):
            return False
        col = (x - tx) // scale; row = (y - ty) // scale
        if col == 5:
            return False
        glyph = GLYPHS["P"] if col < 5 else GLYPHS["S"]
        return glyph[row][col if col < 5 else col - 6] == "1"
    for y in range(size):
        row = bytearray()
        # parallelogramma giallo con skew orizzontale
        t = (y - pad) / max(1, (size - 2 * pad))
        left = pad + skew * (1 - t) if pad <= y < size - pad else None
        right = size - pad - skew * t if pad <= y < size - pad else None
        for x in range(size):
            if left is not None and left <= x < right:
                px = BLACK if letter_on(x, y) else YELLOW
            else:
                px = BLACK
            row += bytes(px)
        rows.append(b"\x00" + bytes(row))
    raw = b"".join(rows)
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")

def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
    os.makedirs(out, exist_ok=True)
    for name, size, maskable in [("icon-192.png",192,False),("icon-512.png",512,False),
                                  ("maskable-512.png",512,True),("apple-touch-icon.png",180,False)]:
        with open(os.path.join(out, name), "wb") as f:
            f.write(png_bytes(size, maskable))
        print("generata", name)

if __name__ == "__main__":
    main()
