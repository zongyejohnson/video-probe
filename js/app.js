import {
  getSettings,
  saveSettings,
  clearToken,
  clearSnapanyKey,
  getHistory,
  addHistoryItem,
  deleteHistoryItem,
  clearHistory,
  getUsageStats,
  incrementSuccessCount,
  markStarPrompted,
} from './storage.js?v=2.0.0';
import {
  parseShareInput,
  extractVideoCopy,
  queryExtractTask,
  normalizeRecord,
  detectPlatform,
  formatDuration,
  formatApiError,
  buildMarkdownExport,
} from './alapi.js?v=2.0.0';
import {
  isValidSnapanyKey,
  looksLikeSnapanyKey,
  extractVideoMedia,
  sanitizeFilename,
  triggerMediaDownload,
} from './snapany.js?v=2.0.0';

const $ = (id) => document.getElementById(id);
const COPY_SETUP_STEP_KEY = 'zds_extract_setup_step_v1';
const VIDEO_SETUP_STEP_KEY = 'jm_video_setup_step_v1';
const requestedTaskId = new URLSearchParams(window.location.search).get('task_id');

const els = {
  brandHomeBtn: $('brandHomeBtn'),
  navStarBtn: $('navStarBtn'),
  starCountBadge: $('starCountBadge'),
  hubSupportBtn: $('hubSupportBtn'),
  hubSupportDesc: $('hubSupportDesc'),
  navHistoryBtn: $('navHistoryBtn'),
  navSettingsBtn: $('navSettingsBtn'),
  historyCountBadge: $('historyCountBadge'),
  tokenDot: $('tokenDot'),

  homeHubView: $('homeHubView'),
  enterVideoBtn: $('enterVideoBtn'),
  enterCopyBtn: $('enterCopyBtn'),
  hubVideoStatus: $('hubVideoStatus'),
  hubCopyStatus: $('hubCopyStatus'),
  recentList: $('recentList'),
  viewAllHistoryBtn: $('viewAllHistoryBtn'),

  videoView: $('videoView'),
  videoBackHubBtn: $('videoBackHubBtn'),
  videoSwitchToCopyBtn: $('videoSwitchToCopyBtn'),
  videoPlatformStrip: $('videoPlatformStrip'),
  videoKeyBanner: $('videoKeyBanner'),
  bannerOpenVideoSetupBtn: $('bannerOpenVideoSetupBtn'),
  videoLinkInput: $('videoLinkInput'),
  videoPasteBtn: $('videoPasteBtn'),
  videoClearBtn: $('videoClearBtn'),
  videoDetectedBar: $('videoDetectedBar'),
  videoDetectedBadge: $('videoDetectedBadge'),
  videoDetectedUrl: $('videoDetectedUrl'),
  videoExtractBtn: $('videoExtractBtn'),
  videoExtractBtnText: $('videoExtractBtnText'),
  videoProgressBox: $('videoProgressBox'),
  videoProgressStatus: $('videoProgressStatus'),
  videoProgressElapsed: $('videoProgressElapsed'),
  videoProgressMeta: $('videoProgressMeta'),
  videoCancelBtn: $('videoCancelBtn'),
  videoErrorBox: $('videoErrorBox'),
  videoErrorText: $('videoErrorText'),
  videoErrorSetupRow: $('videoErrorSetupRow'),
  videoErrorOpenSettingsBtn: $('videoErrorOpenSettingsBtn'),
  videoRecentList: $('videoRecentList'),
  videoViewAllHistoryBtn: $('videoViewAllHistoryBtn'),
  copyRecentList: $('copyRecentList'),
  copyViewAllHistoryBtn: $('copyViewAllHistoryBtn'),

  videoResultView: $('videoResultView'),
  backToVideoBtn: $('backToVideoBtn'),
  videoResultPlatformBadge: $('videoResultPlatformBadge'),
  wechatBrowserTip: $('wechatBrowserTip'),
  videoCoverWrap: $('videoCoverWrap'),
  videoCoverImg: $('videoCoverImg'),
  videoResultTitle: $('videoResultTitle'),
  videoResultMeta: $('videoResultMeta'),
  videoResultDesc: $('videoResultDesc'),
  qualitySection: $('qualitySection'),
  qualityOptions: $('qualityOptions'),
  downloadVideoBtn: $('downloadVideoBtn'),
  downloadVideoBtnText: $('downloadVideoBtnText'),
  downloadCoverBtn: $('downloadCoverBtn'),
  downloadAudioBtn: $('downloadAudioBtn'),
  openDirectLinkBtn: $('openDirectLinkBtn'),
  reparseVideoBtn: $('reparseVideoBtn'),
  imageGallerySection: $('imageGallerySection'),
  imageGalleryGrid: $('imageGalleryGrid'),
  relayToCopyBtn: $('relayToCopyBtn'),

  copyView: $('copyView'),
  copyBackHubBtn: $('copyBackHubBtn'),
  copySwitchToVideoBtn: $('copySwitchToVideoBtn'),
  platformStrip: $('platformStrip'),
  tokenAlertBanner: $('tokenAlertBanner'),
  bannerOpenSetupBtn: $('bannerOpenSetupBtn'),
  linkInput: $('linkInput'),
  pasteBtn: $('pasteBtn'),
  clearInputBtn: $('clearInputBtn'),
  detectedBar: $('detectedBar'),
  detectedBadge: $('detectedBadge'),
  detectedUrl: $('detectedUrl'),
  extractBtn: $('extractBtn'),
  extractBtnText: $('extractBtnText'),
  progressBox: $('progressBox'),
  progressStatus: $('progressStatus'),
  progressElapsed: $('progressElapsed'),
  progressMeta: $('progressMeta'),
  cancelExtractBtn: $('cancelExtractBtn'),
  errorBox: $('errorBox'),
  errorText: $('errorText'),
  errorSetupRow: $('errorSetupRow'),
  errorOpenSettingsBtn: $('errorOpenSettingsBtn'),
  errorRecoveryRow: $('errorRecoveryRow'),
  retryQueryBtn: $('retryQueryBtn'),

  resultView: $('resultView'),
  backToHomeBtn: $('backToHomeBtn'),
  resultPlatformBadge: $('resultPlatformBadge'),
  resultTitle: $('resultTitle'),
  resultMeta: $('resultMeta'),
  copyFullTextBtn: $('copyFullTextBtn'),
  tabPlainBtn: $('tabPlainBtn'),
  tabTimelineBtn: $('tabTimelineBtn'),
  exportMdBtn: $('exportMdBtn'),
  reextractCopyBtn: $('reextractCopyBtn'),
  plainContentPane: $('plainContentPane'),
  timelineContentPane: $('timelineContentPane'),
  relayToVideoBtn: $('relayToVideoBtn'),

  historyView: $('historyView'),
  historyBackBtn: $('historyBackBtn'),
  clearAllHistoryBtn: $('clearAllHistoryBtn'),
  historySearchInput: $('historySearchInput'),
  historyFullList: $('historyFullList'),

  videoSetupDialog: $('videoSetupDialog'),
  videoSetupCount: $('videoSetupCount'),
  videoSetupForm: $('videoSetupForm'),
  videoSetupInput: $('videoSetupInput'),
  videoSetupError: $('videoSetupError'),

  setupDialog: $('setupDialog'),
  setupCount: $('setupCount'),
  setupForm: $('setupForm'),
  setupTokenInput: $('setupTokenInput'),
  setupSaveError: $('setupSaveError'),

  starDialog: $('starDialog'),
  starDialogTitle: $('starDialogTitle'),
  starDialogGoBtn: $('starDialogGoBtn'),
  starDialogDismissBtn: $('starDialogDismissBtn'),

  settingsModal: $('settingsModal'),
  closeSettingsBtn: $('closeSettingsBtn'),
  cancelSettingsBtn: $('cancelSettingsBtn'),
  snapanyCredBadge: $('snapanyCredBadge'),
  alapiCredBadge: $('alapiCredBadge'),
  snapanyGuide: $('snapanyGuide'),
  snapanyKeyInput: $('snapanyKeyInput'),
  pasteSnapanyBtn: $('pasteSnapanyBtn'),
  toggleSnapanyVisBtn: $('toggleSnapanyVisBtn'),
  clearSnapanyBtn: $('clearSnapanyBtn'),
  tokenInput: $('tokenInput'),
  tokenGuide: $('tokenGuide'),
  tokenGuideSummary: $('tokenGuideSummary'),
  pasteTokenBtn: $('pasteTokenBtn'),
  toggleTokenVisBtn: $('toggleTokenVisBtn'),
  clearTokenBtn: $('clearTokenBtn'),
  snapanyProxyInput: $('snapanyProxyInput'),
  xhsResolverInput: $('xhsResolverInput'),
  apiBaseInput: $('apiBaseInput'),
  timeoutInput: $('timeoutInput'),
  saveSettingsBtn: $('saveSettingsBtn'),

  toast: $('toast'),
};

