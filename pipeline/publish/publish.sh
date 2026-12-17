#!/bin/bash
# Публикация сайта на GitHub Pages (ветка gh-pages) одной командой:
#   сборка src/canvas.tsx и src/data.ts (web/build.sh) → app.<hash>.js + index.html со ссылкой на него
#   + data/core.<hash>.json и data/m-ГГГГ-ММ.<hash>.json (данные по месяцам, пункт 10; имена — в оглавлении внутри app.<hash>.js)
#   → обычный коммит в gh-pages (через временный worktree) → git push без --force
#   → проверка живой страницы.
#
# Запуск из корня клона (main должен быть чистым и уже отправленным в origin):
#   ./pipeline/publish/publish.sh "короткое описание изменений"
#   ./pipeline/publish/publish.sh --dry-run          # только собрать и показать, что уйдёт в gh-pages
#   PUBLISH_NO_VERIFY=1 ./pipeline/publish/publish.sh "…"   # не ждать живую страницу
#
# Кэш: GitHub Pages отдаёт всё с Cache-Control: max-age=600, настроить это нельзя.
# Поэтому JS называется по хешу содержимого (app.<hash>.js): новый index.html всегда тянет новый файл,
# старый JS из кэша браузера подхватиться не может. Предыдущие app.<hash>.js (последние KEEP штук)
# остаются в ветке, чтобы закэшированный старый index.html (до 10 минут) не ломался.
# Нехешированный app.js оставлен копией последней сборки только для таких старых index.html;
# новый index.html на него не ссылается.
# Telegram iOS WebView может держать index.html дольше 10 минут и открывать старый бандл.
# Поэтому: version.json (без долгого кэша у клиента), ?kz= в ссылках бота и перезагрузка
# мини-приложения, если текущий app.*.js не совпадает с version.json (hash initData сохраняется).
set -euo pipefail

