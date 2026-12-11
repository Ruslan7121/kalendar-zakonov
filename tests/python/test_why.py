#!/usr/bin/env python3
"""cal_merge.reason_why: причины а–з, почему в день нет голосований. Без сети.
Кнопка «»» и заметка «Почему?» — tests/js/test_why.browser.mjs."""

import os, sys, json, shutil, subprocess, tempfile, datetime as dt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, 'pipeline', d) for d in ('lib', 'merge')]
import cal_merge as M

D = lambda s: dt.datetime.strptime(s, '%d.%m.%Y').date()
W_REG = [['30.11.2026', '06.12.2026', 'regional']]
WAIT = (
    'Пленарное заседание 15 декабря проходит сегодня.\nРезультаты голосований появятся на сайте после 22:00 по Москве.'
)
CANCEL_SRC = (
    'Заседание отменено: постановление ГД «Об отмене заседаний Государственной Думы 10 и 24 декабря 2026 года» '
    '(проект № 52285-9, принято 08.12.2026, vote.duma.gov.ru, голосование 136834)'
)


def why(entry, day, weeks=()):
    return M.reason_why(entry, D(day), weeks)


# а) заседание отменено — номер и ссылка только из уже записанного источника
w = why({'s': 'cancelled', 'src': CANCEL_SRC, 'a': []}, '10.12.2026')
assert w['text'] == 'Заседание отменено постановлением ГД № 52285-9', w
assert w['url'] == 'https://sozd.duma.gov.ru/bill/52285-9', w
assert '52285-9' in w['src']
# номера нет, есть голосование — запасная ссылка vote.duma.gov.ru
w = why({'s': 'cancelled', 'src': 'голосование 136834', 'a': []}, '10.12.2026')
assert w['text'] == 'Заседание отменено постановлением ГД', w
assert w['url'] == 'http://vote.duma.gov.ru/vote/136834', w
# отмена без номера и без ссылки — причина есть, ссылки нет; отмена раньше выходного
w = why({'s': 'cancelled', 'src': '', 'a': []}, '12.12.2026')
assert w == {'text': 'Заседание отменено постановлением ГД'}, w

# б) заседание без голосований — тема из повестки, не из головы
ag = [
    [
        '—',
        'Правительственный час',
        None,
        'https://sozd.duma.gov.ru/bill/1',
        'Отчёт Банка России, выступление Э. Набиуллиной',
    ]
]
w = why({'s': 'confirmed', 'a': ag}, '15.12.2026')
assert w['text'] == 'Отчёт Банка России, выступление Э. Набиуллиной', w
assert w['url'] == 'https://sozd.duma.gov.ru/bill/1', w
# в повестке есть законопроекты — это не «прошло без голосований», а еще не загруженные голоса (ж)
w = why(
    {
        's': 'confirmed',
        'a': [['100-9', 'Закон', '1-е', 'https://sozd.duma.gov.ru/bill/100-9', 'О внесении изменений']],
        'src': '',
    },
    '15.12.2026',
)
assert w['k'] == 'w' and w['text'] == WAIT, w

# в) суббота и воскресенье — раньше праздника и региональной недели
assert why(None, '12.12.2026')['text'] == 'Выходной день'
assert why(None, '13.12.2026')['text'] == 'Выходной день'
assert why(None, '02.01.2027', [])['text'] == 'Выходной день'  # суббота, хотя 2 января праздник
assert why(None, '05.12.2026', W_REG)['text'] == 'Выходной день'  # суббота региональной недели

# г) праздник по статичному списку, без ссылки
w = why(None, '04.11.2026')
assert w == {'text': 'Праздничный день: День народного единства'}, w
assert why(None, '01.01.2027')['text'] == 'Праздничный день: Новогодние каникулы'
assert why(None, '23.02.2026')['text'] == 'Праздничный день: День защитника Отечества'  # понедельник
assert why(None, '08.03.2027')['text'] == 'Праздничный день: Международный женский день'  # понедельник
assert why(None, '01.05.2026')['text'] == 'Праздничный день: Праздник Весны и Труда'
assert why(None, '09.05.2028')['text'] == 'Праздничный день: День Победы'  # вторник
assert why(None, '09.05.2026')['text'] == 'Выходной день'  # суббота: выходной раньше праздника
assert why(None, '12.06.2026')['text'] == 'Праздничный день: День России'
assert why(None, '07.01.2026')['text'] == 'Праздничный день: Рождество Христово'

# д) региональная неделя из CAL.w, без выдуманной ссылки
w = why(None, '02.12.2026', W_REG)
assert w == {'text': 'Депутаты работают в регионах'}, w

# е) парламентские каникулы — тип недели vacation/каникулы, конец периода из CAL.w
w = why(None, '29.12.2026', [['28.12.2026', '10.01.2027', 'vacation']])
assert w == {'text': 'Парламентские каникулы до 10.01'}, w
w = why(None, '30.12.2026', [['28.12.2026', '03.01.2027', 'каникулы'], ['04.01.2027', '10.01.2027', 'каникулы']])
assert w['text'] == 'Парламентские каникулы до 10.01', w
# 5 января и каникулы, и праздник: праздник раньше (г перед е)
assert (
    why(None, '05.01.2027', [['28.12.2026', '10.01.2027', 'vacation']])['text']
    == 'Праздничный день: Новогодние каникулы'
)
# в текущем CAL.w такого типа нет — пятница после региональной недели не становится каникулами
assert why(None, '11.12.2026', W_REG)['text'] == 'Пленарное заседание на 11 декабря не назначено'

