import { mkdir, readFile, writeFile, copyFile, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fortunes, categories, site } from '../src/content.mjs';
import { additionalVariants } from '../src/reading-bank.mjs';
import { hafezSource } from '../src/hafez.mjs';
import { hafezIndex, hafezIndexSource } from '../src/hafez-index.mjs';

for (const fortune of fortunes) fortune.variants = [...(fortune.variants || []), ...(additionalVariants[fortune.id] || [])];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configuredSiteUrl = (process.env.FALIMA_SITE_URL || site.siteUrl).trim().replace(/\/+$/, '');
let parsedSiteUrl;
try { parsedSiteUrl = new URL(configuredSiteUrl); } catch { throw new Error('FALIMA_SITE_URL must be a valid absolute URL.'); }
if (!['https:', 'http:'].includes(parsedSiteUrl.protocol) || parsedSiteUrl.pathname !== '/' || parsedSiteUrl.search || parsedSiteUrl.hash) {
  throw new Error('FALIMA_SITE_URL must be an origin such as https://falima.example (without a path, query, or hash).');
}
const SITE_URL = parsedSiteUrl.origin;
const OUT = path.join(ROOT, 'dist');
const esc = (s='') => String(s).replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
function ogSvg(title, description, label='FALIMA') {
 const t = esc(String(title || 'فالیما').slice(0, 90));
 const d = esc(String(description || '').slice(0, 170));
 const l = esc(String(label || 'FALIMA').slice(0, 48));
 return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-labelledby="title desc"><title id="title">${t}</title><desc id="desc">${d}</desc><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#11111f"/><stop offset=".55" stop-color="#2b1d32"/><stop offset="1" stop-color="#132b2a"/></linearGradient><radialGradient id="glow"><stop stop-color="#d9b476" stop-opacity=".32"/><stop offset="1" stop-color="#d9b476" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" fill="url(#bg)"/><circle cx="930" cy="210" r="330" fill="url(#glow)"/><rect x="28" y="28" width="1144" height="574" rx="34" fill="none" stroke="#d9b476" stroke-opacity=".5" stroke-width="2"/><g fill="none" stroke="#d9b476" stroke-opacity=".25"><circle cx="930" cy="265" r="210"/><circle cx="930" cy="265" r="170"/><path d="M720 265H1140M930 55V475"/></g><g fill="#f0d7a3"><circle cx="1000" cy="135" r="5"/><circle cx="800" cy="430" r="6"/><circle cx="1100" cy="390" r="4"/></g><text x="1090" y="115" text-anchor="end" direction="rtl" fill="#d9b476" font-family="Tahoma,Arial,sans-serif" font-size="25" letter-spacing="3">${l}</text><text x="1090" y="292" text-anchor="end" direction="rtl" unicode-bidi="plaintext" fill="#fbf3e5" font-family="Noto Sans Arabic,Tahoma,Arial,sans-serif" font-size="58" font-weight="700">${t}</text><text x="1090" y="365" text-anchor="end" direction="rtl" unicode-bidi="plaintext" fill="#e2d5bf" font-family="Noto Sans Arabic,Tahoma,Arial,sans-serif" font-size="25">${d}</text><path d="M110 515H1090" stroke="#d9b476" stroke-opacity=".35"/><text x="1090" y="560" text-anchor="end" fill="#d9b476" font-family="Arial,sans-serif" font-size="22">falima.pages.dev</text><text x="110" y="560" text-anchor="start" fill="#d9b476" font-family="Arial,sans-serif" font-size="20">Developed by Abolfazl Naeimi</text></svg>`;
}
async function writeOg(name, title, description, label) {
 await writeFile(path.join(OUT, 'assets', name), ogSvg(title, description, label));
}

const slugPath = f => f.group === 'seasonal' ? `/special/${f.id}/` : f.group === 'business' ? `/business/${f.id}/` : `/fals/${f.id}/`;
const allLinks = fortunes.map(f => ({...f, href:slugPath(f)}));
const categoryLink = (group) => allLinks.filter(f=>f.group===group);
const css = await readFile(path.join(ROOT,'public/assets/styles.css'),'utf8');
const js = await readFile(path.join(ROOT,'public/assets/app.js'),'utf8');
const publicAssets = path.join(ROOT, 'public/assets');
await rm(OUT,{recursive:true,force:true});
await mkdir(OUT,{recursive:true});
await mkdir(path.join(OUT,'assets'),{recursive:true});
await writeFile(path.join(OUT,'assets/styles.css'),css);
await writeFile(path.join(OUT,'assets/app.js'),js);
for (const entry of await readdir(publicAssets, { withFileTypes: true })) {
 if (entry.isFile() && /\.svg$/i.test(entry.name)) await copyFile(path.join(publicAssets, entry.name), path.join(OUT, 'assets', entry.name));
}
await copyFile(path.join(ROOT,'public/favicon.svg'),path.join(OUT,'favicon.svg'));
await writeOg('og-falima.svg', 'فالیما | فال آنلاین رایگان و فال کسب‌وکار', site.description, 'FALIMA');

