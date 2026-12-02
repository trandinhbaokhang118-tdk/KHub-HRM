from pathlib import Path
import sys
sys.path.insert(0,str(Path.cwd()))
from backend.app.invitation_email_template import invitation_content
sample=dict(name='Nhân viên minh họa',branch='KHub Coffee',position='Nhân viên phục vụ',recipient='employee@example.test',code='DEMO-INVITATION-NOT-VALID',url='https://khub.example.test/register-employee',expires='09/12/2026 18:00')
plain,html=invitation_content(**sample)
assert sample['code'] in plain and sample['url'] in html
assert 'iPOS' not in plain+html and 'Mật khẩu đăng nhập:' not in plain+html
hostile={**sample,'name':'<script>alert(1)</script>','branch':'<img src=x onerror=alert(1)>','code':'a<&"'}
_,safe=invitation_content(**hostile)
assert '<script>' not in safe and '<img src=x' not in safe and '&lt;script&gt;' in safe
assert 'a&lt;&amp;&quot;' in safe
folder=Path('docs/verification/manual-invitation-2026-12-02');folder.mkdir(parents=True,exist_ok=True)
(folder/'email-preview.html').write_text(html,encoding='utf-8')
print('Template checks passed: KHub content, plain/HTML, escaping, activation link. Preview uses synthetic data only.')
config={}
for line in Path('.env').read_text(encoding='utf-8-sig').splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        key,value=line.split('=',1);config[key.strip()]=value.strip().strip('"').strip("'")
print('Local config flags only:',{key:bool(config.get(key)) for key in ['SMTP_HOST','SMTP_FROM','SMTP_USERNAME','SMTP_PASSWORD','MFA_ENCRYPTION_KEY']})
