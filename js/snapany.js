/**
 * SnapAny 视频/图集/音频解析与下载前端模块。
 * 支持微信视频号、小红书、B站、抖音、快手及海外主流平台。
 */

import { parseShareInput, detectPlatform } from './alapi.js?v=2.0.0';

export function isValidSnapanyKey(key) {
  return typeof key === 'string' && /^sk_snapany_[A-Za-z0-9_-]{8,}$/.test(key.trim());
}

export function looksLikeSnapanyKey(key) {
  return typeof key === 'string' && key.trim().toLowerCase().startsWith('sk_snapany_');
}

function translateQualityLabel(rawLabel, qualityNum) {
  const raw = String(rawLabel || '').trim();
  const lower = raw.toLowerCase();
  if (lower === 'original' || qualityNum === 9999) return '原画无水印';
  if (lower === 'normal') return '标清省流版';
  if (/^\d{3,4}p$/i.test(raw)) return raw.toUpperCase();
  if (raw) return raw;
  if (qualityNum) return `${qualityNum}P`;
  return '默认画质';
}

export function explainSnapanyError(status, payload) {
  const code = payload?.code || payload?.error_code || status;
  const msg = payload?.error || payload?.message || payload?.msg || '';
  if (status === 401 || /unauthorized|invalid.*key|api key/i.test(msg)) {
    return '下载视频 Key 无效或格式不对，请检查是不是以 sk_snapany_ 开头。';
  }
  if (status === 402 || /credit|balance|insufficient|额度|积分/i.test(msg)) {
    return 'SnapAny 免费积分已用完（新号送 50 积分），请到控制台查看余额或按需补充。';
  }
  if (status === 429 || /rate_limit|too many/i.test(msg)) {
    return '请求太频繁了，稍等几秒再试。';
  }
  if (status === 403 && /禁止/.test(msg)) {
    return msg;
  }
  if (status === 404 || /not found|unavailable|private|私密/i.test(msg)) {
    return '这条视频可能已删除、设为私密或暂不支持解析。';
  }
  return msg ? `${msg}（HTTP ${code}）` : `解析失败（HTTP ${code}），请稍后重试。`;
}

function normalizeMediaResponse(raw, parsed) {
  const data = raw?.data && typeof raw.data === 'object' ? raw.data : raw || {};
  const medias = Array.isArray(data.medias) ? data.medias : [];

  const videos = [];
  const audios = [];
  const images = [];
  let cover = data.cover || data.thumbnail || '';
  let duration = Number(data.duration) || 0;

  for (const media of medias) {
    if (!media || typeof media !== 'object') continue;
    const mtype = String(media.media_type || media.type || '').toLowerCase();
    if (!cover && media.preview_url) cover = media.preview_url;
    if (!duration && Number(media.duration) > 0) duration = Number(media.duration);

    if (mtype === 'image' || mtype === 'photo') {
      const imgUrl = media.resource_url || media.url;
      if (imgUrl) {
        images.push({
          url: imgUrl,
          previewUrl: media.preview_url || imgUrl,
          headers: media.headers || null,
        });
      }
      continue;
    }

    if (mtype === 'audio') {
      const audioUrl = media.resource_url || media.url;
      if (audioUrl) {
        audios.push({
          label: '纯音频 MP3',
          url: audioUrl,
          ext: 'mp3',
          headers: media.headers || null,
        });
      }
      continue;
    }

    // 默认按 video 处理
    const variants = Array.isArray(media.variants) ? media.variants : [];
    const seenUrls = new Set();

    if (variants.length > 0) {
      for (const v of variants) {
        if (!v || typeof v !== 'object') continue;
        const vurl = v.resource_url || v.url || media.resource_url;
        if (!vurl || seenUrls.has(vurl)) continue;
        seenUrls.add(vurl);
        videos.push({
          label: translateQualityLabel(v.quality_label || v.label, v.quality),
          rawLabel: v.quality_label || v.label || '',
          quality: Number(v.quality) || 0,
          url: vurl,
          ext: v.video_ext || v.ext || 'mp4',
          headers: v.headers || media.headers || null,
        });
      }
    }

    const fallbackUrl = media.resource_url || media.url;
    if (fallbackUrl && !seenUrls.has(fallbackUrl)) {
      seenUrls.add(fallbackUrl);
      videos.unshift({
        label: videos.length > 0 ? '推荐直链' : '高清无水印',
        rawLabel: 'default',
        quality: 9999,
        url: fallbackUrl,
        ext: media.ext || 'mp4',
        headers: media.headers || null,
      });
    }
  }

  // 按清晰度从高到低排序（若有多个档位）
  videos.sort((a, b) => (b.quality || 0) - (a.quality || 0));

  const titleCandidate = (data.title || '').trim() || (data.text || '').split('\n')[0].trim() || '（无标题）';
  const platform = parsed?.platform || detectPlatform(data.post_url || '');

  return {
    id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    kind: 'video',
    platformId: platform.id,
    platformLabel: platform.label,
    badgeClass: platform.badgeClass,
    sourceUrl: parsed?.url || data.post_url || '',
    title: titleCandidate,
    text: (data.text || '').trim(),
    author: data.author?.display_name || data.author?.username || '',
    cover,
    duration,
    videos,
    audios,
    images,
    createdAt: Date.now(),
  };
}