const cardArt = {
 hafez:'/assets/hafez-book-art.svg', tarot:'/assets/tarot-cards-art.svg', coffee:'/assets/coffee-art.svg',
 daily:'/assets/night-art.svg', weekly:'/assets/calendar-art.svg', monthly:'/assets/calendar-art.svg',
 love:'/assets/love-art.svg', dream:'/assets/night-art.svg', night:'/assets/night-art.svg', intention:'/assets/hafez-book-art.svg',
 'yes-no':'/assets/tarot-cards-art.svg',
 programmer:'/assets/code-workspace.svg', manager:'/assets/business-growth.svg', employee:'/assets/business-growth.svg',
 'business-owner':'/assets/business-growth.svg', 'business-finance':'/assets/business-growth.svg', brand:'/assets/brand-lab.svg',
 startup:'/assets/business-growth.svg', partnership:'/assets/brand-lab.svg', sales:'/assets/business-growth.svg', creator:'/assets/brand-lab.svg',
 'yalda-business':'/assets/banner-yalda.svg', christmas:'/assets/banner-christmas.svg', 'new-year':'/assets/banner-new-year.svg'
};
function card(f, featured=false){
  const art = cardArt[f.id];
  return `<a class="fortune-card ${featured?'featured-card':''} ${art?'has-art':''}" href="${f.href}" data-search="${esc((f.title+' '+f.short+' '+f.tag).toLowerCase())}" data-group="${f.group}">
    ${art?`<img class="fortune-card-image" src="${art}" alt="" loading="lazy" decoding="async">`:''}<span class="fortune-icon" aria-hidden="true">${f.icon}</span><span class="card-tag">${esc(f.tag)}</span>
    <strong>${esc(f.title)}</strong><span class="card-copy">${esc(f.short)}</span><span class="card-arrow" aria-hidden="true">←</span>
  </a>`;
}
function ritualSteps(f) {
  if (f.id === 'hafez') return [
    ['مکث و آرام‌شدن', 'چند لحظه در سکوت بنشین و چند نفس آرام بکش؛ برای عجله‌کردن نیست.'],
    ['نیت روشن', 'پرسشت را در دل، کوتاه و روشن بیان کن؛ بهتر است درباره مسیر و انتخاب خودت باشد.'],
    ['آیین دلخواه', 'در رسم‌های رایج، بعضی‌ها پیش از گشودن دیوان فاتحه یا دعای خیر می‌خوانند؛ این کار کاملاً اختیاری است.']
  ];
  if (f.id === 'tarot') return [
    ['یک موضوع مشخص انتخاب کن', 'به‌جای چند پرسش هم‌زمان، فقط روی یک موقعیت یا تصمیم تمرکز کن.'],
    ['سه زاویه را در نظر بگیر', 'گذشته، وضعیت اکنون و قدم بعدی را به‌عنوان چارچوبی نمادین برای تأمل در نظر بگیر.'],
    ['برای قطعیت انتظار نکش', 'کارت‌ها در فالیما ابزار روایت‌اند؛ شواهد و اختیار خودت از هر نمادی مهم‌ترند.']
  ];
  if (f.id === 'coffee') return [
    ['لحظه‌ای مکث کن', 'موضوعی را که ذهنت را مشغول کرده مشخص کن.'],
    ['به یک تصویر یا نماد فکر کن', 'این بخش خوانش متنی و نمادین است و تصویر فنجان را تحلیل نمی‌کند.'],
    ['برداشت را به خودت پیوند بده', 'تعبیرها قطعی نیستند؛ ارتباطشان با تجربه واقعی خودت را بسنج.']
  ];
  if (f.id === 'love') return [
    ['احساست را نام‌گذاری کن', 'ببین اکنون بیشتر به آرامش، شفافیت، گفت‌وگو یا تعیین مرز نیاز داری.'],
    ['پرسش را درباره خودت نگه دار', 'به‌جای حدس‌زدن ذهن فرد دیگر، روی خواسته‌ها و انتخاب‌های خودت تمرکز کن.'],
    ['احترام و اختیار را حفظ کن', 'هیچ فال یا نشانه‌ای جای گفت‌وگوی صریح، رضایت و مرزهای سالم را نمی‌گیرد.']
  ];
  if (f.id === 'yes-no') return [
    ['پرسش بله/خیر بساز', 'پرسش را کوتاه و طوری مطرح کن که واقعاً بتوان به آن بله یا خیر گفت.'],
    ['شرایط مهم را مرور کن', 'یک دلیل موافق، یک دلیل مخالف و مهم‌ترین مجهول را در ذهن بیاور.'],
    ['نتیجه را حکم تلقی نکن', 'پاسخ نمادین فقط شروعی برای بررسی است؛ تصمیم واقعی به شواهد و پیامدها وابسته است.']
  ];
  if (f.group === 'business' || f.id === 'brand' || f.id === 'startup') return [
    ['یک تصمیم را جدا کن', 'روی یک مسئله واقعی در محصول، تیم، مشتری یا عملیات تمرکز کن.'],
    ['واقعیت‌ها را به یاد بیاور', 'داده‌ها، محدودیت‌ها و منابع در دسترس را از حدس‌ها جدا کن.'],
    ['آماده یک آزمایش کوچک باش', 'برداشت فال را فقط ایده‌ای برای بررسی بدان؛ نه جایگزین تحلیل یا مشورت تخصصی.']
  ];
  if (f.id === 'dream') return [
    ['خواب را مرور کن', 'دو یا سه تصویر اصلی خواب را به خاطر بیاور یا یادداشت کن.'],
    ['احساس غالب را پیدا کن', 'ببین در خواب و پس از بیداری چه احساسی بیشتر همراهت بوده است.'],
    ['زمینه زندگی را در نظر بگیر', 'نمادها فرهنگ‌نامه قطعی ندارند؛ تجربه و شرایط شخصی تو مهم‌تر است.']
  ];
  if (f.id === 'night') return [
    ['روز را آرام مرور کن', 'به‌جای قضاوت، اتفاق‌های مهم امروز را به یاد بیاور.'],
    ['یک نکته خوب پیدا کن', 'حتی یک پیشرفت کوچک، گفت‌وگوی خوب یا چیزی که آموختی را ببین.'],
    ['فردا را سبک‌تر کن', 'فقط یک اولویت واقع‌بینانه برای فردا انتخاب کن و باقی را رها کن.']
  ];
  if (f.group === 'seasonal') return [
    ['به مسیر گذشته نگاه کن', 'یک تجربه، آموخته یا لحظه ارزشمند این دوره را به یاد بیاور.'],
    ['نیت دوره تازه را مشخص کن', 'به‌جای فهرست بلند، یک خواسته یا جهت اصلی انتخاب کن.'],
    ['قدم واقعی را تصور کن', 'به اولین اقدام کوچک و قابل انجام فکر کن؛ نتیجه نمادین تضمین آینده نیست.']
  ];
  return [
    ['مکث کن', 'چند نفس آرام بکش و از عجله برای دیدن پاسخ فاصله بگیر.'],
    ['نیتت را روشن کن', 'یک موضوع یا پرسش کوتاه انتخاب کن؛ لازم نیست اطلاعات شخصی بنویسی.'],
    ['ذهن را برای برداشت باز بگذار', 'نتیجه را فرصتی برای تأمل ببین، نه پیش‌بینی قطعی یا دستور تصمیم‌گیری.']
  ];
}
function intentionRitual(f) {
  const steps = ritualSteps(f);
  return `<section class="intention-ritual" aria-label="آماده‌سازی پیش از فال"><div class="ritual-heading"><span class="eyebrow">پیش از گشودن فال</span><h3>اول نیت؛ بعد نشانه</h3><p>این سه گام کوتاه کمک می‌کنند با تمرکز بیشتری وارد تجربه شوی. هر مرحله را پس از انجام علامت بزن.</p></div><div class="ritual-steps">${steps.map((step, index) => `<label class="ritual-step"><input type="checkbox" data-ritual-step><span class="ritual-step-number">۰${index + 1}</span><span class="ritual-step-copy"><b>${esc(step[0])}</b><small>${esc(step[1])}</small></span></label>`).join('')}</div><label class="ritual-ready"><input type="checkbox" data-ritual-ready><span>نیت کردم، سه مرحله را انجام دادم و آماده دریافت فال هستم.</span></label><p class="ritual-status" data-ritual-status role="status" aria-live="polite">پس از انجام سه مرحله، گزینه آمادگی را هم فعال کن تا فال گشوده شود.</p></section>`;
}
function readingDirectory(f) {
  const bank = [f, ...(f.variants || [])];
  return `<section class="reading-directory container"><div class="section-heading"><div><span class="eyebrow">پیوندهای مستقل و قابل اشتراک</span><h2>نمونه برداشت‌های ${esc(f.title)}</h2><p>هر نتیجه صفحه، لینک و توضیح مخصوص خودش را دارد.</p></div><span class="section-index">${bank.length.toLocaleString('fa-IR')} / برداشت</span></div><div class="reading-directory-grid">${bank.map((reading, index) => `<a class="reading-directory-card" href="/share/${f.id}/${index}/"><span>برداشت ${String(index + 1).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d])}</span><b>${esc(reading.insight)}</b><small>خواندن نتیجه کامل و لینک اختصاصی ←</small></a>`).join('')}</div></section>`;
}

