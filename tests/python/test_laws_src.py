#!/usr/bin/env python3
"""14.11.2026: pipeline/collect/laws_src.py — разбор реквизитов закона, ссылок из поиска kremlin.ru и проверка страницы акта.
Страница считается нужной только при совпадении и номера, и даты подписания; неофициальные ссылки не считаются официальными."""

from contextlib import redirect_stdout
from io import StringIO
from unittest.mock import patch
import os, sys

sys.path[:0] = [
    os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'pipeline'), d)
    for d in ('lib', 'collect', 'merge', 'check')
]
import laws_src as L

assert L.law_key('Федеральный закон от 28.11.2025 № 425-ФЗ (отдельные положения)') == ('425-ФЗ', '28.11.2025')
assert L.law_key('Номер закона в источнике не указан') is None
assert L.date_words('07.06.2025') == ['07.06.2025', '7 июня 2025']
assert L.candidates(
    '<a href="/acts/bank/52001">x</a><a href="/acts/bank/52001">x</a><a href="/acts/bank/49999">y</a>'
) == ['/acts/bank/52001', '/acts/bank/49999']
assert L.matches('Федеральный закон от 28.11.2025 г. № 425-ФЗ О внесении изменений', '425-ФЗ', '28.11.2025')
assert L.matches('Федеральный закон от 28 ноября 2025 года № 425-ФЗ', '425-ФЗ', '28.11.2025')
assert not L.matches('Федеральный закон от 28.11.2024 № 425-ФЗ', '425-ФЗ', '28.11.2025'), 'другой год — не тот закон'
assert not L.matches('Федеральный закон от 28.11.2025 № 4251-ФЗ', '425-ФЗ', '28.11.2025'), 'другой номер — не тот закон'
for u, ok in [
    ('http://kremlin.ru/acts/bank/1', True),
    ('https://www.kremlin.ru/acts/bank/1', True),
    ('http://publication.pravo.gov.ru/document/1', True),
    ('http://www.cbr.ru/x', True),
    ('https://www.pnp.ru/x', False),
    ('https://www.consultant.ru/x', False),
    ('https://actrf.ru/x', False),
]:
    assert L.is_off(u) == ok, u
# 14.11.2026: страница старого акта, у которой в ленте сбоку есть «№ 425-ФЗ от 28.11.2025», — не наш закон
side = '<html><head><title>Федеральный закон от 12.02.1998 г. № 28-ФЗ • Президент России</title></head><body><h1>Федеральный закон от 12.02.1998 г. № 28-ФЗ</h1><aside>Федеральный закон от 28.11.2025 г. № 425-ФЗ</aside></body></html>'
assert not L.page_ok(side, '425-ФЗ', '28.11.2025'), 'номер и дата только в боковой ленте — страница не того закона'
own = '<html><head><title>Федеральный закон от 28.11.2025 г. № 425-ФЗ • Президент России</title></head><body><h1>Федеральный закон от 28.11.2025 г. № 425-ФЗ</h1></body></html>'
assert L.page_ok(own, '425-ФЗ', '28.11.2025')
srch = '<div><a href="/acts/bank/100">Федеральный закон от 01.02.2003 г. № 425-ФЗ</a></div><div><a href="/acts/bank/52794">Федеральный закон от 28.11.2025 г. № 425-ФЗ</a></div>'
assert L.ranked(srch, '425-ФЗ', '28.11.2025')[0] == '/acts/bank/52794', 'результат с нужными номером и датой — первым'
assert L.law_keys('Федеральные законы от 09.04.2026 № 92-ФЗ и от 26.06.2026 № 205-ФЗ') == [
    ('92-ФЗ', '09.04.2026'),
    ('205-ФЗ', '26.06.2026'),
]
assert L.law_keys('Федеральный закон от 04.07.2026 № 225-ФЗ') == [('225-ФЗ', '04.07.2026')]
print('OK test_laws_src: реквизиты, поиск kremlin.ru, сверка номера и даты по заголовку акта, официальные хосты')
# 14.11.2026: сверка полноты с подборками Госдумы — разбор номеров законов и ссылок на другие подборки
import laws_check as K

assert list(K.laws_in('Федеральный закон от 28.11.2025 № 425-ФЗ и закон № 9-ФЗ; повторно № 425-ФЗ')) == [
    '425-ФЗ',
    '9-ФЗ',
]
assert K.digest_links(
    '<a href="/news/64396/">Какие законы вступают в силу в ноябре</a><a href="/news/1/">Пленарное заседание</a>'
) == [('http://duma.gov.ru/news/64396/', 'Какие законы вступают в силу в ноябре')]
print('OK test_laws_check: номера законов и ссылки на подборки Госдумы')

