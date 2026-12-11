#!/usr/bin/env python3
"""Тот же модуль src/ui/jump.mjs, что у кнопки «»»: сегодня, если есть данные, иначе последний день не позже сегодня.
Нерабочий день — суббота, воскресенье или праздник ст. 112 (список уже в коде, без переносов и без сети)."""

import os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
r = subprocess.run(
    [
        'node',
        '--input-type=module',
        '-e',
        """
import { targetDay, isOffDay } from './src/ui/jump.mjs';
const assert = (c, m) => { if (!c) { console.error(m); process.exit(1); } };
assert(targetDay('11.12.2026', ['08.12.2026', '09.12.2026', '15.12.2026']) === '09.12.2026', 'крайний');
assert(targetDay('09.12.2026', ['08.12.2026', '09.12.2026']) === '09.12.2026', 'сегодня');
assert(targetDay('11.12.2026', []) === '', 'пусто');
assert(isOffDay(new Date(2026, 11, 12)) === true, 'сб');
assert(isOffDay(new Date(2026, 11, 11)) === false, 'пт');
assert(isOffDay(new Date(2026, 10, 4)) === true, '4 ноября');
console.log('ok');
""",
    ],
    cwd=ROOT,
    capture_output=True,
    text=True,
)
assert r.returncode == 0, r.stdout + r.stderr
print('OK test_jump: targetDay и isOffDay из src/ui/jump.mjs')
