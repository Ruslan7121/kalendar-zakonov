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

# Постановление ГД 19.11.2026 № 510-9 ГД, принято по проекту 37554-9.
# https://sozd.duma.gov.ru/bill/37554-9 — смешанные рабочие периоды не означают
# подтвержденные пленарные заседания каждый день.
spring = [w for w in cal['w'] if w[0].endswith('2027')]
assert len(spring) == 15
assert spring[0] == ['11.01.2027', '31.01.2027', 'plenary']
assert spring[-1] == ['26.07.2027', '01.08.2027', 'regional']
assert [w for w in spring if w[2] == 'vacation'] == [['19.04.2027', '02.05.2027', 'vacation']]
assert sum(w[2] == 'regional' for w in spring) == 7
assert sum(w[2] == 'plenary' for w in spring) == 7
key = lambda d: U.dt.datetime.strptime(d, '%d.%m.%Y').date()
assert all(key(a[1]) + U.dt.timedelta(days=1) == key(b[0]) for a, b in zip(spring, spring[1:]))
entries = {d['date']: d for d in st['plenary_days']}
assert '11.01.2027' not in entries
assert all(entries[f'{d}.01.2027']['status'] == 'expected' for d in (12, 13, 14))
assert entries['22.12.2026']['status'] == entries['23.12.2026']['status'] == 'held'

# Старый Action cache не должен откатывать актуальное расписание и статус дня.
cache = {
    'weeks': [
        {'from': '01.09.2026', 'to': '29.09.2026', 'type': 'regional'},
        {'from': '01.01.2027', 'to': '31.01.2027', 'type': 'regional'},
    ],
    'plenary_days': [
        {'date': '01.09.2026', 'status': 'held', 'source': 'historical'},
        {'date': '22.12.2026', 'status': 'expected', 'source': 'old'},
        {'date': '25.12.2026', 'status': 'expected', 'source': 'old'},
    ],
    'manual_agenda': {'01.09.2026': [{'doc': '123-9', 'title': 'historical agenda'}]},
    'extra_bills': ['456-9'],
    'gov_manual': [{'date': '01.09.2026'}],
}
with tempfile.NamedTemporaryFile(mode='w+', suffix='.json') as f:
    json.dump(cache, f)
    f.flush()
    merged = U.load_static(f.name)
merged_weeks = [[w['from'], w['to'], w['type']] for w in merged['weeks']]
assert merged_weeks == sorted(
    [*cal['w'], ['01.09.2026', '29.09.2026', 'regional'], ['01.01.2027', '10.01.2027', 'regional']],
    key=lambda w: key(w[0]),
)
days = {d['date']: d for d in merged['plenary_days']}
assert days['22.12.2026']['status'] == 'held'
assert '25.12.2026' not in days
assert days['01.09.2026']['source'] == 'historical'
for field in ('manual_agenda', 'extra_bills', 'gov_manual'):
    assert merged[field] == cache[field]
print('OK spring 2027: 15 интервалов и старый кэш не откатывает календарь')
