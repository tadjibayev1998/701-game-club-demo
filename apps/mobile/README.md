# 701 Game Club — Mobile Demo

Bu papka 701 Game Club boshqaruv ilovasining ko‘rib chiqish uchun mo‘ljallangan demo nusxasidir.

## Demo rejimi

Ilovani ochib, kirish ekranidagi **Demo rejimida ko‘rish** tugmasini bosing. Demo 64 ta namunaviy PC va to‘rtta zonani (Main 165Hz, Top 320Hz, Pro 420Hz, Elite 500Hz), shuningdek namunaviy mijozlar, seanslar, kassir smenasi, mahsulotlar, tariflar va moliyaviy yozuvlarni yaratadi.

- Demo klub serveriga ulanmaydi va Admin PC talab qilmaydi.
- Mijozlar va moliyaviy ma’lumotlar sun’iy namunalardir; haqiqiy mijoz yoki hisob yozuvlari mavjud emas.
- PC lock/unlock, restart, shutdown va Wake buyruqlari faqat simulyatsiya qilinadi; haqiqiy kompyuterlarga ta’sir qilmaydi.
- Demo amallari xotirada bajariladi. Sahifa yangilanganda yoki ilova qayta ishga tushganda boshlang‘ich holat tiklanadi.
- Demo ishlab chiqarish muhitida foydalanish yoki real API/PC boshqaruvini tasdiqlash uchun mo‘ljallanmagan.

## Tekshiruv ro‘yxati

1. Dashboardda 64 ta PC va to‘rtta zona ko‘rsatilishini tekshiring.
2. Overview, PC, Customers, Sales, Tariffs, Team va Finance bo‘limlarini oching.
3. Kassir smenasini yoping va yangisini oching.
4. 1, 5 va 10 ta PC bilan guruh seansini boshlang; 10 talikda bitta PC bepul belgilanishini tekshiring.
5. PC buyruqlarining simulyatsiyasini sinang.
6. Mijoz yarating, turini o‘zgartiring va balansini to‘ldiring.
7. Mahsulot savdosi, omborga kirim, qoldiq tuzatish va arxivlashni sinang.
8. Bepul PC seansiga qo‘shimcha xizmat sotishga urining; demo buni rad etishi kerak.
9. Xarajat qo‘shing, moliyaviy hisobot va audit ro‘yxatini ko‘ring.
10. Demo reset orqali boshlang‘ich namunaviy holatni tiklang.

## Lokal ishga tushirish

Node.js 20+ talab qilinadi.

```bash
npm install
npm test
npm run typecheck
npm run export:web
```

## Cheklov

Bu mustaqil frontend demo. Real klub API, haqiqiy to‘lovlar, real kassir hisob-kitobi, real PC agentlari, server xavfsizligi va native iOS/Android signed build tekshiruvlari ushbu demoga kirmaydi.
