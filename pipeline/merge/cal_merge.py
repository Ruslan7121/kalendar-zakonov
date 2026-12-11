#!/usr/bin/env python3
"""cal_merge.py [canvas.tsx] — шаг CAL после calendar_update.py: заменяет строку `const CAL: any = …;` в $CANVAS
($GD_ROOT/src/canvas.tsx) данными из $GD_ROOT/out/calendar.json, НЕ теряя прошлых повесток: для каждого дня берется
объединение пунктов (старые short сохраняются), заседания Правительства — объединение старых и новых; статус дня
не понижается. Проверка (assert): ни один старый пункт не потерян. Сериализация компактная — как в текущей строке CAL.
Нет out/calendar.json — выход 1, canvas не меняется. Заменяет устаревший embed_calendar.py (pipeline/legacy/).

11.12.2026: для дня без голосований в CAL.p пишется why {text, src?, url?} — причина для кнопки «Сегодня».
Считается здесь один раз, по уже собранным CAL.p / CAL.w / DATA и статичному списку праздников. Сеть не нужна.
"""

import json, sys, os, re, datetime as dt

sys.path[:0] = [
    os.path.dirname(os.path.abspath(__file__)),
    os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'),
]
import common as C

# Нерабочие праздники ст. 112 ТК РФ — те же даты, что в pipeline/check/gap_check.py.
# Переносы выходных постановлением Правительства сюда не входят: их нет в уже скачанных данных.
HOLIDAYS = {
    (1, 1): 'Новогодние каникулы',
    (2, 1): 'Новогодние каникулы',
    (3, 1): 'Новогодние каникулы',
    (4, 1): 'Новогодние каникулы',
    (5, 1): 'Новогодние каникулы',
    (6, 1): 'Новогодние каникулы',
    (7, 1): 'Рождество Христово',
    (8, 1): 'Новогодние каникулы',
    (23, 2): 'День защитника Отечества',
    (8, 3): 'Международный женский день',
    (1, 5): 'Праздник Весны и Труда',
    (9, 5): 'День Победы',
    (12, 6): 'День России',
    (4, 11): 'День народного единства',
}
BILL_RE = re.compile(r'^\d+-\d+$')
POST_RE = re.compile(r'^Пост\.\s*\d+-\d+$')
# Тип недели в CAL.w сейчас только plenary и regional (calendar_static.json). vacation/каникулы — если появятся там же.
VACATION = {'vacation', 'recess', 'каникулы'}
MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
# Абзац про отмену вчерашнего заседания показывается только 11.12.2026 и сам пропадает на следующий день.
YESTERDAY_NOTE = dt.date(2026, 12, 11)


def date_key(d):
    return d[6:] + d[3:5] + d[:2]


def pdate(s):
    return dt.datetime.strptime(s, '%d.%m.%Y').date()


def moscow_today():
    raw = os.environ.get('GD_WHY_DAY')
    if raw:
        return pdate(raw)
    try:
        from zoneinfo import ZoneInfo

        return dt.datetime.now(ZoneInfo('Europe/Moscow')).date()
    except Exception:
        return (dt.datetime.utcnow() + dt.timedelta(hours=3)).date()


def week_rows(weeks):
    rows = []
    for w in weeks or []:
        if isinstance(w, dict):
            rows.append((w.get('from') or '', w.get('to') or '', w.get('type') or ''))
        elif isinstance(w, (list, tuple)) and len(w) >= 3:
            rows.append((w[0], w[1], w[2]))
    return rows


def week_of(day, weeks):
    for a, b, t in week_rows(weeks):
        try:
            if pdate(a) <= day <= pdate(b):
                return t or ''
        except ValueError:
            continue
    return ''


def is_vacation(typ):
    t = (typ or '').strip().lower()
    return t in VACATION or 'каникул' in t


def vacation_end(day, weeks):
    spans = []
    for a, b, t in week_rows(weeks):
        if not is_vacation(t):
            continue
        try:
            spans.append((pdate(a), pdate(b)))
        except ValueError:
            continue
    spans.sort()
    end = None
    for a, b in spans:
        if end is None:
            if a <= day <= b:
                end = b
            continue
        if a <= end + dt.timedelta(days=1):
            end = max(end, b)
        else:
            break
    return end


def official_url(url):
    if not url or not re.match(r'https?://', str(url)):
        return None
    host = re.sub(r'^https?://(?:www\.)?', '', str(url)).split('/')[0].lower()
    if host == 'duma.gov.ru' or host.endswith('.duma.gov.ru'):
        return str(url).rstrip('.,;')
    return None


