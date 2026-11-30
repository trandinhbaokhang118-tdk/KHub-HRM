"""Read-only local API latency sample on an explicitly labelled demo branch."""
import json
import os
import platform
import time
from pathlib import Path
import httpx
url=os.getenv('E2E_URL','http://127.0.0.1:8000').rstrip('/')+'/api/v1'
login=os.environ['E2E_LOGIN'];password=os.environ['E2E_PASSWORD']
with httpx.Client(timeout=10) as client:
    response=client.post(url+'/auth/login',json={'login':login,'password':password});response.raise_for_status()
    client.headers['Authorization']='Bearer '+response.json()['access_token']
    me=client.get(url+'/me').json()
    if not me['branch']['demo'] or me['role']!='manager':raise SystemExit('Demo manager required.')
    total=client.get(url+'/employees').json()['total']
    samples=[]
    for i in range(51):
        start=time.perf_counter();r=client.get(url+'/employees');r.raise_for_status()
        if i:samples.append(round((time.perf_counter()-start)*1000,3))
    ordered=sorted(samples)
    data={'synthetic_demo':True,'base_url':url,'employees':total,'endpoint':'GET /employees','warmup':1,'samples':50,'concurrency':1,'p50_ms':ordered[24],'p95_ms':ordered[47],'max_ms':ordered[-1],'platform':platform.platform(),'raw_ms':samples}
    Path('docs/verification/api-latency.json').write_text(json.dumps(data,indent=2),encoding='utf8')
    print(json.dumps({k:v for k,v in data.items() if k!='raw_ms'}))
