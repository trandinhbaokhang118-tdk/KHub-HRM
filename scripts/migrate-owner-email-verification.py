"""Apply additive owner email verification schema using the configured migration role."""
from pathlib import Path
import os
import subprocess
root=Path(__file__).resolve().parents[1]
for line in (root/'.env').read_text(encoding='utf-8-sig').splitlines():
    if '=' in line and not line.startswith('#'):
        key,value=line.split('=',1);os.environ[key]=value
if not os.environ.get('MIGRATION_DATABASE_URL'):
    raise SystemExit('Missing MIGRATION_DATABASE_URL; no database changes applied.')
os.environ['DATABASE_URL']=os.environ['MIGRATION_DATABASE_URL']
raise SystemExit(subprocess.call([str(root/'.venv/Scripts/python.exe'),'-m','alembic','-c','backend/alembic.ini','upgrade','0062'],cwd=root,env=os.environ))