const copySetupScreens = [...els.setupDialog.querySelectorAll('[data-setup-step]')];
const videoSetupScreens = [...els.videoSetupDialog.querySelectorAll('[data-video-step]')];

let currentCopyRecord = null;
let currentVideoRecord = null;
let selectedQualityIndex = 0;
let activeCopyAbort = null;
let activeVideoAbort = null;
let copyElapsedTimer = null;
let videoElapsedTimer = null;
let lastFailedTaskId = '';
let toastTimer = null;
let pendingRelayAction = null; // 'video' | 'copy' | null
let currentHistoryFilter = 'all';

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 2600);
}

function switchView(viewName) {
  const views = {
    hub: els.homeHubView,
    video: els.videoView,
    videoResult: els.videoResultView,
    copy: els.copyView,
    copyResult: els.resultView,
    history: els.historyView,
  };
  Object.entries(views).forEach(([k, el]) => {
    el.classList.toggle('hidden', k !== viewName);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function isWechatBrowser() {
  return /MicroMessenger/i.test(navigator.userAgent || '');
}

function syncSettingsUI() {
  const s = getSettings();
  const hasVideo = isValidSnapanyKey(s.snapanyKey);
  const hasCopy = Boolean(s.token);
  const anyReady = hasVideo || hasCopy;

  els.tokenDot.classList.toggle('dot-ok', anyReady);
  els.tokenDot.classList.toggle('dot-warn', !anyReady);

  els.hubVideoStatus.textContent = hasVideo ? '已配置 · 点击使用' : '首次免费 50 次';
  els.hubVideoStatus.classList.toggle('is-ready', hasVideo);

  els.hubCopyStatus.textContent = hasCopy ? '已配置 · 点击使用' : '首次免费 10 次';
  els.hubCopyStatus.classList.toggle('is-ready', hasCopy);

  els.videoKeyBanner.classList.toggle('hidden', hasVideo);
  els.tokenAlertBanner.classList.toggle('hidden', hasCopy);

  els.snapanyCredBadge.textContent = hasVideo ? '已配置' : '未配置';
  els.snapanyCredBadge.classList.toggle('is-ok', hasVideo);
  els.alapiCredBadge.textContent = hasCopy ? '已配置' : '未配置';
  els.alapiCredBadge.classList.toggle('is-ok', hasCopy);

  els.snapanyKeyInput.value = s.snapanyKey;
  els.tokenInput.value = s.token;
  els.snapanyGuide.open = !hasVideo;
  els.tokenGuide.open = !hasCopy;

  els.snapanyProxyInput.value = s.customSnapanyProxyUrl || '';
  els.xhsResolverInput.value = s.xhsResolverUrl;
  els.apiBaseInput.value = s.apiBase;
  els.timeoutInput.value = String(s.timeoutSec);
}

function openSettingsModal(focusWhich = '') {
  syncSettingsUI();
  if (focusWhich === 'video') els.snapanyGuide.open = true;
  if (focusWhich === 'copy') els.tokenGuide.open = true;
  els.settingsModal.classList.remove('hidden');
  if (focusWhich === 'video') els.snapanyKeyInput.focus();
  else if (focusWhich === 'copy') els.tokenInput.focus();
}

function closeSettingsModal() {
  els.settingsModal.classList.add('hidden');
  els.tokenInput.type = 'password';
  els.snapanyKeyInput.type = 'password';
  els.toggleTokenVisBtn.textContent = '显示';
  els.toggleSnapanyVisBtn.textContent = '显示';
}

/* ==================== 两个互相独立的首次引导弹窗 ==================== */

function showVideoSetupStep(step) {
  const screen = videoSetupScreens[step - 1];
  for (const cand of videoSetupScreens) {
    cand.classList.toggle('hidden', cand !== screen);
  }
  els.videoSetupDialog.dataset.step = String(step);
  els.videoSetupCount.textContent = `${step} / ${videoSetupScreens.length}`;
  if (!els.videoSetupDialog.open) els.videoSetupDialog.showModal();
  screen.querySelector('h2').focus({ preventScroll: true });
  els.videoSetupDialog.scrollTop = 0;
}

function openVideoSetupGuide() {
  const saved = Number(localStorage.getItem(VIDEO_SETUP_STEP_KEY));
  showVideoSetupStep(videoSetupScreens[saved - 1] ? saved : 1);
}

function showCopySetupStep(step) {
  const screen = copySetupScreens[step - 1];
  for (const cand of copySetupScreens) {
    cand.classList.toggle('hidden', cand !== screen);
  }
  els.setupDialog.dataset.step = String(step);
  els.setupCount.textContent = `${step} / ${copySetupScreens.length}`;
  if (!els.setupDialog.open) els.setupDialog.showModal();
  screen.querySelector('h2').focus({ preventScroll: true });
  els.setupDialog.scrollTop = 0;
}

function openCopySetupGuide() {
  const saved = Number(localStorage.getItem(COPY_SETUP_STEP_KEY));
  showCopySetupStep(copySetupScreens[saved - 1] ? saved : 1);
}

function enterVideoChannel(prefillUrl = '') {
  if (prefillUrl) {
    els.videoLinkInput.value = prefillUrl;
    updateVideoDetection();
  }
  switchView('video');
  if (!isValidSnapanyKey(getSettings().snapanyKey)) {
    openVideoSetupGuide();
  } else if (prefillUrl) {
    handleVideoExtract();
  }
}

function enterCopyChannel(prefillUrl = '') {
  if (prefillUrl) {
    els.linkInput.value = prefillUrl;
    updateCopyDetection();
  }
  switchView('copy');
  if (!getSettings().token) {
    openCopySetupGuide();
  } else if (prefillUrl) {
    handleCopyExtract();
  }
}

function saveVideoSetupKey(event) {
  event.preventDefault();
  const key = els.videoSetupInput.value.trim();
  if (!key || /\s/.test(key)) {
    els.videoSetupError.textContent = '请粘贴完整的 Key，不要带空格或换行。';
    els.videoSetupError.classList.remove('hidden');
    return;
  }
  if (!isValidSnapanyKey(key)) {
    els.videoSetupError.textContent = '这个格式不对哦，下载视频 Key 必须以 sk_snapany_ 开头（别把文案 Token 粘错啦）。';
    els.videoSetupError.classList.remove('hidden');
    return;
  }
  saveSettings({ snapanyKey: key });
  localStorage.removeItem(VIDEO_SETUP_STEP_KEY);
  els.videoSetupInput.value = '';
  els.videoSetupError.classList.add('hidden');
  syncSettingsUI();
  els.videoSetupDialog.close();
  showToast('下载视频 Key 已保存，可以开始解析了。');
  if (pendingRelayAction === 'video' && els.videoLinkInput.value.trim()) {
    pendingRelayAction = null;
    handleVideoExtract();
  } else {
    pendingRelayAction = null;
  }
}

function saveCopySetupToken(event) {
  event.preventDefault();
  const token = els.setupTokenInput.value.trim();
  if (!token || /\s/.test(token)) {
    els.setupSaveError.textContent = '请只粘贴复制的那串 ALAPI Token。';
    els.setupSaveError.classList.remove('hidden');
    return;
  }
  if (looksLikeSnapanyKey(token)) {
    els.setupSaveError.textContent = '这是「下载视频」的 SnapAny Key，提取文案请填 ALAPI Token 哦。';
    els.setupSaveError.classList.remove('hidden');
    return;
  }
  saveSettings({ token });
  localStorage.removeItem(COPY_SETUP_STEP_KEY);
  els.setupTokenInput.value = '';
  els.setupSaveError.classList.add('hidden');
  syncSettingsUI();
  els.setupDialog.close();
  showToast('文案 Token 已保存，可以开始提取了。');
  if (requestedTaskId) {
    handleFreeQueryTask(requestedTaskId);
  } else if (pendingRelayAction === 'copy' && els.linkInput.value.trim()) {
    pendingRelayAction = null;
    handleCopyExtract();
  } else {
    pendingRelayAction = null;
  }
}

/* ==================== 累计成功 3 次礼貌要星 ==================== */

function openStarSupportDialog(mode = 'manual') {
  if (mode === 'milestone') {
    els.starDialogTitle.textContent = '已经顺利用了 3 次啦！';
    els.starDialogDismissBtn.textContent = '下次再说（不再主动打扰）';
  } else {
    els.starDialogTitle.textContent = '谢谢你想支持卷毛！';
    els.starDialogDismissBtn.textContent = '知道了，先回页面';
  }
  if (!els.starDialog.open) {
    els.starDialog.showModal();
  }
}

function recordSuccessAndMaybePromptStar() {
  const stats = incrementSuccessCount();
  if (!stats.starPrompted && stats.successCount >= 3) {
    markStarPrompted();
    openStarSupportDialog('milestone');
  }
}

async function fetchRepoStarCount() {
  try {
    const resp = await fetch('https://api.github.com/repos/zongyejohnson/video-probe');
    if (!resp.ok) return;
    const data = await resp.json();
    if (Number.isFinite(Number(data?.stargazers_count))) {
      const count = String(data.stargazers_count);
      els.starCountBadge.textContent = count;
      els.starCountBadge.classList.remove('hidden');
      if (els.hubSupportDesc) {
        els.hubSupportDesc.textContent = `如果帮到你了，花 10 秒点颗星支持一下（已有 ${count} 位朋友点亮）。`;
      }
    }
  } catch {
    // 静默忽略网络错误
  }
}

/* ==================== 历史记录渲染 ==================== */

function formatTimeAgo(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function createHistoryCard(item, { allowDelete = false } = {}) {
  const card = document.createElement('div');
  card.className = 'history-item';

  const main = document.createElement('div');
  main.className = 'history-item-main';

  const title = document.createElement('div');
  title.className = 'history-item-title';
  title.textContent = item.title || '（无标题）';

  const meta = document.createElement('div');
  meta.className = 'history-item-meta';

  const kindPill = document.createElement('span');
  kindPill.className = `kind-pill ${item.kind === 'video' ? 'kind-video' : 'kind-copy'}`;
  kindPill.textContent = item.kind === 'video' ? '视频' : '文案';

  const badge = document.createElement('span');
  badge.className = `plat-badge ${item.badgeClass || ''}`;
  badge.textContent = item.platformLabel || '视频';

  const info = document.createElement('span');
  if (item.kind === 'video') {
    const qCount = Array.isArray(item.videos) ? item.videos.length : 0;
    const imgCount = Array.isArray(item.images) ? item.images.length : 0;
    const tag = qCount > 0 ? `${qCount} 档画质` : `${imgCount} 张图`;
    info.textContent = `${tag} · ${formatTimeAgo(item.createdAt)}`;
  } else {
    info.textContent = `${formatDuration(item.duration)} · ${(item.text || '').length} 字 · ${formatTimeAgo(item.createdAt)}`;
  }

  meta.append(kindPill, badge, info);
  main.append(title, meta);
  card.append(main);

  if (allowDelete) {
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'chip-btn danger-chip';
    delBtn.textContent = '删除';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteHistoryItem(item.id);
      renderHistory();
      showToast('已删除该条本地记录');
    });
    card.append(delBtn);
  }

  card.addEventListener('click', () => {
    if (item.kind === 'video') {
      openVideoResultView(item);
    } else {
      openCopyResultView(item);
    }
  });

  return card;
}

function renderHistory() {
  const list = getHistory();
  if (list.length > 0) {
    els.historyCountBadge.textContent = String(list.length);
    els.historyCountBadge.classList.remove('hidden');
  } else {
    els.historyCountBadge.classList.add('hidden');
  }

  els.recentList.innerHTML = '';
  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-hint';
    empty.textContent = '暂无记录。下载或提取成功后的记录会自动保存在你当前设备里。';
    els.recentList.append(empty);
  } else {
    list.slice(0, 3).forEach((item) => {
      els.recentList.append(createHistoryCard(item));
    });
  }

  const renderChannelRecent = (container, kind, emptyText) => {
    if (!container) return;
    container.innerHTML = '';
    const sub = list.filter((it) => it.kind === kind).slice(0, 5);
    if (sub.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-hint';
      empty.textContent = emptyText;
      container.append(empty);
    } else {
      sub.forEach((item) => {
        container.append(createHistoryCard(item));
      });
    }
  };
  renderChannelRecent(els.videoRecentList, 'video', '暂无视频下载记录，解析成功后会自动保存在当前设备。');
  renderChannelRecent(els.copyRecentList, 'copy', '暂无文案提取记录，提取成功后会自动保存在当前设备。');

  const kw = (els.historySearchInput.value || '').trim().toLowerCase();
  const filtered = list.filter((it) => {
    if (currentHistoryFilter !== 'all' && it.kind !== currentHistoryFilter) return false;
    if (!kw) return true;
    return (
      (it.title || '').toLowerCase().includes(kw) ||
      (it.text || '').toLowerCase().includes(kw) ||
      (it.platformLabel || '').toLowerCase().includes(kw)
    );
  });

  els.historyFullList.innerHTML = '';
  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-hint';
    empty.textContent = kw ? '没有匹配的本地记录' : '当前筛选下暂无记录';
    els.historyFullList.append(empty);
  } else {
    filtered.forEach((item) => {
      els.historyFullList.append(createHistoryCard(item, { allowDelete: true }));
    });
  }
}