# ж) заседание сегодня, голосований в DATA еще нет — свой текст, не «голосований нет»
w = why({'s': 'confirmed', 'src': 'Календарь рассмотрения вопросов Государственной Думой', 'a': []}, '15.12.2026')
assert w['k'] == 'w' and w['text'] == WAIT, w
assert w['src'] == 'Календарь рассмотрения вопросов Государственной Думой' and 'url' not in w
w = why({'s': 'expected', 'src': 'см. http://duma.gov.ru/news/1/', 'a': []}, '15.12.2026')
assert w['k'] == 'w' and w['url'] == 'http://duma.gov.ru/news/1/', w
assert w['text'].startswith('Пленарное заседание 15 декабря проходит сегодня.')

# з) заседание не назначено
w = why(None, '11.12.2026', W_REG)
assert w == {'text': 'Пленарное заседание на 11 декабря не назначено'}, w
assert why(None, '16.12.2026')['text'] == 'Пленарное заседание на 16 декабря не назначено'
# запись s=off не считается заседанием
assert why({'s': 'off', 'a': []}, '11.12.2026')['text'] == 'Пленарное заседание на 11 декабря не назначено'

# день с голосованиями why не получает; день без записи — s=off; отмена сохраняет статус
ps = {'09.12.2026': {'d': '09.12.2026', 's': 'held', 'a': [], 'why': {'text': 'устарело'}}}
M.apply_why(ps, {'09.12.2026'}, [], D('09.12.2026'))
assert 'why' not in ps['09.12.2026'] and ps['09.12.2026']['s'] == 'held'
ps = {}
M.apply_why(ps, set(), W_REG, D('11.12.2026'))
assert ps['11.12.2026']['s'] == 'off' and ps['11.12.2026']['a'] == []
assert ps['11.12.2026']['why']['text'] == 'Пленарное заседание на 11 декабря не назначено'
assert 'prev' not in ps['11.12.2026']['why']  # вчерашнего отмененного заседания в данных нет
PREV = (
    'Вчера, 10 декабря, заседания не было: его отменили постановлением ГД № 52285-9 '
    '«Об отмене заседаний Государственной Думы 10 и 24 декабря 2026 года», принятым 08.12.2026.'
)
ps = {'10.12.2026': {'d': '10.12.2026', 's': 'cancelled', 'src': CANCEL_SRC, 'a': []}}
M.apply_why(ps, set(), W_REG, D('11.12.2026'))
assert ps['11.12.2026']['why']['prev']['text'] == PREV
assert ps['11.12.2026']['why']['prev']['url'] == 'https://sozd.duma.gov.ru/bill/52285-9'
assert 'https://sozd.duma.gov.ru/bill/52285-9' in ps['10.12.2026']['src']
# 25.12 — следующий день после другой отмены: абзац про вчера не пишется
ps = {'24.12.2026': {'d': '24.12.2026', 's': 'cancelled', 'src': CANCEL_SRC, 'a': []}}
M.apply_why(ps, set(), [], D('25.12.2026'))
assert ps['25.12.2026']['why']['text'] == 'Пленарное заседание на 25 декабря не назначено'
assert 'prev' not in ps['25.12.2026']['why']
ps = {'10.12.2026': {'d': '10.12.2026', 's': 'cancelled', 'src': CANCEL_SRC, 'a': [['1-9', 'x', None, 'u', 't']]}}
M.apply_why(ps, set(), [], D('10.12.2026'))
assert ps['10.12.2026']['s'] == 'cancelled' and ps['10.12.2026']['a'][0][0] == '1-9'
assert ps['10.12.2026']['why']['text'].endswith('№ 52285-9')
assert ps['10.12.2026']['why']['url'] == 'https://sozd.duma.gov.ru/bill/52285-9'
assert 'prev' not in ps['10.12.2026']['why']

# прогон --status-only не стирает повестку и пишет why на указанный день
tmp = tempfile.mkdtemp()
os.makedirs(os.path.join(tmp, 'out', 'cache'))
cv = os.path.join(tmp, 'canvas.tsx')
shutil.copy(os.path.join(ROOT, 'src', 'canvas.tsx'), cv)
r = subprocess.run(
    [sys.executable, os.path.join(ROOT, 'pipeline', 'merge', 'cal_merge.py'), cv, '--status-only'],
    env={**os.environ, 'GD_ROOT': tmp, 'CANVAS': cv, 'GD_WHY_DAY': '11.12.2026'},
    capture_output=True,
    text=True,
)
assert r.returncode == 0, r.stdout + r.stderr
pre = 'const CAL: any = '
s = open(cv).read()
i = s.index(pre) + len(pre)
cal = json.loads(s[i : s.index('\n', i)].rstrip(';'))
by = {p['d']: p for p in cal['p']}
assert by['11.12.2026']['s'] == 'off', by.get('11.12.2026')
assert by['11.12.2026']['why']['text'] == 'Пленарное заседание на 11 декабря не назначено'
assert by['11.12.2026']['why']['prev']['text'] == PREV
assert by['11.12.2026']['why']['prev']['url'] == 'https://sozd.duma.gov.ru/bill/52285-9'
assert by['09.12.2026']['s'] == 'held' and len(by['09.12.2026']['a']) > 10
assert by['10.12.2026']['s'] == 'cancelled'
assert 'https://sozd.duma.gov.ru/bill/52285-9' in by['10.12.2026']['src']
assert 'https://sozd.duma.gov.ru/bill/52285-9' in by['24.12.2026']['src']
assert 'why' not in by['09.12.2026']
shutil.rmtree(tmp, ignore_errors=True)
print('OK test_why: причины а–з и запись why в CAL.p')
