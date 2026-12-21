# فالیما — بسته انتشار نهایی

## 2026-12-21 — Developer attribution

- Added `Developed by Abolfazl Naeimi` at the bottom of the site footer on every page.
- Added links to the developer portfolio, RimNova website, and LinkedIn profile.
- Added release validation for footer credit and external destinations.

## قابلیت‌ها

- ۲۴ تجربه فال فارسی و مناسبتی.
- ۱۳۸ برداشت مستقل در ۲۳ دسته غیرحافظ؛ هر دسته ۶ نتیجه دارد.
- جلوگیری از تکرار تا پایان چرخه و امکان شروع چرخه تازه.
- فهرست ۴۹۵ غزل حافظ از snapshot ثابت گنجور و ۴۹۵ مسیر مستقل SEO.
- اشتراک نتیجه با کارت تصویری و لینک پایدار اختصاصی.
- لوگوی SVG اختصاصی، favicon، بنرهای یلدا/کریسمس/سال نو و تصویرسازی‌های تخصصی.
- canonical، Open Graph، JSON-LD، Sitemap، Robots، 404، headers و redirects.
- مراحل پیش از فال: مکث، نیت روشن و آمادگی؛ با متن متناسب برای دسته‌های مختلف.

## کنترل کیفیت

- مسیرهای Sitemap: ۶۶۲
- صفحه‌های مستقل فال غیرحافظ: ۱۳۸
- صفحه‌های مستقل حافظ: ۴۹۵
- برداشت‌های غیرحافظ: ۱۳۸ در ۲۳ دسته
- HTML تولیدشده: ۶۶۴ (دو فایل فنی/خطا خارج از Sitemap)
- syntax جاوااسکریپت، لینک‌ها، دارایی‌ها، RTL، metadata و sitemap بررسی شده‌اند.

## نکته درباره حافظ

داده غزل‌ها از `ganjoor/ganjoor-data` با snapshot `f912d73a1acbf646a8638fffe21c9bbc75806102` است. متن کامل هر غزل در زمان بازشدن صفحه از jsDelivr خوانده می‌شود و به اینترنت نیاز دارد. مجوز CC BY-NC-SA 4.0 استفاده تجاری از مجموعه داده را مجاز نمی‌کند؛ جزئیات در `NOTICE-HAFEZ.md` آمده است.

## انتشار

- Cloudflare Pages: Build command `npm run release`، output directory `dist`، Node.js `22`.
- متغیر محیطی: `FALIMA_SITE_URL=https://falima.pages.dev`.
