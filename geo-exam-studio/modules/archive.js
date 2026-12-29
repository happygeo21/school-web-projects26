// Local ZIP32, UTF-8 filenames, STORE. Input also accepts raw DEFLATE.
export const utf8 = (s) => new TextEncoder().encode(s);
const lookup = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let j = 0; j < 8; j++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});
export function crc(bytes) {
  let n = -1;
  for (const b of bytes) n = (n >>> 8) ^ lookup[(n ^ b) & 255];
  return (n ^ -1) >>> 0;
}
function pack(...fields) {
  const a = new Uint8Array(fields.length * 2);
  fields.forEach((n, i) => {
    a[2 * i] = n;
    a[2 * i + 1] = n >>> 8;
  });
  return a;
}
const long = (n) => [n, n >>> 16];
export function join(parts) {
  const out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
export function zip(entries) {
  let offset = 0,
    centralSize = 0;
  const body = [],
    directory = [];
  for (const [path, value] of entries) {
    const name = utf8(path),
      data = typeof value === "string" ? utf8(value) : value;
    const common = [
      20,
      2048,
      0,
      0,
      33,
      ...long(crc(data)),
      ...long(data.length),
      ...long(data.length),
      name.length,
      0,
    ];
    const head = pack(0x4b50, 0x0403, ...common);
    const record = pack(
      0x4b50,
      0x0201,
      20,
      ...common,
      0,
      0,
      0,
      0,
      0,
      ...long(offset),
    );
    body.push(head, name, data);
    directory.push(record, name);
    offset += head.length + name.length + data.length;
    centralSize += record.length + name.length;
  }
  const n = entries.length;
  if (n > 65534 || offset + centralSize > 0xffffffff)
    throw Error("묶음 용량 초과");
  return join([
    ...body,
    ...directory,
    pack(0x4b50, 0x0605, 0, 0, n, n, ...long(centralSize), ...long(offset), 0),
  ]);
}
export async function templateXML(file) {
  if (file.size > 32 * 1024 * 1024) throw Error("양식은 32MB까지 지원합니다.");
  const bytes = new Uint8Array(await file.arrayBuffer()),
    view = new DataView(bytes.buffer);
  const u16 = (p) => view.getUint16(p, true),
    u32 = (p) => view.getUint32(p, true);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let end = bytes.length - 22;
  while (end >= 0 && end >= bytes.length - 65557 && u32(end) !== 0x06054b50)
    end--;
  if (end < 0 || u32(end) !== 0x06054b50 || u16(end + 10) > 1000)
    throw Error("일반 HWPX 파일을 선택하세요.");
  let pos = u32(end + 16),
    sections = 0,
    xml;
  for (let n = 0; n < u16(end + 10); n++) {
    if (u32(pos) !== 0x02014b50) throw Error("ZIP 목록 오류");
    const path = decoder.decode(
      bytes.subarray(pos + 46, pos + 46 + u16(pos + 28)),
    );
    if (/^Contents\/section\d+\.xml$/.test(path)) sections++;
    if (path === "Contents/section0.xml") {
      const local = u32(pos + 42),
        method = u16(pos + 10),
        length = u32(pos + 24);
      if (
        xml ||
        u16(pos + 8) & 1 ||
        ![0, 8].includes(method) ||
        length > 6e6 ||
        u32(local) !== 0x04034b50
      )
        throw Error("암호화 또는 대용량 구역은 지원하지 않습니다.");
      const start = local + 30 + u16(local + 26) + u16(local + 28);
      let data = bytes.subarray(start, start + u32(pos + 20));
      if (method === 8) {
        const reader = new Blob([data])
          .stream()
          .pipeThrough(new DecompressionStream("deflate-raw"))
          .getReader();
        const result = new Uint8Array(length);
        let i = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (i + value.length > length) {
            await reader.cancel();
            throw Error("압축 크기 오류");
          }
          result.set(value, i);
          i += value.length;
        }
        if (i !== length) throw Error("구역 길이 오류");
        data = result;
      }
      if (length !== data.length || crc(data) !== u32(pos + 16))
        throw Error("구역 무결성 오류");
      xml = decoder.decode(data);
    }
    pos += 46 + u16(pos + 28) + u16(pos + 30) + u16(pos + 32);
  }
  if (!xml || /<!DOCTYPE|<!ENTITY/i.test(xml))
    throw Error("지원하지 않는 구역 XML입니다.");
  return { xml, sections };
}