def first_official(text):
    if not text:
        return None
    for m in re.finditer(r'https?://[^\s)>\]]+', text):
        u = official_url(m.group(0))
        if u:
            return u
    return None


def topic_line(item):
    title = (item[4] or '').strip() if len(item) > 4 and item[4] else ''
    short = (item[1] or '').strip() if len(item) > 1 and item[1] else ''
    quotes = re.findall(r'[«"]([^»"]+)[»"]', title)
    specific = [q.strip() for q in quotes if not re.match(r'(?i)правительственн', q.strip())]
    if specific:
        return specific[-1]
    if title and title != short and len(title) <= 180:
        return title.strip('«»" ')
    return short or (title[:180].strip() if title else '')


def split_agenda(agenda):
    topics, bills = [], False
    for a in agenda or []:
        if not isinstance(a, (list, tuple)) or not a:
            continue
        doc = str(a[0] or '')
        if BILL_RE.match(doc) or POST_RE.match(doc):
            bills = True
            continue
        line = topic_line(a)
        if line and line not in topics:
            topics.append(line)
    return topics[:2], bills


def agenda_url(agenda):
    for a in agenda or []:
        if isinstance(a, (list, tuple)) and len(a) > 3:
            u = official_url(a[3])
            if u:
                return u
    return None


def put_url(why, url, src=None):
    if not src and url:
        src = re.sub(r'^https?://(?:www\.)?', '', url).split('/')[0]
    if src:
        why['src'] = src
    if url:
        why['url'] = url
    return why


def dgen(day):
    return f'{day.day} {MONTHS[day.month - 1]}'


def bill_no(src):
    m = re.search(r'№\s*(\d+-\d+)', src or '')
    return m.group(1) if m else ''


def cancel_url(src):
    """Карточка постановления на sozd, если номер известен. Иначе — голосование на vote.duma.gov.ru."""
    num = bill_no(src)
    if num:
        return official_url(f'https://sozd.duma.gov.ru/bill/{num}')
    vote = re.search(r'голосовани\w*\s+(\d+)', src or '')
    if vote:
        return official_url(f'http://vote.duma.gov.ru/vote/{vote.group(1)}')
    return first_official(src)


def cancel_why(entry):
    src = (entry.get('src') or '').strip()
    num = bill_no(src)
    text = f'Заседание отменено постановлением ГД № {num}' if num else 'Заседание отменено постановлением ГД'
    return put_url({'text': text}, cancel_url(src), src or None)


def yesterday_note(ps, day):
    """Вчерашнее отмененное заседание — только в окне 11.12.2026. Текст собирается из src этого дня."""
    if day != YESTERDAY_NOTE:
        return None
    y = day - dt.timedelta(days=1)
    rec = ps.get(y.strftime('%d.%m.%Y'))
    if not rec or rec.get('s') != 'cancelled':
        return None
    src = rec.get('src') or ''
    num = bill_no(src)
    title = re.search(r'«([^»]+)»', src)
    adopted = re.search(r'принято\s+(\d\d\.\d\d\.\d{4})', src)
    if not (num and title and adopted):
        return None
    return {
        'text': (
            f'Вчера, {dgen(y)}, заседания не было: его отменили постановлением ГД № {num} '
            f'«{title.group(1)}», принятым {adopted.group(1)}.'
        ),
        'url': f'https://sozd.duma.gov.ru/bill/{num}',
    }


def remember_sozd(ps):
    """В источник отмененного дня дописывается карточка СОЗД, если номер постановления уже есть в тексте."""
    for p in ps.values():
        if p.get('s') != 'cancelled':
            continue
        src = p.get('src') or ''
        num = bill_no(src)
        if not num:
            continue
        url = f'https://sozd.duma.gov.ru/bill/{num}'
        if f'), {url}' in src:
            p['src'] = src.replace(f'), {url}', f', {url})')
        elif url not in src:
            p['src'] = src[:-1] + f', {url})' if src.endswith(')') else (f'{src}, {url}' if src else url)


