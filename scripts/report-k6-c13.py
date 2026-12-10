#!/usr/bin/env python3
"""Informe C13 a partir de evidencias k6 locales. No hace solicitudes."""
import argparse
import csv
import gzip
import html
import json
import math
import re
from collections import defaultdict
from datetime import datetime
from pathlib import Path

NAMES = ('http_req_duration', 'http_req_failed', 'http_reqs', 'checks', 'vus',
         'iterations', 'dropped_iterations', 'requests', 'lab_cache_observations')
CONTEXT = ('limits', 'system', 'fromOrigin', 'recovery', 'labBefore', 'labAfter')
NOTES = (
    'Cada percentil proviene del resumen de su corrida y grupo. No se promedian percentiles.',
    '— = no medido o no conservado. Las tasas son fracciones 0–1. VU máximo no demuestra VU sostenido.',
    'La latencia de gráfica es media por ventana; el throughput gráfico divide por la ventana completa. La tabla usa el resumen k6.',
    'Las mediciones negativas y parciales se conservan; no se extrapolan a producción.',
)


def numeric(raw):
    if isinstance(raw, bool):
        return None
    try:
        val = float(raw)
        return val if math.isfinite(val) else None
    except (ValueError, TypeError, OverflowError):
        return None


def timestamp(raw):
    val = numeric(raw)
    if val is not None:
        return val / 1000 if val >= 1e11 else val
    try:
        return datetime.fromisoformat(raw.replace('Z', '+00:00')).timestamp()
    except (ValueError, TypeError, AttributeError, OverflowError):
        return None


def read_json(path, warnings):
    try:
        item = json.loads(path.read_text(encoding='utf-8'))
        if not isinstance(item, dict):
            raise ValueError('se esperaba un objeto')
        return item
    except (OSError, ValueError) as exc:
        warnings.append(f'{path.name}: {exc.strerror if isinstance(exc, OSError) else exc}.')
        return {}


def table_rows(summary, run_id, profile, warnings):
    groups = defaultdict(dict)
    thresholds = []
    metrics = summary.get('metrics', {})
    if not isinstance(metrics, dict):
        warnings.append('metrics no es un objeto.')
        return [], []
    for key, item in metrics.items():
        if not isinstance(item, dict):
            continue
        values = item.get('values', {})
        if key in NAMES and isinstance(values, dict):
            groups['Total'][key] = values
        elif isinstance(values, dict) and (match := re.fullmatch(r'(\w+)\{(.+)\}', key)):
            metric, tags = match.groups()
            if metric in NAMES:
                group = ','.join(sorted(bit.strip() for bit in tags.split(',')))
                groups[group][metric] = values
        statuses = item.get('thresholds', {})
        if isinstance(statuses, dict):
            thresholds.extend({'metric':key, 'expression':expr, 'ok':state['ok']}
                              for expr, state in statuses.items()
                              if isinstance(state, dict) and isinstance(state.get('ok'), bool))
    return [row(run_id, profile, key, groups[key])
            for key in sorted(groups, key=lambda group: (group != 'Total', group))], thresholds


def row(run_id, profile, group, stats):
    def val(metric, name, fallback=None):
        return numeric(stats.get(metric, {}).get(name, fallback))
    reqs = 'http_reqs' if 'http_reqs' in stats else 'requests'
    count = val(reqs, 'count')
    trend_count = val('http_req_duration','count')
    def latency(field):
        return None if count == 0 or trend_count == 0 else val('http_req_duration',field)
    p50 = latency('p(50)')
    return {'corrida':run_id, 'perfil':profile, 'grupo':group,
            'p50_ms':p50 if p50 is not None else latency('med'),
            **{f'p{p}_ms':latency(f'p({p})') for p in (90,95,99)},
            'media_ms':latency('avg'), 'maximo_ms':latency('max'),
            'peticiones':count, 'peticiones_por_s_global_k6':val(reqs, 'rate'),
            'bytes_recibidos':val('data_received','count'), 'bytes_enviados':val('data_sent','count'),
            'errores':val('http_req_failed', 'passes'), 'tasa_de_error':val('http_req_failed', 'rate'),
            'checks_ok':val('checks', 'passes'), 'checks_fallidos':val('checks', 'fails'),
            'tasa_de_checks_ok':val('checks', 'rate'), 'iteraciones':val('iterations', 'count'),
            'iteraciones_descartadas':val('dropped_iterations', 'count'), 'max_vu_resumen':val('vus', 'max'),'observaciones_cache_modelada':val('lab_cache_observations','count')}


