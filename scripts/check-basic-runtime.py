"""Read-only local functional inventory; never prints credentials or response bodies."""
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/verification/basic-runtime-2026-11-23.json'
accounts = json.loads((Path(os.environ['TEMP']) / 'khub-demo-accounts-local.json').read_text(encoding='utf-8'))
results = []
tokens = {}

def call(path, role=None, body=None, expected=200):
    headers = {'Origin': 'http://localhost:5173', 'Content-Type': 'application/json'}
    if role:
        headers['Authorization'] = 'Bearer ' + tokens[role]
    request = Request('http://127.0.0.1:8000' + path, headers=headers,
                      data=json.dumps(body).encode() if body is not None else None)
    payload = None
    try:
        with urlopen(request, timeout=25) as response:
            status = response.status
            payload = json.load(response)
    except HTTPError as error:
        status = error.code
    entry = {'role': role, 'path': path, 'status': status, 'expected': expected, 'pass': status == expected}
    if isinstance(payload, list):
        entry['rows'] = len(payload)
    elif isinstance(payload, dict):
        for key in ['items', 'branches']:
            if isinstance(payload.get(key), list):
                entry[key + '_count'] = len(payload[key])
        if path.endswith('/google/status'):
            entry['enabled'] = payload.get('enabled', payload.get('configured'))
    results.append(entry)
    OUT.write_text(json.dumps(results, indent=2), encoding='utf-8')
    return payload

call('/api/health')
for role in ['owner', 'employee', 'admin']:
    account = next(a for a in accounts if a['role'] == role)
    response = call('/api/v1/auth/login', body={'login': account['login'], 'password': account['password']})
    tokens[role] = response['access_token']
    call('/api/v1/me', role)

prefix = '/api/v1'
for path in ['/branches', '/employees', '/departments', '/skills', '/shift-templates', '/staff-tasks',
             '/task-rules', '/leave-requests', '/attendance/corrections', '/attendance/work?month=2026-11', '/contracts',
             '/contract-templates', '/payroll?month=2026-11', '/payroll?month=2026-10',
             '/payroll/company?month=2026-11', '/payroll/vouchers?month=2026-11', '/payroll-policies?kind=standard',
             '/approval-workflows', '/approvals', '/incidents', '/swap-requests', '/internal-posts',
             '/recruitment/posts', '/recruitment/candidates', '/settings-snapshot', '/notifications']:
    call(prefix + path, 'owner')
periods = call(prefix + '/periods', 'owner')
for period in periods or []:
    pid = period['id']
    for suffix in ['shifts', 'schedules', 'availability']:
        call(prefix + '/periods/' + pid + '/' + suffix, 'owner')
    call(prefix + '/reports?pid=' + pid, 'owner')
    call(prefix + '/periods/' + pid + '/availability', 'employee')
for kind in ['personnel', 'hourly', 'attendance', 'salary', 'fund', 'tasks', 'staffing']:
    call(prefix + '/hr-reports/' + kind + '?month=2026-11', 'owner')
for path in ['/me/schedule', '/staff-tasks', '/attendance/work?month=2026-11', '/payroll?month=2026-10', '/contracts', '/leave-requests']:
    call(prefix + path, 'employee')
call(prefix + '/payroll/company?month=2026-11', 'employee', expected=403)
call(prefix + '/employees', expected=401)
call(prefix + '/auth/google/status')
print(json.dumps({'checks': len(results), 'passed': sum(r['pass'] for r in results), 'review': [r for r in results if not r['pass']]}))

