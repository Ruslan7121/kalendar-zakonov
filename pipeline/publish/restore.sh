#!/bin/bash
# Called by publish.sh --restore <gh-pages SHA> [--dry-run].
# Restore versioned resources and static pages. Keep current live news and
# newer hashed files for clients which still have the newer HTML cached.
set -euo pipefail
[[ ${1:-} =~ ^[a-f0-9]{7,40}$ && $# -le 2 && ( $# = 1 || "${2:-}" = --dry-run ) ]] || exit 2
git fetch -q origin gh-pages
target=$(git rev-parse --verify "$1^{commit}")
base=$(git rev-parse origin/gh-pages)
git merge-base --is-ancestor "$target" "$base" || { echo "Нет такой версии в истории gh-pages"; exit 1; }
wt=$(mktemp -d)
trap 'git worktree remove --force "$wt" >/dev/null 2>&1 || true' EXIT
git worktree add -q --detach "$wt" "$base"
(
  cd "$wt"
  git restore --source="$target" --staged --worktree -- . ':(exclude)data/live.json' ':(exclude)app.*.js' ':(exclude)data/*.json'
  git ls-tree -r --name-only "$target" | grep -E '^(app\.[0-9a-f]{10}\.js|data/(core|m-[0-9]{4}-[0-9]{2}(-v)?)\.[0-9a-f]{10}\.json)$' |
    git restore --source="$target" --staged --worktree --pathspec-from-file=-
  js=$(node -p 'JSON.parse(require("fs").readFileSync("version.json","utf8")).js')
  [[ "$js" =~ ^app\.[0-9a-f]{10}\.js$ ]]
  cmp app.js "$js"
  grep -Fq "src=\"$js\"" index.html
  files=$(grep -oE '(core|m-[0-9]{4}-[0-9]{2}(-v)?)\.[0-9a-f]{10}\.json' "$js" | sort -u)
  grep -q '^core\.' <<<"$files"
  for path in "$js" $(sed 's|^|data/|' <<<"$files"); do
    hash=$(sha256sum "$path" | cut -c1-10)
    [[ "$path" == *."$hash".* ]] || { echo "Ошибка проверки $path"; exit 1; }
  done
  git diff --cached --quiet -- data/live.json
  echo "Восстановление $target: $js, файлов данных $(wc -l <<<"$files")"
  if [[ ${2:-} = --dry-run ]] || git diff --cached --quiet; then exit 0; fi
  git commit -q -m "Восстановление версии $target ($js)"
  git push origin HEAD:refs/heads/gh-pages
)