function header(active=''){
 return `<a class="skip-link" href="#main">رفتن به محتوای اصلی</a><header class="site-header"><div class="container header-inner">
   <a class="brand" href="/" aria-label="فالیما، صفحه اصلی"><span class="brand-mark"><img src="/assets/falima-symbol.svg" alt="" width="40" height="40"></span><span><b>فالیما</b><small>FALIMA</small></span></a>
   <nav class="main-nav" id="main-nav" aria-label="منوی اصلی"><a class="${active==='home'?'active':''}" href="/">خانه</a><a href="/#discover">همه فال‌ها</a><a href="/#business">فال کسب‌وکار</a><a href="/fals/hafez/">فال حافظ</a><a href="/special/yalda-business/">ویژه یلدا</a><a href="/saved/">ذخیره‌ها</a></nav>
   <div class="header-actions"><button class="icon-btn theme-toggle" type="button" aria-label="تغییر حال‌وهوای زمستانی" title="تم زمستانی">❄</button><a class="button button-small button-primary" href="/#discover">شروع فال <span>←</span></a><button class="menu-toggle" aria-label="باز کردن منو" aria-expanded="false" aria-controls="main-nav"><i></i><i></i></button></div>
 </div></header>`;
}
function footer(){
 return `<footer class="site-footer"><div class="container footer-grid"><div class="footer-brand"><a class="brand" href="/"><span class="brand-mark"><img src="/assets/falima-symbol.svg" alt="" width="40" height="40"></span><span><b>فالیما</b><small>FALIMA</small></span></a><p>یک نشانه، یک مکث، یک نگاه تازه.</p><small>تجربه‌ای برای الهام و خوداندیشی؛ نه پیش‌بینی قطعی آینده.</small></div><div><b>دسترسی سریع</b><a href="/#discover">همه فال‌ها</a><a href="/#business">فال کسب‌وکار</a><a href="/special/yalda-business/">فال شب یلدا</a><a href="/fals/hafez/">فال حافظ واقعی</a></div><div><b>درباره فالیما</b><a href="/about/">درباره ما</a><a href="/guide/">راهنمای استفاده</a><a href="/privacy/">حریم خصوصی</a><a href="/saved/">فال‌های ذخیره‌شده</a></div></div><div class="container footer-bottom"><span>© ${new Date().getFullYear()} فالیما — FALIMA</span><span>ساخته‌شده برای لحظه‌ای مکث و نگاهی تازه</span></div><div class="container footer-credit"><span class="footer-credit-title">Developed by Abolfazl Naeimi</span><nav class="footer-credit-links" aria-label="Developer links"><a href="https://abolfazlnaeimi.github.io/folio/" target="_blank" rel="noopener noreferrer">Portfolio</a><a href="https://rimnova.workers.dev/" target="_blank" rel="noopener noreferrer">RimNova</a><a href="https://www.linkedin.com/in/abolfazl-naeimi/" target="_blank" rel="noopener noreferrer">LinkedIn</a></nav></div></footer>`;
}
function seo({title,description,path:pagePath,keywords=[],ogImage='/assets/og-falima.svg',ogType='website'}){
 const fullTitle = title ? `${title} | فالیما` : 'فالیما | فال آنلاین رایگان و فال کسب‌وکار';
 const canonical = `${SITE_URL}${pagePath}`;
 const imageUrl = ogImage.startsWith('http') ? ogImage : `${SITE_URL}${ogImage}`;
 const imageType = /\.jpe?g(?:$|[?#])/i.test(imageUrl) ? 'image/jpeg' : /\.svg(?:$|[?#])/i.test(imageUrl) ? 'image/svg+xml' : 'image/png';
 const robots = pagePath === '/saved/' || pagePath === '/404.html' ? 'noindex,follow' : 'index,follow,max-image-preview:large';
 return `<title>${esc(fullTitle)}</title><meta name="description" content="${esc(description||site.description)}"><meta name="keywords" content="${esc(keywords.join('، '))}"><link rel="canonical" href="${canonical}"><meta property="og:type" content="${ogType}"><meta property="og:locale" content="fa_IR"><meta property="og:site_name" content="فالیما"><meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(description||site.description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${imageUrl}"><meta property="og:image:secure_url" content="${imageUrl}"><meta property="og:image:type" content="${imageType}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(fullTitle)} — فالیما"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(fullTitle)}"><meta name="twitter:description" content="${esc(description||site.description)}"><meta name="twitter:image" content="${imageUrl}"><meta name="theme-color" content="#10101d"><meta name="robots" content="${robots}">`;
}
function shell({title,description,path:pagePath,body,active='',jsonld=null,keywords=[],ogImage='/assets/og-falima.svg',ogType='website'}){
 return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark light">${seo({title,description,path:pagePath,keywords,ogImage,ogType})}<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/styles.css"><script type="application/ld+json">${JSON.stringify(jsonld||{ '@context':'https://schema.org','@type':'WebSite','name':site.name,'alternateName':site.latin,'url':SITE_URL,'inLanguage':'fa-IR'})}</script><script defer src="/assets/app.js"></script></head><body>${header(active)}${body}${footer()}</body></html>`;
}
function heroArt(mode='yalda'){
 const src = mode==='winter' ? '/assets/banner-christmas.svg' : mode==='hafez' ? '/assets/hafez-book-art.svg' : '/assets/banner-yalda.svg';
 const alt = mode==='winter' ? 'تصویر هنری زمستان و کریسمس' : mode==='hafez' ? 'کتاب شعر و چراغ سنتی در شب' : 'انار، هندوانه و فانوس در تصویرسازی شب یلدا';
 return `<div class="hero-art ${mode==='winter'?'winter-art':'yalda-art'}"><img src="${src}" alt="${alt}" loading="eager" decoding="async"><span class="image-caption">تصویرسازی هنری فالیما</span></div>`;
}
function hafezWidget(f, requestedSlug = ''){
 return `<section class="reading-panel hafez-reader" id="reading-panel" data-hafez-reader data-requested-slug="${esc(requestedSlug)}" data-catalog-url="https://cdn.jsdelivr.net/gh/ganjoor/ganjoor-data@f912d73a1acbf646a8638fffe21c9bbc75806102/poets/hafez/ghazal/_cat.json" data-data-base="https://cdn.jsdelivr.net/gh/ganjoor/ganjoor-data@f912d73a1acbf646a8638fffe21c9bbc75806102/">
  <div class="hafez-intro-art"><img src="/assets/hafez-book-art.svg" alt="کتاب شعر و چراغ سنتی؛ تصویرسازی هنری برای تجربه فال حافظ" loading="lazy" decoding="async"><div><span class="eyebrow">دیوان حافظ · متن کامل غزل</span><h2>نیت کن؛ دیوان را بگشا</h2><p>غزل به‌صورت کامل از فهرست عمومی گنجور دریافت می‌شود. در هر چرخه، غزل‌های خوانده‌نشده انتخاب می‌شوند تا تکراری نباشند.</p><span class="hafez-count-pill"><span data-hafez-count>در حال بررسی فهرست غزل‌ها…</span></span></div></div>
  ${intentionRitual(f)}
  <form class="reading-form" data-hafez-form><label for="hafez-focus">موضوع نیت <span>اختیاری؛ فقط برای نمایش کنار نتیجه</span></label><div class="input-row"><input id="hafez-focus" name="focus" maxlength="90" placeholder="مثلاً درباره تصمیمی که پیش رو دارم…" autocomplete="off"><button class="button button-primary" type="submit" data-hafez-submit>گشودن دیوان <span>✦</span></button></div><p class="form-hint">عبارت نیت در مرورگر می‌ماند و به گنجور یا سرویس دیگری ارسال نمی‌شود.</p></form>
  <p class="hafez-status" data-hafez-status role="status" aria-live="polite">پس از نیت و تکمیل سه گام بالا، با اتصال اینترنت دیوان گشوده می‌شود.</p>
  <div class="hafez-result" data-hafez-result hidden aria-live="polite">
   <div class="result-top"><span class="result-label">فال حافظ تو</span><span class="result-date" data-hafez-date></span></div>
   <div class="hafez-title-row"><div><span class="eyebrow" data-hafez-number></span><h3 data-hafez-title></h3><p class="hafez-theme" data-hafez-theme></p><p class="hafez-focus-note" data-hafez-focus></p></div><span class="hafez-seal">ح</span></div>
   <div class="hafez-poem" data-hafez-verses></div>
   <section class="hafez-interpretation" data-hafez-summary-wrap hidden><span class="eyebrow">خلاصه مضمون در داده منبع</span><p data-hafez-interpretation></p><small>این خلاصه، شرح یگانه یا حکم قطعی شعر نیست؛ متن کامل غزل و شرح بیت‌ها را در اولویت قرار بده.</small></section>
   <div class="result-points hafez-points"><div><b>خوانش و تأمل</b><p data-hafez-action></p></div><div><b>یادآوری</b><p data-hafez-caution></p></div></div>
   <div class="result-reflection"><span>برای تأمل درباره نیت</span><p data-hafez-reflection></p></div>
   <p class="hafez-attribution">متن غزل: <a data-hafez-source href="https://ganjoor.net/hafez" rel="noopener" target="_blank">گنجور</a> · داده عمومی <a href="https://github.com/ganjoor/ganjoor-data" rel="noopener" target="_blank">ganjoor-data</a>. شرح‌های ابیات در صورت موجودبودن از داده منبع آمده‌اند. برداشت نهایی با خواننده است.</p>
   <div class="result-actions"><button class="button button-primary" type="button" data-hafez-new>غزل تازه و خوانده‌نشده</button><button class="button button-ghost" type="button" data-hafez-share>اشتراک‌گذاری عکس و لینک</button><button class="button button-ghost" type="button" data-hafez-download>دانلود تصویر فال</button><button class="button button-ghost" type="button" data-hafez-copy>کپی لینک همین غزل</button><button class="button button-ghost" type="button" data-hafez-save>ذخیره در این دستگاه</button></div>
   <button class="button button-ghost hafez-reset" type="button" data-hafez-reset hidden>شروع چرخه تازه دیوان</button>
   <p class="saved-note" data-hafez-note role="status"></p>
  </div>
  <div class="hafez-method"><b>روش انتخاب و جلوگیری از تکرار</b><p>فهرست غزلیات حافظ از مخزن داده عمومی گنجور خوانده می‌شود. شناسه غزل‌هایی که در این مرورگر خوانده‌ایم ذخیره می‌شود؛ تا زمانی که غزل استفاده‌نشده وجود داشته باشد، غزل تکراری انتخاب نمی‌شود. پس از پایان کل فهرست، شروع چرخه جدید فقط با انتخاب خودت انجام می‌شود.</p></div>
 </section>`;
}
function resultWidget(f){
 if(f.id==='hafez') return hafezWidget(f);
 return `<section class="reading-panel" id="reading-panel" data-fortune="${f.id}" data-season="${f.season || ''}" data-payload="${esc(JSON.stringify({title:f.title,insight:f.insight,opportunity:f.opportunity,caution:f.caution,action:f.action,prompt:f.prompt,variants:f.variants||[]}))}"><div class="reading-heading"><div><span class="eyebrow">تجربه اختصاصی فالیما</span><h2>فال خودت را دریافت کن</h2><p>۶ برداشت تحریریه‌ای مستقل؛ تا پایان چرخه، نتیجه تکراری نمایش داده نمی‌شود.</p></div><span class="reading-stamp">✧</span></div>
 ${intentionRitual(f)}
 <form class="reading-form" data-reading-form><label for="reading-focus">موضوعی که دوست داری روی آن تمرکز کنی <span>اختیاری</span></label><div class="input-row"><input id="reading-focus" name="focus" maxlength="90" placeholder="مثلاً شروع یک پروژه تازه…" autocomplete="off"><button class="button button-primary" type="submit">دریافت فال <span>✦</span></button></div><p class="form-hint">اطلاعات شخصی یا حساس وارد نکن؛ این بخش فقط برای تمرکز ذهنی توست.</p></form>
 <div class="reading-result" data-reading-result hidden aria-live="polite"><div class="result-top"><span class="result-label">پیام نمادین تو</span><span class="result-date" data-result-date></span></div><h3 data-result-title>پیام امروز</h3><p class="result-insight" data-result-insight></p><div class="result-points"><div><b>فرصت</b><p data-result-opportunity></p></div><div><b>یادآوری</b><p data-result-caution></p></div><div><b>قدم پیشنهادی</b><p data-result-action></p></div></div><div class="result-reflection"><span>برای فکرکردن</span><p data-result-prompt></p></div><div class="result-actions"><button class="button button-primary" type="button" data-new-reading>فال تازه</button><button class="button button-ghost" type="button" data-share-reading>اشتراک‌گذاری عکس و لینک</button><button class="button button-ghost" type="button" data-download-reading>دانلود تصویر</button><button class="button button-ghost" type="button" data-copy-reading-link>کپی لینک اختصاصی</button><button class="button button-ghost" type="button" data-save-reading>ذخیره در این دستگاه</button></div><button class="button button-ghost reading-reset" type="button" data-reset-reading hidden>شروع چرخه تازه</button><p class="saved-note" data-saved-note role="status"></p></div>
 </section>`;
}
const homeBody = `<main id="main">
 <section class="hero hero-home"><div class="container hero-grid"><div class="hero-copy"><span class="eyebrow"><i></i> دنیایی از نشانه‌ها و الهام</span><h1>گاهی فقط یک <em>نشانه</em><br>برای شروع کافی‌ست.</h1><p class="hero-lead">فال روزانه، فال‌های شخصی و خوانش‌های ویژه کسب‌وکار؛ تجربه‌ای رایگان برای مکث، کشف زاویه‌های تازه و فکرکردن به قدم بعدی.</p><div class="hero-actions"><a class="button button-primary" href="#discover">فال خودت را پیدا کن <span>←</span></a><a class="button button-outline" href="/special/yalda-business/">تجربه ویژه یلدا <span>✦</span></a></div><div class="hero-proof"><span><b>✧</b> رایگان و آنلاین</span><span><b>◈</b> بدون ثبت‌نام</span><span><b>♡</b> ذخیره روی دستگاه</span></div></div>${heroArt('yalda')}</div><div class="hero-bottom container"><span>فالیما · یک نشانه، یک مکث، یک نگاه تازه</span><span>برای سرگرمی و خوداندیشی</span></div></section>
 <section class="seasonal-strip container" aria-label="فال‌های مناسبتی پیش رو"><article class="seasonal-card seasonal-yalda"><img class="seasonal-bg" src="/assets/banner-yalda.svg" alt="انار، هندوانه و فانوس شب یلدا" loading="lazy"><div class="seasonal-copy"><span class="season-badge">ویژه شب یلدا · ۳۰ آذر</span><h2>بلندترین شب،<br>آغاز یک نیت تازه</h2><p>فال اختصاصی شب یلدا برای کسب‌وکارها و آدم‌هایی که به مسیرشان فکر می‌کنند.</p><a class="text-link" href="/special/yalda-business/">ورود به تجربه یلدا <span>←</span></a></div></article><article class="seasonal-card seasonal-christmas"><img class="seasonal-bg" src="/assets/banner-christmas.svg" alt="درخت کریسمس و آدم‌برفی در منظره برفی" loading="lazy"><div class="seasonal-copy"><span class="season-badge">کریسمس · ۲۵ دسامبر</span><h2>نور، آرامش،<br>شروعی دوباره</h2><p>خوانش مناسبتی کریسمس با حال‌وهوای زمستانی و پیام‌های تأمل‌برانگیز.</p><a class="text-link" href="/special/christmas/">دریافت فال کریسمس <span>←</span></a></div></article><article class="seasonal-card seasonal-newyear"><img class="seasonal-bg" src="/assets/banner-new-year.svg" alt="تصویر هنری جشن آغاز سال نو" loading="lazy"><div class="seasonal-copy"><span class="season-badge">سال نو میلادی · ۱ ژانویه</span><h2>فصل تازه،<br>انتخاب‌های تازه</h2><p>برای مرور سالی که گذشت و نوشتن قدم‌های واقع‌بینانه سال آینده.</p><a class="text-link" href="/special/new-year/">فال سال نو میلادی <span>←</span></a></div></article></section>
 <section class="section container" id="discover"><div class="section-heading"><div><span class="eyebrow">از کجا شروع کنیم؟</span><h2>فال مناسب لحظه‌ات را پیدا کن</h2><p>جست‌وجو کن یا از دسته‌بندی‌ها شروع کن.</p></div><span class="section-index">۰۱ / کشف</span></div><div class="discover-tools"><label class="search-box"><span>⌕</span><input type="search" id="fortune-search" placeholder="جست‌وجوی فال؛ مثلاً برنامه‌نویس، عشق، مالی…" aria-label="جست‌وجوی فال"><kbd>جست‌وجو</kbd></label><div class="filter-pills" role="group" aria-label="فیلتر دسته‌بندی"><button class="filter-pill active" data-filter="all" type="button">همه</button><button class="filter-pill" data-filter="personal" type="button">شخصی</button><button class="filter-pill" data-filter="business" type="button">کسب‌وکار</button><button class="filter-pill" data-filter="seasonal" type="button">مناسبتی</button></div></div><div class="fortune-grid" id="fortune-grid">${allLinks.map(f=>card(f)).join('')}</div><p class="empty-state" id="empty-state" hidden>فالی با این عبارت پیدا نشد. عبارت دیگری را امتحان کن.</p></section>
 <section class="business-section" id="business"><div class="container"><div class="section-heading light-heading"><div><span class="eyebrow">فال‌هایی برای دنیای حرفه‌ای</span><h2>وقتی پای کسب‌وکار در میان است</h2><p>هر نقش، دغدغه‌ها و تصمیم‌های خودش را دارد. فالیما برای هرکدام تجربه‌ای اختصاصی دارد.</p></div><span class="section-index">۰۲ / مسیر حرفه‌ای</span></div><div class="business-highlight"><div class="business-highlight-copy"><span class="eyebrow">یک نگاه تازه به مسیر رشد</span><h3>از ایده تا اجرا،<br>از تیم تا برند.</h3><p>فال مدیران، برنامه‌نویسان، برندها، استارتاپ‌ها و جریان مالی کسب‌وکار؛ با پرسش‌ها و پیشنهادهایی متناسب با دنیای واقعی کار.</p><a class="button button-light" href="/business/business-finance/">شروع با فال کسب‌وکار <span>←</span></a></div><div class="business-art"><img src="/assets/business-growth.svg" alt="تصویر نمادین رشد و برنامه‌ریزی کسب‌وکار" loading="lazy"><span>رشد پایدار، با تصمیم آگاهانه</span></div></div><div class="business-grid">${categoryLink('business').map(f=>card(f,true)).join('')}</div></div></section>
 <section class="section container"><div class="section-heading"><div><span class="eyebrow">فالی برای هر حال‌وهوا</span><h2>محبوب‌های فالیما</h2><p>برای لحظه‌هایی که دنبال یک زاویه دید تازه‌ای.</p></div><a class="text-link" href="#discover">دیدن همه فال‌ها <span>←</span></a></div><div class="popular-grid">${['daily','hafez','tarot','love'].map(id=>card(allLinks.find(f=>f.id===id),true)).join('')}</div></section>
 <section class="how-section"><div class="container how-grid"><div><span class="eyebrow">ساده، سریع، برای خودت</span><h2>سه قدم تا یک مکث تازه</h2><p>بدون ساخت حساب و بدون پیچیدگی؛ فال موردنظرت را انتخاب کن و تجربه‌ات را بساز.</p></div><div class="how-steps"><article><span>۰۱</span><div><b>انتخاب کن</b><p>از میان فال‌های شخصی، کاری یا مناسبتی، موضوعت را پیدا کن.</p></div></article><article><span>۰۲</span><div><b>تمرکز کن</b><p>موضوعی را در ذهن داشته باش یا یک عبارت کوتاه و غیرحساس بنویس.</p></div></article><article><span>۰۳</span><div><b>برداشتت را بساز</b><p>پیام، فرصت، یادآوری و قدم پیشنهادی را بخوان و با نگاه خودت تفسیر کن.</p></div></article></div></div></section>
 <section class="disclaimer container"><span class="disclaimer-icon">✧</span><div><b>یک یادآوری صادقانه</b><p>فال‌های فالیما برای سرگرمی، الهام و خوداندیشی هستند و پیش‌بینی علمی یا تضمین نتیجه نیستند. تصمیم‌های مالی، شغلی، حقوقی و مهم زندگی را بر اساس اطلاعات معتبر و مشورت تخصصی بگیر.</p></div><a href="/guide/">راهنمای استفاده <span>←</span></a></section>
 </main>`;
await writeFile(path.join(OUT,'index.html'),shell({title:'فال آنلاین رایگان و فال کسب‌وکار',description:site.description,path:'/',body:homeBody,active:'home',keywords:['فال آنلاین','فال رایگان','فال روزانه','فال کسب و کار','فال برنامه نویسان','فال حافظ','فال تاروت','فال قهوه']}));

const hafezLibrary = `<section class="hafez-library container"><div class="hafez-library-feature"><img src="/assets/hafez-book-art.svg" alt="کتاب شعر فارسی و فانوس؛ تصویرسازی هنری" loading="lazy"><div><span class="eyebrow">دیوان حافظ · غزل‌های کامل</span><h2>از یک غزلِ واقعی، نه چند متن تکراری</h2><p>فالیما فهرست غزل‌های حافظ را از داده عمومی گنجور می‌خواند، متن کامل غزل انتخاب‌شده را نمایش می‌دهد و تا پیش از تمام‌شدن فهرست، غزل خوانده‌شده را دوباره انتخاب نمی‌کند.</p><a class="button button-primary" href="#reading-panel">گشودن دیوان حافظ <span>←</span></a><p class="hafez-attribution">منبع شعر و داده: <a href="${hafezSource.repository}" target="_blank" rel="noopener">گنجور</a> · <a href="${hafezSource.licenseUrl}" target="_blank" rel="noopener">${hafezSource.license}</a>. مجوز داده، استفاده تجاری از مجموعه را پوشش نمی‌دهد؛ پیش از تجاری‌سازی باید مجوز مناسب بررسی شود.</p></div></div></section>`;

for (const f of fortunes){
 await writeOg(`og-${f.id}.svg`, f.title, f.description, f.tag);
 const p=slugPath(f); const dest=path.join(OUT,p.slice(1),'index.html'); await mkdir(path.dirname(dest),{recursive:true});
 const rel=allLinks.filter(x=>x.id!==f.id && x.group===f.group).slice(0,4);
 const seasonal = f.group==='seasonal';
 const top = seasonal ? `<section class="season-hero ${f.season==='winter'?'winter-mode':'yalda-mode'}"><div class="container season-hero-inner"><div class="season-hero-copy"><span class="season-badge">${esc(f.tag)}</span><h1>${esc(f.title)}</h1><p>${esc(f.intro)}</p><a class="button button-primary" href="#reading-panel">شروع تجربه <span>←</span></a></div>${heroArt(f.season==='winter'?'winter':'yalda')}</div></section>` : `<section class="page-hero"><div class="container page-hero-inner"><div><a class="back-link" href="/">خانه <span>←</span> ${f.group==='business'?'فال کسب‌وکار':'فال‌های شخصی'}</a><span class="eyebrow">${esc(f.tag)}</span><h1>${esc(f.title)}</h1><p>${esc(f.intro)}</p></div><div class="page-hero-icon">${f.icon}</div></div></section>`;
 const crumbs = `<nav class="breadcrumbs container" aria-label="مسیر صفحه"><a href="/">خانه</a><span>/</span><span>${esc(f.title)}</span></nav>`;
 const usageText = f.group==='business' ? 'در فضای حرفه‌ای، برداشت این فال را به یک گفت‌وگوی واقعی، یک شاخص قابل سنجش یا یک آزمایش کوچک وصل کن. برای تصمیم‌های مالی و مدیریتی، داده‌های واقعی و نظر متخصصان را مبنا قرار بده.' : f.group==='seasonal' ? 'این تجربه مناسبتی برای مرور مسیر، قدردانی و ساختن یک نیت تازه طراحی شده است. می‌توانی پیام را با تجربه‌های همین فصل یا هدفی که برای شروع دوره بعد داری پیوند بدهی.' : 'برای استفاده بهتر، چند لحظه درباره موضوعی که در ذهنت است فکر کن و ببین کدام بخش پیام با تجربه واقعی تو ارتباط دارد. لازم نیست همه جمله‌ها را به خودت نسبت بدهی؛ بخش مفید را انتخاب کن.';
 const description = `<section class="content-section container"><div class="content-main"><span class="eyebrow">درباره این تجربه</span><h2>${esc(f.title)} در فالیما</h2><p>${esc(f.description)}</p><p>${esc(usageText)}</p><h3>چطور برداشت فال را به یک قدم تبدیل کنم؟</h3><p>پیام اصلی را با شرایط واقعی خودت مقایسه کن. سپس یک اقدام کوچک، روشن و کم‌ریسک انتخاب کن؛ اقدامی که انجام‌شدنش به انتخاب و تلاش خودت وابسته باشد. اگر نتیجه با واقعیت موقعیتت سازگار نیست، آن را کنار بگذار.</p><div class="editorial-note"><span>✧</span><p>${esc(f.insight)}</p></div><h3>آیا این فال پیش‌بینی قطعی آینده است؟</h3><p>خیر. فالیما از محتوای تحریریه‌ای و الگوهای نمادین برای سرگرمی و خوداندیشی استفاده می‌کند. نتیجه‌ها تضمین رخداد، مشاوره تخصصی یا جایگزین بررسی واقعیت نیستند.</p></div><aside class="content-aside"><span>در این فال می‌خوانی</span><ul><li>پیام اصلی</li><li>فرصت پیش رو</li><li>یادآوری مهم</li><li>قدم پیشنهادی</li></ul></aside></section>`;
 const related = `<section class="related-section container"><div class="section-heading"><div><span class="eyebrow">ادامه مسیر</span><h2>شاید این فال هم برایت جالب باشد</h2></div><a class="text-link" href="/#discover">همه فال‌ها <span>←</span></a></div><div class="related-grid">${rel.map(x=>card(x)).join('')}</div></section>`;
 const body=`<main id="main">${top}${crumbs}${resultWidget(f)}${f.id==='hafez'?hafezLibrary:''}${description}${f.id==='hafez'?'':readingDirectory(f)}${related}<section class="disclaimer container"><span class="disclaimer-icon">✧</span><div><b>یادآوری مهم</b><p>این محتوا برای سرگرمی و خوداندیشی است و پیش‌بینی قطعی یا توصیه تخصصی محسوب نمی‌شود.</p></div><a href="/guide/">بیشتر بدان <span>←</span></a></section></main>`;
 const keywords=f.id==='hafez'?['فال حافظ','فال حافظ آنلاین','فال حافظ واقعی','غزل حافظ','دیوان حافظ','تعبیر فال حافظ']: [f.title,'فال آنلاین','فال رایگان',f.group==='business'?'فال کسب و کار':'فال فارسی'];
 const schema=[{'@context':'https://schema.org','@type':'WebPage','name':f.title,'description':f.description,'url':`${SITE_URL}${p}`,'inLanguage':'fa-IR','isPartOf':{'@type':'WebSite','name':site.name,'url':SITE_URL}},{'@context':'https://schema.org','@type':'FAQPage','mainEntity':[{'@type':'Question','name':`آیا ${f.title} آینده را قطعی پیش‌بینی می‌کند؟`,'acceptedAnswer':{'@type':'Answer','text':'خیر. این تجربه برای سرگرمی و خوداندیشی است و پیش‌بینی علمی یا تضمین نتیجه نیست.'}},{'@type':'Question','name':`چطور از ${f.title} استفاده کنم؟`,'acceptedAnswer':{'@type':'Answer','text':'موضوعی را در ذهن داشته باش، پیام را بخوان و فقط نکته‌ای را که با شرایط واقعی تو سازگار است به یک اقدام کوچک و سنجیده تبدیل کن.'}}]}];
 await writeFile(dest,shell({title:f.title,description:f.description,path:p,body,jsonld:schema,keywords,ogImage:f.id==='hafez'?'/assets/og-hafez.svg':`/assets/og-${f.id}.svg`}));
}


// Every shareable non-Hafez result has a real static URL with complete HTML,
// canonical metadata and its own Open Graph cover (not a JS-only query payload).
const shareUrls = [];
for (const f of fortunes.filter(x => x.id !== 'hafez')) {
 const bank = [f, ...(f.variants || [])];
 for (let index = 0; index < bank.length; index++) {
  const reading = bank[index];
  const p = `/share/${f.id}/${index}/`;
  shareUrls.push(p);
  const dest = path.join(OUT, p.slice(1), 'index.html');
  await mkdir(path.dirname(dest), { recursive: true });
  const title = `${f.title} · نتیجه شماره ${index + 1}`;
  const description = `${f.title}: ${reading.insight} ${reading.action}`.slice(0, 170);
  const payload = { title: f.title, fortuneId: f.id, season: f.season || '', insight: reading.insight, opportunity: reading.opportunity, caution: reading.caution, action: reading.action, prompt: reading.prompt };
  await writeOg(`og-share-${f.id}-${index}.svg`, title, description, f.tag);
  const body = `<main id="main"><section class="page-hero"><div class="container page-hero-inner"><div><span class="eyebrow">نتیجه قابل اشتراک‌گذاری فالیما</span><h1>${esc(title)}</h1><p>${esc(f.short)}؛ این صفحه، متن کامل نتیجه‌ای را نشان می‌دهد که برایت فرستاده شده است.</p></div><div class="page-hero-icon">${f.icon}</div></div></section><nav class="breadcrumbs container" aria-label="مسیر صفحه"><a href="/">خانه</a><span>/</span><a href="${slugPath(f)}">${esc(f.title)}</a><span>/</span><span>نتیجه ${index + 1}</span></nav><article class="reading-result share-static-result container" data-share-reading-page="${esc(JSON.stringify(payload))}"><div class="result-top"><span class="result-label">${esc(f.title)}</span><span class="result-date">برداشت نمادین فالیما</span></div><h2>${esc(title)}</h2><p class="result-insight">${esc(reading.insight)}</p><div class="result-points"><div><b>فرصت</b><p>${esc(reading.opportunity)}</p></div><div><b>یادآوری</b><p>${esc(reading.caution)}</p></div><div><b>قدم پیشنهادی</b><p>${esc(reading.action)}</p></div></div><div class="result-reflection"><span>برای تأمل</span><p>${esc(reading.prompt)}</p></div><div class="result-actions"><button class="button button-primary" type="button" data-share-page-share>اشتراک‌گذاری عکس و لینک</button><button class="button button-ghost" type="button" data-share-page-image>دانلود تصویر قشنگ فال</button><button class="button button-ghost" type="button" data-share-page-copy>کپی لینک اختصاصی</button><a class="button button-ghost" href="${slugPath(f)}#reading-panel">گرفتن فال تازه</a></div><p class="saved-note" data-share-page-note role="status"></p><p class="hafez-attribution">این متن برای سرگرمی و خوداندیشی است؛ پیش‌بینی قطعی آینده یا توصیه مالی، شغلی و تخصصی نیست.</p></article><section class="legal-content container"><h2>درباره ${esc(f.title)}</h2><p>${esc(f.description)}</p><p>برای خواندن توضیح کامل و دریافت یک نتیجه دیگر، به <a class="text-link" href="${slugPath(f)}">صفحه ${esc(f.title)} در فالیما</a> برو.</p></section></main>`;
  const jsonld = [
   {'@context':'https://schema.org','@type':'Article','headline':title,'description':description,'author':{'@type':'Organization','name':'فالیما'},'inLanguage':'fa-IR','mainEntityOfPage':`${SITE_URL}${p}`,'articleSection':f.tag,'articleBody':[reading.insight,`فرصت: ${reading.opportunity}`,`یادآوری: ${reading.caution}`,`قدم پیشنهادی: ${reading.action}`,`برای تأمل: ${reading.prompt}`].join(' '),'image':`${SITE_URL}/assets/og-share-${f.id}-${index}.svg`},
   {'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'فالیما','item':SITE_URL},{'@type':'ListItem','position':2,'name':f.title,'item':`${SITE_URL}${slugPath(f)}`},{'@type':'ListItem','position':3,'name':`نتیجه ${index + 1}`,'item':`${SITE_URL}${p}`}]}
  ];
  await writeFile(dest, shell({title, description, path:p, body, jsonld, keywords:[f.title,'فال آنلاین','نتیجه فال','فال رایگان',f.tag], ogImage:`/assets/og-share-${f.id}-${index}.svg`, ogType:'article'}));
 }
}


// Full searchable catalogue and dedicated canonical route for every Hafez ghazal.
const hafezCatalogPath = '/hafez/ghazal/';
const hafezCatalogCards = hafezIndex.map(poem => `<a class="hafez-library-card" href="/hafez/ghazal/${poem.slug}/" data-hafez-index-item data-search="${esc(`${poem.number} ${poem.title}`)}"><span>غزل ${poem.number.toLocaleString('fa-IR')}</span><b>${esc(poem.title)}</b><small>خواندن متن کامل غزل ←</small></a>`).join('');
const hafezCatalogBody = `<main id="main"><section class="page-hero hafez-catalog-hero"><div class="container page-hero-inner"><div><span class="eyebrow">دیوان حافظ · فهرست کامل</span><h1>فهرست ۴۹۵ غزل حافظ</h1><p>هر غزل صفحه مستقل دارد؛ متن کامل و شرح‌های موجود از منبع داده دریافت می‌شوند.</p><a class="button button-primary" href="/fals/hafez/#reading-panel">گشودن فال تصادفی بدون تکرار <span>←</span></a></div><img src="/assets/hafez-book-art.svg" alt="کتاب شعر فارسی و فانوس؛ تصویرسازی هنری" loading="lazy"></div></section><nav class="breadcrumbs container" aria-label="مسیر صفحه"><a href="/">خانه</a><span>/</span><a href="/fals/hafez/">فال حافظ</a><span>/</span><span>فهرست غزل‌ها</span></nav><section class="hafez-catalog container"><div class="section-heading"><div><span class="eyebrow">جست‌وجو در دیوان</span><h2>غزل موردنظرت را پیدا کن</h2><p>شماره یا عنوان غزل را جست‌وجو کن.</p></div><span class="section-index">۴۹۵ / غزل</span></div><label class="search-box hafez-catalog-search"><span>⌕</span><input type="search" data-hafez-index-search placeholder="مثلاً غزل ۱۲۰…" aria-label="جست‌وجوی غزل حافظ"></label><div class="hafez-library-grid hafez-catalog-grid" data-hafez-index-grid>${hafezCatalogCards}</div><p class="empty-state" data-hafez-index-empty hidden>غزلی با این عبارت پیدا نشد.</p><p class="hafez-attribution">فهرست بر اساس دسته غزلیات حافظ در <a href="${hafezIndexSource}" target="_blank" rel="noopener">داده عمومی گنجور</a> ساخته شده است.</p></section></main>`;
await mkdir(path.join(OUT, 'hafez/ghazal'), {recursive:true});
await writeFile(path.join(OUT, 'hafez/ghazal/index.html'), shell({title:'فهرست کامل غزل‌های حافظ | ۴۹۵ غزل',description:'فهرست ۴۹۵ غزل حافظ با صفحه مستقل، متن کامل غزل، وزن شعر و شرح بیت‌های موجود در منبع گنجور.',path:hafezCatalogPath,body:hafezCatalogBody,keywords:['دیوان حافظ','فهرست غزلیات حافظ','۴۹۵ غزل حافظ','متن کامل غزل حافظ','فال حافظ آنلاین'],ogImage:'/assets/og-hafez.svg'}));

for (const poem of hafezIndex) {
 const p = `/hafez/ghazal/${poem.slug}/`;
 const title = `متن کامل ${poem.title} حافظ`;
 const description = `متن کامل ${poem.title} از حافظ شیرازی؛ همراه با وزن شعر و شرح بیت‌های موجود در منبع گنجور. فال همین غزل را در فالیما بخوان و با لینک اختصاصی به اشتراک بگذار.`;
 const body = `<main id="main"><section class="page-hero hafez-single-hero"><div class="container page-hero-inner"><div><a class="back-link" href="/hafez/ghazal/">فهرست غزل‌ها <span>←</span></a><span class="eyebrow">دیوان حافظ · متن کامل غزل</span><h1>${esc(title)}</h1><p>${esc(description)}</p></div><img src="/assets/hafez-book-art.svg" alt="کتاب شعر فارسی و فانوس؛ تصویرسازی هنری" loading="lazy"></div></section><nav class="breadcrumbs container" aria-label="مسیر صفحه"><a href="/">خانه</a><span>/</span><a href="/fals/hafez/">فال حافظ</a><span>/</span><a href="/hafez/ghazal/">فهرست غزل‌ها</a><span>/</span><span>غزل ${poem.number}</span></nav>${hafezWidget({id:'hafez'}, poem.slug)}<section class="content-section container"><div class="content-main"><h2>${esc(poem.title)}؛ متن اصلی و خوانش ادبی</h2><p>متن کامل این غزل از داده عمومی گنجور دریافت می‌شود. در صورت وجود، وزن عروضی و شرح بیت‌ها نیز در کنار ابیات نمایش داده می‌شود. عنوان‌ها و شرح‌های منبع ممکن است ویرایش یا خلاصه خودکار باشند؛ متن شعر را از شرح تفسیری جدا بخوان.</p><p>برای خواندن غزل دیگر، از <a href="/hafez/ghazal/">فهرست کامل غزل‌ها</a> استفاده کن. هر غزل در فالیما آدرس مستقل دارد تا لینک آن قابل ذخیره و اشتراک‌گذاری باشد.</p></div></section></main>`;
 const jsonld = [
  {'@context':'https://schema.org','@type':'WebPage','name':title,'description':description,'url':`${SITE_URL}${p}`,'inLanguage':'fa-IR','isPartOf':{'@type':'WebSite','name':site.name,'url':SITE_URL}},
  {'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'فالیما','item':SITE_URL},{'@type':'ListItem','position':2,'name':'فال حافظ','item':`${SITE_URL}/fals/hafez/`},{'@type':'ListItem','position':3,'name':'فهرست غزل‌ها','item':`${SITE_URL}/hafez/ghazal/`},{'@type':'ListItem','position':4,'name':poem.title,'item':`${SITE_URL}${p}`}]} 
 ];
 await mkdir(path.join(OUT, p.slice(1)), {recursive:true});
 await writeFile(path.join(OUT, p.slice(1), 'index.html'), shell({title,description,path:p,body,jsonld,keywords:['فال حافظ',poem.title,'متن کامل غزل حافظ','دیوان حافظ','شرح غزل حافظ'],ogImage:'/assets/og-hafez.svg',ogType:'article'}));
}

const staticPages = [
 {path:'/about/',title:'درباره فالیما',desc:'با رویکرد فالیما به فال، الهام و تجربه‌ای صادقانه آشنا شوید.',body:`<main id="main"><section class="page-hero"><div class="container page-hero-inner"><div><span class="eyebrow">درباره ما</span><h1>فالیما؛ جایی برای یک مکث تازه</h1><p>فالیما تجربه‌ای فارسی برای خواندن فال‌های شخصی، حرفه‌ای و مناسبتی است.</p></div><div class="page-hero-icon">✧</div></div></section><section class="legal-content container"><h2>نگاه ما</h2><p>ما فال را راهی برای سرگرمی، طرح پرسش و دیدن موضوع از زاویه‌ای تازه می‌دانیم؛ نه ابزاری برای ادعای دانستن آینده. به همین دلیل، محتوای فالیما با زبان روشن و بدون وعده‌های قطعی نوشته می‌شود.</p><h2>چه چیزی در فالیما پیدا می‌کنی؟</h2><p>فال‌های روزانه و ماهانه، تجربه‌های ادبی و نمادین، و خوانش‌های اختصاصی برای برنامه‌نویسان، مدیران، کارمندان، برندها و صاحبان کسب‌وکار.</p></section></main>`},
 {path:'/guide/',title:'راهنمای استفاده',desc:'راهنمای دریافت، ذخیره و اشتراک‌گذاری فال در فالیما.',body:`<main id="main"><section class="page-hero"><div class="container page-hero-inner"><div><span class="eyebrow">راهنمای استفاده</span><h1>چطور از فالیما استفاده کنی؟</h1><p>یک تجربه ساده و بدون ثبت‌نام، با کنترل کامل روی اطلاعاتت.</p></div><div class="page-hero-icon">⌁</div></div></section><section class="legal-content container"><h2>۱. فال را انتخاب کن</h2><p>از صفحه اصلی، دسته‌بندی یا جست‌وجو استفاده کن و صفحه فال موردنظرت را باز کن.</p><h2>۲. موضوعت را مشخص کن</h2><p>در صورت تمایل، یک عبارت کوتاه و غیرحساس وارد کن. این عبارت فقط برای تمرکز تجربه است و در نسخه فعلی به سرور ارسال نمی‌شود.</p><h2>۳. نتیجه را بخوان</h2><p>نتیجه شامل پیام اصلی، فرصت، یادآوری و یک قدم پیشنهادی است. برداشت نهایی با خود توست.</p><h2>۴. ذخیره یا اشتراک‌گذاری</h2><p>ذخیره‌سازی روی همین دستگاه انجام می‌شود. پاک‌کردن داده‌های مرورگر ممکن است نتیجه‌های ذخیره‌شده را حذف کند.</p><h2>چطور فال‌ها ساخته می‌شوند؟</h2><p>فالیما از مجموعه‌ای از متن‌های تحریریه‌ای و الگوهای نمادین استفاده می‌کند. ترتیب نمایش می‌تواند با تاریخ و انتخاب کاربر تغییر کند؛ این فرایند پیش‌بینی علمی یا تحلیل قطعی آینده نیست.</p></section></main>`},
 {path:'/privacy/',title:'حریم خصوصی',desc:'اطلاعاتی درباره داده‌های مرورگر و حریم خصوصی در فالیما.',body:`<main id="main"><section class="page-hero"><div class="container page-hero-inner"><div><span class="eyebrow">حریم خصوصی</span><h1>اطلاعاتت، در کنترل خودت</h1><p>نسخه فعلی فالیما بدون حساب کاربری و بدون ارسال اطلاعات فال به سرور کار می‌کند.</p></div><div class="page-hero-icon">◈</div></div></section><section class="legal-content container"><h2>اطلاعات واردشده</h2><p>عبارت اختیاری واردشده در فرم فال در مرورگر پردازش می‌شود و برای ساخت نتیجه به سرویس بیرونی ارسال نمی‌شود.</p><h2>ذخیره‌سازی محلی</h2><p>در صورت انتخاب گزینه ذخیره، نتیجه در حافظه محلی مرورگر (LocalStorage) همان دستگاه نگهداری می‌شود. این اطلاعات میان دستگاه‌ها همگام نمی‌شوند.</p><h2>تحلیل و تبلیغات</h2><p>در نسخه فعلی ابزار تحلیل‌گر یا تبلیغات شخص ثالث به‌صورت پیش‌فرض فعال نشده است. هنگام افزودن هر سرویس جدید، این صفحه باید به‌روزرسانی شود.</p><h2>کنترل داده‌ها</h2><p>می‌توانی داده‌های سایت را از تنظیمات مرورگر پاک کنی. با پاک‌کردن داده‌های سایت، موارد ذخیره‌شده محلی نیز حذف خواهند شد.</p></section></main>`},
 {path:'/saved/',title:'فال‌های ذخیره‌شده',desc:'نتایج فال‌هایی که در همین دستگاه ذخیره کرده‌ای.',body:`<main id="main"><section class="page-hero"><div class="container page-hero-inner"><div><span class="eyebrow">مجموعه شخصی تو</span><h1>فال‌های ذخیره‌شده</h1><p>نتیجه‌هایی که ذخیره کرده‌ای فقط در همین مرورگر و دستگاه نگهداری می‌شوند.</p></div><div class="page-hero-icon">♡</div></div></section><section class="saved-page container"><div class="saved-toolbar"><p>نتایج ذخیره‌شده روی این دستگاه</p><button class="button button-ghost" type="button" data-clear-saved>پاک‌کردن همه</button></div><div class="saved-items" data-saved-items></div><p class="empty-state" data-no-saved>هنوز نتیجه‌ای ذخیره نکرده‌ای. یک فال انتخاب کن و گزینه «ذخیره در این دستگاه» را بزن.</p></section></main>`}
];
for(const p of staticPages){const dest=path.join(OUT,p.path.slice(1),'index.html');await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,shell({title:p.title,description:p.desc,path:p.path,body:p.body,keywords:[p.title,'فالیما']}));}

const notFound=`<main id="main"><section class="page-hero"><div class="container page-hero-inner"><div><span class="eyebrow">۴۰۴</span><h1>این نشانه پیدا نشد!</h1><p>صفحه‌ای که دنبالش بودی اینجا نیست؛ شاید از صفحه اصلی مسیر تازه‌ای پیدا کنی.</p><a href="/" class="button button-primary">بازگشت به فالیما <span>←</span></a></div><div class="page-hero-icon">✧</div></div></section></main>`;
await writeFile(path.join(OUT,'404.html'),shell({title:'صفحه پیدا نشد',description:'صفحه موردنظر پیدا نشد؛ از صفحه اصلی فالیما مسیر فال موردنظرت را پیدا کن.',path:'/404.html',body:notFound}));
await writeFile(path.join(OUT,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
const urls=['/',...allLinks.map(f=>f.href),...shareUrls,hafezCatalogPath,...hafezIndex.map(p=>`/hafez/ghazal/${p.slug}/`),...staticPages.filter(p=>p.path!=='/saved/').map(p=>p.path)];
await writeFile(path.join(OUT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u=>`<url><loc>${SITE_URL}${u}</loc><changefreq>${u==='/'?'daily':'monthly'}</changefreq><priority>${u==='/'?'1.0':'0.7'}</priority></url>`).join('')}</urlset>`);
await writeFile(path.join(OUT,'_headers'),`/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Cache-Control: public, max-age=3600\n/assets/styles.css\n  Cache-Control: no-cache, must-revalidate\n/assets/app.js\n  Cache-Control: no-cache, must-revalidate\n`);
await writeFile(path.join(OUT,'_redirects'),`/home / 301\n`);
console.log(`Built ${urls.length} indexable routes and static assets into ${OUT}`);
console.log(`Canonical origin: ${SITE_URL}`);