/* ==================== 下载视频逻辑 ==================== */

function updateVideoDetection() {
  const parsed = parseShareInput(els.videoLinkInput.value);
  els.videoPlatformStrip.querySelectorAll('.plat-key').forEach((p) => p.classList.remove('active'));
  if (!parsed) {
    els.videoDetectedBar.classList.add('hidden');
    return;
  }
  const pill = els.videoPlatformStrip.querySelector(`[data-platform="${parsed.platform.id}"]`);
  if (pill) pill.classList.add('active');
  els.videoDetectedBadge.className = `plat-badge ${parsed.platform.badgeClass}`;
  els.videoDetectedBadge.textContent = parsed.platform.label;
  els.videoDetectedUrl.textContent = parsed.url;
  els.videoDetectedBar.classList.remove('hidden');
}

function setVideoRunning(isRunning) {
  els.videoExtractBtn.disabled = isRunning;
  els.videoExtractBtnText.textContent = isRunning ? '正在解析中…' : '解析视频';
  els.videoProgressBox.classList.toggle('hidden', !isRunning);
  if (isRunning) {
    els.videoErrorBox.classList.add('hidden');
    const started = Date.now();
    els.videoProgressElapsed.textContent = '0s';
    clearInterval(videoElapsedTimer);
    videoElapsedTimer = setInterval(() => {
      els.videoProgressElapsed.textContent = `${Math.floor((Date.now() - started) / 1000)}s`;
    }, 500);
  } else {
    clearInterval(videoElapsedTimer);
  }
}

