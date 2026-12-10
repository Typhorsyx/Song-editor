# Song Editor: install guide / інструкція

Files / Файли: index.html (page), style.css (design), app.js (editor), cloud.js (sharing), ai-import.js (import from photos), pwa.js + sw.js (offline), manifest + icons. Upload ALL of them / Завантажуйте ВСІ.

## English
Upload
1. Unzip this archive on your phone or PC.
2. Open your GitHub repository (it must be Public).
3. Tap "uploading an existing file" (or Add file > Upload files). If you don't see it on a phone, switch the browser to "Desktop site".
4. Select all the files from the archive (not the ZIP itself) and tap "Commit changes".
5. Settings > Pages > Source: "Deploy from a branch". Branch: main, folder: / (root). Save.
6. Wait a few minutes. The address appears on the same Pages screen.

Install
- Android (Chrome): open the address > menu > "Install app" or "Add to Home screen".
- iPhone (Safari): open the address > Share > "Add to Home Screen".

Move your songs
In the old app: Songs > Export > Save as file. In the INSTALLED app: Songs > Import > Choose a file. Add the mp3 files again.

Keep in mind
- Open the app once with internet; after that it works offline.
- Without Google sign-in, songs live only on your device (with sign-in they sync to Firebase; mp3 files do not). Deleting the app or clearing browser data can remove them, so export a backup regularly.
- Never upload your exported songs file to the repository: it would be public.
- To update: upload the new files with the same names and Commit. Open the app with internet.

## Українською
Завантаження
1. Розпакуйте архів на телефоні або ПК.
2. Відкрийте свій репозиторій на GitHub (він має бути Public).
3. Натисніть "uploading an existing file" (або Add file > Upload files). Якщо на телефоні цього не видно, увімкніть у браузері "Версію для ПК".
4. Виберіть усі файли з архіву (не сам ZIP) і натисніть "Commit changes".
5. Settings > Pages > Source: "Deploy from a branch". Branch: main, папка: / (root). Save.
6. Зачекайте кілька хвилин. Адреса з’явиться на тій самій сторінці Pages.

Встановлення
- Android (Chrome): відкрийте адресу > меню > "Встановити застосунок" або "Додати на головний екран".
- iPhone (Safari): відкрийте адресу > Поділитися > "На початковий екран".

Перенесення пісень
У старому застосунку: Пісні > Експорт > Зберегти файл. У ВСТАНОВЛЕНОМУ: Пісні > Імпорт > Вибрати файл. mp3-файли додайте знову.

Важливо
- Перший раз відкрийте застосунок з інтернетом, далі він працює офлайн.
- Без входу через Google пісні зберігаються лише на пристрої (зі входом синхронізуються через Firebase, mp3 — ні). Видалення застосунку чи очищення даних браузера може їх стерти, тому регулярно робіть експорт.
- Не завантажуйте файл з експортованими піснями в репозиторій: він стане публічним.
- Оновлення: завантажте нові файли з тими самими назвами, натисніть Commit і відкрийте застосунок з інтернетом.
