import json,struct,sys
from pathlib import Path
data=Path(sys.argv[1]).read_bytes()
n=struct.unpack_from("<I",data,12)[0]
d=json.loads(data[20:20+n])
print("MATERIALS",json.dumps([{"name":m.get("name"),"baseColor":m.get("pbrMetallicRoughness",{}).get("baseColorFactor")} for m in d.get("materials",[])]))
nodes=d["nodes"]
for s in d.get("skins",[]):
    joints=set(s["joints"])
    print("JOINTS",len(joints))
    for i in s["joints"]:
        node=nodes[i]
        print(json.dumps({"name":node.get("name"),"t":node.get("translation",[0,0,0]),"r":node.get("rotation",[0,0,0,1]),"s":node.get("scale",[1,1,1]),"matrix":node.get("matrix"),"children":[nodes[j].get("name") for j in node.get("children",[]) if j in joints]}))
