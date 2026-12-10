#!/usr/bin/env python3
"""cal_merge.py (10.12.2026): 1) отмененные заседания 10 и 24 декабря получают статус «cancelled» и не возвращаются
в «confirmed» от календаря sozd; 2) пункты повестки, по которым 08.12 голосования нет, а 09.12 есть, переносятся на 09.12
(sozd отдал под 08.12 повестку двух дней — иначе у 08.12 были бы ложные «не рассм.»). Без сети."""

import os, sys, json, shutil, subprocess, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
tmp = tempfile.mkdtemp()
os.makedirs(os.path.join(tmp, 'out', 'cache'))
cv = os.path.join(tmp, 'canvas.tsx')
shutil.copy(os.path.join(ROOT, 'src', 'canvas.tsx'), cv)
pre = 'const CAL: any = '


def load():
    s = open(cv).read()
    i = s.index(pre) + len(pre)
    return s, i, s.index('\n', i)


s, i, e = load()
cal = json.loads(s[i:e].rstrip(';'))
P = {p['d']: p for p in cal['p']}
assert P['10.12.2026']['s'] == 'cancelled' and P['24.12.2026']['s'] == 'cancelled', (
    'в CAL дни 10.12 и 24.12 не отменены'
)
assert 'отменено' in P['10.12.2026']['src'].lower() or 'отменен' in P['10.12.2026']['src'].lower()

# возвращаем «старое» состояние: дни снова confirmed, а пункт 158779-8 (голосовался только 09.12) — в повестке 08.12
moved = next(x for x in P['09.12.2026']['a'] if x[0] == '158779-8')
P['09.12.2026']['a'] = [x for x in P['09.12.2026']['a'] if x[0] != '158779-8']
P['08.12.2026']['a'].append(moved)
for d in ('10.12.2026', '24.12.2026'):
    P[d]['s'] = 'confirmed'
    P[d]['src'] = 'sozd'
open(cv, 'w').write(s[:i] + json.dumps(cal, ensure_ascii=False, separators=(',', ':')) + ';' + s[e:])

# календарь sozd снова «подтверждает» отмененные дни и снова отдает пункт под 08.12
days = [
    {
        'date': p['d'],
        'status': 'confirmed' if p['d'] in ('10.12.2026', '24.12.2026') else p['s'],
        'source': 'sozd',
        'agenda': [{'doc': x[0], 'short': x[1], 'reading': x[2], 'url': x[3], 'title': x[4]} for x in p['a']],
    }
    for p in cal['p']
]
json.dump(
    {
        'updated': '10.12.2026 12:00',
        'weeks': [{'from': w[0], 'to': w[1], 'type': w[2]} for w in cal['w']],
        'gov_meetings': [],
        'days': days,
    },
    open(os.path.join(tmp, 'out', 'calendar.json'), 'w'),
    ensure_ascii=False,
)
r = subprocess.run(
    [sys.executable, os.path.join(ROOT, 'pipeline', 'merge', 'cal_merge.py'), cv],
    env={**os.environ, 'GD_ROOT': tmp, 'CANVAS': cv},
    capture_output=True,
    text=True,
)
assert r.returncode == 0, r.stdout + r.stderr
s, i, e = load()
N = {p['d']: p for p in json.loads(s[i:e].rstrip(';'))['p']}
assert N['10.12.2026']['s'] == 'cancelled' and N['24.12.2026']['s'] == 'cancelled', 'отмена снята календарем sozd'
assert N['08.12.2026']['s'] == 'held' and N['09.12.2026']['s'] == 'held'
assert '158779-8' not in [x[0] for x in N['08.12.2026']['a']], 'пункт, голосовавшийся 09.12, остался в повестке 08.12'
assert [x[0] for x in N['09.12.2026']['a']].count('158779-8') == 1, 'пункт не перенесен на 09.12 (или дважды)'
# пункты, которых не было ни 08.12, ни 09.12 в голосованиях, остаются на 08.12 (их «не рассм.» не выдумывается и не стирается)
assert '553563-8' in [x[0] for x in N['08.12.2026']['a']]
shutil.rmtree(tmp, ignore_errors=True)
print('OK test_cal_cancel: 10.12 и 24.12 — cancelled, пункт 158779-8 перенесен с 08.12 на 09.12')
