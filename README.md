# Song Editor Android (Capacitor)

Обёртка веб-приложения Song Editor v2.4 в APK. appId: `com.typhorsyx.songeditor`.
Без входа через Google (cloud.js не включён). Песни и перевод ремарок работают офлайн.
Экспорт песен открывает системное окно «Поделиться» (Диск, Файлы, мессенджеры).

## Структура
- `app/` (для exe) и `www/` (для apk) создаются из файлов корня скриптами `sync-app.js` и `sync-web.js`, в git их нет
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

## Релизы одной командой и очистка

### Выпустить новую версию
    npm run release -- patch
`patch` = 2.4.0 → 2.4.1, `minor` = 2.5.0, `major` = 3.0.0, либо точная версия: `npm run release -- 2.6.0`.
Скрипт сам: поднимает версию в `package.json`, `package-lock.json` и `android/app/build.gradle` (versionName и versionCode: 2.5.0 → 20500), делает коммит `Release v2.5.0`, ставит тег `v2.5.0` и пушит коммит и тег на GitHub.
Тег запускает GitHub Actions (`.github/workflows`), они собирают приложение и прикладывают файлы к Release на странице `https://github.com/Typhorsyx/Song-editor/releases`.
Перед запуском все изменения должны быть закоммичены (`git status` чистый), иначе скрипт остановится.
По тегу один workflow `.github/workflows/release.yml` собирает Windows-установщик и portable-версию (`Song-Editor-X-setup.exe`, `Song-Editor-X-portable.exe`) и Android APK (`Song-Editor-X.apk`) и прикладывает их к Release. Если тест (`npm test`) или одна из сборок упадёт, релиз не публикуется. Кнопка «Run workflow» на вкладке Actions собирает файлы в Artifacts, но ничего не публикует.

### Очистить проект (чтобы весил мало)
    npm run clean
Удаляет всё, что пересобирается: `node_modules`, `dist`, `android/.gradle`, `android/build`, `android/app/build`, `android/.idea`. Папки `www`, `build` (иконка) и `android` с исходниками не трогаются.
Сначала можно посмотреть без удаления: `npm run clean -- --dry`.
Вернуть обратно: `npm install` (для Android ещё `npm run cap`). Если Windows пишет, что папка занята, закройте Android Studio и приложение и повторите.

### Настройка GitHub (один раз)
1. **Репозиторий.** `https://github.com/Typhorsyx/Song-editor`, ветка `main`. Проект уже привязан (`git remote -v` должен показывать этот адрес).
2. **Вход в git на компьютере.** Первый `git push` откроет окно входа в GitHub (Git Credential Manager ставится вместе с Git for Windows). Дальше пароль не спрашивают.
3. **Actions включены.** Вкладка **Actions** в репозитории: если там кнопка «I understand my workflows, enable them», нажмите её.
4. **Права для публикации релизов.** В workflow уже указано `permissions: contents: write`, ничего менять не надо. Если релиз не создаётся с ошибкой 403: Settings → Actions → General → Workflow permissions → «Read and write permissions» → Save.
5. **Защита ветки.** Если в Settings → Branches включена защита `main`, `npm run release` не сможет запушить напрямую. Для личного проекта лучше её не включать.
6. **Подпись Android (по желанию).** Без своего ключа APK подписывается фиксированным debug-ключом из репозитория (`android/app/song-editor-debug.keystore`), поэтому новая версия ставится поверх старой, ничего делать не нужно. Свой ключ нужен, только если захочешь публиковать в Google Play. Тогда один раз создай ключ: `keytool -genkeypair -v -keystore release.jks -alias songeditor -keyalg RSA -keysize 2048 -validity 10000`, сохрани файл в надёжном месте (потеряешь, не сможешь обновлять приложение) и добавь в репозитории (Settings → Secrets and variables → Actions → New repository secret) четыре секрета: `ANDROID_KEYSTORE_BASE64` (содержимое файла в base64: PowerShell `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.jks"))`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`songeditor`), `ANDROID_KEY_PASSWORD`. Файл `*.jks` в git не попадёт (он в `.gitignore`). Внимание: приложение, подписанное другим ключом, ставится только после удаления старого.
7. **Windows.** Подписи кода нет, поэтому при первом запуске установщика SmartScreen покажет «Windows защитила ваш компьютер»: «Подробнее» → «Выполнить в любом случае». Это нормально для личных программ.

### Если релиз не появился
Вкладка **Actions** → последний запуск → красный шаг покажет причину. Повторить сборку можно кнопкой «Re-run jobs». Сборка «Run workflow» без тега создаёт только файлы в Artifacts, релиз не публикует. Тег, созданный по ошибке, удаляется так: `git tag -d v2.5.0; git push origin :refs/tags/v2.5.0`.

## Обновление веб-части и обёртки (Windows и Android)
Исходник один: веб-файлы в корне проекта (`index.html`, `app.js`, `style.css`, ...). Из них копируются:
- `app/` для Windows (exe) и `www/` для Android (apk) создаются автоматически: `npm start`, `npm test`, `npm run dist`, `npm run cap` и GitHub Actions сами запускают нужную синхронизацию. В git их нет, правь только файлы в корне.
- Вручную: `npm run sync:app`, `npm run sync`, `npm run sync:all`.
- Новый веб-файл добавь в списки в `sync-app.js` / `sync-web.js` и `sw.js`; `npm test` напомнит, если забыть.

### Windows (Electron) локально
    npm install
    npm start          # открыть окно приложения
    npm run dist       # собрать установщик в папку dist
Приложение открывается с собственного адреса `app://song`, песни и настройки хранятся локально. Вход через Google в окне Electron не работает: Google блокирует вход во встроенных браузерах.

### Android (Capacitor) локально
    npm run cap        # синхронизация www и проекта android
    npm run open       # открыть в Android Studio
Версия, проверки и сборка APK в GitHub делаются без Android Studio, она нужна только для ручной сборки.

## Local fonts and Firebase SDK

- Fonts (Nunito, JetBrains Mono) are in `fonts/`, the app loads nothing from Google Fonts.
- The Firebase SDK is bundled into `firebase-sdk.js` (source: `sdk/entry.js`). After changing the SDK version or the functions `cloud.js` uses: `npm install`, `npm run build:sdk`, `npm run sync:all`.
- `sw.js` cache name equals the version in `package.json`; `npm run release` updates it.
