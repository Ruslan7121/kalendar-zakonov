"""Ратификации не попадают автоматически из TRACK в ленту вступления в силу."""

import os
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
sys.path.insert(0, os.path.join(ROOT, 'pipeline', 'collect'))
import track

src = 'const LAWS: any = {"months":{}};\n'
tr = {'force': '11.12.2026', 'sign': '30.11.2026', 'law': '364-ФЗ'}
assert track.add_law(src, '987654-8', tr, '«О ратификации договора»') == src
assert track.add_law(src, '987654-8', tr, 'О внесении изменений в Кодекс') != src
print('OK test_track_laws')

# An old act with the desired number/date in a sidebar is not source evidence.
from unittest.mock import patch
from pathlib import Path

def mock_force(page):
    def fetch(url, target, timeout):
        Path(target).write_text('<a href="/acts/bank/12755">old</a>' if 'search?' in url else page)
        return True
    with patch.object(track.C, 'fetch', side_effect=fetch):
        return track.force_date('№ 392-ФЗ', '02.12.2026', '02.12.2026')

assert mock_force('<h1>Федеральный закон от 01.02.2003 № 25-ФЗ</h1>'
                  '<aside>Федеральный закон от 02.12.2026 № 392-ФЗ</aside>') == ('', '')
assert mock_force('<h1>Федеральный закон от 02.12.2026 № 392-ФЗ</h1>'
                  '<p>вступает в силу со дня официального опубликования</p>') == (
    '02.12.2026', 'http://kremlin.ru/acts/bank/12755')
print('OK track: verifies own law heading, not sidebar')