function updateSelectedVideoButton() {
  const videos = currentVideoRecord?.videos || [];
  if (videos.length === 0) {
    els.downloadVideoBtn.classList.add('hidden');
    els.openDirectLinkBtn.classList.add('hidden');
    return;
  }
  const chosen = videos[selectedQualityIndex] || videos[0];
  els.downloadVideoBtn.classList.remove('hidden');
  els.downloadVideoBtnText.textContent = `一键下载视频（${chosen.label}）`;
  els.openDirectLinkBtn.href = chosen.url;
  els.openDirectLinkBtn.classList.remove('hidden');
}

function openVideoResultView(record) {
  currentVideoRecord = record;
  selectedQualityIndex = 0;

  els.wechatBrowserTip.classList.toggle('hidden', !isWechatBrowser());
  els.videoResultPlatformBadge.className = `plat-badge ${record.badgeClass || ''}`;
  els.videoResultPlatformBadge.textContent = record.platformLabel || '视频';
  els.videoResultTitle.textContent = record.title || '（无标题）';

  const metaParts = [];
  if (record.author) metaParts.push(`作者：${record.author}`);
  if (record.duration) metaParts.push(`时长 ${formatDuration(record.duration)}`);
  if (record.videos?.length) metaParts.push(`${record.videos.length} 档画质`);
  if (record.images?.length) metaParts.push(`${record.images.length} 张无水印图`);
  els.videoResultMeta.textContent = metaParts.join(' · ') || '解析成功';

  if (record.text && record.text !== record.title) {
    els.videoResultDesc.textContent = record.text;
    els.videoResultDesc.classList.remove('hidden');
  } else {
    els.videoResultDesc.classList.add('hidden');
  }

  if (record.cover) {
    els.videoCoverImg.src = record.cover;
    els.videoCoverWrap.classList.remove('hidden');
    els.downloadCoverBtn.classList.remove('hidden');
  } else {
    els.videoCoverWrap.classList.add('hidden');
    els.downloadCoverBtn.classList.add('hidden');
  }

  // 清晰度选项
  els.qualityOptions.innerHTML = '';
  const videos = Array.isArray(record.videos) ? record.videos : [];
  if (videos.length > 0) {
    els.qualitySection.classList.remove('hidden');
    videos.forEach((v, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `quality-btn${idx === 0 ? ' active' : ''}`;
      btn.textContent = v.label;
      btn.addEventListener('click', () => {
        selectedQualityIndex = idx;
        els.qualityOptions.querySelectorAll('.quality-btn').forEach((b, i) => {
          b.classList.toggle('active', i === idx);
        });
        updateSelectedVideoButton();
      });
      els.qualityOptions.append(btn);
    });
  } else {
    els.qualitySection.classList.add('hidden');
  }

  updateSelectedVideoButton();

  // 纯音频按钮（如抖音 MP3）
  els.downloadAudioBtn.classList.toggle('hidden', !(record.audios && record.audios.length > 0));

  // 图集无水印原图
  els.imageGalleryGrid.innerHTML = '';
  if (record.images && record.images.length > 0) {
    els.imageGallerySection.classList.remove('hidden');
    record.images.forEach((img, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-thumb-btn';
      btn.title = `下载第 ${idx + 1} 张原图`;

      const imageEl = document.createElement('img');
      imageEl.src = img.previewUrl || img.url;
      imageEl.alt = `原图 ${idx + 1}`;
      imageEl.referrerPolicy = 'no-referrer';

      const tag = document.createElement('span');
      tag.className = 'gallery-thumb-tag';
      tag.textContent = `保存 #${idx + 1}`;

      btn.append(imageEl, tag);
      btn.addEventListener('click', async () => {
        showToast(`正在保存第 ${idx + 1} 张原图…`);
        await triggerMediaDownload({
          url: img.url,
          filename: sanitizeFilename(`${record.title}_${idx + 1}`, 'jpg'),
        });
      });
      els.imageGalleryGrid.append(btn);
    });
  } else {
    els.imageGallerySection.classList.add('hidden');
  }

  switchView('videoResult');
}

