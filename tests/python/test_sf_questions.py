#!/usr/bin/env python3
"""Вопросы заседаний СФ берутся из таблицы «Рассмотренные вопросы», без сети."""

import json, os, sys

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('GD_ROOT', '/tmp/gd-test-root')
os.makedirs(os.environ['GD_ROOT'] + '/out', exist_ok=True)
sys.path[:0] = [os.path.join(R, 'pipeline', d) for d in ('lib', 'collect', 'merge', 'check')]
import organs as O

F = lambda name: open(os.path.join(R, 'tests', 'fixtures', name), encoding='utf-8').read()

q622 = O.parse_sf_results(F('sf_results_622.html'))
assert [q['n'] for q in q622] == list(range(1, 17))
assert q622[0]['title'].startswith('О проекте повестки шестьсот двадцать второго')
assert O.sf_result_status(q622[0]['result']) == 'Решение принято'
assert 'о выдаче' in q622[5]['title'] and 'Никарагуа' in q622[5]['title']
assert 'передаче' in q622[6]['title']
assert O.sf_result_status(q622[5]['result']) == 'Закон одобрен'
assert O.sf_result_status(q622[9]['result']) == ''
assert q622[13]['title'].startswith('О проекте постановления')
assert 'промышленности' in q622[13]['title']
assert O.sf_result_status(q622[15]['result']) == 'Постановление принято'
assert not any('Окончание заседания' in q['title'] for q in q622)

q621 = O.parse_sf_results(F('sf_results_621.html'))
assert [q['n'] for q in q621] == list(range(1, 18))
assert 'Василенко' in q621[14]['result'] and 'Умаханова' in q621[14]['result']
assert 'в Российской Федерации' in q621[16]['title']
assert O.sf_result_status(q621[8]['result']) == 'Постановление принято за основу'

meetings = O.parse_sf_meeting_index(F('sf_meetings_index.html'))
by_day = {m['d']: m for m in meetings}
assert by_day['10.11.2026']['n'] == '622'
assert by_day['10.11.2026']['results'] == 'http://council.gov.ru/activity/meetings/178174/results/'
assert by_day['28.10.2026']['results'].endswith('/177753/results/')

zim = {
    'o': 'sf',
    'd': '10.11.2026',
    't': 'Сенаторы одобрили ратификацию Договора между Россией и Зимбабве о взаимной правовой помощи по уголовным делам',
    'st': 'Сенаторы одобрили ратификацию Договора между Россией и Зимбабве о взаимной правовой помощи по уголовным делам',
    'sut': '',
}
gaps = [q['n'] for q in O.sf_uncovered_questions(q622, [zim])]
assert 4 not in gaps and 1 in gaps and len(gaps) == 15

both = {
    'o': 'sf',
    'd': '10.11.2026',
    't': 'Сенаторы одобрили ратификацию договоров с Никарагуа о выдаче и передаче осужденных',
    'st': 'Сенаторы одобрили ратификацию договоров с Никарагуа о выдаче и передаче осужденных',
    'sut': 'Соглашения будут способствовать правосудию. Речь о передаче для отбывания наказания лиц, осужденных к лишению свободы.',
}
gaps = [q['n'] for q in O.sf_uncovered_questions(q622, [zim, both])]
assert 4 not in gaps and 7 not in gaps and 6 in gaps

src = (
    'const SFM: Record<string, { t: string; lead: string; u: string }> = '
    + json.dumps(
        {
            '10.11.2026': {
                't': 'Состоялось 622-е заседание Совета Федерации',
                'lead': 'Сенаторы рассмотрели 16 вопросов',
                'u': 'http://council.gov.ru/events/news/178210/',
            }
        },
        ensure_ascii=False,
    )
    + ';\nconst SFI: any[] = '
    + json.dumps([zim], ensure_ascii=False)
    + ';\n'
)
pages = {by_day['10.11.2026']['results']: F('sf_results_622.html')}
src2, added = O.fill_sf_question_gaps(src, F('sf_meetings_index.html'), pages)
assert len(added) == 15
assert added[0]['u'].endswith('/178174/results/')
assert added[0]['ty'] == 'заседание' and 'sut' not in added[0]
assert any('о выдаче' in card['t'] for card in added)
assert all(card['d'] == '10.11.2026' and card['o'] == 'sf' for card in added)
src3, again = O.fill_sf_question_gaps(src2, F('sf_meetings_index.html'), pages)
assert again == [] and src3 == src2

# Чужая фраза «рассмотрели N» не совпала с числом строк — день не трогаем.
short = src.replace('16 вопросов', '99 вопросов')
_, none = O.fill_sf_question_gaps(short, F('sf_meetings_index.html'), pages)
assert none == []

print('OK test_sf_questions')
