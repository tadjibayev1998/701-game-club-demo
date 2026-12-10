# 701 Game Club — Public Demo

Bu repozitoriy 701 Game Club boshqaruv tizimining ommaviy ko‘rib chiqish demosi uchun ajratilgan. Asosiy xususiy loyiha repozitoriysi bu yerga ko‘chirilmagan va public qilinmagan.

## Safari orqali ochish

GitHub Pages deployment muvaffaqiyatli tugagach, demo quyidagi manzilda ochiladi:

https://tadjibayev1998.github.io/701-game-club-demo/

Agar sahifa ochilmasa, GitHub Actions ichida **Mobile demo** workflow holatini tekshiring. Deploy muvaffaqiyatli bo‘lmaguncha ushbu manzil tayyor deb hisoblanmaydi.

## Demo tarkibi

- 64 ta namunaviy PC: Main Zone (1–40, 165Hz), Top Zone (41–50, 320Hz), Pro Zone (51–60, 420Hz), Elite Zone (61–64, 500Hz).
- Kassir smenasi, mijozlar, balans/bonus, tariflar, xizmatlar va ombor, xarajatlar, hisobotlar hamda audit bo‘yicha namunaviy ish jarayonlari.
- 1/5/10 PC guruh seanslari va 10-PC aksiyasida bitta bepul PC simulyatsiyasi.

## Muhim cheklovlar

- Barcha demo ma’lumotlari sun’iy. Haqiqiy mijoz, xodim yoki moliyaviy ma’lumotlar yo‘q.
- Demo klub serveriga ulanmaydi; Admin PC kerak emas.
- PC buyruqlari, sessiyalar va moliyaviy amallar faqat brauzer ichida simulyatsiya qilinadi.
- Demo ma’lumotlari xotirada saqlanadi va sahifa yangilanganda boshlang‘ich holatga qaytadi.
- Bu ishlab chiqarish tizimi emas; real pul, real PC boshqaruvi yoki operatsion hisob-kitob uchun ishlatilmasin.

## Lokal test va build

Node.js 20+ bilan:

```bash
cd apps/mobile
npm install
npm test
npm run typecheck
npm run export:web
```

GitHub Actions har bir tegishli `main` pushida test, TypeScript tekshiruvi, web export va Pages deploy bosqichlarini bajaradi.