const VIDEO_CACHE_TTL_MS = 15 * 60 * 1000;
const TRACKING_QUERY_PARAMS = new Set([
  'vd_source',
  'spm_id_from',
  'share_source',
  'share_medium',
  'share_plat',
  'share_session_id',
  'share_tag',
  'timestamp',
  'unique_k',
  'trackid',
  'is_from_webapp',
  'sender_device',
  'xsec_source',
]);

function normalizeCompareUrl(raw) {
  const extracted = parseShareInput(raw)?.url || String(raw || '').trim();
  if (!extracted) return '';
  try {
    const u = new URL(extracted);
    u.hostname = u.hostname.toLowerCase();
    u.hash = '';
    for (const key of [...u.searchParams.keys()]) {
      const lower = key.toLowerCase();
      if (TRACKING_QUERY_PARAMS.has(lower) || lower.startsWith('utm_')) {
        u.searchParams.delete(key);
      }
    }
    u.searchParams.sort();
    const cleanPath = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : u.pathname;
    const qs = u.searchParams.toString();
    return `${u.protocol}//${u.hostname}${cleanPath}${qs ? `?${qs}` : ''}`;
  } catch {
    return extracted;
  }
}

function findCachedHistoryItem(kind, rawInput, maxAgeMs = 0) {
  const target = normalizeCompareUrl(rawInput);
  if (!target) return null;
  const now = Date.now();
  return (
    getHistory().find((item) => {
      if (!item || item.kind !== kind) return false;
      if (normalizeCompareUrl(item.sourceUrl) !== target) return false;
      if (maxAgeMs > 0 && now - (Number(item.createdAt) || 0) >= maxAgeMs) return false;
      if (kind === 'video') {
        return (item.videos?.length || item.images?.length || item.audios?.length || 0) > 0;
      }
      if (kind === 'copy') {
        return Boolean(item.text && item.text.trim());
      }
      return false;
    }) || null
  );
}

async function handleVideoExtract({ force = false } = {}) {
  const settings = getSettings();
  if (!isValidSnapanyKey(settings.snapanyKey)) {
    openVideoSetupGuide();
    return;
  }

  const rawInput = els.videoLinkInput.value.trim();
  if (!rawInput) {
    showToast('请先粘贴视频链接或分享口令');
    els.videoLinkInput.focus();
    return;
  }

  if (!force) {
    const cached = findCachedHistoryItem('video', rawInput, VIDEO_CACHE_TTL_MS);
    if (cached) {
      openVideoResultView(cached);
      showToast('15 分钟内已解析过这条视频，直接复用（未扣积分）');
      return;
    }
  }

  activeVideoAbort = new AbortController();
  setVideoRunning(true);
  els.videoProgressStatus.textContent = '正在请求云端解析无水印地址…';
  els.videoProgressMeta.textContent = '';

  try {
    const record = await extractVideoMedia({
      apiKey: settings.snapanyKey,
      rawInput,
      proxyUrl: settings.snapanyProxyUrl,
      signal: activeVideoAbort.signal,
    });
    addHistoryItem(record);
    renderHistory();
    setVideoRunning(false);
    openVideoResultView(record);
    showToast('解析成功，选好画质就能直接下载');
    recordSuccessAndMaybePromptStar();
  } catch (err) {
    setVideoRunning(false);
    const msg = err?.message || '解析失败，请稍后重试';
    els.videoErrorText.textContent = msg;
    els.videoErrorSetupRow.classList.toggle('hidden', !/Key|sk_snapany_|积分|额度/.test(msg));
    els.videoErrorBox.classList.remove('hidden');
  } finally {
    activeVideoAbort = null;
  }
}

/* ==================== 提取文案逻辑 ==================== */

function updateCopyDetection() {
  const parsed = parseShareInput(els.linkInput.value);
  els.platformStrip.querySelectorAll('.plat-key').forEach((p) => p.classList.remove('active'));
  if (!parsed) {
    els.detectedBar.classList.add('hidden');
    return;
  }
  const activePill = els.platformStrip.querySelector(`[data-platform="${parsed.platform.id}"]`);
  if (activePill) activePill.classList.add('active');
  els.detectedBadge.className = `plat-badge ${parsed.platform.badgeClass}`;
  els.detectedBadge.textContent = parsed.platform.label;
  els.detectedUrl.textContent = parsed.url;
  els.detectedBar.classList.remove('hidden');
}

