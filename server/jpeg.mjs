// A small baseline JPEG encoder (4:4:4, the standard Huffman tables) that gives the picture away in
// pieces: one per restart interval. src/card.js puts pieces of different pictures together.
const ZIGZAG = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const CHROMA = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, ...Array(32).fill(99)];
const hex = (s) => s.match(/../g).map((x) => parseInt(x, 16));
// [how many codes of each length 1-16, the values in order]
const DC_L = [[0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]];
const DC_C = [[0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]];
const AC_L = [[0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125], hex('01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa')];
const AC_C = [[0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 119], hex('0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(' ', ''))];

function codes([counts, values]) {
  const out = []; let code = 0, k = 0;
  counts.forEach((n, i) => { for (let j = 0; j < n; j++) out[values[k++]] = [code++, i + 1]; code <<= 1; });
  return out;
}
const COS = Array.from({ length: 8 }, (_, u) => Array.from({ length: 8 }, (_, x) => Math.cos((2 * x + 1) * u * Math.PI / 16) * (u ? 0.5 : Math.SQRT1_2 / 2)));

export function encoder(quality, width, height, interval) {
  const scale = quality < 50 ? 5000 / quality : 200 - 2 * quality;
  const quant = [LUMA, CHROMA].map((t) => t.map((q) => Math.min(255, Math.max(1, Math.floor((q * scale + 50) / 100)))));
  const dc = [DC_L, DC_C].map(codes), ac = [AC_L, AC_C].map(codes);
  const seg = (marker, bytes) => [0xff, marker, (bytes.length + 2) >> 8, (bytes.length + 2) & 255, ...bytes];
  const header = Uint8Array.from([0xff, 0xd8,
    ...seg(0xe0, [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xdb, [0, ...ZIGZAG.map((i) => quant[0][i]), 1, ...ZIGZAG.map((i) => quant[1][i])]),
    ...seg(0xc0, [8, height >> 8, height & 255, width >> 8, width & 255, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1]),
    ...seg(0xc4, [[0x00, DC_L], [0x10, AC_L], [0x01, DC_C], [0x11, AC_C]].flatMap(([id, [n, v]]) => [id, ...n, ...v])),
    ...seg(0xdd, [interval >> 8, interval & 255]),
    ...seg(0xda, [3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0])]);

  const block = new Float64Array(64), half = new Float64Array(64), z = new Int32Array(64);
  /** One piece: `interval` blocks from (x0, y0) of an RGB picture {data, width, channels}. */
  function piece(img, x0, y0) {
    const out = []; let acc = 0, bits = 0; const last = [0, 0, 0];
    const put = ([code, n]) => { for (let i = n - 1; i >= 0; i--) { acc = (acc << 1) | ((code >> i) & 1); if (++bits === 8) { out.push(acc); if (acc === 255) out.push(0); acc = 0; bits = 0; } } };
    const number = (v) => { const a = Math.abs(v), n = a ? 32 - Math.clz32(a) : 0; return [n, [v < 0 ? v + (1 << n) - 1 : v, n]]; };
    for (let b = 0; b < interval; b++) for (let c = 0; c < 3; c++) {
      const t = c ? 1 : 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        // rows below the picture repeat its last one
        const p = (Math.min(y0 + y, img.height - 1) * img.width + x0 + b * 8 + x) * img.channels, R = img.data[p], G = img.data[p + 1], B = img.data[p + 2];
        block[y * 8 + x] = c === 0 ? 0.299 * R + 0.587 * G + 0.114 * B - 128 : c === 1 ? -0.168736 * R - 0.331264 * G + 0.5 * B : 0.5 * R - 0.418688 * G - 0.081312 * B;
      }
      for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += block[y * 8 + x] * COS[u][x]; half[y * 8 + u] = s; }
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let y = 0; y < 8; y++) s += half[y * 8 + u] * COS[v][y]; block[v * 8 + u] = s; }
      for (let i = 0; i < 64; i++) z[i] = Math.round(block[ZIGZAG[i]] / quant[t][ZIGZAG[i]]);
      const [n, value] = number(z[0] - last[c]); last[c] = z[0];
      put(dc[t][n]); put(value);
      let zeros = 0;
      for (let i = 1; i < 64; i++) {
        if (!z[i]) { zeros++; continue; }
        while (zeros > 15) { put(ac[t][0xf0]); zeros -= 16; }
        const [m, v] = number(z[i]); put(ac[t][zeros * 16 + m]); put(v); zeros = 0;
      }
      if (zeros) put(ac[t][0]);
    }
    while (bits) put([1, 1]);
    return Uint8Array.from(out);
  }
  return { header, piece };
}
