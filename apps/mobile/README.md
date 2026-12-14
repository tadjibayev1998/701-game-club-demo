# 701 Game Club — Mobile Admin Demo

Bu mobil demo tasdiqlangan 701 Admin Panel DEMO interfeysining to‘liq nusxasini ishlatadi. Admin demo manbasi tadjibayev1998/701-game-club-admin-demo/apps/admin-demo/index.html va auth-api.js fayllaridan olinib, adminDemoHtml.ts ichiga joylangan. Mobil ilova bu interfeysni iOS/Android WebView ichida ochadi; web demo esa xuddi shu HTML'ni iframe orqali ko‘rsatadi.

## Kirish
- Admin: login yusuf, parol 0701demo
- Super Admin: login caesar, parol 12701demo

Bu ochiq demo loginlari faqat sinov uchun. Haqiqiy mijoz yoki maxfiy ma’lumot kiritmang.

## Admin panel bilan bir xil bo‘lgan bo‘limlar
1. Boshqaruv paneli va 64 ta interaktiv PC xaritasi
2. Seanslar
3. Bronlar
4. Mijozlar CRM
5. Kassa va smena boshqaruvi
6. Bar va ombor
7. Moliya va hisobotlar
8. IP va MAC manzillar
9. Tizim sozlamalari
10. Super Admin markazi, xodimlar, ruxsatlar va audit

Login/parol formasi, demo hisoblarni to‘ldirish tugmalari, PC hotspot koordinatalari, boshqaruv modallari va Admin/Super Admin ruxsat tekshiruvlari tasdiqlangan admin demo manbasidan birga ko‘chirilgan. Telefon ekranida admin demo CSS qoidalari menyuni gorizontal suriladigan navigatsiyaga, jadvallarni gorizontal ko‘rishga, xaritani esa surib ko‘rishga moslaydi.

## Demo cheklovlari
- Ma’lumotlar demo JavaScript xotirasida yuritiladi; bu haqiqiy API yoki klub bazasi emas.
- PC yoqish/o‘chirish, restart, bloklash va boshqa apparat buyruqlari demo simulyatsiyasidir.
- 3D xarita rasmi internetdagi mavjud tasdiqlangan rasm manbasidan yuklanadi; 64 ta PC interaktiv hotspotlari HTML ichida mavjud.
- Native iOS/Android signed build va jismoniy qurilma sinovlari alohida bajarilishi kerak.

## Lokal tekshiruv
Node.js 20+:
```bash
npm install
npm test
npm run typecheck
npm run export:web
```

## Admin demo manbasini yangilash
Admin demo tasdiqlangan o‘zgarishlari apps/mobile/adminDemoHtml.ts ga to‘liq HTML + auth skript sifatida sinxronlanishi kerak. 701-game-club-admin-demo repository bu mobil moslashtirish jarayonida o‘zgartirilmaydi.
