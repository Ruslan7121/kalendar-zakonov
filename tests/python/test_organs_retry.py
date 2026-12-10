#!/usr/bin/env python3
"""organs.get: council.gov.ru отвечает пустым 500 — повторы, запасные адреса, без сети (подменяем _direct)."""

import os, sys

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('GD_ROOT', '/tmp/gd-test-root')
os.makedirs(os.environ['GD_ROOT'] + '/out', exist_ok=True)
os.environ['ORGANS_RETRY_PAUSE'] = '0'
os.environ.pop('ORGANS_PROXY', None)
sys.path[:0] = [os.path.join(R, 'pipeline', d) for d in ('lib', 'collect')]
import organs as O

U = 'http://council.gov.ru/activity/meetings/'
calls = []


def fake(script):
    it = iter(script)

    def f(url, timeout=25):
        calls.append(url)
        return next(it)

    return f


# 1. два пустых 500, затем страница — берется тот же адрес, 3 запроса
O._direct = fake([('error:HTTP 500', ''), ('error:HTTP 500', ''), ('ok', '<html>ok</html>')])
assert O.get(U) == ('ok', '<html>ok</html>') and calls == [U] * 3, calls

# 2. постоянный 500 на основном адресе, запасной адрес отвечает
calls.clear()
O._direct = fake([('error:HTTP 500', '')] * 3 + [('ok', 'alt')])
assert O.get(U) == ('ok', 'alt'), calls
assert calls[3] == 'https://council.gov.ru/activity/meetings/', calls

# 3. все адреса — 500: возвращается ошибка, цикл конечный (3 основных + 2 запасных)
calls.clear()
O._direct = fake([('error:HTTP 500', '')] * 5)
st, _ = O.get(U)
assert st == 'error:HTTP 500' and len(calls) == 5, (st, calls)

# 4. 404 не повторяется; чужие сайты не получают запасных адресов
calls.clear()
O._direct = fake([('error:HTTP 404', '')])
assert O.get(U)[0] == 'error:HTTP 404' and len(calls) == 1
calls.clear()
O._direct = fake([('error:HTTP 503', '')] * 3)
assert O.get('https://minfin.gov.ru/ru/')[0] == 'error:HTTP 503' and len(calls) == 3
assert O._alt_urls('https://minfin.gov.ru/ru/') == []

# 5. страница «доступ ограничен» не повторяется
calls.clear()
O._direct = fake([('blocked:HTTP 503, страница ограничения доступа', 'x')])
assert O.get(U)[0].startswith('blocked') and len(calls) == 1

print('OK test_organs_retry')
