"""01.12.2026: pipeline/merge/laws_merge.py — подписанный федеральный закон → «Вступают в силу» (LAWS) с проверками."""

import os, sys, json

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
sys.path[:0] = [os.path.join(ROOT, 'pipeline', 'merge'), os.path.join(ROOT, 'pipeline', 'lib')]
import laws_merge as M

SRC = (
    "const ZW = ['Все граждане', 'Клиенты банков'];\n"
    "const ZT = ['Налоги', 'Финансы и банки'];\n"
    "const ZC = ['Новые права', 'Изменение порядка и процедур'];\n"
    'const LAWS: any = {"u": "12.11.2026", "months": {"12.2026": [{"d": "15.12.2026", "law": "Федеральный закон от 15.12.2025 № 459-ФЗ", "title": "Старый"}, '
    '{"d": "01.12.2026", "law": "Федеральный закон от 30.11.2026 № 375-ФЗ", "title": "", "sut": "", "auto": 1, "added": "2026-11-30T10:00:00Z"}]}};\n'
)
X = {
    'd': '01.01.2027',
    'law': 'Федеральный закон от 30.11.2026 № 375-ФЗ',
    'title': 'Долгие вклады застрахуют на 2 млн ₽',
    'sut': 'Вклады на срок больше трех лет страхуются отдельно.',
    'who': 'Вкладчики.',
    'tg': [['Клиенты банков'], ['Финансы и банки'], ['Новые права']],
    'src': [{'t': 'publication.pravo.gov.ru', 'u': 'http://publication.pravo.gov.ru/document/0001202611300050'}],
}


def laws(src):
    i = src.index(M.PRE) + len(M.PRE)
    return json.loads(src[i : src.index(';\n', i)])


out, a, b = M.merge(SRC, [dict(X, d='20.12.2026'), X], now='2026-12-01T19:00:00Z')
assert [x['d'] for x in laws(out)['months']['12.2026']] == [
    '15.12.2026',
    '01.12.2026',
    '20.12.2026',
]  # новая — в конец месяца
out, a, b = M.merge(SRC, [X], now='2026-12-01T19:00:00Z')
L = laws(out)
assert (a, b) == (1, 0), (a, b)
assert list(L['months']) == ['12.2026', '01.2027'], list(L['months'])  # новый месяц, порядок по времени
assert L['months']['01.2027'][0]['added'] == '2026-12-01T19:00:00Z' and L['months']['01.2027'][0]['title'] == X['title']
# повтор — замена той же записи, added не меняется
out2, a, b = M.merge(out, [dict(X, title='Новое название')], now='2026-12-02T00:00:00Z')
assert (a, b) == (0, 1) and laws(out2)['months']['01.2027'] == [
    dict(X, title='Новое название', added='2026-12-01T19:00:00Z')
]
# автодобавленная запись track.py с той же датой заменяется текстом
out3, a, b = M.merge(SRC, [dict(X, d='01.12.2026')], now='2026-12-01T19:00:00Z')
m12 = laws(out3)['months']['12.2026']
assert (a, b) == (0, 1) and [x['d'] for x in m12] == ['15.12.2026', '01.12.2026'], (
    m12
)  # порядок и номера записей не меняются (LAWS_FIX)
assert m12[1]['added'] == '2026-11-30T10:00:00Z' and 'auto' not in m12[1], m12
# ошибки: неизвестная метка, неофициальная ссылка, нет даты — ничего не пишется
for bad in (
    dict(X, tg=[['Кто-то'], ['Налоги'], ['Новые права']]),
    dict(X, src=[{'t': 'klerk.ru', 'u': 'https://www.klerk.ru/x'}]),
    dict(X, d='1 января 2027'),
    dict(X, law='Федеральный закон № 375-ФЗ'),
    dict(X, who=''),
):
    try:
        M.merge(SRC, [bad])
    except SystemExit as e:
        assert 'ничего не записано' in str(e), e
    else:
        raise AssertionError(f'ошибка не поймана: {bad}')
src_scan = SRC.replace('"title": "Старый"', '"title": "Старый", "txt": "scan"')
kept = dict(
    X,
    d='15.12.2026',
    law='Федеральный закон от 15.12.2025 № 459-ФЗ',
    title='Новый',
)
out4, a, b = M.merge(src_scan, [kept], now='2026-12-01T19:00:00Z')
assert laws(out4)['months']['12.2026'][0]['txt'] == 'scan'
try:
    M.merge(SRC, [dict(X, txt='картинка')])
except SystemExit as e:
    assert 'txt' in str(e)
else:
    raise AssertionError('чужой txt принят')
print('OK test_laws_merge')