# 15.11.2026: publication.pravo.gov.ru — выбор закона по номеру и дате подписания из ответа API
import json as _j

_js = _j.dumps(
    {
        'items': [
            {
                'eoNumber': '0001202605250005',
                'number': '137-ФЗ',
                'documentDate': '2026-05-25T00:00:00',
                'complexName': 'Федеральный закон от 25.05.2026 № 137-ФЗ\n "О ратификации"',
            },
            {
                'eoNumber': '5801202610150003',
                'number': '24-55',
                'documentDate': '2026-10-15T00:00:00',
                'complexName': 'Приказ … № 137-ФЗ',
            },
            {
                'eoNumber': '0001202506070014',
                'number': '137-ФЗ',
                'documentDate': '2025-06-07T00:00:00',
                'complexName': 'Федеральный закон от 07.06.2025 № 137-ФЗ\n "О внесении изменений"',
            },
        ]
    },
    ensure_ascii=False,
)
assert L.pravo_pick(_js, '137-ФЗ', '07.06.2025') == 'http://publication.pravo.gov.ru/document/0001202506070014'
assert L.pravo_pick(_js, '137-ФЗ', '08.06.2025') is None and L.pravo_pick('не json', '137-ФЗ', '07.06.2025') is None
print('OK test_laws_src: publication.pravo.gov.ru — выбор по номеру и дате')

# 15.11.2026: подборка без номеров ФЗ — пункты по подзаголовкам и сопоставление с законами сайта по словам
_h = '<h1>Какие законы вступают в силу в ноябре</h1><p>Текст</p><h3>Приставы смогут запрашивать кредитные истории</h3><p>…</p><strong>Новые правила продажи вейпов</strong><p>Читайте также</p><h3>Лишнее</h3>'
_its = K.items_in(_h)
assert _its == ['Приставы смогут запрашивать кредитные истории', 'Новые правила продажи вейпов'], _its
_site = [
    (
        '26.11.2026 Приставы смогут запрашивать кредитную историю',
        K.words('Приставы смогут запрашивать кредитную историю бюро кредитных историй'),
    )
]
assert K.best(_its[0], _site)[0] >= 0.34 and K.best(_its[1], _site)[0] < 0.34
print('OK test_laws_check: пункты подборки и сопоставление по словам')

# A blocked or unrecognized digest must never be reported as a complete comparison.
assert K.source_summary(0, 1, 0)[1] == 2
assert 'неизвестна' in K.source_summary(0, 1, 0)[0]
assert K.source_summary(1, 1, 0)[1] == 2
assert K.source_summary(1, 0, 1)[1] == 2
assert K.source_summary(1, 0, 0)[1] == 0
assert K.parse_digest(_h)[2] == _its
for invalid in [
    '<h1>Access denied</h1>',
    '<title>Какие законы вступают в силу в ноябре</title>',
    '<h1>Какие законы вступают в силу в ноябре</h1>',
]:
    try:
        K.parse_digest(invalid)
    except ValueError:
        pass
    else:
        raise AssertionError('invalid digest was accepted')
print('OK test_laws_check: недоступная или неполная подборка отмечена явно')


with (
    patch.object(K.C, 'read_canvas', return_value='const LAWS: any = {"months":{}};\n'),
    patch.object(K.C, 'fetch', return_value=False),
    redirect_stdout(StringIO()) as report,
):
    assert K.main(['http://duma.gov.ru/news/64396/']) == 2
assert 'ни одна подборка не проверена' in report.getvalue()
assert 'не найдены на сайте 0' not in report.getvalue()

# Never mix the date of one law with the number of another, or delete a link
# based on a generic error heading that does not identify the document.
key = [('425-ФЗ', '28.11.2025')]
assert L.verify_page(own, key)[0] == 'ok'
assert L.verify_page(side, key)[0] == 'wrong'
assert L.verify_page('<title>Федеральные законы — поиск</title>', key)[0] == 'nofetch'
ambiguous = '<title>Федеральный закон от 12.02.1998 № 28-ФЗ • Президент России</title><h1>Федеральный закон от 28.11.2025 № 425-ФЗ</h1>'
assert L.verify_page(ambiguous, key)[0] == 'nofetch'
other = (
    '<h1>Федеральный закон от 28.11.2024 № 425-ФЗ о внесении изменений в Федеральный закон от 28.11.2025 № 426-ФЗ</h1>'
)
assert not L.page_ok(other, '425-ФЗ', '28.11.2025')
assert not L.page_ok(other, '426-ФЗ', '28.11.2025')
assert L.matches('Федеральный закон № 425-ФЗ от 28.11.2025', *key[0])
print('OK test_laws_src: заголовки без однозначных реквизитов не приводят к удалению ссылки')
