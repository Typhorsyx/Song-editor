# Song Editor

Редактор песен с аккордами: Windows (Electron), Android (Capacitor) и веб/PWA. Репозиторий: `Typhorsyx/Song-editor`, ветка `main`. Версия записана в `package.json`.

## Где что работает
| Платформа | Песни и перевод ремарок | Вход через Google и обмен песнями |
|---|---|---|
| Windows (exe) | да, офлайн | нет (Google блокирует вход во встроенном браузере) |
| Android (apk) | да, офлайн | нет (`cloud.js` не входит в сборку) |
| PWA в браузере | да, офлайн после первого открытия | да |

Песни хранятся на устройстве (`localStorage`), аудио и автоматические копии в IndexedDB. Регулярно делай экспорт.

## Структура
- Веб-файлы лежат в корне: `index.html`, `style.css`, `app.js`, `cloud.js`, `translate.js`, `ai-import.js`, `backup.js`, `errors.js`, `pwa.js`, `sw.js`, `fonts/`. Правь только их.
- `app/` (для exe) и `www/` (для apk) создаются из корня скриптами `sync-app.js` и `sync-web.js`. В git их нет.
- `main.js` оболочка Electron (CSP, разрешения, защита путей). `android/` проект Capacitor. `android-bridge.js` сохранение экспорта на Android.
- `firebase-sdk.js` собирается из `sdk/entry.js` (`npm run build:sdk`). `firestore.rules` правила базы.
- `tests/check.js` проверки состава и настроек, `tests/logic.js` логика приложения (jsdom).

## Команды (Windows PowerShell, папка проекта)
    npm install            # один раз, ставит зависимости
    npm start              # открыть окно приложения (Electron)
    npm test               # синхронизация app/ и www/ и все проверки
    npm run sync:all       # только скопировать корень в app/ и www/
    npm run dist           # собрать установщик exe в dist/
    npm run cap            # синхронизировать www/ в проект Android
    npm run open           # открыть проект в Android Studio
    npm run clean          # удалить всё, что пересобирается (npm run clean -- --dry: только показать)

## Выпуск версии
    npm run release -- patch      # или minor, major, либо точная версия: npm run release -- 2.6.0
Перед запуском `git status` должен быть чистым. Скрипт поднимает версию в `package.json`, `package-lock.json`, `android/app/build.gradle` (versionName и versionCode) и в кэше `sw.js`, делает коммит `Release vX.Y.Z`, ставит тег и пушит. Тег запускает `.github/workflows/release.yml`: тесты, затем сборка `Song-Editor-X-setup.exe`, `Song-Editor-X-portable.exe` и `Song-Editor-X.apk`, затем публикация в Releases. Если тест или сборка упали, релиз не публикуется. Кнопка «Run workflow» собирает файлы только в Artifacts.

Если релиз не появился: Actions, последний запуск, красный шаг. Повторить: «Re-run jobs». Ошибочный тег удаляется так: `git tag -d v2.5.0; git push origin :refs/tags/v2.5.0`.

## Подпись Android
Релиз подписывается твоим ключом из секретов репозитория (Settings, Secrets and variables, Actions): `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Без секретов workflow не публикует релиз. Файл `release.jks` храни вне репозитория и в нескольких местах: потеряешь, не сможешь обновлять приложение. Тестовые сборки без тега подписываются debug-ключом из репозитория и не публикуются. Файл ключа в base64: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.jks"))`.

## Windows
Подписи кода и автообновления нет. При первом запуске установщика SmartScreen покажет «Windows защитила ваш компьютер»: «Подробнее», «Выполнить в любом случае». Новую версию ставь поверх старой.

## Firebase (облако и обмен песнями)
- Правила: `firestore.rules`, публикуются в консоли Firebase (Firestore Database, Rules) или `firebase deploy --only firestore:rules`.
- Срок жизни отправленных песен (`shares`): 30 дней, поле `expireAt`. Политика TTL в Firestore требует платного тарифа Blaze, поэтому она не используется: просроченные песни удаляет само приложение (`cloud.js`: получатель при открытии входящих, отправитель при входе). Ничего включать в консоли не нужно.
- Версию SDK меняй так: `npm install`, `npm run build:sdk`, `npm run sync:all`.

## Правила разработки
- Новый веб-файл добавь в списки `sync-app.js`, `sync-web.js` и в `sw.js`; `npm test` напомнит, если забыть.
- Inline-скриптов и `onclick="..."` в `index.html` быть не должно: CSP их заблокирует.
- Обновляй зависимости по одной и после каждой запускай `npm test`.

## Публикация PWA (GitHub Pages)
- Деплой идёт из `.github/workflows/pages.yml`: на каждый пуш в `main` сначала `npm test`, и только если всё зелёное, публикуются веб-файлы (`scripts/build-pages.js`, список берётся из `sw.js`). Тесты, `android/`, `scripts/` и `firestore.rules` на сайт не попадают.
- Один раз включить: GitHub → репозиторий → Settings → Pages → Build and deployment → Source: **GitHub Actions**.
- `tests/cloud.js` проверяет `cloud.js` с фейковым Firebase (синхронизация, удаления, срок shares по серверному времени). Правила Firestore эти тесты не проверяют.
- `npm run release` сам гоняет `npm test` и работает только из ветки `main`.
