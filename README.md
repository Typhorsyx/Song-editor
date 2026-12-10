# Song Editor Desktop (Electron, Windows)

Веб-застосунок лежить у папці `app/` (копія v2.4). Запускається з власного origin `app://song`, дані (пісні, налаштування) зберігаються локально.

## Зібрати .exe (PowerShell, потрібен Node.js 20+)
    cd путь\к\song-editor-desktop
    npm install        # один раз, качає Electron
    npm start          # перевірити вікно
    npm run dist       # збирає dist\Song-Editor-2.4.0-nsis.exe (інсталятор) і ...-portable.exe

## Оновити застосунок новою версією сайту
    node sync-web.js "D:\путь\к\Song_Editor"
Потім змініть `version` у package.json і знову `npm run dist`.

## Збірка на GitHub
Залийте проект у репозиторій і створіть тег: `git tag v2.4.0; git push --tags`. Workflow `.github/workflows/build.yml` збере .exe на windows-latest і додасть у Releases.

## Обмеження
Вхід через Google (Firebase) у вікні Electron не працює: Google блокує вхід у вбудованих браузерах, а адреса app://song не в списку дозволених доменів Firebase. Решта працює без інтернету.
