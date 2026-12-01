# СТОЙКА С МЕЧОМ (creator 2026-12-01 «сделай анимацию стойки с мечом»): the last pose of the creator's draw take, held and breathing, 2 s loop
import json, struct, math
src = open('/tmp/sw/draw.glb', 'rb').read()
L = struct.unpack('<I', src[12:16])[0]; J = json.loads(src[20:20 + L]); BIN = src[20 + L + 8:]
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    f = struct.unpack_from('<%df' % (a['count'] * n), BIN, off)
    return [f[k * n:(k + 1) * n] for k in range(a['count'])]
an = J['animations'][0]
names = [n['name'] for n in J['nodes']]
def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return (aw*bx + ax*bw + ay*bz - az*by, aw*by - ax*bz + ay*bw + az*bx, aw*bz + ax*by - ay*bx + az*bw, aw*bw - ax*bx - ay*by - az*bz)
def aq(axis, deg):
    h = math.radians(deg) / 2; s = math.sin(h); v = {'X': (s, 0, 0), 'Y': (0, s, 0), 'Z': (0, 0, s)}[axis]; return (*v, math.cos(h))
# breathing and a slow guard sway: bone → (local axis, degrees, phase 0..1)
SW = {'Spine': ('X', 1.4, 0), 'Spine1': ('X', 1.1, .1), 'Spine2': ('X', 0.9, .2), 'Neck': ('X', -1.0, .3), 'Head': ('Y', 1.5, .55),
      'RightArm': ('Z', 1.8, .25), 'RightForeArm': ('X', 2.2, .4), 'RightHand': ('Z', 2.5, .5), 'LeftArm': ('Z', -1.4, .25), 'LeftForeArm': ('X', -1.6, .4)}
DUR, STEPS = 2.4, 12
times = [DUR * k / STEPS for k in range(STEPS + 1)]
out = bytearray(); accs = []; views = []; samplers = []; chans = []
def put(vals, typ):
    n = len(vals); flat = [x for v in vals for x in (v if isinstance(v, tuple) else (v,))]
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': 4 * len(flat)}); out.extend(struct.pack('<%df' % len(flat), *flat))
    a = {'bufferView': len(views) - 1, 'componentType': 5126, 'count': n, 'type': typ}
    if typ == 'SCALAR': a['min'] = [min(flat)]; a['max'] = [max(flat)]
    accs.append(a); return len(accs) - 1
T = put(times, 'SCALAR')
for c in an['channels']:
    s = an['samplers'][c['sampler']]; last = acc(s['output'])[-1]; node = names[c['target']['node']]; path = c['target']['path']
    if path == 'rotation':
        sw = SW.get(node)
        vals = [tuple(qmul(last, aq(sw[0], sw[1] * math.sin(2 * math.pi * (t / DUR + sw[2]))))) if sw else tuple(last) for t in times]
        o = put(vals, 'VEC4')
    else:
        v = list(last)
        if node == 'Hips': v[0] = 0.0; v[2] = 0.0  # no drift: the body stands where the capsule is
        vals = [(v[0], v[1] - (0.006 * (1 - math.cos(2 * math.pi * t / DUR)) if node == 'Hips' else 0), v[2]) for t in times]
        o = put(vals, 'VEC3')
    samplers.append({'input': T, 'output': o, 'interpolation': 'LINEAR'}); chans.append({'sampler': len(samplers) - 1, 'target': c['target']})
J['animations'] = [{'name': 'sword-idle', 'channels': chans, 'samplers': samplers}]
J['accessors'] = accs; J['bufferViews'] = views
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]
js = json.dumps(J, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out)
open('/tmp/sw/sword-idle.glb', 'wb').write(glb); print('ok', len(glb), len(chans))
