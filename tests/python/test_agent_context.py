"""Regression checks: no large context dumps, no reads outside the repo."""

import contextlib
import importlib.util
import io
from pathlib import Path
import tempfile

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location('agent_context', ROOT / 'pipeline/tools/agent_context.py')
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

with tempfile.TemporaryDirectory() as directory:
    MODULE.ROOT = Path(directory)
    path = MODULE.ROOT / 'sample.txt'
    path.write_text('alpha\n' + 'x' * 100000 + '\nFAIL: example\nTEXTS: pending\n', encoding='utf-8')
    lines = list(MODULE.read_lines('sample.txt', 2, 3))
    assert len(lines) == 2 and len(lines[0]) < 350 and lines[1] == '3: FAIL: example'
    assert any('FAIL: 1' in line for line in MODULE.log_summary('sample.txt'))
    try:
        list(MODULE.read_lines('../outside.txt', 1, 1))
    except ValueError:
        pass
    else:
        raise AssertionError('unsafe path accepted')
    try:
        list(MODULE.read_lines('sample.txt', 1, 100))
    except ValueError:
        pass
    else:
        raise AssertionError('unbounded range accepted')
    buffer = io.StringIO()
    with contextlib.redirect_stdout(buffer):
        MODULE.bounded(['x' * 10000] * 100)
    assert len(buffer.getvalue()) < MODULE.MAX_CHARS + 100

print('agent_context: OK')
