// JioSaavn helper for the /api/addon endpoint.
// Pure-JS single DES (ECB) because Node's OpenSSL 3 no longer ships DES
// without the legacy provider. Same tables as the reference addon.

const IP = [
  58, 50, 42, 34, 26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4,
  62, 54, 46, 38, 30, 22, 14, 6, 64, 56, 48, 40, 32, 24, 16, 8,
  57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3,
  61, 53, 45, 37, 29, 21, 13, 5, 63, 55, 47, 39, 31, 23, 15, 7,
];

const FP = [
  40, 8, 48, 16, 56, 24, 64, 32, 39, 7, 47, 15, 55, 23, 63, 31,
  38, 6, 46, 14, 54, 22, 62, 30, 37, 5, 45, 13, 53, 21, 61, 29,
  36, 4, 44, 12, 52, 20, 60, 28, 35, 3, 43, 11, 51, 19, 59, 27,
  34, 2, 42, 10, 50, 18, 58, 26, 33, 1, 41, 9, 49, 17, 57, 25,
];

const PC1 = [
  57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18,
  10, 2, 59, 51, 43, 35, 27, 19, 11, 3, 60, 52, 44, 36,
  63, 55, 47, 39, 31, 23, 15, 7, 62, 54, 46, 38, 30, 22,
  14, 6, 61, 53, 45, 37, 29, 21, 13, 5, 28, 20, 12, 4,
];

const PC2 = [
  14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10,
  23, 19, 12, 4, 26, 8, 16, 7, 27, 20, 13, 2,
  41, 52, 31, 37, 47, 55, 30, 40, 51, 45, 33, 48,
  44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32,
];

const SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1];

const E = [
  32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9,
  8, 9, 10, 11, 12, 13, 12, 13, 14, 15, 16, 17,
  16, 17, 18, 19, 20, 21, 20, 21, 22, 23, 24, 25,
  24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1,
];

const P = [
  16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10,
  2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25,
];

const S = [
  [14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7, 0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8, 4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0, 15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13],
  [15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10, 3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10, 6, 9, 11, 5, 0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15, 13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9],
  [10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8, 13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1, 13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7, 1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12],
  [7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15, 13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9, 10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4, 3, 15, 0, 6, 10, 1, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14],
  [2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9, 14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6, 4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14, 11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3],
  [12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11, 10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8, 9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6, 4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13],
  [4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1, 13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6, 1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12],
  [13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7, 1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2, 7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8, 2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11],
];

function permute(src, table) {
  const out = new Array(table.length);
  for (let i = 0; i < table.length; i++) out[i] = src[table[i] - 1];
  return out;
}

function bytesToBits(bytes) {
  const bits = new Array(bytes.length * 8);
  let pos = 0;
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i];
    for (let b = 7; b >= 0; b--) bits[pos++] = (byte >> b) & 1;
  }
  return bits;
}

function bitsToBytes(bits) {
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
    bytes[i / 8] = byte;
  }
  return bytes;
}

function generateSubkeys(keyBytes) {
  const keyBits = permute(bytesToBits(keyBytes), PC1);
  let c = keyBits.slice(0, 28);
  let d = keyBits.slice(28, 56);
  const subkeys = [];
  for (let r = 0; r < 16; r++) {
    const shift = SHIFTS[r];
    c = c.slice(shift).concat(c.slice(0, shift));
    d = d.slice(shift).concat(d.slice(0, shift));
    subkeys.push(permute(c.concat(d), PC2));
  }
  return subkeys;
}

function desBlock(blockBits, subkeys) {
  const permuted = permute(blockBits, IP);
  let l = permuted.slice(0, 32);
  let r = permuted.slice(32, 64);
  const keys = [...subkeys].reverse();
  for (let round = 0; round < 16; round++) {
    const k = keys[round];
    const er = permute(r, E);
    const xored = er.map((bit, idx) => bit ^ k[idx]);
    const sOutput = [];
    for (let sIdx = 0; sIdx < 8; sIdx++) {
      const chunk = xored.slice(sIdx * 6, sIdx * 6 + 6);
      const row = (chunk[0] << 1) | chunk[5];
      const col = (chunk[1] << 3) | (chunk[2] << 2) | (chunk[3] << 1) | chunk[4];
      const val = S[sIdx][row * 16 + col];
      for (let b = 3; b >= 0; b--) sOutput.push((val >> b) & 1);
    }
    const f = permute(sOutput, P);
    const nextR = l.map((bit, idx) => bit ^ f[idx]);
    l = r;
    r = nextR;
  }
  return permute(r.concat(l), FP);
}

