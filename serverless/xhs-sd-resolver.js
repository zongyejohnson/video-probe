/**
 * 无状态双通道中转函数（零依赖、绝不记录或存储任何用户 Key）。
 * - GET ?url=... : 小红书标清 MP4 直链解析
 * - POST         : 转发 SnapAny OpenAPI 视频解析请求
 * 兼容 Cloudflare Workers (export default { fetch }) 与 Vercel / 通用 Node serverless。
 */

const XHS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

const SNAPANY_ENDPOINT = 'https://api-cn.snapany.com/openapi/v1/extract/post';
const ALLOWED_HOSTS = new Set(['xhslink.cn', 'xhslink.com', 'xiaohongshu.com']);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json; charset=utf-8',
};

function isAllowedXhsUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return Array.from(ALLOWED_HOSTS).some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

function isValidHttpUrl(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function extractSdFromHtml(html) {
  let title = '';
  const tMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (tMatch) title = tMatch[1].replace(/\s*-\s*小红书\s*$/, '').trim();

  let sdRaw = '';
  const stateMatch = html.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\})\s*<\/script>/);
  if (stateMatch) {
    try {
      const state = JSON.parse(stateMatch[1].replace(/:\s*undefined\b/g, ': null'));
      const noteData =
        state?.noteData?.data?.noteData ||
        Object.values(state?.note?.noteDetailMap || {})[0]?.note ||
        {};
      if (typeof noteData.title === 'string' && noteData.title.trim()) {
        title = noteData.title.trim();
      }
      const stream = noteData?.video?.media?.stream || {};
      sdRaw = stream?.h264?.[0]?.masterUrl || stream?.h265?.[0]?.masterUrl || '';
    } catch {}
  }

  if (!sdRaw) {
    const m = html.match(/https?:\\?\/\\?\/sns-video-[a-z0-9-]+\.xhscdn\.com\/stream\/[^"'\\\s<>]+/);
    if (m) sdRaw = m[0];
  }
  if (!sdRaw) return null;

  const cleaned = sdRaw.replace(/\\u002F/g, '/').replace(/\\\//g, '/').trim();
  const parsed = new URL(cleaned);
  if (!parsed.pathname.includes('/stream/')) return null;
  return { sdUrl: `https://sns-video-bd.xhscdn.com${parsed.pathname}`, title };
}

async function resolveTarget(targetUrl) {
  if (!targetUrl || !isAllowedXhsUrl(targetUrl)) {
    return { status: 400, body: { ok: false, error: '仅支持小红书链接' } };
  }
  const resp = await fetch(targetUrl, { headers: { 'User-Agent': XHS_UA }, redirect: 'follow' });
  if (!resp.ok) {
    return { status: 502, body: { ok: false, error: `上游返回 HTTP ${resp.status}` } };
  }
  const html = await resp.text();
  const data = extractSdFromHtml(html);
  if (!data) {
    return { status: 404, body: { ok: false, error: '未在页面中找到标清视频流' } };
  }
  return { status: 200, body: { ok: true, ...data } };
}

async function forwardSnapany(authHeader, body) {
  const auth = String(authHeader || '').trim();
  if (!/^Bearer\s+sk_snapany_[A-Za-z0-9_-]{8,}$/.test(auth)) {
    return { status: 401, body: { ok: false, error: '请提供有效的 SnapAny API Key（以 sk_snapany_ 开头）' } };
  }
  const targetUrl = typeof body?.url === 'string' ? body.url.trim() : '';
  if (!targetUrl || !isValidHttpUrl(targetUrl)) {
    return { status: 400, body: { ok: false, error: '请提供有效的 http/https 视频链接' } };
  }
  const resp = await fetch(SNAPANY_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: auth,
      'Content-Type': 'application/json',
      'User-Agent': 'video-probe-proxy/2.0',
    },
    body: JSON.stringify({ url: targetUrl }),
  });
  const text = await resp.text();
  try {
    return { status: resp.status, body: JSON.parse(text) };
  } catch {
    return { status: 502, body: { ok: false, error: `上游返回非 JSON（HTTP ${resp.status}）` } };
  }
}

// Cloudflare Worker 入口
export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
    if (request.method === 'POST') {
      let body = null;
      try {
        body = await request.json();
      } catch {}
      const result = await forwardSnapany(request.headers.get('Authorization'), body);
      return new Response(JSON.stringify(result.body), { status: result.status, headers: CORS_HEADERS });
    }
    const reqUrl = new URL(request.url);
    const result = await resolveTarget(reqUrl.searchParams.get('url') || '');
    return new Response(JSON.stringify(result.body), { status: result.status, headers: CORS_HEADERS });
  },
};

// Vercel / Node Serverless 兼容入口
export async function handler(req, res) {
  Object.entries(CORS_HEADERS).forEach(([k, v]) => res.setHeader(k, v));
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const result = await forwardSnapany(req.headers?.authorization, body);
    return res.status(result.status).json(result.body);
  }
  const target = req.query?.url || new URL(req.url, 'http://localhost').searchParams.get('url') || '';
  const result = await resolveTarget(target);
  return res.status(result.status).json(result.body);
}
