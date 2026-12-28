#!/usr/bin/env python3
"""calendar_update.load_static: без $GD_DUMA/calendar_static.json распорядок берется из CAL в src/data.ts (15.11.2026:
кэш Actions из запусков laws/organs без этого файла ломал обновление календаря в ежедневном прогоне)."""

import os, sys, json, tempfile

os.environ['GD_DUMA'] = (
    tempfile.mkdtemp()
)  # calendar_update создает $GD_DUMA/cal_cache при импорте; в CI /workspace недоступен
sys.path[:0] = [
    os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'pipeline'), d)
    for d in ('lib', 'collect', 'merge', 'check')
]
import common as C, calendar_update as U

C.CANVAS = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'data.ts'
)  # run_all.sh может подменять GD_ROOT

s = C.read_canvas()
i = s.index('const CAL: any = ') + len('const CAL: any = ')
cal = json.loads(s[i : s.index('\n', i)].rstrip(';'))
st = U.load_static('/nonexistent/calendar_static.json')
assert [[w['from'], w['to'], w['type']] for w in st['weeks']] == cal['w']
plen = [p for p in cal['p'] if p.get('s') != 'off']
assert [p['date'] for p in st['plenary_days']] == [p['d'] for p in plen]
assert all(p['status'] in ('expected', 'confirmed', 'held', 'cancelled') and p['source'] for p in st['plenary_days'])
print(
    f'OK test_calendar_static: распорядок из CAL — {len(st["weeks"])} недель, {len(st["plenary_days"])} пленарных дней'
)

# Проверка приоритета CAL на фикстуре: будущие даты реального календаря
# могут законно менять статус после публикации повестки и голосований.
fixture = {
    'w': [['01.02.2027', '07.02.2027', 'regional'], ['08.02.2027', '28.02.2027', 'plenary']],
    'p': [
        {'d': '12.01.2027', 's': 'held', 'src': 'verified'},
        {'d': '13.01.2027', 's': 'off', 'src': 'verified'},
    ],
}

# Старый Action cache не должен откатывать актуальное расписание и статус дня.
cache = {
    'weeks': [
        {'from': '01.09.2026', 'to': '29.09.2026', 'type': 'regional'},
        {'from': '01.01.2027', 'to': '15.02.2027', 'type': 'regional'},
    ],
    'plenary_days': [
        {'date': '01.09.2026', 'status': 'held', 'source': 'historical'},
        {'date': '12.01.2027', 'status': 'expected', 'source': 'old'},
        {'date': '13.01.2027', 'status': 'expected', 'source': 'old'},
    ],
    'manual_agenda': {'01.09.2026': [{'doc': '123-9', 'title': 'historical agenda'}]},
    'extra_bills': ['456-9'],
    'gov_manual': [{'date': '01.09.2026'}],
}
with tempfile.NamedTemporaryFile(mode='w+', suffix='.json') as f:
    json.dump(cache, f)
    f.flush()
    original = C.read_canvas
    try:
        C.read_canvas = lambda: 'const CAL: any = ' + json.dumps(fixture) + ';\n'
        merged = U.load_static(f.name)
    finally:
        C.read_canvas = original
merged_weeks = [[w['from'], w['to'], w['type']] for w in merged['weeks']]
assert merged_weeks == [
    ['01.09.2026', '29.09.2026', 'regional'],
    ['01.01.2027', '31.01.2027', 'regional'],
    *fixture['w'],
]
days = {d['date']: d for d in merged['plenary_days']}
assert days['12.01.2027']['status'] == 'held'
assert '13.01.2027' not in days
assert days['01.09.2026']['source'] == 'historical'
for field in ('manual_agenda', 'extra_bills', 'gov_manual'):
    assert merged[field] == cache[field]
print('OK calendar cache: старый кэш не откатывает интервалы и статусы')
