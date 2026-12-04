// คำนวณฝั่งเซิร์ฟเวอร์ — ตารางและน้ำหนักแต้มไม่ถูกส่งไปที่เบราว์เซอร์
import lunar from "lunar-javascript";
const { Solar } = lunar;

const SE = { 甲:0,乙:0,丙:1,丁:1,戊:2,己:2,庚:3,辛:3,壬:4,癸:4 };           // ก้าน → ธาตุ (0ไม้ 1ไฟ 2ดิน 3ทอง 4น้ำ)
const H  = { 子:"癸",丑:"己癸辛",寅:"甲丙戊",卯:"乙",辰:"戊乙癸",巳:"丙戊庚",午:"丁己",未:"己丁乙",申:"庚壬戊",酉:"辛",戌:"戊辛丁",亥:"壬甲" };
const W  = [[8],[5,3],[5,2,1]];
const PASS = 60;

function calc(y, m, d, h, mi) {
  const c = Solar.fromYmdHms(y, m, d, h ?? 12, h == null ? 0 : mi, 0).getLunar().getEightChar();   // ไม่ทราบเวลา = 12:00 เหมือนแอปเต็ม
  c.setSect(1);
  const P = [c.getYear(), c.getMonth(), c.getDay(), c.getTime()].slice(0, h == null ? 3 : 4);
  const s = [0, 0, 0, 0, 0];
  P.forEach((p, i) => {
    s[SE[p[0]]] += 5;
    [...H[p[1]]].forEach((g, k) => s[SE[g]] += W[H[p[1]].length - 1][k] * (i == 1 ? 2 : 1));
  });
  const t = s.reduce((a, b) => a + b), e = SE[P[2][0]];
  return { e, self: (s[e] + s[(e + 4) % 5]) / t * 100 };
}

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
const json = (o, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store", ...CORS } });

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  let b;
  try { b = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  const { y, m, d, mi } = b, h = b.h ?? null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (!int(y, 1900, 2100) || !int(m, 1, 12) || !int(d, 1, 31) || (h !== null && !int(h, 0, 23)) || !int(mi ?? 0, 0, 59)
      || dt.getUTCDate() !== d)
    return json({ error: "invalid date" }, 400);

  const r = calc(y, m, d, h, mi ?? 0), ok = r.self >= PASS;
  return json({ ok, e: r.e, need: ok ? 0 : +(PASS - r.self).toFixed(1) });   // ส่งแค่ผลสรุป
};

export const config = {
  path: "/api/check",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] }   // 30 ครั้ง/นาที/IP
};