def reason_why(entry, day, weeks):
    """Первая подходящая причина, почему в этот день нет голосований. entry — запись CAL.p или None."""
    if entry and entry.get('s') == 'off':
        entry = None
    if entry and entry.get('s') == 'cancelled':
        return cancel_why(entry)
    topics, bills = split_agenda((entry or {}).get('a'))
    if entry and entry.get('s') in ('held', 'confirmed', 'expected') and topics and not bills:
        return put_url({'text': ', '.join(topics)}, agenda_url(entry.get('a')))
    if day.weekday() >= 5:
        return {'text': 'Выходной день'}
    name = HOLIDAYS.get((day.day, day.month))
    if name:
        return {'text': f'Праздничный день: {name}'}
    typ = week_of(day, weeks)
    if typ == 'regional':
        return {'text': 'Депутаты работают в регионах'}
    if is_vacation(typ):
        end = vacation_end(day, weeks)
        till = end.strftime('%d.%m') if end else ''
        text = f'Парламентские каникулы до {till}' if till else 'Парламентские каникулы'
        return {'text': text}
    if entry and entry.get('s') in ('held', 'confirmed', 'expected'):
        src = (entry.get('src') or '').strip()
        # «Сегодня голосований нет» в этот день было бы неверно: заседание идет, голоса еще не в данных.
        return put_url(
            {
                'k': 'w',
                'text': (
                    f'Пленарное заседание {dgen(day)} проходит сегодня.\n'
                    'Результаты голосований появятся на сайте после 22:00 по Москве.'
                ),
            },
            first_official(src),
            src or None,
        )
    return {'text': f'Пленарное заседание на {dgen(day)} не назначено'}


def apply_why(ps, vote_days, weeks, day):
    """Пишет why на день day. День с голосованиями why не получает. Дня нет в CAL.p — короткая запись s=off."""
    remember_sozd(ps)
    key = day.strftime('%d.%m.%Y')
    if key in vote_days:
        rec = ps.get(key)
        if rec and 'why' in rec:
            rec.pop('why', None)
        return
    entry = ps.get(key)
    why = reason_why(entry, day, weeks)
    prev = yesterday_note(ps, day)
    if prev:
        why['prev'] = prev
    if entry:
        entry['why'] = why
        return
    ps[key] = {'d': key, 's': 'off', 'a': [], 'why': why}


