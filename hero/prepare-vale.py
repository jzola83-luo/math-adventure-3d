"""Strip retired costume primitives and compact the archived studio rig for release."""
import struct,json,pathlib
path=pathlib.Path(__file__).parent
f=open(path/'piper.glb','rb');f.seek(12)
a=json.loads(f.read(struct.unpack('<I',f.read(4))[0]+4)[4:]);f.read(8);buf=f.read()
a['meshes'].pop();a['nodes'].pop()
for scene in a['scenes']:scene['nodes'].remove(8)
a['meshes'][4]['primitives']=[p for p in a['meshes'][4]['primitives'] if a['materials'][p['material']]['name'].startswith('Skin')]
acc=[];views=[];binary=bytearray()
def copy(i):
 v=a['accessors'][i].copy();b=a['bufferViews'][v['bufferView']].copy()
 off=b.get('byteOffset',0);b['byteOffset']=len(binary)
 binary.extend(buf[off:off+b['byteLength']]);binary.extend(bytes(-len(binary)%4))
 v['bufferView']=len(views);views.append(b);acc.append(v);return len(acc)-1
for mesh in a['meshes']:
 for p in mesh['primitives']:
  p['indices']=copy(p['indices'])
  p['attributes']={k:copy(v) for k,v in p['attributes'].items()}
a['accessors']=acc;a['bufferViews']=views;a['buffers'][0]['byteLength']=len(binary)
a['materials']=a['materials'][:37]
for i,m in enumerate(a['materials']):
 if i in (0,2,30,32,34,36):m['pbrMetallicRoughness']['baseColorFactor']=[1,.91,.82,1]
 if i in (5,10,13,31,35):m['pbrMetallicRoughness']['baseColorFactor']=[.015,.01,.028,1]
raw=json.dumps(a,separators=(',',':')).replace('Piper','Vale').encode();raw+=b' '*(-len(raw)%4)
(path/'vale.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(raw)+len(binary)+28,len(raw),b'JSON')+raw+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
