#!/usr/bin/env python3
"""01.12.2026: подписанные федеральные законы → «Вступают в силу» (блок LAWS в src/canvas.tsx).

Файл: {"laws": [{"d": "01.01.2027", "law": "Федеральный закон от 30.11.2026 № 363-ФЗ", "title": "…", "sut": "…", "who": "…",
"tg": [[«Для кого»], [«Тема»], [«Что меняется»]], "src": [{"t": "publication.pravo.gov.ru", "u": "http://publication.pravo.gov.ru/document/…"}],
необязательно "note", "was", "now", "bill", "txt"}]}.
"txt" — вид официального файла: text, scan, ocr, html или fail. scan и fail: текстового слоя нет, «Суть» не дополнять.
Дата d — дата вступления в силу по официальному тексту закона (статья «вступает в силу»); у закона с несколькими датами —
отдельная запись на каждую, в law — «(отдельные положения)». Проверки: дата ДД.ММ.ГГГГ, номер «№ N-ФЗ» и дата подписания
в law, непустые title/sut/who, метки tg только из ZW/ZT/ZC, в src только официальные сайты. Ошибка — ничего не пишется.
Записи месяца не пересортировываются: новая — в конец (LAWS_FIX в canvas.tsx правит записи по номеру в месяце; сайт сам упорядочивает по дате).
Запись с тем же законом (номер и пометка в law) и той же датой заменяется на месте, новая получает added (UTC, по нему бот присылает «Новый закон»).
Запуск: python3 pipeline/merge/laws_merge.py out/days/laws-ГГГГ-ММ-ДД.json [--canvas src/canvas.tsx]
"""

import datetime, json, os, re, sys

sys.path[:0] = [
    os.path.dirname(os.path.abspath(__file__)),
    os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'),
]
import common as C

OFF = re.compile(r'(\.gov\.ru|^kremlin\.ru|^government\.ru|^cbr\.ru)$')
PRE = 'const LAWS: any = '


def host(u):
    return re.sub(r'^https?://', '', u or '').split('/')[0].lower().removeprefix('www.')


def labels(src):
    out = []
    for name in ('ZW', 'ZT', 'ZC'):
        m = re.search(r'^const ' + name + r' = (\[.*\]);$', src, re.M)
        if not m:
            raise SystemExit('нет списка меток ' + name)
        out.append(set(json.loads(m.group(1).replace("'", '"'))))
    return out


def check(x, ok):
    w = f'{x.get("law", "?")} {x.get("d", "?")}'
    err = []
    if not re.match(r'\d\d\.\d\d\.\d{4}$', x.get('d') or ''):
        err.append('дата вступления d не ДД.ММ.ГГГГ')
    if not re.search(r'от \d\d\.\d\d\.\d{4} № \d+-Ф?К?З', x.get('law') or ''):
        err.append('в law нет «от ДД.ММ.ГГГГ № N-ФЗ»')
    for k in ('title', 'sut', 'who'):
        if not isinstance(x.get(k), str) or not x[k].strip():
            err.append('пустое ' + k)
    tg = x.get('tg')
    if not (isinstance(tg, list) and len(tg) == 3 and all(a and all(t in ok[i] for t in a) for i, a in enumerate(tg))):
        err.append(f'метки tg не из ZW/ZT/ZC: {tg}')
    src = x.get('src') or []
    if not src or any(not OFF.search(host(s.get('u'))) for s in src):
        err.append('src пустой или не официальный')
    if 'txt' in x and x['txt'] not in ('text', 'scan', 'ocr', 'html', 'fail'):
        err.append('txt не text, scan, ocr, html или fail')
    return [f'{w}: {e}' for e in err]


def merge(src, laws, now=None):
    ok = labels(src)
    errs = [e for x in laws for e in check(x, ok)]
    if errs:
        raise SystemExit('laws_merge: ошибки, ничего не записано:\n  ' + '\n  '.join(errs))
    i = src.index(PRE) + len(PRE)
    j = src.index(';\n', i)
    L = json.loads(src[i:j])
    now = now or datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    n_new = n_upd = 0
    for x in laws:
        x = {k: v for k, v in x.items() if v not in (None, '', [])}
        arr = L['months'].setdefault(x['d'][3:], [])
        # автодобавленная запись track.py (тот же закон, та же дата) или прежняя версия — заменяется
        k = next((n for n, y in enumerate(arr) if y.get('d') == x['d'] and (y.get('law') or '') == x['law']), None)
        if k is None:
            num = re.search(r'№ (\d+-Ф?К?З)', x['law']).group(1)
            k = next(
                (
                    n
                    for n, y in enumerate(arr)
                    if y.get('d') == x['d'] and y.get('auto') and num in (y.get('law') or '')
                ),
                None,
            )
        if k is None:
            x.setdefault('added', now)
            arr.append(x)
            n_new += 1
        else:
            x.setdefault('added', arr[k].get('added') or now)
            if 'txt' not in x and arr[k].get('txt'):
                x['txt'] = arr[k]['txt']
            arr[k] = x
            n_upd += 1
    L['months'] = dict(sorted(L['months'].items(), key=lambda kv: kv[0][3:] + kv[0][:2]))
    return src[:i] + json.dumps(L, ensure_ascii=False) + src[j:], n_new, n_upd


if __name__ == '__main__':
    args = sys.argv[1:]
    cv = C.CANVAS
    if '--canvas' in args:
        cv = args[args.index('--canvas') + 1]
        args = [a for a in args if a not in ('--canvas', cv)]
    src = open(cv, encoding='utf-8').read()
    laws = [x for f in args for x in (json.load(open(f)).get('laws') or [])]
    src, a, b = merge(src, laws)
    C.write_canvas(src, cv)
    print(f'LAWS: добавлено {a}, обновлено {b}')