function decryptDesEcb(cipherBytes, keyBytes) {
  const subkeys = generateSubkeys(keyBytes);
  const out = [];
  for (let i = 0; i < cipherBytes.length; i += 8) {
    const block = cipherBytes.slice(i, i + 8);
    const dec = bitsToBytes(desBlock(bytesToBits(block), subkeys));
    for (let j = 0; j < dec.length; j++) out.push(dec[j]);
  }
  const padLen = out[out.length - 1];
  if (padLen >= 1 && padLen <= 8) {
    let valid = true;
    for (let p = out.length - padLen; p < out.length; p++) {
      if (out[p] !== padLen) valid = false;
    }
    if (valid) out.length -= padLen;
  }
  return new TextDecoder().decode(new Uint8Array(out));
}

const JIOSAAVN_KEY = new TextEncoder().encode("38346591");

export function decryptJioSaavnMediaUrl(encrypted) {
  if (!encrypted) return "";
  const binary = atob(String(encrypted).trim());
  const cipher = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) cipher[i] = binary.charCodeAt(i);
  return decryptDesEcb(cipher, JIOSAAVN_KEY).trim();
}

const API_URL = "https://www.jiosaavn.com/api.php";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

function decodeEntities(str) {
  if (!str) return "";
  return String(str)
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function formatArtwork(raw) {
  if (!raw) return undefined;
  return String(raw).replace(/150x150|50x50/, "500x500").replace(/^http:\/\//, "https://");
}

export function normalizeQuality(raw) {
  const q = String(raw || "").toLowerCase().trim();
  return q.includes("low") || q.includes("96") || q.includes("saver") ? "low" : "high";
}

function mediaUrlFor(song, quality) {
  const encrypted = song?.more_info?.encrypted_media_url;
  if (!encrypted) return undefined;
  try {
    const decrypted = decryptJioSaavnMediaUrl(encrypted);
    if (!decrypted) return undefined;
    return quality === "high" ? decrypted.replace("_96", "_320") : decrypted.replace("_320", "_96");
  } catch {
    return undefined;
  }
}

async function jioFetch(params) {
  const url = new URL(API_URL);
  for (const [key, value] of Object.entries(params)) url.searchParams.append(key, value);
  const res = await fetch(url.toString(), {
    headers: { "User-Agent": UA, Accept: "application/json, text/plain, */*" },
  });
  if (!res.ok) throw new Error(`JioSaavn HTTP ${res.status}`);
  return res.json();
}

export async function searchTracks(query, quality) {
  const q = String(query || "").trim();
  if (!q) return [];
  const data = await jioFetch({
    __call: "search.getResults",
    _format: "json",
    _marker: "0",
    api_version: "4",
    ctx: "web6dot0",
    p: "1",
    n: "20",
    q,
  });
  const results = Array.isArray(data?.results) ? data.results : [];
  return results.map((item) => {
    const primary = item?.more_info?.artistMap?.primary_artists?.map((a) => decodeEntities(a.name)).filter(Boolean) || [];
    const artist = primary.length
      ? primary.join(", ")
      : decodeEntities((item?.subtitle || "").split("-")[0] || item?.more_info?.music || "");
    const streamURL = mediaUrlFor(item, quality);
    const track = {
      id: String(item?.id || ""),
      title: decodeEntities(item?.title),
      artist: artist || "Unknown Artist",
      album: decodeEntities(item?.more_info?.album || "Single"),
      duration: parseFloat(item?.more_info?.duration || "0") || 0,
      format: "mp4",
      quality,
      audioQuality: quality,
      sampleRate: 44100,
    };
    const artworkURL = formatArtwork(item?.image);
    if (artworkURL) track.artworkURL = artworkURL;
    if (streamURL) track.streamURL = streamURL;
    return track;
  }).filter((track) => track.id && track.title);
}

export async function getStream(songId, quality) {
  const id = String(songId || "").trim();
  if (!id) return null;
  const data = await jioFetch({
    __call: "song.getDetails",
    _format: "json",
    _marker: "0",
    api_version: "4",
    ctx: "web6dot0",
    pids: id,
  });
  let song = null;
  if (Array.isArray(data?.songs) && data.songs.length) song = data.songs[0];
  else if (data?.[id]) song = data[id];
  else {
    const firstKey = Object.keys(data || {})[0];
    if (firstKey && data[firstKey]?.id) song = data[firstKey];
  }
  const url = song ? mediaUrlFor(song, quality) : undefined;
  if (!url) return null;
  return {
    url,
    directUrl: url,
    streamUrl: url,
    downloadUrl: url,
    format: "mp4",
    codec: "mp4a",
    quality,
    audioQuality: quality,
    bitrate: quality === "high" ? 320000 : 96000,
    sampleRate: 44100,
    encrypted: false,
  };
}