function setCopyRunning(isRunning) {
  els.extractBtn.disabled = isRunning;
  els.extractBtnText.textContent = isRunning ? '正在解码中…' : '启动提取';
  els.progressBox.classList.toggle('hidden', !isRunning);
  if (isRunning) {
    els.errorBox.classList.add('hidden');
    const started = Date.now();
    els.progressElapsed.textContent = '0s';
    clearInterval(copyElapsedTimer);
    copyElapsedTimer = setInterval(() => {
      els.progressElapsed.textContent = `${Math.floor((Date.now() - started) / 1000)}s`;
    }, 500);
  } else {
    clearInterval(copyElapsedTimer);
  }
}

function showCopyError(message, taskId = '') {
  lastFailedTaskId = taskId;
  els.errorText.textContent = message;
  els.errorRecoveryRow.classList.toggle('hidden', !taskId);
  els.errorSetupRow.classList.toggle('hidden', !/code=(1000[12456789]|402|403)\b/.test(message));
  els.errorBox.classList.remove('hidden');
}

function openCopyResultView(record) {
  currentCopyRecord = record;

  els.resultPlatformBadge.className = `plat-badge ${record.badgeClass || ''}`;
  els.resultPlatformBadge.textContent = record.platformLabel || '视频';
  els.resultTitle.textContent = record.title || '（无标题）';

  const metaParts = [
    `时长 ${formatDuration(record.duration)}`,
    `${(record.text || '').length} 字`,
  ];
  if (record.credits !== null && record.credits !== undefined) {
    metaParts.push(`消耗 ${record.credits} 次`);
  }
  if (record.taskId) {
    metaParts.push(`任务号 ${record.taskId}`);
  }
  els.resultMeta.textContent = metaParts.join(' · ');

  els.plainContentPane.textContent =
    record.text || '（未识别到口播语音内容，请确认是否为纯图文或无声视频）';

  els.timelineContentPane.innerHTML = '';
  const sentences = Array.isArray(record.sentences) ? record.sentences : [];
  if (sentences.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-hint';
    empty.textContent = '该条记录暂无分句时间轴数据。';
    els.timelineContentPane.append(empty);
  } else {
    sentences.forEach((seg) => {
      const row = document.createElement('div');
      row.className = 'timeline-row';
      const ts = document.createElement('span');
      ts.className = 'timeline-ts mono';
      ts.textContent = `${seg.begin_time || ''} - ${seg.end_time || ''}`;
      const txt = document.createElement('span');
      txt.textContent = (seg.text || '').trim();
      row.append(ts, txt);
      els.timelineContentPane.append(row);
    });
  }

  els.tabPlainBtn.classList.add('active');
  els.tabTimelineBtn.classList.remove('active');
  els.plainContentPane.classList.remove('hidden');
  els.timelineContentPane.classList.add('hidden');
  switchView('copyResult');
}

async function handleCopyExtract({ force = false } = {}) {
  const settings = getSettings();
  if (!settings.token) {
    openCopySetupGuide();
    return;
  }

  const rawInput = els.linkInput.value.trim();
  if (!rawInput) {
    showToast('请先粘贴视频链接或分享口令');
    els.linkInput.focus();
    return;
  }

  if (!force) {
    const cached = findCachedHistoryItem('copy', rawInput, 0);
    if (cached) {
      openCopyResultView(cached);
      showToast('已直接打开本地已存文案，本次未扣积分');
      return;
    }
  }

  activeCopyAbort = new AbortController();
  lastFailedTaskId = '';
  setCopyRunning(true);
  els.progressStatus.textContent = '正在提交解析任务…';
  els.progressMeta.textContent = '';

  let latestTaskId = '';
  try {
    const record = await extractVideoCopy({
      token: settings.token,
      rawInput,
      apiBase: settings.apiBase,
      xhsResolverUrl: settings.xhsResolverUrl,
      timeoutSec: settings.timeoutSec,
      signal: activeCopyAbort.signal,
      onProgress: (info) => {
        if (info.taskId) latestTaskId = info.taskId;
        els.progressStatus.textContent = info.message;
        const metaBits = [];
        if (info.title) metaBits.push(info.title);
        if (info.duration) metaBits.push(formatDuration(info.duration));
        els.progressMeta.textContent = metaBits.join(' · ');
      },
    });
    record.kind = 'copy';
    addHistoryItem(record);
    renderHistory();
    setCopyRunning(false);
    openCopyResultView(record);
    showToast('提取完成，已自动保存到本地历史');
    recordSuccessAndMaybePromptStar();
  } catch (err) {
    setCopyRunning(false);
    const matchTid = (err.message || '').match(/task_[a-zA-Z0-9]+/);
    showCopyError(
      err.message || '提取失败，请稍后重试',
      err?.terminal ? '' : (matchTid ? matchTid[0] : latestTaskId)
    );
  } finally {
    activeCopyAbort = null;
  }
}

async function handleFreeQueryTask(taskId) {
  const settings = getSettings();
  if (!settings.token) {
    openCopySetupGuide();
    return;
  }
  switchView('copy');
  setCopyRunning(true);
  els.progressStatus.textContent = '正在免费查询云端任务结果…';
  els.progressMeta.textContent = taskId;

  try {
    const res = await queryExtractTask({
      token: settings.token,
      taskId,
      apiBase: settings.apiBase,
    });
    if (!res?.success || res?.code !== 200 || !res?.data) {
      throw new Error(formatApiError('任务查询', res));
    }
    const st = res.data.status;
    if (st === 'failed' || st === 'error') {
      setCopyRunning(false);
      showCopyError(`云端转写失败：${res.data.error || res.message || '云端处理失败'}`, '');
      return;
    }
    if (st !== 'success') {
      throw new Error(`任务仍在处理中（当前状态：${st}），请过几秒再点一次。`);
    }
    const platform = detectPlatform(res.data.video_url || '');
    const record = normalizeRecord({
      platform,
      sourceUrl: res.data.video_url || '',
      taskId,
      credits: null,
      data: res.data,
    });
    record.kind = 'copy';
    addHistoryItem(record);
    renderHistory();
    setCopyRunning(false);
    openCopyResultView(record);
    showToast('查询成功');
  } catch (err) {
    setCopyRunning(false);
    showCopyError(err.message, taskId);
  }
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
    showToast(successMsg);
  }
}

