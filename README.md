# Song Editor Android (Capacitor)

Обёртка веб-приложения Song Editor v2.4 в APK. appId: `com.typhorsyx.songeditor`.
Без входа через Google (cloud.js не включён). Песни и перевод ремарок работают офлайн.
Экспорт песен открывает системное окно «Поделиться» (Диск, Файлы, мессенджеры).

## Структура
- `www/` копия веб-файлов (создаётся `sync-web.js`)
- `android/` нативный проект Android (иконки, название, подпись уже настроены)
- `android-bridge.js` сохранение экспорта на Android
- `tests/check.js` проверки (синтаксис JS, состав www, версия)

## Сборка APK через GitHub (ничего ставить не нужно)
    cd D:\Documents\Projects\Song_Editor_Android
    git init
    git add .
    git commit -m "Song Editor Android 2.4.0"
    git branch -M main
    git remote add origin https://github.com/ВАШ_ЛОГИН/song-editor-android.git
    git push -u origin main
Потом на GitHub: Actions > Build Android APK > Run workflow. Через 5-8 минут APK в Artifacts (song-editor-apk).
Либо тег: `git tag v2.4.0; git push --tags`, APK появится в Releases.

## Обновить веб-часть
    node sync-web.js "D:\Documents\Projects\Song_Editor\app"
    npm test
Без аргумента берётся `..\Song_Editor\app`. Потом поднимите версию в `package.json` и `android\app\build.gradle` (versionName, versionCode) и сделайте commit и push.

## Локально (если поставите Android Studio)
    npm install
    npm run cap
    npm run open
