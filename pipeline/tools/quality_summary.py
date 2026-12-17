"""Generate a short Markdown quality report from CI outputs; no external service."""

import argparse
import json
import os
from pathlib import Path


def tests_report(log_path, env):
    outcome = env.get('TEST_OUTCOME', 'unknown')
    ok = env.get('TEST_OK')
    pending = env.get('TEXTS_PENDING')
    counts = {'steps': 0, 'errors': 0, 'texts': 0}
    path = Path(log_path)
    if path.is_file():
        with path.open(encoding='utf-8', errors='replace') as handle:
            for line in handle:
                for key, marker in (('steps', '== '), ('errors', 'FAIL: '), ('texts', 'TEXTS: ')):
                    counts[key] += line.startswith(marker)
    state = (
        'Пройдены; тексты требуют заполнения'
        if outcome == 'success' and ok == '1' and pending == '1'
        else 'Пройдены'
        if outcome == 'success' and ok == '1' and pending == '0'
        else 'Не пройдены'
        if outcome == 'failure' or ok == '0'
        else 'Не подтверждены'
    )
    return '\n'.join(
        [
            '## Проверки проекта',
            '',
            f'**Статус:** {state}',
            '',
            '| Показатель | Значение |',
            '|---|---:|',
            f'| Начатые проверки | {counts["steps"] if path.is_file() else "нет лога"} |',
            f'| Ошибки тестов | {counts["errors"] if path.is_file() else "нет лога"} |',
            f'| Незавершенные тексты | {counts["texts"] if path.is_file() else "нет лога"} |',
            '',
            'Типы, стиль и отдельные инфраструктурные ошибки см. в статусе шагов workflow.',
        ]
    )


def lighthouse_report(path):
    path = Path(path)
    if not path.is_file():
        return '## Lighthouse\n\nИзмерение не подтверждено: отчет не создан.'
    runs = json.loads(path.read_text(encoding='utf-8'))
    representative = [run for run in runs if run.get('isRepresentativeRun')]
    if not representative:
        return '## Lighthouse\n\nНет репрезентативного замера.'
    scores = representative[0].get('summary', {})
    lines = ['## Lighthouse (лабораторный замер)', '', '| Показатель | Баллы из 100 |', '|---|---:|']
    for key, title in (
        ('performance', 'Производительность'),
        ('accessibility', 'Доступность'),
        ('best-practices', 'Рекомендации'),
        ('seo', 'SEO'),
    ):
        score = scores.get(key)
        lines.append(f'| {title} | {round(score * 100) if isinstance(score, (int, float)) else "нет данных"} |')
    lines.append('\nБазовые пороги пока предупреждают; реальные iPhone и Telegram не заменяются этим замером.')
    return '\n'.join(lines)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('path')
    parser.add_argument('--lighthouse', action='store_true')
    args = parser.parse_args()
    print(lighthouse_report(args.path) if args.lighthouse else tests_report(args.path, os.environ))
