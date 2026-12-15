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

## Релизы одной командой и очистка

### Выпустить новую версию
    npm run release -- patch
`patch` = 2.4.0 → 2.4.1, `minor` = 2.5.0, `major` = 3.0.0, либо точная версия: `npm run release -- 2.6.0`.
Скрипт сам: поднимает версию в `package.json`, `package-lock.json` и `android/app/build.gradle` (versionName и versionCode: 2.5.0 → 20500), делает коммит `Release v2.5.0`, ставит тег `v2.5.0` и пушит коммит и тег на GitHub.
Тег запускает GitHub Actions (`.github/workflows`), они собирают приложение и прикладывают файлы к Release на странице `https://github.com/Typhorsyx/Song-editor/releases`.
Перед запуском все изменения должны быть закоммичены (`git status` чистый), иначе скрипт остановится.
Сейчас по тегу собирается Android APK (`android.yml`). Windows-сборка (`build.yml`) временно запускается только вручную, пока обёртка Electron не доделана (этап 2).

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
6. **Подпись Android (по желанию, понадобится на этапе 3).** Без своего ключа APK подписывается встроенным debug-ключом, лежащим в репозитории (`android/app/song-editor-debug.keystore`), поэтому новая версия ставится поверх старой. Свой ключ можно добавить позже через секреты репозитория (Settings → Secrets and variables → Actions), как в Socialka.

### Если релиз не появился
Вкладка **Actions** → последний запуск → красный шаг покажет причину. Повторить сборку можно кнопкой «Re-run jobs». Сборка «Run workflow» без тега создаёт только файлы в Artifacts, релиз не публикует. Тег, созданный по ошибке, удаляется так: `git tag -d v2.5.0; git push origin :refs/tags/v2.5.0`.