export async function extractVideoMedia({ apiKey, rawInput, proxyUrl, signal }) {
  const parsed = parseShareInput(rawInput);
  if (!parsed) {
    throw new Error('未能识别出有效的视频链接，请确认包含 http:// 或 https://。');
  }

  const endpoint = String(proxyUrl || '').trim();
  if (!endpoint) {
    throw new Error('未配置视频解析代理地址，请在设置中检查高级选项。');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({ url: parsed.url }),
      signal: controller.signal,
    });

    const text = await resp.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`解析服务返回异常（HTTP ${resp.status}）`);
    }

    if (!resp.ok) {
      throw new Error(explainSnapanyError(resp.status, json));
    }

    const record = normalizeMediaResponse(json, parsed);
    if (record.videos.length === 0 && record.images.length === 0 && record.audios.length === 0) {
      throw new Error('解析成功，但未在作品中找到可下载的视频或图片。');
    }
    return record;
  } catch (err) {
    if (err?.name === 'AbortError') {
      if (signal?.aborted) throw new Error('已取消本次解析。');
      throw new Error('解析超时，请稍后再试一次。');
    }
    if (/failed to fetch|load failed|networkerror/i.test(String(err?.message || ''))) {
      throw new Error('无法连接到解析中转服务，请检查网络或代理设置后重试。');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export function sanitizeFilename(name, ext = 'mp4') {
  const base = String(name || 'video')
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
  return `${base || 'video'}.${ext}`;
}

/**
 * 智能下载：
 * - 先尝试流式 fetch -> Blob 触发带正确文件名的本地保存（支持进度显示）
 * - 若文件超过 85MB（防手机浏览器内存溢出）或目标 CDN 不允许跨域（如部分 B 站直链），自动降级为新窗口直链下载。
 */
export async function triggerMediaDownload({ url, filename, onProgress }) {
  const MAX_BLOB_BYTES = 85 * 1024 * 1024;
  try {
    const controller = new AbortController();
    const resp = await fetch(url, { mode: 'cors', signal: controller.signal });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const total = Number(resp.headers.get('content-length') || 0);
    if (total > MAX_BLOB_BYTES) {
      controller.abort();
      window.open(url, '_blank', 'noopener,noreferrer');
      return { mode: 'direct_large', sizeMb: (total / 1024 / 1024).toFixed(1) };
    }

    if (!resp.body || !resp.body.getReader) {
      const blob = await resp.blob();
      saveBlob(blob, filename);
      return { mode: 'blob' };
    }

    const reader = resp.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      if (received > MAX_BLOB_BYTES) {
        controller.abort();
        window.open(url, '_blank', 'noopener,noreferrer');
        return { mode: 'direct_large', sizeMb: (received / 1024 / 1024).toFixed(1) };
      }
      if (total > 0) {
        onProgress?.(Math.min(99, Math.round((received / total) * 100)));
      } else {
        onProgress?.(null, received);
      }
    }

    const blob = new Blob(chunks, { type: resp.headers.get('content-type') || 'application/octet-stream' });
    saveBlob(blob, filename);
    onProgress?.(100);
    return { mode: 'blob' };
  } catch {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    return { mode: 'direct_fallback' };
  }
}

function saveBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
}