KEEP=${PUBLISH_KEEP:-3}                # сколько прежних app.<hash>.js держать в gh-pages
KEEP_HOURS=${PUBLISH_KEEP_HOURS:-48}      # 10.12.2026: прежние сборки моложе N часов (и их data/*.json) не удалять
SITE=${PUBLISH_SITE:-https://ruslan7121.github.io/kalendar-zakonov/}
BRANCH=gh-pages
REMOTE=origin

if [ "${1:-}" = --restore ]; then
  shift
  exec bash "$(dirname "$0")/restore.sh" "$@"
fi
DRY=0; MSG=""
# 16.11.2026: --live ФАЙЛ — оперативные новости (pipeline/collect/news_live.py): в gh-pages меняется только data/live.json, сайт не пересобирается.
# Источник данных не main, а сам файл; при гонке с другой выкладкой (push не fast-forward) — до 3 повторов поверх свежего gh-pages.
if [ "${1:-}" = "--live" ]; then
  LF="${2:-}"; [ -s "$LF" ] || { echo "publish.sh --live: нет файла $LF" >&2; exit 1; }
  node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); if(!Array.isArray(j.items)) throw new Error("нет items"); for (const x of j.items) { if(!/^https?:\/\//.test(x.u)||!x.t||!x.o||!/^\d\d\.\d\d\.\d{4}$/.test(x.d)) throw new Error("плохая запись: "+JSON.stringify(x)); }' "$LF" || { echo "publish.sh --live: $LF не прошел проверку" >&2; exit 1; }
  ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$ROOT"; LF="$(cd "$(dirname "$LF")" && pwd)/$(basename "$LF")"
  for try in 1 2 3; do
    git fetch -q "$REMOTE" "$BRANCH"; WT=$(mktemp -d); git worktree add -q --detach "$WT" "$REMOTE/$BRANCH"
    mkdir -p "$WT/data"; cp "$LF" "$WT/data/live.json"
    r=1; if ( cd "$WT"; git add data/live.json
      if git diff --cached --quiet; then echo "publish.sh --live: новости не изменились"; exit 0; fi
      git commit -q -m "Новости (оперативно): $(date +%d.%m.%Y\ %H:%M)" && git push -q "$REMOTE" "HEAD:refs/heads/$BRANCH" ); then r=0; fi
    git worktree remove --force "$WT" >/dev/null 2>&1; rm -rf "$WT"
    [ $r = 0 ] && { echo "publish.sh --live: готово"; exit 0; }
    echo "publish.sh --live: push отклонен (попытка $try), повторяю" >&2; sleep $((try * 5))
  done
  echo "publish.sh --live: не удалось опубликовать" >&2; exit 1
fi
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,18p' "$0"; exit 0 ;;
    *) MSG="$a" ;;
  esac
done

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
die() { echo "publish.sh: $*" >&2; exit 1; }

# 1. main: чистое дерево и коммит уже в origin (в gh-pages пишем, из какого коммита собрано)
# PUBLISH_SRC_BRANCH — исходная ветка (по умолчанию main); другая — только для разовой выкладки по прямому решению владельца
SRCB=${PUBLISH_SRC_BRANCH:-main}
[ "$(git rev-parse --abbrev-ref HEAD)" = "$SRCB" ] || die "нужна ветка $SRCB"
DIRTY="$(git status --porcelain --untracked-files=no)"
[ -z "$DIRTY" ] || die "в main есть незакоммиченные изменения — сначала commit.sh:
$DIRTY"
git fetch -q "$REMOTE" "$SRCB" "$BRANCH"
SRC_SHA=$(git rev-parse HEAD); SRC_SHORT=$(git rev-parse --short HEAD)
if [ $DRY -eq 0 ]; then
  git merge-base --is-ancestor "$SRC_SHA" "$REMOTE/$SRCB" || die "коммит $SRC_SHORT ещё не отправлен в $REMOTE/$SRCB — сначала git push"
fi

# The collector may commit diagnostics without triggering a new tests run.
same_inputs() {
  git merge-base --is-ancestor "$1" "$2" &&
    git diff --quiet "$1" "$2" -- . ':(exclude)out/raw/days/*.json' ':(exclude)out/organs/status.json'
}

# A workflow_run can complete after another push. Only publish exactly the tested revision.
tested="${PUBLISH_TESTED_SHA:-}"
if [ "${GITHUB_EVENT_NAME:-}" = workflow_run ]; then
  tested=$(node -p "require(process.env.GITHUB_EVENT_PATH).workflow_run.head_sha")
fi
if [ -n "$tested" ] && [ "$DRY" = 0 ]; then
  [[ "$tested" =~ ^[0-9a-f]{40}$ ]] || die "некорректный SHA проверенной версии"
  same_inputs "$tested" "$SRC_SHA" && same_inputs "$tested" "$REMOTE/$SRCB" || {
    echo "publish.sh: main изменился после тестов $tested, ожидаем проверку новой версии"
    exit 0
  }
  if [ "$tested" != "$SRC_SHA" ]; then
    git switch --detach "$tested"
    SRC_SHA=$tested
    SRC_SHORT=$(git rev-parse --short HEAD)
  fi
fi

# 2. сборка (П6: сначала проверка схемы данных — битые данные не публикуются)
node pipeline/check/validate_data.mjs >/dev/null || die "данные не прошли проверку схемы (out/logs/validate_data.txt)"
bash web/build.sh >/dev/null
[ -s web/dist/app.js ] && [ -s web/dist/index.html ] || die "сборка не дала web/dist/app.js и index.html"
[ -z "$(git status --porcelain -- data/)" ] || die "data/*.json не совпадают с src/data.ts (сборка их пересобрала) — сначала pipeline/publish/commit.sh, затем git push"
DATA_FILES=$(node -p "Object.values(require('./web/gen/manifest.json').file).join(' ')")
for f in $DATA_FILES; do [ -s "web/dist/data/$f" ] || die "сборка не дала web/dist/data/$f"; done
grep -q '<script src="app.js"></script>' web/dist/index.html || die "в web/index.html не найден <script src=\"app.js\"> — шаблон изменился"

HASH=$(sha256sum web/dist/app.js | cut -c1-10)
JS="app.$HASH.js"
STAGE=$(mktemp -d)
WT=$(mktemp -d)
cleanup() { git worktree remove --force "$WT" >/dev/null 2>&1 || true; rm -rf "$STAGE" "$WT"; }
trap cleanup EXIT

cp web/dist/app.js "$STAGE/$JS"
mkdir -p "$STAGE/data"; for f in $DATA_FILES; do cp "web/dist/data/$f" "$STAGE/data/$f"; done
sed "s#<script src=\"app.js\"></script>#<script>window.__KZ_JS=\"$JS\"</script><script src=\"$JS\"></script>#" web/dist/index.html > "$STAGE/index.html"
grep -q "<script src=\"$JS\"></script>" "$STAGE/index.html" || die "не удалось подставить $JS в index.html"
printf '{"js":"%s"}\n' "$JS" > "$STAGE/version.json"
# статические файлы сайта (П5, П11, П13): web/dist/extras.txt — список путей (favicon, превью, страницы законопроектов, RSS, .ics)
EXTRAS=$( [ -s web/dist/extras.txt ] && cat web/dist/extras.txt || true )
for f in $EXTRAS; do [ -s "web/dist/$f" ] || die "сборка не дала web/dist/$f"; mkdir -p "$STAGE/x/$(dirname "$f")"; cp "web/dist/$f" "$STAGE/x/$f"; done

# 3. временный worktree ветки gh-pages (точно на $REMOTE/gh-pages, без локальных правок)
git worktree add -q --detach "$WT" "$REMOTE/$BRANCH"
cd "$WT"
[ -z "$(git status --porcelain)" ] || die "worktree gh-pages не чистый"

cp "$STAGE/$JS" "$JS"
cp "$STAGE/index.html" index.html
cp "$STAGE/version.json" version.json
cp "$STAGE/$JS" app.js            # мост для закэшированного старого index.html
mkdir -p data; cp "$STAGE"/data/*.json data/   # имена по хешу содержимого: прежние файлы не перезаписываются
touch .nojekyll
# каталоги статики пересоздаются целиком (удалённые законопроекты/ленты не остаются), отдельные файлы — перезаписываются
for d in bill feed ics law v; do [ -d "$d" ] && { git rm -q -r --cached "$d" >/dev/null 2>&1 || true; rm -rf "$d"; }; done
[ -d "$STAGE/x" ] && cp -r "$STAGE/x/." .
# прежние хешированные файлы: оставить последние KEEP (кроме текущего), остальные удалить
# 10.12.2026: и все сборки моложе KEEP_HOURS (48 ч). Сбор органов выкладывает новую сборку каждые 3 часа, а 9.12 их было 8 за день:
# при KEEP=3 мини-приложение, свернутое в Telegram на полдня, просило удаленные файлы данных (404) — «приложение падает».
NOW=$(date +%s)
OLD=$(git log --format='@%ct' --name-only --diff-filter=A -- 'app.*.js' | awk -v js="$JS" '/^@/{t=substr($0,2);next} /^app\.[0-9a-f]{10}\.js$/ && $0!=js && !s[$0]++ {print t, $0}' || true)
n=0
while read -r t f; do
  [ -n "$f" ] && [ -e "$f" ] || continue
  n=$((n+1)); [ $n -le "$KEEP" ] && continue
  [ $((NOW - t)) -lt $((KEEP_HOURS * 3600)) ] && continue
  git rm -q "$f"
done <<< "$OLD"
# data/*.json: оставить те, на которые ссылается текущий или оставленный прежний app.<hash>.js (и мост app.js), остальные удалить
KEEPDATA=$(for f in app.js app.*.js; do [ -e "$f" ] && grep -oE '(core|m-[0-9]{4}-[0-9]{2}(-v)?)\.[0-9a-f]{10}\.json' "$f"; done | sort -u || true)
for f in data/*.json; do [ -e "$f" ] || continue; [ "$f" = data/live.json ] && continue; echo "$KEEPDATA" | grep -qx "$(basename "$f")" && continue; git rm -q --cached "$f" 2>/dev/null || true; rm -f "$f"; done
cat > README.md <<MD
# Календарь законов: собранный сайт

Эта ветка (\`gh-pages\`) содержит только готовую статику, которую раздаёт GitHub Pages.

- **Сайт:** <$SITE>
- **Исходный код и описание:** ветка [\`main\`](https://github.com/Ruslan7121/kalendar-zakonov/tree/main)

Сборка из \`$SRCB\` $SRC_SHORT ($(date +%d.%m.%Y)) командой \`./pipeline/publish/publish.sh\` (ветка main).
Вручную ветку не править.

- \`index.html\` ссылается на \`$JS\` — имя по хешу содержимого, поэтому после выкладки браузер не может взять старый JS из кэша.
- \`version.json\` указывает актуальный \`$JS\` (мини-приложение и бот сверяются с ним, чтобы сбросить кэш Telegram WebView).
- Предыдущие \`app.<hash>.js\` (последние $KEEP и все за $KEEP_HOURS ч) оставлены для страниц, закэшированных до выкладки (GitHub Pages: \`max-age=600\`).
- \`app.js\` — копия последней сборки только для старых закэшированных \`index.html\`; новый \`index.html\` его не использует.
- \`data/\` — данные по месяцам (\`core.<hash>.json\`, \`m-ГГГГ-ММ.<hash>.json\`), их читает \`$JS\`; оставлены и файлы, нужные прежним \`app.<hash>.js\`.
- \`build/\` — исторические копии исходников сборки, не используются.
MD
git add -A
CHANGED=$(git diff --cached --name-only)
# в коммите допустимы только файлы сайта (14.11.2026: + day/ и fractions/ — страницы дней и статистики фракций из web/extras.mjs;
# без них с 13.11 падали все выкладки — и deploy, и ежедневный прогон)
# Мобильный пилот 09.12.2026 публикует только этот отдельно загружаемый файл.
BAD=$(echo "$CHANGED" | grep -v -E '^(index\.html|404\.html|app\.js|app\.[0-9a-f]{10}\.js|version\.json|README\.md|\.nojekyll|fonts/(golos-(latin|cyrillic)\.woff2|OFL\.txt)|favicon\.svg|splash\.jpg|logo\.jpg|og\.png|manifest\.webmanifest|tg-web-app\.js|sw\.js|robots\.txt|sitemap\.xml|(bill|feed|ics|day|fractions|law|v)/[A-Za-z0-9._/-]+|help/[a-z0-9-]+\.png|data/(core|m-[0-9]{4}-[0-9]{2}(-v)?)\.[0-9a-f]{10}\.json|data/live\.json|pilot/plenary-2026-12-09-v1\.json)$' || true)
[ -z "$BAD" ] || die "в коммит gh-pages попали неожиданные файлы: $BAD"
if git diff --cached --quiet -- . ':(exclude)README.md'; then
  echo "publish.sh: сайт не изменился ($JS уже опубликован), коммит не нужен"; exit 0
fi
echo "В gh-pages уйдёт:"; git diff --cached --stat
if [ $DRY -eq 1 ]; then echo "--dry-run: коммит и push не делаю"; exit 0; fi

git commit -q -m "Сборка из $SRCB $SRC_SHORT: ${MSG:-публикация} ($JS)"
PUB_SHA=$(git rev-parse HEAD)
# без --force. Если параллельно выложились новости (data/live.json) и push не fast-forward, до 3 раз подтягиваем свежую ветку
# и переносим свой коммит поверх нее (файлы разные, конфликта нет); иначе — ошибка
for try in 1 2 3; do
  if [ -n "$tested" ]; then
    git fetch -q "$REMOTE" "$SRCB"
    same_inputs "$SRC_SHA" FETCH_HEAD || { echo "publish.sh: за время сборки main обновился, пропуск"; exit 0; }
  fi
  git push -q "$REMOTE" "HEAD:refs/heads/$BRANCH" && break
  [ "$try" = 3 ] && die "push в $BRANCH отклонен после 3 попыток"
  echo "publish.sh: push отклонен (попытка $try), подтягиваю $BRANCH и повторяю" >&2
  git fetch -q "$REMOTE" "$BRANCH"
  git rebase -q "$REMOTE/$BRANCH" || { git rebase --abort 2>/dev/null; die "не удалось перенести коммит поверх свежего $BRANCH"; }
  PUB_SHA=$(git rev-parse HEAD); sleep $((try * 3))
done
cd "$ROOT"
git fetch -q "$REMOTE" "$BRANCH"
echo "Опубликовано: gh-pages $PUB_SHA, $JS"

# 4. проверка живой страницы (сборка Pages ~1–2 минуты; ?t= обходит кэш CDN)
[ "${PUBLISH_NO_VERIFY:-0}" = 1 ] && exit 0
for i in $(seq 1 40); do
  if curl -fsS "${SITE}?t=$(date +%s%N)" -H 'Cache-Control: no-cache' 2>/dev/null | grep -q "<script src=\"$JS\"></script>"; then
    code=$(curl -s -o /dev/null -w '%{http_code}' "${SITE}${JS}")
    [ "$code" = 200 ] || die "живой index.html ссылается на $JS, но файл отдаёт $code"
    for f in $DATA_FILES; do c=$(curl -s -o /dev/null -w '%{http_code}' "${SITE}data/$f"); [ "$c" = 200 ] || die "data/$f отдаёт $c"; done
    echo "Живой сайт: data/ — $(echo $DATA_FILES | wc -w) файлов (200)"
    echo "Живой сайт: index.html → $JS (200). Готово."; exit 0
  fi
  sleep 15
done
die "за 10 минут живой index.html не стал ссылаться на $JS — проверьте вкладку Actions / Pages"
