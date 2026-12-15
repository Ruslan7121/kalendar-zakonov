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
