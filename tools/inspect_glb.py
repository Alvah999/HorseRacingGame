"""Inspect GLB structure; this is not a visual or full glTF validation."""
import argparse
import hashlib
import json
import struct
from pathlib import Path

def inspect(path):
    data=Path(path).read_bytes()
    if len(data)<20:
        raise ValueError("Truncated GLB")
    magic,version,length=struct.unpack_from("<4sII",data)
    if (magic,version,length)!=(b"glTF",2,len(data)):
        raise ValueError("Invalid GLB header")
    i=12
    doc=None
    while i<len(data):
        if i+8>len(data):
            raise ValueError("Truncated chunk")
        size,kind=struct.unpack_from("<I4s",data,i)
        i+=8
        if size%4 or i+size>len(data):
            raise ValueError("Invalid chunk length")
        if kind==b"JSON":
            if doc is not None:
                raise ValueError("Duplicate JSON chunk")
            doc=json.loads(data[i:i+size].decode("utf-8"))
        elif doc is None:
            raise ValueError("First GLB chunk must be JSON")
        i+=size
    if doc is None or doc.get("asset",{}).get("version")!="2.0":
        raise ValueError("Not glTF 2.0")
    nodes=doc.get("nodes",[])
    accessors=doc.get("accessors",[])
    clips=[]
    for clip in doc.get("animations",[]):
        durations=[]
        for sampler in clip.get("samplers",[]):
            t=accessors[sampler["input"]]
            if t.get("min") and t.get("max"):
                durations.append(t["max"][0]-t["min"][0])
        clips.append({"name":clip.get("name"),"duration_seconds":max(durations,default=None),"channels":len(clip.get("channels",[]))})
    external=[r["uri"] for r in doc.get("buffers",[])+doc.get("images",[]) if r.get("uri") and not r["uri"].startswith("data:")]
    triangles=sum(accessors[p.get("indices",p["attributes"]["POSITION"])]["count"]//3 for m in doc.get("meshes",[]) for p in m["primitives"] if p.get("mode",4)==4)
    result={"sha256":hashlib.sha256(data).hexdigest(),"bytes":len(data),"copyright":doc["asset"].get("copyright"),
            "triangles_per_mesh_definition":triangles,"skinned_nodes":sum("skin" in n and "mesh" in n for n in nodes),
            "skins":[[nodes[j].get("name",str(j)) for j in s["joints"]] for s in doc.get("skins",[])],
            "clips":clips,"external_resources":external,"visual_acceptance":False}
    return result

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("source")
    p.add_argument("--output",required=True,type=Path)
    a=p.parse_args()
    report=inspect(a.source)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(json.dumps(report,indent=2),encoding="utf-8")
    if not report["skinned_nodes"] or not report["skins"] or not report["clips"] or report["external_resources"]:
        raise SystemExit("Expected self-contained, skinned and animated GLB")
