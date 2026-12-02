"""Очередь «Сути»: голосование о порядке работы не ставится, постановление — одной строкой."""

import os, sys, json, tempfile, subprocess, shutil

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
T = tempfile.mkdtemp(prefix='gd-todo-queue-')
os.makedirs(T + '/out/logs', exist_ok=True)
os.makedirs(T + '/src', exist_ok=True)
CV = T + '/src/canvas.tsx'
open(CV, 'w').write(
    'const DATA: Record<string,string> = {};\n'
    "DATA['11.11.2026'] = `1|—|О проекте порядка работы Государственной Думы на 11 ноября 2026 года|0|1|1/0/0/0|\n"
    '2|Пост. 1-9|О назначении|0|1|1/0/0/0|\n'
    '3|Пост. 1-9|О назначении|0|1|1/0/0/0|\n'
    '4|10-8|О внесении изменений в закон|1-е|0|1/0/0/0|`;\n'
    'const BP: Record<string, { sut?: string[]; who?: string; bs?: [string, string][] }> = {};\n'
    'const PROC: Record<string, any> = {};\nconst PLAIN: Record<string, any> = {\n};\n'
    'const ZTAG: Record<string, any> = {};\nconst CAL: any = {"p": []};\nconst ZAUTO: string[] = [];\n'
    'const LAWS: any = {"months": {}};\n'
    'const ORGN: Record<string, string> = {};\nconst SFM: any = {};\n'
    '/* ORG:start */const ORG: any[] = [];/* ORG:end */\n'
    '/* ORGX:start */const ORGX: Record<string, any> = {};/* ORGX:end */\n'
)
env = dict(os.environ, GD_ROOT=T, CANVAS=CV)
status = os.path.join(R, 'docs', 'STATUS.md')
prev = open(status).read() if os.path.exists(status) else None
r = subprocess.run(
    [sys.executable, os.path.join(R, 'pipeline', 'check', 'todo.py')], cwd=T, env=env, capture_output=True, text=True
)
if prev is not None:
    open(status, 'w').write(prev)
assert r.returncode == 0, r.stderr + r.stdout
todo = open(os.path.join(T, 'out', 'TODO.md')).read()
assert 'проекте порядка работы' not in todo
assert todo.count('Пост. 1-9') == 1, todo
assert '10-8' in todo
shutil.rmtree(T, ignore_errors=True)
print('test_todo_queue: OK')
