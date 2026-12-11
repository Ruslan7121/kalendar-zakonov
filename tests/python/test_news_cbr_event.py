#!/usr/bin/env python3
"""11.12.2026: новости Банка России из двух официальных разделов — пресс-релизы (cbr.ru/press/PR/) и события (cbr.ru/press/event/)
(pipeline/collect/news_live.py, источник cbr_event). Без сети, на сохраненных лентах tests/fixtures/live_cbr/ (ответы cbr.ru от 10.12.2026).
Проверяет: разбор публикаций /press/event/ (дата, время, заголовок целиком, ссылка ?id=…, пустое время); удаление дублей между
/press/PR/ и /press/event/ (остается ссылка на пресс-релиз); недоступный /press/event/ не роняет сбор — остальная лента обновляется,
прежние публикации событий сохраняются."""

import os, sys, json, shutil, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path[:0] = [os.path.join(ROOT, 'pipeline', d) for d in ('lib', 'collect', 'merge', 'check')]
import news_live as N

FIX = os.path.join(ROOT, 'tests', 'fixtures', 'live_cbr')
tmp = tempfile.mkdtemp()

# 1) разбор /press/event/: 10.12.2026 — три публикации с точным временем, заголовок целиком, ссылка ?id=
ev = N.p_cbr_event(open(os.path.join(FIX, 'cbr_eventrss.xml'), encoding='utf-8').read())
by_u = {x['u']: x for x in ev}
want = {
    'https://www.cbr.ru/press/event/?id=33071': (
        '10.12.2026',
        '18:00',
        'Индикаторы денежно-кредитных условий в октябре – ноябре изменялись разнонаправленно',
    ),
    'https://www.cbr.ru/press/event/?id=33069': (
        '10.12.2026',
        '16:25',
        'Мониторинг отраслевых финансовых потоков: рост поступлений в ноябре',
    ),
    'https://www.cbr.ru/press/event/?id=33066': ('10.12.2026', '09:30', 'Цифровой рубль: теперь и в подписках'),
}
for u, (d, tm, t) in want.items():
    x = by_u[u]
    assert (x['o'], x['d'], x['tm'], x['t']) == ('cbr', d, tm, t), x
assert all(x['o'] == 'cbr' and '/press/event/?id=' in x['u'] for x in ev), ev[:2]
assert any(len(x['t']) > 90 for x in ev), 'длинные заголовки не должны обрезаться до 90 знаков'

# 1а) нет времени в pubDate (00:00:00) — tm пустое, свое время не подставляется; без даты или с чужой ссылкой — пропуск
rss = (
    '<rss><channel>'
    '<item><title>Без времени</title><link>https://www.cbr.ru/press/event/?id=1</link><pubDate>Thu, 10 Dec 2026 00:00:00 +0300</pubDate></item>'
    '<item><title>Без даты</title><link>https://www.cbr.ru/press/event/?id=2</link></item>'
    '<item><title>Чужая ссылка</title><link>https://example.com/press/event/?id=3</link><pubDate>Thu, 10 Dec 2026 10:00:00 +0300</pubDate></item>'
    '<item><title>Новость 20:15 по Москве</title><link>https://www.cbr.ru/press/event/?id=4</link><pubDate>Thu, 10 Dec 2026 17:15:00 +0000</pubDate></item>'
    '</channel></rss>'
)
r = {x['u'].rsplit('=', 1)[1]: x for x in N.p_cbr_event(rss)}
assert set(r) == {'1', '4'}, r
assert r['1']['tm'] == '' and r['1']['d'] == '10.12.2026', r['1']
assert r['4']['tm'] == '20:15', r['4']

# 2) полный сбор за 10.12.2026 (офлайн): события есть, «Ломбардный список» из /press/PR/ остался, у всех записей источник cbr
d1 = os.path.join(tmp, 'ok')
shutil.copytree(FIX, d1)
J, new = N.main(['--offline', d1, '--today', '10.12.2026', '--out', os.path.join(tmp, 'a.json')])
day = [x for x in J['items'] if x['o'] == 'cbr' and x['d'] == '10.12.2026']
us = {x['u'] for x in day}
assert set(want) <= us, us
assert any('/press/PR/' in x['u'] and 'Ломбардный список' in x['t'] and x['tm'] == '10:34' for x in day), day
assert J['status']['cbr_event'].startswith('ok n='), J['status']
assert not any(x['o'] == 'cbr_event' for x in J['items'])

# 3) дубли: одна новость в обоих разделах (заголовок пресс-релиза с датой в скобках) — остается /press/PR/, при любом порядке и новизне
import datetime as dt

today = dt.date(2026, 12, 10)
pr = {
    'o': 'cbr',
    'd': '10.12.2026',
    'tm': '12:00',
    't': 'Банк России снизил ставку (10.12.2026)',
    'u': 'https://www.cbr.ru/press/PR/?file=1.htm',
}
evt = {
    'o': 'cbr',
    'd': '10.12.2026',
    'tm': '12:05',
    't': 'Банк России снизил ставку',
    'u': 'https://www.cbr.ru/press/event/?id=77',
}
other = {
    'o': 'cbr',
    'd': '09.12.2026',
    'tm': '12:05',
    't': 'Банк России снизил ставку',
    'u': 'https://www.cbr.ru/press/event/?id=70',
}
for prev, got in (([], [pr, evt, other]), ([pr], [evt, other]), ([evt, other], [pr]), ([pr, evt], [])):
    m = N.merge([dict(x) for x in prev], [dict(x) for x in got], 7, today)
    us = {x['u'] for x in m}
    assert pr['u'] in us and evt['u'] not in us, (prev, got, us)
    if other in prev + got:
        assert other['u'] in us, 'тот же заголовок в другой день — другая новость'

# 4) /press/event/ недоступен: сбор не падает, остальная лента обновляется, публикации событий из прежнего файла остаются
d2 = os.path.join(tmp, 'no_event')
shutil.copytree(FIX, d2)
os.remove(os.path.join(d2, 'cbr_eventrss.xml'))
prevf = os.path.join(tmp, 'prev.json')
json.dump({'items': ev}, open(prevf, 'w'), ensure_ascii=False)
J2, _ = N.main(['--offline', d2, '--today', '10.12.2026', '--prev', prevf, '--out', os.path.join(tmp, 'b.json')])
assert J2['status']['cbr_event'] == 'no-fixture', J2['status']
assert J2['status']['cbr'].startswith('ok'), J2['status']
u2 = {x['u'] for x in J2['items']}
assert set(want) <= u2, 'прежние публикации событий потерялись'
assert any('Ломбардный список' in x['t'] for x in J2['items']), 'лента пресс-релизов не обновилась'

# 4а) источник отвечает ошибкой или мусором (сеть): статус пишется, исключение наружу не выходит
orig = N.O.get
try:
    N.O.get = lambda url, timeout=25: ('error:HTTP 503', '') if 'eventrss' in url else ('error:HTTP 503', '')
    got, st = N.collect([], None, today)
    assert st['cbr_event'] == 'error:HTTP 503', st
    N.O.get = lambda url, timeout=25: ('ok', '<html><body>не RSS <br>') if 'eventrss' in url else ('error:HTTP 503', '')
    got, st = N.collect([], None, today)
    assert st['cbr_event'].startswith('parse-error'), st
finally:
    N.O.get = orig
print('OK test_news_cbr_event: разбор /press/event/, пустое время, дубли с /press/PR/, недоступный источник')
