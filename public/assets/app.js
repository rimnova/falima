(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const storageGet = (key, fallback = null) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const storageSet = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
  const storageRemove = key => { try { localStorage.removeItem(key); return true; } catch { return false; } };
  const dateFa = () => new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date());

  function initRitualGate(form, scope) {
    if (!form || !scope) return () => true;
    const steps = $$('[data-ritual-step]', scope);
    const ready = $('[data-ritual-ready]', scope);
    const submit = $('button[type="submit"]', form);
    const status = $('[data-ritual-status]', scope);
    if (!steps.length || !ready || !submit) return () => true;
    const isReady = () => steps.every(step => step.checked) && ready.checked;
    const refresh = () => {
      const completed = steps.filter(step => step.checked).length;
      const ok = isReady();
      submit.disabled = !ok;
      if (status) {
        if (ok) status.textContent = 'آماده‌ای؛ می‌توانی فال را بگشایی.';
        else if (completed === steps.length) status.textContent = 'سه گام کامل شد؛ تیک آمادگی نهایی را هم فعال کن.';
        else status.textContent = `${(steps.length - completed).toLocaleString('fa-IR')} گام دیگر باقی مانده است.`;
      }
    };
    [...steps, ready].forEach(input => input.addEventListener('change', refresh));
    refresh();
    return isReady;
  }

  // Navigation and seasonal theme.
  const menuToggle = $('.menu-toggle');
  const nav = $('#main-nav');
  menuToggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
  });
  $$('.main-nav a').forEach(a => a.addEventListener('click', () => {
    nav?.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }));

  const themeToggle = $('.theme-toggle');
  const savedTheme = storageGet('falima-theme');
  if (savedTheme === 'winter') document.body.classList.add('winter-mode');
  themeToggle?.addEventListener('click', () => {
    document.body.classList.toggle('winter-mode');
    const winter = document.body.classList.contains('winter-mode');
    storageSet('falima-theme', winter ? 'winter' : 'yalda');
    themeToggle.textContent = winter ? '🍎' : '❄';
    themeToggle.setAttribute('aria-label', winter ? 'بازگشت به تم یلدا' : 'فعال‌کردن تم زمستانی');
  });
  if (savedTheme === 'winter' && themeToggle) themeToggle.textContent = '🍎';

  // Search and category filters on the homepage.
  const search = $('#fortune-search');
  const cards = $$('.fortune-card[data-group]');
  const filters = $$('.filter-pill');
  const empty = $('#empty-state');
  let activeFilter = 'all';
  function updateCards() {
    if (!cards.length) return;
    const term = (search?.value || '').trim().toLocaleLowerCase('fa');
    let visible = 0;
    cards.forEach(card => {
      const matchesTerm = !term || card.dataset.search.includes(term) || card.textContent.toLocaleLowerCase('fa').includes(term);
      const matchesGroup = activeFilter === 'all' || card.dataset.group === activeFilter;
      const show = matchesTerm && matchesGroup;
      card.hidden = !show;
      if (show) visible++;
    });
    if (empty) empty.hidden = visible !== 0;
  }
  search?.addEventListener('input', updateCards);
  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(x => x.classList.toggle('active', x === btn));
    activeFilter = btn.dataset.filter;
    updateCards();
  }));

  // Readings can be shared as an exact link. The payload is encoded in the URL,
  // remains in the browser, and is never sent to a server by this static site.
  function toBase64Url(value) {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    let binary = '';
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function fromBase64Url(value) {
    if (!/^[A-Za-z0-9_-]{1,8000}$/.test(value)) return null;
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || data.version !== 1 || typeof data.title !== 'string' || typeof data.insight !== 'string') return null;
    return data;
  }
  function copyText(value) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value).then(() => true).catch(() => fallbackCopy(value));
    return Promise.resolve(fallbackCopy(value));
  }
  function fallbackCopy(value) {
    const input = document.createElement('textarea');
    input.value = value;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed'; input.style.opacity = '0'; input.style.top = '0'; input.style.left = '0';
    document.body.append(input); input.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    input.remove();
    return ok;
  }
  function downloadBlob(blob, filename) {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl; anchor.download = filename;
    document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
  function wrapCanvasText(ctx, text, maxWidth, maxLines = 4) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current); current = word;
      } else current = candidate;
    }
    if (current) lines.push(current);
    if (lines.length > maxLines) {
      const clipped = lines.slice(0, maxLines);
      clipped[maxLines - 1] = clipped[maxLines - 1].replace(/[،؛:.!?؟…]?$/, '') + '…';
      return clipped;
    }
    return lines;
  }
  function canvasText(ctx, text, x, y, width, font, color, lineHeight, maxLines = 4) {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.direction = 'rtl';
    const lines = wrapCanvasText(ctx, text, width, maxLines);
    lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight, width));
    return y + lines.length * lineHeight;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  async function makeShareImage(item) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    const winter = item.season === 'winter' || item.season === 'christmas' || item.season === 'new-year';
    const yalda = item.season === 'yalda';
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
    if (winter) { gradient.addColorStop(0, '#102238'); gradient.addColorStop(.55, '#183d52'); gradient.addColorStop(1, '#111b2b'); }
    else if (yalda) { gradient.addColorStop(0, '#341426'); gradient.addColorStop(.55, '#70233c'); gradient.addColorStop(1, '#25152d'); }
    else { gradient.addColorStop(0, '#11111f'); gradient.addColorStop(.55, '#2b1d32'); gradient.addColorStop(1, '#132b2a'); }
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const bgSource = item.kind === 'hafez' ? '/assets/hafez-book-art.svg'
      : item.season === 'yalda' ? '/assets/banner-yalda.svg'
      : item.season === 'new-year' ? '/assets/banner-new-year.svg'
      : winter ? '/assets/banner-christmas.svg'
      : item.fortuneId === 'programmer' ? '/assets/code-workspace.svg'
      : String(item.fortuneId || '').includes('business') ? '/assets/business-growth.svg'
      : '/assets/hero-hafez-pavilion.svg';
    try {
      const bgImage = new Image(); bgImage.src = bgSource; await bgImage.decode();
      const scale = Math.max(canvas.width / bgImage.width, canvas.height / bgImage.height);
      const sw = canvas.width / scale, sh = canvas.height / scale;
      const sx = (bgImage.width - sw) / 2, sy = (bgImage.height - sh) / 2;
      ctx.save(); ctx.globalAlpha = .19; ctx.drawImage(bgImage, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height); ctx.restore();
      const shade = ctx.createLinearGradient(0,0,1080,1350); shade.addColorStop(0,'rgba(12,12,22,.55)'); shade.addColorStop(1,'rgba(12,12,22,.8)'); ctx.fillStyle=shade; ctx.fillRect(0,0,1080,1350);
    } catch { /* Gradient-only card remains available when the image is offline. */ }
    const glow = ctx.createRadialGradient(170, 170, 10, 170, 170, 510);
    glow.addColorStop(0, winter ? 'rgba(164,213,235,.22)' : yalda ? 'rgba(235,130,130,.20)' : 'rgba(217,180,118,.2)');
    glow.addColorStop(1, winter ? 'rgba(164,213,235,0)' : yalda ? 'rgba(235,130,130,0)' : 'rgba(217,180,118,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Seasonal ornament: restrained snow crystals or pomegranate-like ruby circles.
    if (winter) {
      ctx.strokeStyle = 'rgba(218,239,250,.20)'; ctx.lineWidth = 2;
      for (const [x, y, r] of [[150,280,30],[900,390,22],[820,170,15],[230,1010,18]]) {
        ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.stroke();
        for (let a=0;a<6;a++) { const t=Math.PI*a/3; ctx.beginPath(); ctx.moveTo(x-Math.cos(t)*r*.8,y-Math.sin(t)*r*.8); ctx.lineTo(x+Math.cos(t)*r*.8,y+Math.sin(t)*r*.8); ctx.stroke(); }
      }
    } else if (yalda) {
      ctx.fillStyle = 'rgba(206,55,78,.17)';
      [[875,220,72],[160,1050,50],[905,1010,32]].forEach(([x,y,r])=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();});
      ctx.fillStyle = 'rgba(247,192,132,.35)';
      [[860,190],[890,230],[840,240],[910,205],[160,1038],[180,1060],[145,1070]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();});
    }
    ctx.strokeStyle = 'rgba(229,197,139,.55)'; ctx.lineWidth = 2;
    roundRect(ctx, 34, 34, 1012, 1282, 32); ctx.stroke();
    ctx.strokeStyle = 'rgba(229,197,139,.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(540, 690, 480, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = '#e5c58b'; ctx.textAlign = 'right'; ctx.direction = 'rtl';
    try { const logo = new Image(); logo.src = '/assets/falima-symbol.svg'; await logo.decode(); ctx.drawImage(logo, 66, 54, 118, 118); } catch { /* Logo is decorative; text mark remains. */ }
    ctx.font = '700 32px Vazirmatn, Tahoma, sans-serif'; ctx.fillText('فالیما  ·  FALIMA', 958, 104);
    ctx.font = '500 22px Vazirmatn, Tahoma, sans-serif'; ctx.fillStyle = '#c9bdc9'; ctx.fillText('یک نشانه، یک مکث، یک نگاه تازه', 958, 148);
    ctx.fillStyle = '#d9b77d'; ctx.font = '700 26px Vazirmatn, Tahoma, sans-serif'; ctx.fillText(item.kind === 'hafez' ? 'فال حافظ' : 'فال آنلاین', 958, 245);
    canvasText(ctx, item.title || 'پیام تو', 958, 320, 865, '800 56px Vazirmatn, Tahoma, sans-serif', '#fff7ed', 76, 2);
    ctx.strokeStyle = 'rgba(229,197,139,.38)'; ctx.beginPath(); ctx.moveTo(122, 490); ctx.lineTo(958, 490); ctx.stroke();
    let y = 565;
    if (item.kind === 'hafez' && Array.isArray(item.couplets)) {
      ctx.fillStyle = '#e5c58b'; ctx.font = '700 24px Vazirmatn, Tahoma, sans-serif'; ctx.fillText(`گزیده‌ای از غزل شماره ${item.poemNumber} · ${item.poemTitle || ''}`, 958, y); y += 55;
      const selection = item.couplets.slice(0, 3);
      for (const couplet of selection) {
        y = canvasText(ctx, couplet[0], 958, y, 850, '600 30px Vazirmatn, Tahoma, sans-serif', '#f4e9dc', 43, 1);
        y = canvasText(ctx, couplet[1], 958, y + 3, 850, '600 30px Vazirmatn, Tahoma, sans-serif', '#f4e9dc', 43, 1) + 22;
      }
      if (item.insight) {
        ctx.fillStyle = '#d9b77d'; ctx.font = '700 23px Vazirmatn, Tahoma, sans-serif'; ctx.fillText('برداشت ادبی', 958, Math.min(y + 8, 1010));
        y = canvasText(ctx, item.insight, 958, Math.min(y + 52, 1055), 850, '500 25px Vazirmatn, Tahoma, sans-serif', '#d8d0d6', 38, 4);
      }
    } else {
      y = canvasText(ctx, item.insight || '', 958, y, 850, '600 34px Vazirmatn, Tahoma, sans-serif', '#f5eadd', 53, 4);
      y += 36;
      if (item.opportunity) {
        ctx.fillStyle = '#d9b77d'; ctx.font = '700 23px Vazirmatn, Tahoma, sans-serif'; ctx.fillText('فرصت', 958, y); y += 44;
        y = canvasText(ctx, item.opportunity, 958, y, 850, '500 25px Vazirmatn, Tahoma, sans-serif', '#d8d0d6', 38, 3) + 22;
      }
      if (item.action) {
        ctx.fillStyle = '#d9b77d'; ctx.font = '700 23px Vazirmatn, Tahoma, sans-serif'; ctx.fillText('قدم پیشنهادی', 958, y); y += 44;
        y = canvasText(ctx, item.action, 958, y, 850, '500 25px Vazirmatn, Tahoma, sans-serif', '#d8d0d6', 38, 3);
      }
    }
    ctx.strokeStyle = 'rgba(229,197,139,.35)'; ctx.beginPath(); ctx.moveTo(122, 1182); ctx.lineTo(958, 1182); ctx.stroke();
    ctx.fillStyle = '#d4c5c6'; ctx.font = '500 21px Vazirmatn, Tahoma, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(item.kind === 'hafez' ? 'گزیده‌ای از غزل؛ متن کامل در لینک' : 'برای سرگرمی و خوداندیشی؛ نه پیش‌بینی قطعی آینده', 958, 1235);
    ctx.fillStyle = '#e5c58b'; ctx.font = '700 23px Vazirmatn, Tahoma, sans-serif'; ctx.fillText(location.host || 'FALIMA', 958, 1277);
    return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not render the share image')), 'image/png'));
  }
  async function shareImageAndLink(item, url, noteNode) {
    try {
      const blob = await makeShareImage(item);
      const file = new File([blob], 'falima-share.png', { type: 'image/png' });
      const text = `${item.title}\n${item.insight || item.poemTitle || ''}\n\nفالیما — برای سرگرمی و خوداندیشی`;
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: item.title, text, url });
        if (noteNode) noteNode.textContent = 'پنجره اشتراک‌گذاری باز شد.';
      } else {
        downloadBlob(blob, 'falima-share.png');
        const copied = await copyText(url);
        if (noteNode) noteNode.textContent = copied ? 'تصویر دانلود شد و لینک اختصاصی کپی شد.' : `تصویر دانلود شد. لینک: ${url}`;
      }
    } catch (error) {
      if (error?.name !== 'AbortError' && noteNode) noteNode.textContent = 'ساخت یا اشتراک‌گذاری تصویر انجام نشد؛ از گزینه دانلود تصویر استفاده کن.';
    }
  }

  // Standard editorial fortunes: each page has its own shareable reading URL.
  const panel = $('[data-reading-form]')?.closest('.reading-panel');
  if (panel) {
    const form = $('[data-reading-form]', panel);
    const ritualReady = initRitualGate(form, panel);
    const result = $('[data-reading-result]', panel);
    const payload = JSON.parse(panel.dataset.payload || '{}');
    const focusInput = $('#reading-focus', panel);
    const savedNote = $('[data-saved-note]', panel);
    let currentReading = null;
    let currentReadingIndex = -1;
    const baseReading = { insight: payload.insight, opportunity: payload.opportunity, caution: payload.caution, action: payload.action, prompt: payload.prompt };
    const readingBank = [baseReading, ...(Array.isArray(payload.variants) ? payload.variants : [])];
    const readingSeenKey = `falima-seen-readings-v2:${panel.dataset.fortune}`;
    const resetReadingButton = $('[data-reset-reading]', panel);
    let sessionSeenReadingIndexes = new Set();
    function getSeenReadingIndexes() {
      try {
        const value = JSON.parse(storageGet(readingSeenKey, '[]'));
        return Array.isArray(value) ? value.filter(x => Number.isInteger(x) && x >= 0 && x < readingBank.length) : [];
      } catch { return []; }
    }
    sessionSeenReadingIndexes = new Set(getSeenReadingIndexes());
    function chooseUnseenReading() {
      const seen = new Set([...sessionSeenReadingIndexes, ...getSeenReadingIndexes()]);
      const available = readingBank.map((_, index) => index).filter(index => !seen.has(index));
      if (!available.length) {
        savedNote.textContent = `هر ${readingBank.length} برداشت این دسته را خوانده‌ای. برای شروع چرخه تازه، دکمه «شروع چرخه تازه» را بزن.`;
        if (resetReadingButton) resetReadingButton.hidden = false;
        return null;
      }
      let chosenIndex = 0;
      if (window.crypto?.getRandomValues) {
        const value = new Uint32Array(1); window.crypto.getRandomValues(value);
        chosenIndex = value[0] % available.length;
      } else chosenIndex = Math.floor(Math.random() * available.length);
      const index = available[chosenIndex];
      seen.add(index);
      sessionSeenReadingIndexes = seen;
      storageSet(readingSeenKey, JSON.stringify([...seen]));
      return index;
    }
    function renderReading(index, title = null) {
      if (!Number.isInteger(index) || !readingBank[index]) return;
      const selectedFocus = (focusInput?.value || '').trim();
      const chosen = readingBank[index];
      currentReading = chosen;
      currentReadingIndex = index;
      const titleNode = $('[data-result-title]', result);
      titleNode.textContent = title || (selectedFocus ? `خوانش این نوبت درباره «${selectedFocus.slice(0, 55)}»` : `برداشت ${index + 1} از ${readingBank.length}`);
      $('[data-result-insight]', result).textContent = chosen.insight;
      $('[data-result-opportunity]', result).textContent = chosen.opportunity;
      $('[data-result-caution]', result).textContent = chosen.caution;
      $('[data-result-action]', result).textContent = chosen.action;
      $('[data-result-prompt]', result).textContent = chosen.prompt;
      $('[data-result-date]', result).textContent = dateFa();
      result.hidden = false;
      savedNote.textContent = '';
      if (resetReadingButton) resetReadingButton.hidden = true;
      result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    }
    function readNext() {
      const index = chooseUnseenReading();
      if (index !== null) renderReading(index);
    }
    function readingRecord() {
      return { version: 1, fortuneId: panel.dataset.fortune, title: payload.title, resultTitle: payload.title, season: panel.dataset.season || '', ...currentReading, createdAt: new Date().toISOString() };
    }
    function readingUrl() {
      return new URL(`/share/${encodeURIComponent(panel.dataset.fortune)}/${currentReadingIndex}/`, location.origin).toString();
    }
    form?.addEventListener('submit', event => { event.preventDefault(); if (!ritualReady()) { savedNote.textContent = 'برای گشودن فال، ابتدا سه گام نیت و تأیید آمادگی را کامل کن.'; return; } readNext(); });
    $('[data-new-reading]', panel)?.addEventListener('click', readNext);
    resetReadingButton?.addEventListener('click', () => {
      storageRemove(readingSeenKey);
      sessionSeenReadingIndexes = new Set();
      if (resetReadingButton) resetReadingButton.hidden = true;
      savedNote.textContent = 'چرخه تازه آغاز شد؛ نتیجه‌های این چرخه دوباره تکرار نخواهند شد.';
      readNext();
    });
    $('[data-save-reading]', panel)?.addEventListener('click', () => {
      const item = { id: panel.dataset.fortune, season: panel.dataset.season || '', title: payload.title, insight: currentReading.insight, opportunity: currentReading.opportunity, caution: currentReading.caution, action: currentReading.action, prompt: currentReading.prompt, href: readingUrl(), createdAt: new Date().toISOString() };
      try {
        const existing = JSON.parse(storageGet('falima-saved', '[]'));
        existing.unshift(item);
        if (!storageSet('falima-saved', JSON.stringify(existing.slice(0, 50)))) throw new Error('Storage unavailable');
        $('[data-save-reading]', panel).textContent = 'ذخیره شد ✓';
        savedNote.textContent = 'این نتیجه روی همین دستگاه ذخیره شد.';
      } catch { savedNote.textContent = 'ذخیره‌سازی در مرورگر در دسترس نیست.'; }
    });
    $('[data-copy-reading-link]', panel)?.addEventListener('click', async () => {
      const ok = await copyText(readingUrl());
      savedNote.textContent = ok ? 'لینک اختصاصی این نتیجه کپی شد.' : `لینک نتیجه: ${readingUrl()}`;
    });
    $('[data-download-reading]', panel)?.addEventListener('click', async () => {
      try { downloadBlob(await makeShareImage({ ...readingRecord(), kind: 'reading' }), 'falima-fal.png'); savedNote.textContent = 'تصویر فال دانلود شد.'; }
      catch { savedNote.textContent = 'ساخت تصویر ممکن نشد؛ دوباره تلاش کن.'; }
    });
    $('[data-share-reading]', panel)?.addEventListener('click', () => shareImageAndLink({ ...readingRecord(), kind: 'reading' }, readingUrl(), savedNote));

  }

  // Complete Hafez ghazal catalogue from Ganjoor's public static data.
  // Read poem IDs locally so no ghazal repeats until the complete catalogue is exhausted.
  const hafezReader = $('[data-hafez-reader]');
  if (hafezReader) {
    const form = $('[data-hafez-form]', hafezReader);
    const ritualReady = initRitualGate(form, hafezReader);
    const result = $('[data-hafez-result]', hafezReader);
    const note = $('[data-hafez-note]', hafezReader);
    const status = $('[data-hafez-status]', hafezReader);
    const focus = $('#hafez-focus', hafezReader);
    const countLabel = $('[data-hafez-count]', hafezReader);
    const resetButton = $('[data-hafez-reset]', hafezReader);
    const submitButton = $('[data-hafez-submit]', hafezReader);
    const catalogUrl = hafezReader.dataset.catalogUrl;
    const dataBase = hafezReader.dataset.dataBase;
    const seenKey = 'falima-hafez-seen-v2';
    const randomApi = 'https://api.ganjoor.net/api/ganjoor/hafez/faal';
    let catalog = null;
    let currentPoem = null;
    let sessionSeenPoems = new Set();
    let loading = false;

    function setBusy(value) {
      loading = value;
      if (submitButton) submitButton.disabled = value;
      $$('[data-hafez-new]', hafezReader).forEach(button => { button.disabled = value; });
    }
    function seenIds() {
      try {
        const value = JSON.parse(storageGet(seenKey, '[]'));
        const saved = Array.isArray(value) ? value.map(String) : [];
        return [...new Set([...saved, ...sessionSeenPoems])];
      } catch { return [...sessionSeenPoems]; }
    }
    function saveSeen(ids) {
      sessionSeenPoems = new Set([...sessionSeenPoems, ...ids.map(String)]);
      storageSet(seenKey, JSON.stringify([...sessionSeenPoems].slice(-2000)));
    }
    function pickRandom(items) {
      if (!items.length) return null;
      if (window.crypto?.getRandomValues) {
        const numbers = new Uint32Array(1); window.crypto.getRandomValues(numbers);
        return items[numbers[0] % items.length];
      }
      return items[Math.floor(Math.random() * items.length)];
    }
    async function fetchJson(url) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(url, { signal: controller.signal, mode: 'cors', cache: 'force-cache' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
      } finally { clearTimeout(timer); }
    }
    function getField(object, upper, lower) { return object?.[upper] ?? object?.[lower] ?? null; }
    function normalizeCatalog(raw) {
      const items = getField(raw, 'Poems', 'poems');
      if (!Array.isArray(items)) throw new Error('فهرست غزل‌ها قالب شناخته‌شده‌ای ندارد.');
      const output = [];
      const used = new Set();
      for (const item of items) {
        const fullUrl = String(getField(item, 'FullUrl', 'fullUrl') || '');
        const slug = fullUrl.split('/').filter(Boolean).pop();
        const id = String(getField(item, 'Id', 'id') ?? slug ?? '');
        if (!slug || !/^sh\d+$/i.test(slug) || used.has(slug)) continue;
        used.add(slug);
        output.push({ id, slug, title: String(getField(item, 'Title', 'title') || `غزل ${slug.replace(/\D/g, '')}`), fullUrl });
      }
      if (output.length < 50) throw new Error('فهرست غزلیات ناقص دریافت شد.');
      return output;
    }
    async function loadCatalog() {
      if (catalog) return catalog;
      if (countLabel) countLabel.textContent = 'در حال دریافت فهرست کامل…';
      const raw = await fetchJson(catalogUrl);
      catalog = normalizeCatalog(raw);
      if (countLabel) countLabel.textContent = `${catalog.length.toLocaleString('fa-IR')} غزل در فهرست`;
      updateSeenStatus();
      return catalog;
    }
    function updateSeenStatus() {
      if (!catalog || !status) return;
      const remaining = catalog.length - seenIds().filter(id => catalog.some(item => item.slug === id || item.id === id)).length;
      status.textContent = `${remaining.toLocaleString('fa-IR')} غزل خوانده‌نشده در این چرخه باقی مانده است.`;
    }
    function normalizePoem(raw, item = {}) {
      const versesRaw = getField(raw, 'Verses', 'verses');
      const sections = getField(raw, 'Sections', 'sections') || [];
      const section = sections[0] || {};
      let couplets = [];
      if (Array.isArray(versesRaw) && versesRaw.length) {
        const groups = new Map();
        [...versesRaw].sort((a,b) => Number(getField(a,'VOrder','vOrder') ?? 0) - Number(getField(b,'VOrder','vOrder') ?? 0)).forEach(verse => {
          const idx = String(getField(verse,'CoupletIndex','coupletIndex') ?? Math.floor(Number(getField(verse,'VOrder','vOrder') || 1)/2));
          const group = groups.get(idx) || { lines: [], summary: '' };
          const text = String(getField(verse,'Text','text') || '').trim();
          if (text) group.lines.push(text);
          group.summary ||= String(getField(verse,'CoupletSummary','coupletSummary') || '').trim();
          groups.set(idx, group);
        });
        couplets = [...groups.values()].map(group => ({ first: group.lines[0] || '', second: group.lines[1] || '', summary: group.summary })).filter(x => x.first || x.second);
      }
      if (!couplets.length) {
        const plain = getField(section, 'PlainText', 'plainText') || getField(raw, 'PlainText', 'plainText') || '';
        const lines = String(plain).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
        for (let i=0; i<lines.length; i+=2) couplets.push({ first: lines[i] || '', second: lines[i+1] || '', summary: '' });
      }
      const fullUrl = String(getField(raw, 'FullUrl', 'fullUrl') || item.fullUrl || `/hafez/ghazal/${item.slug || 'sh1'}`);
      const slug = fullUrl.split('/').filter(Boolean).pop() || item.slug || 'sh1';
      const id = String(getField(raw, 'Id', 'id') ?? item.id ?? slug);
      const title = String(getField(raw, 'Title', 'title') || item.title || `غزل ${slug.replace(/\D/g, '')}`);
      const rawSummary = String(getField(raw, 'PoemSummary', 'poemSummary') || '').trim();
      const summary = rawSummary.replace(/^(?:هوش\s*مصنوعی|خلاصه\s*خودکار)\s*[:：]\s*/,'').trim();
      const metre = getField(getField(raw,'Metre','metre') || {}, 'Rhythm', 'rhythm') || '';
      const sourceName = String(getField(raw,'SourceName','sourceName') || 'گنجور');
      const numberMatch = title.match(/\d+/);
      return {
        id, slug, number: numberMatch ? numberMatch[0] : slug.replace(/\D/g,''), title, fullUrl,
        metre: String(metre), summary, sourceName,
        sourceUrl: `https://ganjoor.net${fullUrl.startsWith('/') ? fullUrl : `/${fullUrl}`}`,
        couplets: couplets.map(x => [x.first, x.second]),
        coupletNotes: couplets.map(x => x.summary)
      };
    }
    async function fetchPoem(item) {
      const url = `${dataBase}poets/hafez/ghazal/${encodeURIComponent(item.slug)}.json`;
      const raw = await fetchJson(url);
      const poem = normalizePoem(raw, item);
      if (poem.couplets.length < 4) throw new Error('متن غزل کامل دریافت نشد.');
      return poem;
    }
    function updateHafezMetadata(poem) {
      const pageUrl = poemUrl(poem);
      const title = `فال حافظ · ${poem.title} | فالیما`;
      const description = (poem.summary || `متن کامل ${poem.title} از حافظ شیرازی همراه با شرح ابیات در صورت موجودبودن و برداشت ادبی فالیما.`).slice(0, 180);
      document.title = title;
      const setMeta = (selector, value, attr='content') => { const el = $(selector); if (el) el.setAttribute(attr, value); };
      setMeta('meta[name="description"]', description);
      setMeta('meta[property="og:title"]', title);
      setMeta('meta[property="og:description"]', description);
      setMeta('meta[property="og:url"]', pageUrl);
      setMeta('meta[name="twitter:title"]', title);
      setMeta('meta[name="twitter:description"]', description);
      const canonical = $('link[rel="canonical"]');
      if (canonical) canonical.href = pageUrl;
      history.replaceState(null, '', pageUrl.replace(location.origin, ''));
    }
    function poemUrl(poem) {
      return new URL(`/hafez/ghazal/${encodeURIComponent(poem.slug)}/`, location.origin).toString();
    }
    function renderPoem(poem, intention = '') {
      currentPoem = poem;
      $('[data-hafez-number]', result).textContent = `غزل شماره ${Number(poem.number || 0).toLocaleString('fa-IR')}`;
      $('[data-hafez-title]', result).textContent = poem.title;
      $('[data-hafez-theme]', result).textContent = poem.metre ? `وزن عروضی: ${poem.metre}` : 'غزل از دیوان حافظ';
      $('[data-hafez-focus]', result).textContent = intention ? `موضوعی که در ذهن داشتی: ${intention}` : '';
      const verseContainer = $('[data-hafez-verses]', result);
      verseContainer.replaceChildren();
      poem.couplets.forEach((couplet, index) => {
        const row = document.createElement('div'); row.className = 'hafez-couplet';
        const number = document.createElement('span'); number.className = 'couplet-index'; number.textContent = String(index + 1).padStart(2, '0');
        const lines = document.createElement('div'); lines.className = 'hafez-couplet-body';
        const first = document.createElement('p'); first.textContent = couplet[0]; lines.append(first);
        if (couplet[1]) { const second = document.createElement('p'); second.textContent = couplet[1]; lines.append(second); }
        const annotation = poem.coupletNotes?.[index];
        if (annotation) { const noteLine = document.createElement('small'); noteLine.className = 'couplet-summary'; noteLine.textContent = annotation; lines.append(noteLine); }
        row.append(number, lines); verseContainer.append(row);
      });
      const summaryWrap = $('[data-hafez-summary-wrap]', result);
      if (poem.summary) { $('[data-hafez-interpretation]', result).textContent = poem.summary; summaryWrap.hidden = false; }
      else { summaryWrap.hidden = true; }
      $('[data-hafez-action]', result).textContent = `غزل را از آغاز تا پایان یک‌بار پیوسته بخوان؛ سپس بیت‌هایی را که به موضوع نیتت نزدیک‌اند، در کنار بیت‌های پیش و پس از آن بررسی کن. وزن شعر: ${poem.metre || 'در رکورد منبع ثبت نشده است'}.`;
      $('[data-hafez-caution]', result).textContent = 'این یک خوانش ادبی و نمادین از شعر کلاسیک است؛ هیچ غزلی وقوع قطعی یک اتفاق، بازگشت شخص یا موفقیت مالی را تضمین نمی‌کند.';
      $('[data-hafez-reflection]', result).textContent = intention ? `در موضوع «${intention}»، کدام بیت بیشترین ارتباط را با پرسش تو دارد و چه برداشت دیگری می‌توان از همان بیت داشت؟` : 'کدام بیت بیش از همه توجهت را جلب کرد؟ آیا با خواندن بیت‌های قبل و بعد، برداشتت از آن تغییر می‌کند؟';
      $('[data-hafez-source]', result).href = poem.sourceUrl;
      $('[data-hafez-source]', result).textContent = `${poem.sourceName} · ${poem.title}`;
      $('[data-hafez-date]', result).textContent = dateFa();
      result.hidden = false;
      note.textContent = '';
      resetButton.hidden = true;
      updateSeenStatus();
      updateHafezMetadata(poem);
      result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    }
    function shareItem() {
      return { kind: 'hafez', title: `فال حافظ · ${currentPoem.title}`, poemNumber: currentPoem.number, poemTitle: currentPoem.title, couplets: currentPoem.couplets, insight: currentPoem.summary || 'متن کامل غزل حافظ را بخوان و مضمون ابیات را در نسبت با نیت خودت بررسی کن.', action: 'متن کامل غزل در لینک اختصاصی فالیما در دسترس است.', caution: 'خوانش ادبی و نمادین؛ نه پیش‌بینی قطعی آینده.' };
    }
    async function chooseNewPoem() {
      if (loading) return;
      setBusy(true);
      note.textContent = '';
      if (status) status.textContent = 'در حال گشودن دیوان و پیدا کردن غزلی خوانده‌نشده…';
      try {
        const list = await loadCatalog();
        const seen = new Set(seenIds());
        const remaining = list.filter(item => !seen.has(item.slug) && !seen.has(item.id));
        if (!remaining.length) {
          note.textContent = `همه ${list.length.toLocaleString('fa-IR')} غزل این چرخه خوانده شده‌اند. برای تکرار از ابتدا، خودت چرخه تازه را آغاز کن.`;
          resetButton.hidden = false;
          updateSeenStatus();
          return;
        }
        let pool = [...remaining];
        const maxAttempts = Math.min(10, pool.length);
        for (let attempt=0; attempt<maxAttempts; attempt++) {
          const item = pickRandom(pool);
          pool = pool.filter(x => x.slug !== item.slug);
          try {
            const poem = await fetchPoem(item);
            saveSeen([...seen, item.slug]);
            renderPoem(poem, (focus?.value || '').trim());
            if (status) status.textContent = `${(list.length - seenIds().length).toLocaleString('fa-IR')} غزل خوانده‌نشده باقی مانده است.`;
            return;
          } catch (error) {
            // Skip a broken record without marking it as read; another unique poem is attempted.
          }
        }
        note.textContent = 'چند رکورد از منبع در دسترس نبود. دوباره تلاش کن؛ هیچ غزل تکراری به‌عنوان نتیجه ثبت نشد.';
      } catch (error) {
        // Fallback to the official random-Hafez API when the static catalogue CDN is unavailable.
        try {
          const raw = await fetchJson(randomApi);
          const poem = normalizePoem(raw);
          const seen = new Set(seenIds());
          if (seen.has(poem.slug) || seen.has(poem.id)) throw new Error('غزل تصادفی قبلاً خوانده شده است.');
          saveSeen([...seen, poem.slug || poem.id]);
          renderPoem(poem, (focus?.value || '').trim());
          if (status) status.textContent = 'غزل از سرویس رسمی گنجور دریافت شد؛ فهرست کامل در حال حاضر از CDN در دسترس نیست.';
        } catch (fallbackError) {
          note.textContent = 'دریافت فهرست کامل غزل‌ها ممکن نشد. اتصال اینترنت را بررسی کن و دوباره تلاش کن؛ به‌جای نمایش چند متن محدود یا تکراری، نتیجه ناقص نشان نمی‌دهیم.';
          if (status) status.textContent = 'منبع غزل‌ها موقتاً در دسترس نیست.';
        }
      } finally { setBusy(false); }
    }
    form?.addEventListener('submit', event => { event.preventDefault(); if (!ritualReady()) { note.textContent = 'برای گشودن دیوان، ابتدا سه گام نیت و تأیید آمادگی را کامل کن.'; return; } chooseNewPoem(); });
    $('[data-hafez-new]', hafezReader)?.addEventListener('click', chooseNewPoem);
    resetButton?.addEventListener('click', () => {
      storageRemove(seenKey);
      sessionSeenPoems = new Set();
      note.textContent = 'چرخه تازه آغاز شد؛ انتخاب غزل‌ها دوباره از فهرست کامل انجام می‌شود.';
      resetButton.hidden = true;
      chooseNewPoem();
    });
    $('[data-hafez-copy]', hafezReader)?.addEventListener('click', async () => {
      if (!currentPoem) return;
      const url = poemUrl(currentPoem); const ok = await copyText(url);
      note.textContent = ok ? 'لینک اختصاصی همین غزل کپی شد.' : `لینک غزل: ${url}`;
    });
    $('[data-hafez-download]', hafezReader)?.addEventListener('click', async () => {
      if (!currentPoem) return;
      try { downloadBlob(await makeShareImage(shareItem()), `falima-hafez-${currentPoem.number}.png`); note.textContent = 'تصویر فال حافظ دانلود شد؛ متن کامل غزل در لینک همراه است.'; }
      catch { note.textContent = 'ساخت تصویر ممکن نشد؛ دوباره تلاش کن.'; }
    });
    $('[data-hafez-share]', hafezReader)?.addEventListener('click', () => {
      if (currentPoem) shareImageAndLink(shareItem(), poemUrl(currentPoem), note);
    });
    $('[data-hafez-save]', hafezReader)?.addEventListener('click', () => {
      if (!currentPoem) return;
      const item = { id: 'hafez', title: `فال حافظ · ${currentPoem.title}`, insight: currentPoem.summary || currentPoem.couplets.slice(0,3).map(x=>x.join(' ')).join(' / '), opportunity: currentPoem.metre, caution: 'خوانش ادبی و نمادین؛ نه پیش‌بینی قطعی.', action: 'متن کامل غزل را در لینک اختصاصی بخوان.', prompt: currentPoem.title, href: poemUrl(currentPoem), createdAt: new Date().toISOString() };
      let old = [];
      try { const parsed = JSON.parse(storageGet('falima-saved', '[]')); if (Array.isArray(parsed)) old = parsed; } catch { old = []; }
      old.unshift(item);
      const ok = storageSet('falima-saved', JSON.stringify(old.slice(0, 50)));
      note.textContent = ok ? 'غزل روی همین دستگاه ذخیره شد.' : 'ذخیره‌سازی در این مرورگر در دسترس نیست.';
    });
    async function openRequestedPoem() {
      const routeMatch = location.pathname.match(/\/hafez\/ghazal\/(sh\d+)\/?$/i);
      const requested = hafezReader.dataset.requestedSlug || new URLSearchParams(location.search).get('g') || routeMatch?.[1] || null;
      if (!requested) return;
      if (status) status.textContent = 'در حال بازکردن غزل اشتراک‌گذاری‌شده…';
      try {
        let item;
        if (/^sh\d+$/i.test(requested)) {
          const number = requested.replace(/\D/g,'');
          item = { id: String(2129 + Number(number)), slug: requested.toLowerCase(), title: `غزل شماره ${Number(number).toLocaleString('fa-IR')}`, fullUrl: `/hafez/ghazal/${requested.toLowerCase()}` };
        } else {
          const list = await loadCatalog();
          item = list.find(x => x.slug === requested || x.id === requested || x.slug === `sh${requested}`);
        }
        if (!item) throw new Error('شناسه غزل در فهرست موجود نیست.');
        const poem = await fetchPoem(item);
        saveSeen([...seenIds(), item.slug]);
        renderPoem(poem, (focus?.value || '').trim());
      } catch {
        note.textContent = 'این غزل در حال حاضر از منبع دریافت نشد. اتصال اینترنت را بررسی کن و دوباره لینک را باز کن.';
      }
    }
    loadCatalog().catch(() => {
      if (countLabel) countLabel.textContent = 'دریافت فهرست کامل نیازمند اتصال اینترنت است';
      if (status) status.textContent = 'منبع اصلی غزل‌ها موقتاً پاسخ نداد؛ هنگام گرفتن فال، سرویس جایگزین نیز بررسی می‌شود.';
    });
    openRequestedPoem();
  }


  const hafezIndexSearch = $('[data-hafez-index-search]');
  const hafezIndexItems = $$('[data-hafez-index-item]');
  const hafezIndexEmpty = $('[data-hafez-index-empty]');
  hafezIndexSearch?.addEventListener('input', () => {
    const term = hafezIndexSearch.value.trim().toLocaleLowerCase('fa');
    let visible = 0;
    hafezIndexItems.forEach(item => {
      const show = !term || item.textContent.toLocaleLowerCase('fa').includes(term) || item.dataset.search.toLocaleLowerCase('fa').includes(term);
      item.hidden = !show;
      if (show) visible++;
    });
    if (hafezIndexEmpty) hafezIndexEmpty.hidden = visible > 0;
  });

  // Static individual ghazal pages have the same image + canonical-link sharing controls.
  $$('.hafez-detail[data-poem-share]').forEach(article => {
    let poem;
    try { poem = JSON.parse(article.dataset.poemShare); } catch { return; }
    const note = $('[data-poem-note]', article);
    const item = { kind: 'hafez', title: `فال حافظ · غزل شماره ${poem.number}`, poemNumber: poem.number, poemTitle: poem.title, couplets: poem.couplets, insight: poem.interpretation, action: poem.action, caution: poem.caution };
    const url = new URL(`/fals/hafez/?g=sh${poem.number}`, location.origin).toString();
    $('[data-poem-copy]', article)?.addEventListener('click', async () => {
      const ok = await copyText(url); note.textContent = ok ? 'لینک غزل کپی شد.' : `لینک غزل: ${url}`;
    });
    $('[data-poem-download]', article)?.addEventListener('click', async () => {
      try { downloadBlob(await makeShareImage(item), `falima-hafez-${poem.number}.png`); note.textContent = 'تصویر غزل دانلود شد.'; }
      catch { note.textContent = 'ساخت تصویر ممکن نشد؛ دوباره تلاش کن.'; }
    });
    $('[data-poem-share]', article)?.addEventListener('click', () => shareImageAndLink(item, url, note));
  });


  // Crawlable static reading pages: the URL, canonical metadata and page content all identify the exact result.
  $$('[data-share-reading-page]').forEach(page => {
    let item;
    try { item = JSON.parse(page.dataset.shareReadingPage); } catch { return; }
    const note = $('[data-share-page-note]', page);
    const url = new URL(location.pathname, location.origin).toString();
    $('[data-share-page-image]', page)?.addEventListener('click', async () => {
      try { downloadBlob(await makeShareImage({ ...item, kind: 'reading' }), 'falima-reading.png'); if (note) note.textContent = 'تصویر فال دانلود شد.'; }
      catch { if (note) note.textContent = 'ساخت تصویر ممکن نشد؛ دوباره تلاش کن.'; }
    });
    $('[data-share-page-share]', page)?.addEventListener('click', () => shareImageAndLink({ ...item, kind: 'reading' }, url, note));
    $('[data-share-page-copy]', page)?.addEventListener('click', async () => {
      const ok = await copyText(url); if (note) note.textContent = ok ? 'لینک اختصاصی این نتیجه کپی شد.' : `لینک نتیجه: ${url}`;
    });
  });

  // Local saved readings.
  const savedItems = $('[data-saved-items]');
  if (savedItems) {
    const noSaved = $('[data-no-saved]');
    const readSaved = () => { try { const value = JSON.parse(storageGet('falima-saved', '[]')); return Array.isArray(value) ? value.filter(entry => entry && typeof entry === 'object') : []; } catch { return []; } };
    function renderSaved() {
      const entries = readSaved(); savedItems.replaceChildren();
      if (noSaved) noSaved.hidden = entries.length > 0;
      entries.forEach((entry, index) => {
        const article = document.createElement('article'); article.className = 'saved-card';
        const header = document.createElement('div'); header.className = 'saved-card-header';
        const title = document.createElement('h2'); title.textContent = entry.title || 'فال ذخیره‌شده';
        const date = document.createElement('time');
        const savedDate = entry.createdAt ? new Date(entry.createdAt) : null;
        date.textContent = savedDate && !Number.isNaN(savedDate.getTime()) ? new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(savedDate) : '';
        header.append(title, date);
        const insight = document.createElement('p'); insight.className = 'saved-insight'; insight.textContent = entry.insight || '';
        const details = document.createElement('p'); details.className = 'saved-detail';
        details.textContent = `فرصت/موضوع: ${entry.opportunity || '—'}  ·  یادآوری: ${entry.caution || '—'}`;
        const actions = document.createElement('div'); actions.className = 'saved-card-actions';
        const open = document.createElement('a'); open.className = 'text-link'; open.href = entry.href || '/'; open.textContent = 'بازکردن نتیجه ←';
        const remove = document.createElement('button'); remove.className = 'button button-ghost'; remove.type = 'button'; remove.textContent = 'حذف';
        remove.addEventListener('click', () => { const next = readSaved().filter((_, i) => i !== index); if (storageSet('falima-saved', JSON.stringify(next))) renderSaved(); });
        actions.append(open, remove); article.append(header, insight, details, actions); savedItems.append(article);
      });
    }
    $('[data-clear-saved]')?.addEventListener('click', () => { if (storageRemove('falima-saved')) renderSaved(); });
    renderSaved();
  }
})();
