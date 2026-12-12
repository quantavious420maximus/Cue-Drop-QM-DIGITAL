import bpy, sys
from mathutils import Vector
print("BLENDER", bpy.app.version_string)
sc = bpy.context.scene
print("ENGINES", [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items])
print("VIEW_TRANSFORMS", [e.identifier for e in type(sc.view_settings).bl_rna.properties['view_transform'].enum_items][:12])
m = bpy.data.materials.new("t"); m.use_nodes = True
nt = m.node_tree
for idn in ["ShaderNodeBsdfPrincipled", "ShaderNodeTexSky", "ShaderNodeVolumePrincipled", "ShaderNodeVolumeScatter", "ShaderNodeTexNoise", "ShaderNodeTexVoronoi", "ShaderNodeTexWave", "ShaderNodeTexBrick", "ShaderNodeObjectInfo", "ShaderNodeMapRange", "ShaderNodeValToRGB", "ShaderNodeMix", "ShaderNodeBump", "ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeHueSaturation", "ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeMixShader", "ShaderNodeTexChecker", "ShaderNodeLightPath", "ShaderNodeNewGeometry", "ShaderNodeSeparateXYZ", "ShaderNodeMath", "ShaderNodeTexWhiteNoise", "ShaderNodeTexGradient", "ShaderNodeBackground"]:
    try:
        n = nt.nodes.new(idn)
        print("NODE", idn, "IN", [s.name for s in n.inputs], "OUT", [s.name for s in n.outputs])
        if idn == "ShaderNodeTexSky":
            print("  SKY types", [e.identifier for e in n.bl_rna.properties['sky_type'].enum_items], "props", [p.identifier for p in n.bl_rna.properties if not p.is_readonly][:40])
        if idn == "ShaderNodeMix":
            print("  MIX data_type", [e.identifier for e in n.bl_rna.properties['data_type'].enum_items], "blend", [e.identifier for e in n.bl_rna.properties['blend_type'].enum_items][:8])
    except Exception as ex:
        print("NODE-FAIL", idn, ex)
print("SCENE comp attrs", [a for a in dir(sc) if 'compos' in a.lower() or a in ('node_tree','use_nodes')])
try:
    ng = bpy.data.node_groups.new("c", "CompositorNodeTree")
    for idn in ["CompositorNodeRLayers", "CompositorNodeGlare", "NodeGroupOutput", "CompositorNodeComposite", "CompositorNodeLensdist"]:
        try:
            n = ng.nodes.new(idn); print("CNODE", idn, "IN", [(s.name, s.type) for s in n.inputs], "OUT", [s.name for s in n.outputs][:6])
            if idn == "CompositorNodeGlare":
                print("  glare props", [p.identifier for p in n.bl_rna.properties if not p.is_readonly])
        except Exception as ex:
            print("CNODE-FAIL", idn, ex)
except Exception as ex:
    print("COMP-FAIL", ex)
# cycles devices
try:
    cp = bpy.context.preferences.addons['cycles'].preferences
    print("CYCLES device types", [e.identifier for e in cp.bl_rna.properties['compute_device_type'].enum_items])
    cp.compute_device_type = 'METAL'; cp.get_devices()
    print("DEVICES", [(d.name, d.type, d.use) for d in cp.devices])
except Exception as ex:
    print("CYCLES-PREF-FAIL", ex)
print("LIGHT types", [e.identifier for e in bpy.types.Light.bl_rna.properties['type'].enum_items])
print("OBJ instance_type", [e.identifier for e in bpy.types.Object.bl_rna.properties['instance_type'].enum_items], [p for p in dir(bpy.types.Object) if 'instanc' in p])
# dupli-face calibration: quad in XY plane, v0->v1 along +X
me = bpy.data.meshes.new("q"); me.from_pydata([(0,0,0),(2,0,0),(2,2,0),(0,2,0)], [], [(0,1,2,3)]); me.update()
par = bpy.data.objects.new("par", me); sc.collection.objects.link(par)
cm = bpy.data.meshes.new("c"); cm.from_pydata([(0,0,0),(1,0,0),(0,1,0),(0,0,1)], [], [(0,1,2)]); ch = bpy.data.objects.new("child", cm); sc.collection.objects.link(ch); ch.parent = par
par.instance_type = 'FACES'; par.use_instance_faces_scale = True; par.instance_faces_scale = 1.0
dg = bpy.context.evaluated_depsgraph_get()
for inst in dg.object_instances:
    if inst.is_instance and inst.object.name == "child":
        M = inst.matrix_world
        print("DUPLIFACE loc", tuple(round(v,3) for v in M.translation), "X axis", tuple(round(v,3) for v in (M.to_3x3() @ Vector((1,0,0)))), "Y axis", tuple(round(v,3) for v in (M.to_3x3() @ Vector((0,1,0)))), "Z axis", tuple(round(v,3) for v in (M.to_3x3() @ Vector((0,0,1)))), "random_id", inst.random_id)