def time_series(path, start, end, warnings):
    if not path.is_file():
        return {}, None, None
    width = max(1, math.ceil((end-start)/240)) if start is not None and end is not None else 5
    bins = defaultdict(lambda: [None, 0, 0, 0, 0, 0])
    peak = None
    plateaus = {}
    try:
        with gzip.open(path, 'rt', encoding='utf-8', newline='') as file:
            reader = csv.DictReader(file)
            if not {'metric_name', 'metric_value', 'timestamp'}.issubset(reader.fieldnames or []):
                raise ValueError('faltan columnas metric_name, metric_value o timestamp')
            for item in reader:
                key = item.get('metric_name')
                if key not in ('vus', 'lab_active_vus', 'http_reqs', 'http_req_duration', 'http_req_failed'):
                    continue
                tm, value = timestamp(item.get('timestamp')), numeric(item.get('metric_value'))
                if tm is None or value is None or value < 0:
                    continue
                if start is None:
                    start = tm
                bucket = int(max(0, tm-start)//width)*width
                bin_ = bins[bucket]
                if key in ('vus','lab_active_vus'):
                    bin_[0] = max(bin_[0] or 0, value)
                    peak = max(peak or 0, value)
                    extras = item.get('extra_tags') or ''
                    tag = item.get('phase') or dict(re.findall(r'(?:^|[,&])([^=,&]+)=([^,&]+)', extras)).get('phase','')
                    if re.search(r'hold|plateau|meseta|steady|sostenid', tag, re.I):
                        p = plateaus.setdefault(tag, [value, tm, tm, 0])
                        p[:] = [min(p[0],value), min(p[1],tm), max(p[2],tm), p[3]+1]
                elif key == 'http_reqs':
                    bin_[1] += value
                elif key == 'http_req_duration':
                    bin_[2] += value
                    bin_[3] += 1
                else:
                    bin_[4] += value
                    bin_[5] += 1
    except (OSError, EOFError, UnicodeError, ValueError, csv.Error) as exc:
        warnings.append(f'timeseries.csv.gz parcial o ilegible: {exc}')
    series = defaultdict(list)
    for sec, (vu, req, total, latency_n, errors, error_n) in sorted(bins.items()):
        if vu is not None:
            series['VUs máximos por ventana'].append([sec, vu])
        if req:
            series[f'Peticiones/s ({width} s por ventana)'].append([sec, req/width])
        if latency_n:
            series['Latencia media por ventana (ms)'].append([sec, total/latency_n])
        if error_n:
            series['Errores HTTP por ventana'].append([sec, errors])
    options = [(tag, p) for tag, p in plateaus.items() if p[2] > p[1]]
    last = max(options, key=lambda pair: pair[1][0], default=None)
    sustained = {'fase':last[0], 'minimoVu':last[1][0], 'intervaloS':round(last[1][2]-last[1][1],3),
                 'muestras':last[1][3]} if last else None
    return dict(series), peak, sustained


def resource_series(path, warnings):
    series, prev = defaultdict(list), {}
    if not path.is_file():
        return {}
    try:
        with path.open(encoding='utf-8') as lines:
            for line_no, line in enumerate(lines, 1):
                try:
                    item = json.loads(line)
                    tm = numeric(item['elapsedSec'])
                    if tm is None or tm < 0:
                        continue
                    for key, label in (('generator','Generador'), ('lab','Servidor local')):
                        proc = item.get(key) or {}
                        mem, ticks = numeric(proc.get('rssBytes')), numeric(proc.get('cpuTicks'))
                        if mem is not None and mem >= 0:
                            series[f'{label}: RSS (MiB)'].append([tm, mem / 1048576])
                        if ticks is not None and ticks >= 0:
                            prior = prev.get(key)
                            if prior and tm > prior[0] and ticks >= prior[1]:
                                series[f'{label}: CPU (ticks/s, no porcentaje)'].append([tm,(ticks-prior[1])/(tm-prior[0])])
                            prev[key] = (tm,ticks)
                except (KeyError, ValueError, TypeError, AttributeError):
                    if not any(w.startswith('resources.jsonl parcial') for w in warnings):
                        warnings.append(f'resources.jsonl parcial (línea {line_no}).')
    except (OSError, UnicodeError) as exc:
        warnings.append(f'resources.jsonl ilegible: {exc}')
    return dict(series)


def summarize(folder):
    warnings = []
    run, summary = (read_json(folder/name, warnings) for name in ('run.json','summary.json'))
    profile = str(run.get('profile') or 'no informado')
    rows, thresholds = table_rows(summary, folder.name, profile, warnings)
    series, series_peak, plateau = time_series(folder/'timeseries.csv.gz',
        timestamp(run.get('startedAt')), timestamp(run.get('finishedAt')), warnings)
    series.update(resource_series(folder/'resources.jsonl', warnings))
    summary_peak = next((r['max_vu_resumen'] for r in rows if r['grupo']=='Total'),None)
    peaks = [p for p in (summary_peak,series_peak) if p is not None and p>=0]
    exit_code = run.get('exitCode')
    state = ('falló o fue interrumpida' if isinstance(exit_code, int) and exit_code != 0 else
             'incompleta o sin métricas suficientes' if exit_code is None or not rows else
             'k6 salió 0; revisar umbrales y evidencia')
    return {'corrida':folder.name,'perfil':profile,'estado':state,'exitCode':exit_code,
            'startedAt':run.get('startedAt'),'finishedAt':run.get('finishedAt'),
            'maxVuPlaneado':run.get('maxVus'),'maxVuObservado':max(peaks) if peaks else None,
            'maxVuSerie':series_peak,'maxVuResumen':summary_peak,'mesetaMinVuMuestreado':plateau,
            'contextoEjecutor':{field:run[field] for field in CONTEXT if run.get(field) is not None},
            'metadatosK6':summary.get('lab'),'thresholds':thresholds,'warnings':warnings,'tablas':rows,'series':series}


def esc(val):
    return html.escape(str(val), quote=True)


def fmt(val):
    return '—' if val is None else (format(val,'.5g') if isinstance(val,float) else str(val))


def svg(label, points):
    xmax = max(x for x,y in points) or 1
    ymax = max(y for x,y in points) or 1
    scale = max(1,math.ceil(len(points)/2500))
    shown = points[::scale]
    plotted = ' '.join(f'{59+610*x/xmax:.1f},{190-149*y/ymax:.1f}' for x,y in shown)
    dot = f'<circle cx="{59+610*points[0][0]/xmax:.1f}" cy="{190-149*points[0][1]/ymax:.1f}" r="4" fill="#146858"/>' if len(points)==1 else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{esc(label)}" viewBox="0 0 720 225">'
            f'<title>{esc(label)}</title><rect width="720" height="225" fill="white"/><text x="59" y="24">{esc(label)}</text>'
            f'<path d="M59 40V190H670" fill="none" stroke="#758981"/><text x="4" y="46" font-size="11">{fmt(ymax)}</text>'
            f'<text x="40" y="194" font-size="11">0</text><text x="57" y="210" font-size="11">0 s</text>'
            f'<text x="630" y="210" font-size="11">{fmt(xmax)} s</text>'
            f'<polyline points="{plotted}" fill="none" stroke="#146858" stroke-width="2"/>{dot}</svg>')