def main():
    args = [a for a in sys.argv[1:] if a != '--status-only']
    only = '--status-only' in sys.argv
    path = args[0] if args else C.CANVAS
    cj = os.path.join(C.OUT, 'calendar.json')
    s = open(path).read()
    pre = 'const CAL: any = '
    i = s.find(pre)
    e = s.find('\n', i)
    old = json.loads(s[i + len(pre) : e].rstrip(';'))
    # Т6 (13.11.2026): день, за который в DATA уже есть голосования, — состоявшееся заседание (held), даже если календарь
    # duma.gov.ru не обновился. --status-only: только эта правка и why, без out/calendar.json.
    vd = {v[0] for v in C.votes(s)}
    if only:
        for p in old['p']:
            if p['d'] in vd:
                p['s'] = 'held'
        ps = {p['d']: p for p in old['p']}
        today = moscow_today()
        remember_sozd(ps)
        apply_why(ps, vd, old.get('w') or [], today)
        old['p'] = [ps[k] for k in sorted(ps, key=date_key)]
        new = s[:i] + pre + json.dumps(old, ensure_ascii=False, separators=(',', ':')) + ';' + s[e:]
        if new == s:
            print('CAL: без изменений')
            sys.exit(0)
        C.write_canvas(new, path)
        wh = next((p for p in old['p'] if p['d'] == today.strftime('%d.%m.%Y') and p.get('why')), None)
        print('CAL: why —', wh['why']['text'] if wh else 'день с голосованиями')
        sys.exit(0)
    if not os.path.exists(cj):
        print('cal_merge: нет', cj, '— CAL не изменён', file=sys.stderr)
        sys.exit(1)
    c = json.load(open(cj))
    omap = {p['d']: p for p in old['p']}
    ps = {}
    for d in c['days']:
        na = [[a['doc'], a['short'], a.get('reading'), a['url'], a['title']] for a in d['agenda']]
        o = omap.get(d['date'])
        if o:
            # 20.11.2026: пункт с номером документа уже есть в дне — не добавлять второй раз, даже если название в повестке
            # duma.gov.ru записано иначе (19.11: семь законопроектов внесены вручную с полными названиями sozd, а повестка
            # дала их же с другим написанием — получилось по два пункта на законопроект, тест test_calendar_visible падал)
            oa = o['a']
            od = {(x[0], x[4]) for x in oa}
            odoc = {x[0] for x in oa if x[0]}
            a = list(oa)
            for x in na:
                if (x[0], x[4]) in od or (x[0] and x[0] in odoc):
                    continue
                a.append(x)
                od.add((x[0], x[4]))
                if x[0]:
                    odoc.add(x[0])
            st = d['status']
            if o['s'] == 'cancelled':
                st = 'cancelled'  # отмена заседания не снимается данными календаря sozd
            if o['s'] == 'held' or (o['s'] == 'confirmed' and st == 'expected'):
                st = o['s']  # не понижать статус
            rec = {
                'd': d['date'],
                's': st,
                't': d.get('time') or o.get('t'),
                'src': d['source'] if len(a) == len(na) or not oa else o.get('src') or d['source'],
                'a': a,
            }
            if a == oa:
                if o.get('src'):
                    rec['src'] = o['src']
                rec['t'] = o.get('t')
            if o.get('why'):
                rec['why'] = o['why']
            ps[d['date']] = rec
        else:
            seen = set()
            na = [x for x in na if not (x[0] and (x[0] in seen or seen.add(x[0])))]  # один пункт на документ
            ps[d['date']] = {'d': d['date'], 's': d['status'], 't': d.get('time'), 'src': d['source'], 'a': na}
    for k, o in omap.items():
        if k not in ps:
            ps[k] = o
    for k in ps:
        if k in vd:
            ps[k]['s'] = 'held'
    # 10.12.2026: sozd отдал под 08.12 повестку двух дней — 107 пунктов, из них 84 законопроекта голосовались только 09.12.
    # Пункт, по которому 08.12 голосования нет, а 09.12 есть, переносится на 09.12 (иначе у 08.12 было бы ~80 ложных «не рассм.»).
    # Не рассмотренные ни в тот, ни в другой день остаются на 08.12 как были. Список пар — только явный.
    moved = {'08.12.2026': '09.12.2026'}

    def move_carried(ps, src):
        out = []
        for sd, dd in moved.items():
            if sd not in ps or dd not in ps:
                continue
            vs = {v[2] for v in C.votes(src, sd)}
            vdst = {v[2] for v in C.votes(src, dd)}
            have = {x[0] for x in ps[dd]['a'] if x[0]}
            keep = []
            for x in ps[sd]['a']:
                if x[0] and x[0] not in vs and x[0] in vdst:
                    if x[0] not in have:
                        ps[dd]['a'].append(x)
                        have.add(x[0])
                    out.append((sd, x))
                else:
                    keep.append(x)
            ps[sd]['a'] = keep
        return out

    mv = move_carried(ps, s)

    # 10.12.2026: заседания 10 и 24 декабря отменены постановлением ГД (проект № 52285-9, голосование 136834 от 08.12.2026,
    # vote.duma.gov.ru; Парламентская газета 08.12.2026: решение Совета Думы от 07.12.2026). Статус «cancelled»: день не
    # считается ни назначенным, ни ожидаемым; календарь sozd статус не возвращает (см. выше), состоявшийся день (held) не трогаем.
    cancelled_src = (
        'Заседание отменено: постановление ГД «Об отмене заседаний Государственной Думы 10 и 24 декабря 2026 года» '
        '(проект № 52285-9, принято 08.12.2026, vote.duma.gov.ru, голосование 136834, '
        'https://sozd.duma.gov.ru/bill/52285-9)'
    )
    cancelled = ['10.12.2026', '24.12.2026']
    for k in cancelled:
        if k in ps and k not in vd:
            ps[k]['s'] = 'cancelled'
            ps[k]['src'] = cancelled_src
    remember_sozd(ps)
    apply_why(ps, vd, c.get('weeks') or [], moscow_today())
    g = {x[0]: x for x in old['g']}
    for x in c['gov_meetings']:
        g[x['date']] = [x['date'], x['title'], x['url']]
    cal = {
        'u': c['updated'],
        'w': [[w['from'], w['to'], w['type']] for w in c['weeks']],
        'p': [ps[k] for k in sorted(ps, key=date_key)],
        'g': [g[k] for k in sorted(g, key=date_key)],
        'n': old.get('n', []),
    }
    # проверка: ничего из старых повесток не потеряно
    for k, o in omap.items():
        for x in o['a']:
            assert x in ps[k]['a'] or (k, x) in mv, (k, x)
    for x in old['g']:
        assert x[0] in g
    new = s[:i] + pre + json.dumps(cal, ensure_ascii=False, separators=(',', ':')) + ';' + s[e:]
    if new == s:
        print('CAL: без изменений')
        sys.exit(0)
    C.write_canvas(new, path)
    print('CAL ok: days', len(cal['p']), 'items', sum(len(p['a']) for p in cal['p']), 'gov', len(cal['g']))


if __name__ == '__main__':
    main()
