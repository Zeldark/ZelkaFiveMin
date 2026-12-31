# Recorta los bloques de ElevenLabs en una frase por archivo. Uso:
#   python3 scripts/recortar-voces.py <carpeta con bloque-N.mp3> scripts/voces-orden.json client/public/voz
import json, re, subprocess, sys, os
src, order_file, out = sys.argv[1:4]
order = json.load(open(order_file))
os.makedirs(out, exist_ok=True)
done = []
def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
for block, ids in order.items():
    f = os.path.join(src, f'{block}.mp3')
    if not os.path.exists(f):
        print('FALTA', f); continue
    total = dur(f)
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'silencedetect=noise=-40dB:d=0.35', '-f', 'null', '-'], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    sil = [(s, e) for s, e in zip(starts, ends) if s > 0.2 and e < total - 0.2]  # solo silencios interiores
    need = len(ids) - 1
    if len(sil) < need:
        print(f'{block}: solo {len(sil)} silencios para {need} cortes'); continue
    cuts = sorted(sorted(sil, key=lambda x: x[1] - x[0], reverse=True)[:need])
    bounds = [0.0] + [(s + e) / 2 for s, e in cuts] + [total]
    shortest = min(e - s for s, e in cuts) if cuts else 0
    for i, id_ in enumerate(ids):
        a, b = bounds[i], bounds[i + 1]
        o = os.path.join(out, f'{id_}.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', f,
                        '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,loudnorm=I=-15:TP=-1.5:LRA=11',
                        '-ar', '44100', '-ac', '1', '-b:a', '96k', o], check=True)
        done.append(id_)
    print(f'{block}: {len(ids)} frases, pausa más corta usada {shortest:.2f} s')
json.dump(sorted(set(done) | set(json.load(open(os.path.join(out, 'index.json'))) if os.path.exists(os.path.join(out, 'index.json')) else set())), open(os.path.join(out, 'index.json'), 'w'))
print('total', len(done))
