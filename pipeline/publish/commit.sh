#!/bin/bash
# commit.sh — автокоммит изменений после работы бота в main (обычный коммит + push, без --force/--amend)
# Запуск: ./commit.sh "сообщение"
# По умолчанию: "Обновление календаря законов"
# src/data.ts — исходные данные, data/*.json — сборка по месяцам.
# Сайт этот скрипт НЕ публикует: публикация — только GitHub Pages (ветка gh-pages, сборка web/build.sh),
# см. docs/PIPELINE.md «Публикация». Страницу Cursor не трогать, Netlify не использовать.

set -e
cd "$(dirname "$0")/../.."
MSG="${1:-Обновление календаря законов}"

# очистка «ё» перед коммитом
python3 pipeline/merge/clean_yo.py || true

# данные сайта по месяцам (п. 10): data/core.json, data/months/ГГГГ-ММ.json, data/index.json — из того же canvas
node pipeline/merge/split_data.mjs

# что коммитить
# 13.11.2026: out/organs/ (статусы и выжимки органов) тоже пишет run_daily.sh — без них publish.sh видел «незакоммиченные изменения»
git add src/data.ts data/ out/days/ out/organs/ docs/ 2>/dev/null || true
git add -u extracts/ 2>/dev/null || true
# 15.11.2026: и новые выжимки пояснительных записок — по ним ИИ пишет «Суть» и «Кого коснётся» (AGENTS.md, раздел 2);
# раньше в git попадали только уже известные файлы, и записки новых законопроектов оставались лишь в Actions
git add extracts/bills/*.json 2>/dev/null || true
# 19.11.2026: официальные тексты документов органов (pipeline/collect/organ_texts.py) — по ним пишется «Суть» карточек органов
git add extracts/organs/*.json 2>/dev/null || true

if git diff --cached --quiet; then
  echo "нет изменений для коммита"
  exit 0
fi

git commit -m "$MSG"
# 13.11.2026: если ветка на сервере ушла вперёд (например, слили PR, пока шёл прогон), push отклоняется.
# Тогда: подтянуть, влить; производные файлы (data/) не сливаем, а пересобираем
# из объединённого src/data.ts. Конфликт в самом src/data.ts — стоп: человек/агент разбирает вручную.
BR=$(git rev-parse --abbrev-ref HEAD)
for try in 1 2 3; do
  git push && break
  [ $try = 3 ] && { echo "commit.sh: push не прошёл после 3 попыток" >&2; exit 1; }
  echo "commit.sh: на сервере новые коммиты — подтягиваю и вливаю (попытка $try)"
  git fetch -q origin "$BR"
  if ! git merge -q --no-edit "origin/$BR"; then
    if git diff --name-only --diff-filter=U | grep -qx 'src/data.ts'; then
      git merge --abort; echo "commit.sh: конфликт в src/data.ts — нужен ручной разбор" >&2; exit 1
    fi
    git checkout --ours -- data/ 2>/dev/null || true
    # Это отчет о прогоне, а не документы. При конфликте оставляем отчет уже принятого main.
    if git diff --name-only --diff-filter=U | grep -qx 'out/organs/status.json'; then
      git checkout --theirs -- out/organs/status.json
      git add out/organs/status.json
    fi
  fi
  node pipeline/merge/split_data.mjs
  git add data/ 2>/dev/null || true
  if [ -f .git/MERGE_HEAD ]; then git commit -q --no-edit; elif ! git diff --cached --quiet; then git commit -q -m "Пересборка производных файлов после слияния"; fi
done
echo "закоммичено: $MSG"
