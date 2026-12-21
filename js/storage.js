/**
 * 纯本地存储模块（localStorage）。
 * 所有 Token / API Key 与历史记录均仅保存在当前用户设备浏览器中，绝不上传任何第三方服务器。
 */

const SETTINGS_KEY = 'zds_extract_settings_v1';
const HISTORY_KEY = 'zds_extract_history_v1';
const USAGE_STATS_KEY = 'jm_probe_usage_stats_v1';
const MAX_HISTORY_ITEMS = 60;

export const DEFAULT_API_BASE = 'https://v3.alapi.cn';
export const DEFAULT_TIMEOUT_SEC = 180;
export const DEFAULT_XHS_RESOLVER_URL = 'https://1550014268-2atne6tn2w.ap-shanghai.tencentscf.com';

export function getDefaultProxyUrl() {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return `${window.location.origin}/api/proxy`;
    }
  }
  return DEFAULT_XHS_RESOLVER_URL;
}

const DEFAULT_SETTINGS = {
  token: '',
  snapanyKey: '',
  apiBase: DEFAULT_API_BASE,
  timeoutSec: DEFAULT_TIMEOUT_SEC,
  xhsResolverUrl: DEFAULT_XHS_RESOLVER_URL,
  snapanyProxyUrl: '',
};

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function getSettings() {
  const saved = safeParse(localStorage.getItem(SETTINGS_KEY), {});
  const defaultProxy = getDefaultProxyUrl();
  const customProxy = typeof saved.snapanyProxyUrl === 'string' ? saved.snapanyProxyUrl.trim().replace(/\/+$/, '') : '';
  return {
    token: typeof saved.token === 'string' ? saved.token.trim() : '',
    snapanyKey: typeof saved.snapanyKey === 'string' ? saved.snapanyKey.trim() : '',
    apiBase:
      typeof saved.apiBase === 'string' && saved.apiBase.trim()
        ? saved.apiBase.trim().replace(/\/+$/, '')
        : DEFAULT_API_BASE,
    timeoutSec:
      Number.isFinite(Number(saved.timeoutSec)) && Number(saved.timeoutSec) >= 30
        ? Math.min(600, Math.round(Number(saved.timeoutSec)))
        : DEFAULT_TIMEOUT_SEC,
    xhsResolverUrl:
      typeof saved.xhsResolverUrl === 'string' && saved.xhsResolverUrl.trim()
        ? saved.xhsResolverUrl.trim().replace(/\/+$/, '')
        : DEFAULT_XHS_RESOLVER_URL,
    snapanyProxyUrl: customProxy || defaultProxy,
    customSnapanyProxyUrl: customProxy,
  };
}

export function saveSettings(partial) {
  const current = getSettings();
  const next = {
    ...DEFAULT_SETTINGS,
    ...current,
    ...partial,
  };
  next.token = typeof next.token === 'string' ? next.token.trim() : '';
  next.snapanyKey = typeof next.snapanyKey === 'string' ? next.snapanyKey.trim() : '';
  next.apiBase =
    typeof next.apiBase === 'string' && next.apiBase.trim()
      ? next.apiBase.trim().replace(/\/+$/, '')
      : DEFAULT_API_BASE;
  next.timeoutSec =
    Number.isFinite(Number(next.timeoutSec)) && Number(next.timeoutSec) >= 30
      ? Math.min(600, Math.round(Number(next.timeoutSec)))
      : DEFAULT_TIMEOUT_SEC;
  next.xhsResolverUrl =
    typeof next.xhsResolverUrl === 'string' && next.xhsResolverUrl.trim()
      ? next.xhsResolverUrl.trim().replace(/\/+$/, '')
      : DEFAULT_XHS_RESOLVER_URL;

  const rawProxy =
    partial && 'snapanyProxyUrl' in partial
      ? String(partial.snapanyProxyUrl || '').trim().replace(/\/+$/, '')
      : current.customSnapanyProxyUrl || '';
  next.snapanyProxyUrl = rawProxy;
  delete next.customSnapanyProxyUrl;

  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  return getSettings();
}

export function clearToken() {
  return saveSettings({ token: '' });
}

export function clearSnapanyKey() {
  return saveSettings({ snapanyKey: '' });
}

export function getHistory() {
  const list = safeParse(localStorage.getItem(HISTORY_KEY), []);
  if (!Array.isArray(list)) return [];
  return list.map((item) => ({
    ...item,
    kind: item?.kind === 'video' ? 'video' : 'copy',
  }));
}

export function addHistoryItem(record) {
  const list = getHistory();
  const normalized = {
    ...record,
    kind: record?.kind === 'video' ? 'video' : 'copy',
  };
  const filtered = list.filter((item) => {
    if (normalized.kind === 'copy' && normalized.taskId && item.kind === 'copy' && item.taskId === normalized.taskId) {
      return false;
    }
    if (normalized.kind === 'video' && normalized.sourceUrl && item.kind === 'video' && item.sourceUrl === normalized.sourceUrl) {
      return false;
    }
    return true;
  });
  const next = [normalized, ...filtered].slice(0, MAX_HISTORY_ITEMS);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function deleteHistoryItem(id) {
  const list = getHistory();
  const next = list.filter((item) => item.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  return [];
}

export function getUsageStats() {
  const saved = safeParse(localStorage.getItem(USAGE_STATS_KEY), {});
  return {
    successCount: Number.isFinite(Number(saved.successCount)) ? Number(saved.successCount) : 0,
    starPrompted: Boolean(saved.starPrompted),
  };
}

export function incrementSuccessCount() {
  const stats = getUsageStats();
  const next = {
    ...stats,
    successCount: stats.successCount + 1,
  };
  localStorage.setItem(USAGE_STATS_KEY, JSON.stringify(next));
  return next;
}

export function markStarPrompted() {
  const stats = getUsageStats();
  const next = {
    ...stats,
    starPrompted: true,
  };
  localStorage.setItem(USAGE_STATS_KEY, JSON.stringify(next));
  return next;
}
