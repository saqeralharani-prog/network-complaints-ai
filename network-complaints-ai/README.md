# نظام تحليل الشكاوى والمقترحات بالذكاء الاصطناعي

React + Node.js (Express) + PostgreSQL + Groq AI

## التشغيل على أي استضافة Node.js
1. أنشئ قاعدة بيانات PostgreSQL وانسخ رابطها.
2. انسخ `.env.example` إلى `.env` وعبّئ القيم.
3. نفّذ:
```bash
npm run install:all
npm run build
npm start
```
4. افتح `http://SERVER:4000` — لوحة المسؤول على `/admin`.

الجداول وحساب المسؤول تُنشأ تلقائيًا عند أول تشغيل.

## التشغيل بـ Docker
```bash
cp .env.example .env   # عدّل القيم
docker compose up -d --build
```

## Render / Railway
- Build: `npm run install:all && npm run build`
- Start: `npm start`
- أضف متغيرات `.env` في لوحة الاستضافة واجعل `DATABASE_SSL=true`.

## التطوير المحلي
`npm run dev:server` و `npm run dev:client` (الواجهة على 5173).

## الاختبارات
`npm test`
