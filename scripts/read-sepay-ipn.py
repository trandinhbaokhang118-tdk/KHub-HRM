"""Transport saved IPN secret over SSH to the operator's clipboard helper only."""
from pathlib import Path
import re
import sys

source = Path('/opt/khub/.env').read_text(encoding='utf-8')
values = dict(line.split('=', 1) for line in source.splitlines() if '=' in line and not line.lstrip().startswith('#'))
secret = values.get('SEPAY_IPN_SECRET_KEY', '')
if not re.fullmatch(r'[A-Za-z0-9+/=]{48,128}', secret):
    sys.exit('Saved IPN secret is missing or invalid')
sys.stdout.write(secret)
