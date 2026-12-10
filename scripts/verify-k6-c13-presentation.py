#!/usr/bin/env python3
"""Regresión local del modo de presentación con una terminal real (util-linux script)."""
import gzip
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
RUN = ['node', 'scripts/run-k6-c13.mjs']

def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))

def invoke(argv, env, **kwargs):
    return subprocess.run(argv, cwd=ROOT, env=env, text=True, timeout=110, **kwargs)

def rejected(args, env, expected):
    result = invoke(args, env, capture_output=True)
    assert result.returncode != 0 and expected in result.stderr, result

def main(out, profile):
    out.mkdir(parents=True)
    classic, native = out/'clasico', out/'nativo'
    env = dict(os.environ)
    env.pop('LAB_NATIVE_SUMMARY', None)
    env.pop('LAB_NO_CACHE', None)
    on = {**env, 'TERM': 'xterm-256color', 'LAB_NATIVE_SUMMARY': '1'}
    rejected([*RUN,'explore-1500',str(out/'fuera-de-alcance')], on, '1000 VU')
    rejected([*RUN,'smoke',str(out/'sin-terminal')], on, 'terminal interactiva')
    assert not (out/'fuera-de-alcance').exists() and not (out/'sin-terminal').exists()
    invoke([*RUN,profile,str(classic)], env, check=True)
    transcript = out/'terminal-nativa.log'
    command = ['script','-qefc',shlex.join([*RUN,profile,str(native)]),str(transcript)]
    invoke(command, on, check=True, stdout=subprocess.DEVNULL)
    visual = (native/'terminal-nativa.log').read_text(encoding='utf-8')
    assert 'THRESHOLDS' in transcript.read_text(encoding='utf-8')
    assert '\x1b[' in visual[visual.index('THRESHOLDS'):], 'El resumen no recibió secuencias ANSI'
    visible = re.sub(r'\x1b\[[0-9;]*[A-Za-z]', '', visual)
    for title in ['THRESHOLDS','TOTAL RESULTS','HTTP','EXECUTION','NETWORK']:
        assert re.search(r'\b'+title+r'\b', visible), title
    assert visual.count('running (') >= 2, 'No se observaron actualizaciones del progreso'
    assert 'C13_SUMMARY ' not in visual, 'El canal de evidencias no debe aparecer en pantalla'
    before = (native/'summary.json').read_bytes()
    retry = invoke(['script','-qefc',shlex.join([*RUN,profile,str(native)]),'/dev/null'],
                   on, capture_output=True)
    assert retry.returncode != 0 and 'EEXIST' in retry.stdout
    assert before == (native/'summary.json').read_bytes()

    runs = [read_json(p/'run.json') for p in [classic,native]]
    summaries = [read_json(p/'summary.json') for p in [classic,native]]
    for k in ['profile','maxVus','maxSeconds','limits','cacheEnabled','preflight','fromOrigin','recovery','system','k6']:
        assert runs[0][k] == runs[1][k], k
    a, b = summaries
    assert a['lab'] == b['lab']
    assert a['options']['noColor'] is True and b['options']['noColor'] is False
    assert a['state']['isStdOutTTY'] is False and b['state']['isStdOutTTY'] is True
    assert {k:v for k,v in a['options'].items() if k!='noColor'} == {k:v for k,v in b['options'].items() if k!='noColor'}
    assert a.keys() == b.keys()
    assert a['metrics'].keys() == b['metrics'].keys()
    assert a['metrics']['http_req_duration']['values'].keys() == b['metrics']['http_req_duration']['values'].keys()
    thresholds = lambda s: {name: sorted(m['thresholds']) for name,m in s['metrics'].items() if m.get('thresholds')}
    assert thresholds(a) and thresholds(a)==thresholds(b)

    csv_headers = []
    for source, run, summary in zip([classic,native], runs, summaries):
        assert run['exitCode']==0 and run['recovery']['http']==200 and run['labAfter']['externalBlocked']==0
        assert all(entry['ok'] for metric in summary['metrics'].values()
                   for entry in metric.get('thresholds', {}).values())
        resources = [json.loads(line) for line in (source/'resources.jsonl').read_text().splitlines()]
        assert len(resources)>1 and any(r.get('generator', {}).get('rssBytes',0)>0 for r in resources if r['generator'])
        assert any(r['lab']['rssBytes']>0 and r['system']['loopbackRxBytes']>0 for r in resources)
        with gzip.open(source/'timeseries.csv.gz','rt') as csv:
            csv_headers.append(csv.readline().strip())
            assert 'metric_name' in csv_headers[-1] and 'http_reqs' in csv.read()
        assert 'C13 k6' in (source/'console.log').read_text(encoding='utf-8')
        invoke([sys.executable,'scripts/report-k6-c13.py',str(source)], env, check=True)
        for ext in ['json','csv','html','md']:
            assert (source/'informe'/('c13.'+ext)).stat().st_size>0
        assert read_json(source/'informe/c13.json')['runs'][0]['thresholds']
        print(f"{source.name}: {summary['metrics']['http_reqs']['values']['count']} solicitudes; "
              f"{len(resources)} muestras; HTTP 200 tras la prueba.")
    assert csv_headers[0]==csv_headers[1]
    print('PASS: escenario, umbrales, aislamiento, progreso/color, monitoreo y evidencias equivalentes.')

if __name__=='__main__':
    if len(sys.argv) not in (2,3) or (len(sys.argv)==3 and sys.argv[2] not in ('smoke','explore-50')):
        sys.exit('Uso: python3 scripts/verify-k6-c13-presentation.py DIRECTORIO_NUEVO [smoke|explore-50]')
    main(Path(sys.argv[1]).resolve(), sys.argv[2] if len(sys.argv)==3 else 'smoke')
