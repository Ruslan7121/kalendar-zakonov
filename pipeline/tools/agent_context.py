"""Bounded, read-only repository context for AI agents."""

import argparse
import collections
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
MAX_CHARS = 8000
MAX_LINE = 320


def git(*args):
    return subprocess.check_output(['git', '-C', str(ROOT), *args], text=True, errors='replace')


def safe_path(name):
    path = (ROOT / name).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        raise ValueError('Нужен существующий файл внутри репозитория')
    return path


def clip(line):
    line = line.rstrip('\r\n')
    return line[:MAX_LINE] + (' …' if len(line) > MAX_LINE else '')


def bounded(lines):
    remaining = MAX_CHARS
    for line in lines:
        line = clip(str(line))
        if len(line) + 1 > remaining:
            print('… вывод ограничен; сузьте запрос')
            return
        print(line)
        remaining -= len(line) + 1


def overview():
    files = git('ls-files', '-z').split('\0')
    counts = collections.Counter(p.split('/')[0] for p in files if p)
    yield 'HEAD: ' + git('rev-parse', '--short', 'HEAD').strip()
    yield 'Файлы по разделам: ' + ', '.join(f'{k}: {v}' for k, v in counts.most_common(20))
    yield from git('status', '--short', '--untracked-files=normal').splitlines()[:25]
    yield 'Последние коммиты:'
    yield from git('log', '-5', '--format=%h %s').splitlines()


def read_lines(path, start, end):
    if start < 1 or end < start or end - start >= 80:
        raise ValueError('Укажите диапазон от 1 до 80 строк')
    with safe_path(path).open(encoding='utf-8', errors='replace') as handle:
        for i, line in enumerate(handle, 1):
            if i > end:
                break
            if i >= start:
                yield f'{i}: {clip(line)}'


def changes():
    yield 'Незакоммиченные изменения:'
    yield from git('diff', '--stat', 'HEAD', '--').splitlines()
    yield 'Новые файлы:'
    yield from git('ls-files', '--others', '--exclude-standard').splitlines()


def log_summary(path):
    tail = collections.deque(maxlen=5)
    counts = collections.Counter()
    samples = []
    with safe_path(path).open(encoding='utf-8', errors='replace') as handle:
        for line in handle:
            tail.append(clip(line))
            text = line.lstrip()
            for label in ('FAIL:', 'TEXTS:', '::error::', '::warning::', 'ERROR'):
                if text.startswith(label):
                    counts[label] += 1
                    if len(samples) < 12:
                        samples.append(clip(text))
                    break
    yield 'Сигналы: ' + (', '.join(f'{k} {v}' for k, v in counts.items()) or 'нет явных маркеров')
    yield from samples
    yield 'Последние строки:'
    yield from tail


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    sub.add_parser('overview')
    sub.add_parser('changes')
    read = sub.add_parser('read')
    read.add_argument('path')
    read.add_argument('start', type=int)
    read.add_argument('end', type=int)
    log = sub.add_parser('log')
    log.add_argument('path')
    args = parser.parse_args()
    try:
        if args.command == 'overview':
            bounded(overview())
        elif args.command == 'changes':
            bounded(changes())
        elif args.command == 'read':
            bounded(read_lines(args.path, args.start, args.end))
        else:
            bounded(log_summary(args.path))
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        print(f'agent_context: {exc}', file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main())