def write_report(out, runs):
    out.mkdir(parents=True, exist_ok=True)
    title = 'Criterio 13 · Evidencia de pruebas k6'
    cols = list(row('', '', '', {}))
    (out/'c13.json').write_text(json.dumps({'schema':'c13-k6-report/1','notes':NOTES,'runs':runs},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    with (out/'c13.csv').open('w',newline='',encoding='utf-8') as file:
        writer = csv.DictWriter(file,fieldnames=cols)
        writer.writeheader()
        writer.writerows(item for run in runs for item in run['tablas'])
    md = [f'# {title}','',*NOTES,'']
    page = [f'<!doctype html><html lang="es"><meta charset="utf-8"><title>{title}</title>',
            '<style>body{font:16px system-ui;max-width:1200px;padding:1rem;margin:auto;color:#15251e}table{border-collapse:collapse;white-space:nowrap}td,th{text-align:left;padding:.45rem;border-bottom:1px solid #c0d2c8}div.scroll{overflow:auto}svg{width:min(100%,720px);border:1px solid #c0d2c8;margin:.35rem}pre{white-space:pre-wrap}</style>',
            f'<h1>{title}</h1>',*[f'<p>{esc(note)}</p>' for note in NOTES]]
    if not runs:
        md.append('No se encontraron corridas.')
        page.append('<p>No se encontraron corridas.</p>')
    for ix, run in enumerate(runs,1):
        label = f"{run['corrida']} · {run['perfil']}"
        status = f"{run['estado']} | exitCode: {fmt(run['exitCode'])} | VU planeado: {fmt(run['maxVuPlaneado'])} | VU máximo observado: {fmt(run['maxVuObservado'])}."
        hold = run['mesetaMinVuMuestreado']
        sustained = (f"Meseta etiquetada {hold['fase']}: mínimo muestreado {fmt(hold['minimoVu'])} VU; intervalo {fmt(hold['intervaloS'])} s."
                     if hold else 'VU sostenido: no comprobado con observaciones k6 etiquetadas.')
        tests = run['thresholds']
        threshold = f"Umbrales: {len(tests)} conservados; {sum(not item['ok'] for item in tests)} incumplidos." if tests else 'No hay umbrales conservados.'
        md.extend([f'## {label}','',status,sustained,threshold,''])
        page.extend([f'<h2>{esc(label)}</h2>',*[f'<p>{esc(s)}</p>' for s in (status,sustained,threshold)]])
        for warning in run['warnings']:
            md.append(f'- {warning}')
            page.append(f'<p>{esc(warning)}</p>')
        context = run['contextoEjecutor']
        if context:
            serialized = json.dumps(context,ensure_ascii=False,indent=2)
            fence = chr(96)*3
            md.extend(['',fence+'json',serialized,fence,''])
            page.append(f'<details><summary>Origen, recuperación y recursos del ejecutor</summary><pre>{esc(serialized)}</pre></details>')
        if run['tablas']:
            fields = cols[2:]
            md.extend(['','| '+' | '.join(fields)+' |','| '+' | '.join('---' for f in fields)+' |'])
            page.append('<div class="scroll"><table><thead><tr>'+''.join(f'<th scope="col">{esc(f)}</th>' for f in fields)+'</tr></thead><tbody>')
            for item in run['tablas']:
                vals = [fmt(item[f]) for f in fields]
                md.append('| '+' | '.join(v.replace('|','\\|') for v in vals)+' |')
                page.append('<tr>'+''.join(f'<td>{esc(v)}</td>' for v in vals)+'</tr>')
            page.append('</tbody></table></div>')
            md.append('')
        for chart_id,(name,points) in enumerate(run['series'].items(),1):
            charts = out/'graficas'
            charts.mkdir(exist_ok=True)
            fname = f'{ix:02}-{chart_id:02}.svg'
            drawing = svg(name,points)
            (charts/fname).write_text(drawing,encoding='utf-8')
            md.append(f'- [{name}](graficas/{fname})')
            page.append(drawing)
    (out/'c13.md').write_text('\n'.join(md)+'\n',encoding='utf-8')
    (out/'c13.html').write_text('\n'.join(page+['</html>'])+'\n',encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path,help='Directorio con las corridas o una corrida individual')
    parser.add_argument('--out',type=Path,help='Destino (INPUT/informe por defecto)')
    opts = parser.parse_args()
    base = opts.input.resolve()
    if not base.is_dir():
        parser.error('la ruta de evidencias no es un directorio')
    def is_run(path):
        return path.is_dir() and not path.is_symlink() and any(
            (path/name).is_file() for name in ('run.json','summary.json','timeseries.csv.gz','resources.jsonl'))
    dirs = [base] if is_run(base) else sorted(p for p in base.iterdir() if is_run(p))
    write_report(opts.out or base/'informe',[summarize(p) for p in dirs])


if __name__ == '__main__':
    main()
