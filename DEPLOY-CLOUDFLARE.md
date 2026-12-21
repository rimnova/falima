# راهنمای انتشار فالیما روی Cloudflare Pages

دامنه فعلی پروژه: `https://falima.pages.dev`

## روش انتشار خودکار با GitHub

1. در Cloudflare از مسیر **Workers & Pages → Create application → Pages → Connect to Git** وارد اتصال GitHub شو.
2. مخزن `rimnova/falima` و شاخه `main` را انتخاب کن.
3. تنظیمات زیر را وارد کن:

| گزینه | مقدار |
|---|---|
| Framework preset | `None` |
| Production branch | `main` |
| Root directory | `/` |
| Build command | `npm run release` |
| Build output directory | `dist` |
| Node.js version | `22` |

4. متغیر محیطی `FALIMA_SITE_URL` را با مقدار `https://falima.pages.dev` اضافه کن.
5. روی **Save and Deploy** بزن. هر push به شاخه `main` یک Build و انتشار تازه ایجاد می‌کند.

## دامنه و سئو

دامنه پیش‌فرض در `src/content.mjs` روی `https://falima.pages.dev` تنظیم شده است. اسکریپت Build متغیر محیطی `FALIMA_SITE_URL` را نیز می‌پذیرد. اگر دامنه عوض شد مقدار متغیر را به origin جدید تغییر بده و دوباره Build کن تا canonical، sitemap و Open Graph همگی هماهنگ شوند.

## تست بعد از انتشار

- صفحه اصلی و صفحه دسته‌ها را باز کن.
- مراحل نیت و آمادگی پیش از فال را کامل کن و یک نتیجه بگیر.
- لینک اختصاصی همان نتیجه و تصویر اشتراک را امتحان کن.
- صفحه فهرست حافظ و یک غزل را باز کن؛ دریافت متن کامل غزل به اینترنت و منبع داده وابسته است.
- نمایش موبایل، favicon، CSS و JavaScript را بررسی کن.

## منابع رسمی

- https://developers.cloudflare.com/pages/get-started/git-integration/
- https://developers.cloudflare.com/pages/configuration/build-configuration/
