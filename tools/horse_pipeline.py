"""Headless Blender 4.5 pipeline. Preserve source anatomy; never fabricate missing motion."""
import argparse
import json
import math
import re
import sys
from pathlib import Path
import bpy
from mathutils import Vector

def options():
    p=argparse.ArgumentParser()
    p.add_argument("--source",required=True,type=Path)
    p.add_argument("--out",required=True,type=Path)
    p.add_argument("--frames",default=8,type=int)
    p.add_argument("--license-note",required=True)
    return p.parse_args(sys.argv[sys.argv.index("--")+1:])

def bounds(meshes):
    depsgraph=bpy.context.evaluated_depsgraph_get()
    corners=[]
    for obj in meshes:
        ev=obj.evaluated_get(depsgraph)
        corners.extend(ev.matrix_world @ Vector(v) for v in ev.bound_box)
    lo=Vector([min(p[i] for p in corners) for i in range(3)])
    hi=Vector([max(p[i] for p in corners) for i in range(3)])
    return (lo+hi)/2,max(hi-lo)

def place(camera,center,scale,direction):
    d=Vector(direction).normalized()
    camera.location=center+d*scale*3
    camera.rotation_euler=(center-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.ortho_scale=scale*1.35

def render(scene,target):
    target.parent.mkdir(parents=True,exist_ok=True)
    scene.render.filepath=str(target)
    bpy.ops.render.render(write_still=True)

def main():
    a=options()
    if not 2<=a.frames<=32:
        raise ValueError("frames must be 2-32")
    out=a.out.resolve()
    out.mkdir(parents=True,exist_ok=True)
    report={"status":"UNVERIFIED","visual_acceptance":False,"source":a.source.name,
            "license_note":a.license_note,"blender":bpy.app.version_string,"outputs":{},"previews":[]}
    def save():
        (out/"inspection.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    save()
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(a.source.resolve()))
        scene=bpy.context.scene
        meshes=[o for o in scene.objects if o.type=="MESH"]
        rigs=[o for o in scene.objects if o.type=="ARMATURE"]
        actions=list(bpy.data.actions)
        report["meshes"]=[]
        for m in meshes:
            m.data.calc_loop_triangles()
            report["meshes"].append({"name":m.name,"vertices":len(m.data.vertices),"triangles":len(m.data.loop_triangles),
                "armature":m.find_armature().name if m.find_armature() else None,
                "materials":[s.material.name for s in m.material_slots if s.material],
                "unweighted_vertices":sum(not any(g.weight>1e-6 for g in v.groups) for v in m.data.vertices)})
        report["rigs"]=[{"name":r.name,"bones":[{"name":b.name,"parent":b.parent.name if b.parent else None,
                       "head":list(b.head_local),"tail":list(b.tail_local)} for b in r.data.bones]} for r in rigs]
        fps=scene.render.fps/scene.render.fps_base
        report["actions"]=[{"name":c.name,"start":float(c.frame_range[0]),"end":float(c.frame_range[1]),
                            "duration_seconds":float(c.frame_range[1]-c.frame_range[0])/fps} for c in actions]
        save()
        if not meshes or not rigs or not actions or not any(m.find_armature() for m in meshes):
            raise RuntimeError("Expected skinned horse mesh, armature and actions")
        for act in actions:
            act.use_fake_user=True
        bpy.ops.file.pack_all()
        blend=out/"horse-imported.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend))
        report["outputs"]["editable_import"]=blend.name
        glb=out/"horse-imported.glb"
        bpy.ops.export_scene.gltf(filepath=str(glb),export_format="GLB",export_animations=True,
                                  export_skins=True,export_animation_mode="ACTIONS")
        report["outputs"]["glb_export"]=glb.name
        save()
        # Preview after preserving the imported source and exported animations.
        if len(rigs)!=1:
            raise RuntimeError("Preview requires exactly one reviewed rig")
        rig=rigs[0]
        anim=rig.animation_data_create()
        # Imported glTF animation slots can be retained on their NLA strips.
        slots={}
        for track in anim.nla_tracks:
            for strip in track.strips:
                if strip.action and getattr(strip,"action_slot",None):
                    slots[strip.action.name]=strip.action_slot
        anim.use_nla=False
        def bind(act):
            anim.action=act
            if len(act.slots):
                slot=slots.get(act.name)
                if slot is None:
                    compatible=[s for s in act.slots if s.target_id_type=="OBJECT"]
                    if len(compatible)!=1:
                        raise RuntimeError("Ambiguous action slot: "+act.name)
                    slot=compatible[0]
                anim.action_slot=slot
            start,end=map(float,act.frame_range)
            if end<=start:
                raise RuntimeError("Zero length action: "+act.name)
            return start,end
        idle=next((x for x in actions if "idle" in x.name.lower()),actions[0])
        start,_=bind(idle)
        scene.frame_set(math.floor(start),subframe=start-math.floor(start))
        bpy.context.view_layer.update()
        center,scale=bounds(meshes)
        cam_data=bpy.data.cameras.new("InspectionCamera")
        camera=bpy.data.objects.new("InspectionCamera",cam_data)
        scene.collection.objects.link(camera)
        scene.camera=camera
        cam_data.type="ORTHO"
        scene.render.engine="BLENDER_WORKBENCH"
        scene.display.shading.light="STUDIO"
        scene.display.shading.color_type="MATERIAL"
        scene.display.shading.show_shadows=True
        scene.display.shading.show_cavity=True
        scene.render.resolution_x=720
        scene.render.resolution_y=480
        scene.render.resolution_percentage=100
        scene.render.image_settings.file_format="PNG"
        # Source provider specifies +Z glTF forward -> -Y Blender forward.
        directions={"front":(0,-1,0.12),"side":(1,0,0.08),"rear":(0,1,0.12),"three-quarter":(1,-1,0.4)}
        for name,direction in directions.items():
            place(camera,center,scale,direction)
            render(scene,out/"previews"/(name+".png"))
        for i,act in enumerate(actions):
            entry={"action":act.name,"frames":[]}
            report["previews"].append(entry)
            start,end=bind(act)
            for j in range(a.frames):
                f=start+(end-start)*j/(a.frames-1)
                scene.frame_set(math.floor(f),subframe=f-math.floor(f))
                bpy.context.view_layer.update()
                place(camera,center,scale,directions["side"])
                folder="%02d_%s"%(i,re.sub(r"[^a-zA-Z0-9_-]","_",act.name)[:80])
                path=out/"previews"/folder/("%03d.png"%j)
                render(scene,path)
                entry["frames"].append(str(path.relative_to(out)))
            save()
        report["status"]="RENDERED_FOR_REVIEW"
        report["notes"]="Workbench anatomy previews only; no anatomy correction, animation realism approval, PBR approval, or gait calibration."
        save()
    except Exception as exc:
        report["status"]="BLOCKED"
        report["error"]=str(exc)
        save()
        raise

if __name__=="__main__":
    main()
