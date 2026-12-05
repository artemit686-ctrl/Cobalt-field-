# Renames the pack clips' spine chain onto the blocky bodies' rig (Hips>Spine02>Spine01>Spine>neck), so no track is lost.
import json,struct,sys
MAP={"Spine":"Spine02","Spine1":"Spine01","Spine3":"Spine","Neck":"neck"}
def remap(src,dst):
    b=open(src,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); rest=b[20+l:]
    for n in j['nodes']:
        nm=n.get('name')
        if nm in MAP: n['name']=MAP[nm]
        elif nm=='Spine2': n['name']='Spine2_unused'
    for a in j.get('animations',[]): pass
    js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
    out=struct.pack('<III',0x46546C67,2,12+8+len(js)+len(rest))+struct.pack('<II',len(js),0x4E4F534A)+js+rest
    open(dst,'wb').write(out)
for s in sys.argv[1:]: remap(s, s.replace('.glb','-r6.glb'))