function bindEvents() {
  // 导航与双入口
  els.brandHomeBtn.addEventListener('click', () => switchView('hub'));
  els.videoBackHubBtn.addEventListener('click', () => switchView('hub'));
  els.copyBackHubBtn.addEventListener('click', () => switchView('hub'));
  els.historyBackBtn.addEventListener('click', () => switchView('hub'));

  els.enterVideoBtn.addEventListener('click', () => enterVideoChannel());
  els.enterCopyBtn.addEventListener('click', () => enterCopyChannel());
  els.videoSwitchToCopyBtn.addEventListener('click', () => enterCopyChannel(els.videoLinkInput.value.trim()));
  els.copySwitchToVideoBtn.addEventListener('click', () => enterVideoChannel(els.linkInput.value.trim()));

  els.backToVideoBtn.addEventListener('click', () => switchView('video'));
  els.backToHomeBtn.addEventListener('click', () => switchView('copy'));

  // 明显双向接力
  els.relayToCopyBtn.addEventListener('click', () => {
    const url = currentVideoRecord?.sourceUrl || els.videoLinkInput.value.trim();
    pendingRelayAction = 'copy';
    enterCopyChannel(url);
  });
  els.relayToVideoBtn.addEventListener('click', () => {
    const url = currentCopyRecord?.sourceUrl || els.linkInput.value.trim();
    pendingRelayAction = 'video';
    enterVideoChannel(url);
  });

  // 历史记录
  const openHistoryWithFilter = (filter = 'all') => {
    currentHistoryFilter = filter;
    document.querySelectorAll('[data-history-filter]').forEach((b) => {
      const active = (b.dataset.historyFilter || 'all') === currentHistoryFilter;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderHistory();
    switchView('history');
  };
  els.navHistoryBtn.addEventListener('click', () => openHistoryWithFilter('all'));
  els.viewAllHistoryBtn.addEventListener('click', () => openHistoryWithFilter('all'));
  els.videoViewAllHistoryBtn.addEventListener('click', () => openHistoryWithFilter('video'));
  els.copyViewAllHistoryBtn.addEventListener('click', () => openHistoryWithFilter('copy'));

  document.querySelectorAll('[data-history-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openHistoryWithFilter(btn.dataset.historyFilter || 'all');
    });
  });

  els.historySearchInput.addEventListener('input', renderHistory);
  els.clearAllHistoryBtn.addEventListener('click', () => {
    if (!confirm('确定清空当前设备上的全部本地历史记录吗？')) return;
    clearHistory();
    renderHistory();
    showToast('本地历史已清空');
  });

  // 引导弹窗事件
  els.bannerOpenVideoSetupBtn.addEventListener('click', openVideoSetupGuide);
  els.bannerOpenSetupBtn.addEventListener('click', openCopySetupGuide);
  els.videoErrorOpenSettingsBtn.addEventListener('click', () => openSettingsModal('video'));
  els.errorOpenSettingsBtn.addEventListener('click', () => openSettingsModal('copy'));

  els.videoSetupDialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-video-close]')) {
      els.videoSetupDialog.close();
      return;
    }
    const button = event.target.closest('button[data-video-to]');
    if (!button) return;
    const step = Number(button.dataset.videoTo);
    localStorage.setItem(VIDEO_SETUP_STEP_KEY, String(step));
    showVideoSetupStep(step);
  });
  els.videoSetupForm.addEventListener('submit', saveVideoSetupKey);
  els.videoSetupInput.addEventListener('input', () => els.videoSetupError.classList.add('hidden'));

  els.setupDialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-copy-close]')) {
      els.setupDialog.close();
      return;
    }
    const button = event.target.closest('button[data-setup-to]');
    if (!button) return;
    const step = Number(button.dataset.setupTo);
    localStorage.setItem(COPY_SETUP_STEP_KEY, String(step));
    showCopySetupStep(step);
  });
  els.setupForm.addEventListener('submit', saveCopySetupToken);
  els.setupTokenInput.addEventListener('input', () => els.setupSaveError.classList.add('hidden'));

  // 要星支持弹窗（顶部按钮、首页横卡、满 3 次）
  els.navStarBtn.addEventListener('click', () => openStarSupportDialog('manual'));
  if (els.hubSupportBtn) {
    els.hubSupportBtn.addEventListener('click', () => openStarSupportDialog('manual'));
  }
  els.starDialogDismissBtn.addEventListener('click', () => {
    markStarPrompted();
    els.starDialog.close();
  });
  els.starDialogGoBtn.addEventListener('click', () => {
    markStarPrompted();
    els.starDialog.close();
  });

  // 设置弹窗
  els.navSettingsBtn.addEventListener('click', () => openSettingsModal());
  els.closeSettingsBtn.addEventListener('click', closeSettingsModal);
  els.cancelSettingsBtn.addEventListener('click', closeSettingsModal);
  els.settingsModal.addEventListener('click', (e) => {
    if (e.target === els.settingsModal) closeSettingsModal();
  });

  els.toggleSnapanyVisBtn.addEventListener('click', () => {
    const isHidden = els.snapanyKeyInput.type === 'password';
    els.snapanyKeyInput.type = isHidden ? 'text' : 'password';
    els.toggleSnapanyVisBtn.textContent = isHidden ? '隐藏' : '显示';
  });
  els.toggleTokenVisBtn.addEventListener('click', () => {
    const isHidden = els.tokenInput.type === 'password';
    els.tokenInput.type = isHidden ? 'text' : 'password';
    els.toggleTokenVisBtn.textContent = isHidden ? '隐藏' : '显示';
  });

  els.pasteSnapanyBtn.addEventListener('click', async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) return showToast('剪贴板是空的');
      els.snapanyKeyInput.value = text;
      showToast('已粘贴下载 Key，点保存即可');
    } catch {
      showToast('请长按输入框粘贴，电脑可按 Ctrl / ⌘ + V');
    }
  });
  els.pasteTokenBtn.addEventListener('click', async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) return showToast('剪贴板是空的');
      els.tokenInput.value = text;
      showToast('已粘贴文案 Token，点保存即可');
    } catch {
      showToast('请长按输入框粘贴，电脑可按 Ctrl / ⌘ + V');
    }
  });

  els.clearSnapanyBtn.addEventListener('click', () => {
    clearSnapanyKey();
    localStorage.removeItem(VIDEO_SETUP_STEP_KEY);
    syncSettingsUI();
    showToast('已清除下载视频 Key');
  });
  els.clearTokenBtn.addEventListener('click', () => {
    clearToken();
    localStorage.removeItem(COPY_SETUP_STEP_KEY);
    syncSettingsUI();
    showToast('已清除提取文案 Token');
  });

  els.saveSettingsBtn.addEventListener('click', () => {
    const snapanyKey = els.snapanyKeyInput.value.trim();
    const token = els.tokenInput.value.trim();
    if (snapanyKey && !isValidSnapanyKey(snapanyKey)) {
      showToast('下载视频 Key 必须以 sk_snapany_ 开头，请检查是否粘错');
      els.snapanyKeyInput.focus();
      return;
    }
    if (token && looksLikeSnapanyKey(token)) {
      showToast('文案 Token 框里好像粘进了 SnapAny Key，请核对');
      els.tokenInput.focus();
      return;
    }

    saveSettings({
      snapanyKey,
      token,
      snapanyProxyUrl: els.snapanyProxyInput.value.trim(),
      xhsResolverUrl: els.xhsResolverInput.value.trim(),
      apiBase: els.apiBaseInput.value.trim(),
      timeoutSec: Number(els.timeoutInput.value),
    });
    if (snapanyKey) localStorage.removeItem(VIDEO_SETUP_STEP_KEY);
    if (token) localStorage.removeItem(COPY_SETUP_STEP_KEY);
    syncSettingsUI();
    closeSettingsModal();
    showToast('设置已保存到本机浏览器');
  });

  // 视频台输入与下载
  els.videoLinkInput.addEventListener('input', updateVideoDetection);
  els.videoPasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return showToast('剪贴板是空的');
      els.videoLinkInput.value = text;
      updateVideoDetection();
      showToast('已粘贴');
    } catch {
      showToast('浏览器未授权限，请长按输入框粘贴');
      els.videoLinkInput.focus();
    }
  });
  els.videoClearBtn.addEventListener('click', () => {
    els.videoLinkInput.value = '';
    els.videoErrorBox.classList.add('hidden');
    updateVideoDetection();
    els.videoLinkInput.focus();
  });
  els.videoExtractBtn.addEventListener('click', () => handleVideoExtract());
  els.videoCancelBtn.addEventListener('click', () => activeVideoAbort?.abort());
  if (els.reparseVideoBtn) {
    els.reparseVideoBtn.addEventListener('click', () => {
      const url = currentVideoRecord?.sourceUrl || els.videoLinkInput.value.trim();
      if (!url) return;
      switchView('video');
      els.videoLinkInput.value = url;
      updateVideoDetection();
      handleVideoExtract({ force: true });
    });
  }

  els.downloadVideoBtn.addEventListener('click', async () => {
    const videos = currentVideoRecord?.videos || [];
    const chosen = videos[selectedQualityIndex] || videos[0];
    if (!chosen) return;
    els.downloadVideoBtn.disabled = true;
    const origText = els.downloadVideoBtnText.textContent;
    els.downloadVideoBtnText.textContent = '正在准备下载…';
    const res = await triggerMediaDownload({
      url: chosen.url,
      filename: sanitizeFilename(currentVideoRecord.title, chosen.ext || 'mp4'),
      onProgress: (pct) => {
        if (pct !== null) {
          els.downloadVideoBtnText.textContent = `正在保存 ${pct}%…`;
        }
      },
    });
    els.downloadVideoBtn.disabled = false;
    els.downloadVideoBtnText.textContent = origText;
    if (res.mode === 'blob') showToast('视频已触发保存');
    else if (res.mode === 'direct_large') showToast(`文件较大（约 ${res.sizeMb} MB），已在新窗口打开原片保存`);
    else showToast('已打开直链，如在播放器打开请点右键或分享保存');
  });

  els.downloadCoverBtn.addEventListener('click', async () => {
    if (!currentVideoRecord?.cover) return;
    showToast('正在保存封面…');
    await triggerMediaDownload({
      url: currentVideoRecord.cover,
      filename: sanitizeFilename(`${currentVideoRecord.title}_封面`, 'jpg'),
    });
  });

  els.downloadAudioBtn.addEventListener('click', async () => {
    const audio = currentVideoRecord?.audios?.[0];
    if (!audio) return;
    showToast('正在保存纯音频…');
    await triggerMediaDownload({
      url: audio.url,
      filename: sanitizeFilename(currentVideoRecord.title, audio.ext || 'mp3'),
    });
  });

  // 文案台输入与导出
  els.linkInput.addEventListener('input', updateCopyDetection);
  els.pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return showToast('剪贴板是空的');
      els.linkInput.value = text;
      updateCopyDetection();
      showToast('已粘贴');
    } catch {
      showToast('浏览器未授权限，请长按输入框粘贴');
      els.linkInput.focus();
    }
  });
  els.clearInputBtn.addEventListener('click', () => {
    els.linkInput.value = '';
    els.errorBox.classList.add('hidden');
    updateCopyDetection();
    els.linkInput.focus();
  });
  els.extractBtn.addEventListener('click', () => handleCopyExtract());
  els.cancelExtractBtn.addEventListener('click', () => activeCopyAbort?.abort());
  if (els.reextractCopyBtn) {
    els.reextractCopyBtn.addEventListener('click', () => {
      const url = currentCopyRecord?.sourceUrl || els.linkInput.value.trim();
      if (!url) return;
      switchView('copy');
      els.linkInput.value = url;
      updateCopyDetection();
      handleCopyExtract({ force: true });
    });
  }
  els.retryQueryBtn.addEventListener('click', () => {
    if (lastFailedTaskId) handleFreeQueryTask(lastFailedTaskId);
  });

  els.copyFullTextBtn.addEventListener('click', () => {
    if (currentCopyRecord) copyText(currentCopyRecord.text || '', '完整口播文案已复制');
  });
  els.tabPlainBtn.addEventListener('click', () => {
    els.tabPlainBtn.classList.add('active');
    els.tabTimelineBtn.classList.remove('active');
    els.plainContentPane.classList.remove('hidden');
    els.timelineContentPane.classList.add('hidden');
  });
  els.tabTimelineBtn.addEventListener('click', () => {
    els.tabTimelineBtn.classList.add('active');
    els.tabPlainBtn.classList.remove('active');
    els.timelineContentPane.classList.remove('hidden');
    els.plainContentPane.classList.add('hidden');
  });
  els.exportMdBtn.addEventListener('click', () => {
    if (!currentCopyRecord) return;
    const md = buildMarkdownExport(currentCopyRecord);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sanitizeFilename(currentCopyRecord.title || '视频文案', 'md');
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出 Markdown 文件');
  });
}

function init() {
  syncSettingsUI();
  renderHistory();
  updateVideoDetection();
  updateCopyDetection();
  bindEvents();
  fetchRepoStarCount();

  if (requestedTaskId) {
    enterCopyChannel();
    if (getSettings().token) {
      handleFreeQueryTask(requestedTaskId);
    }
  } else {
    switchView('hub');
  }
}

init();
