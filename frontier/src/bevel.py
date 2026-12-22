"""Run Blender in background from the frontier folder to rebuild packed/hulls.json."""
import bpy, re, ast, math, json, struct, base64
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
parts={}
for name,material,raw in re.findall(r'skin\((\w+),(\w+),(\[\[.*?\]\])\)', Path('src/fleet.js').read_text()):
    rows=ast.literal_eval(raw)
    verts=[];faces=[]
    for row in rows:
        z,w,l,h=row[:4]; t=row[4] if len(row)>4 else w
        b=min(.18,w*.25,t*.26,(h-l)*.3)
        verts.extend([(x,y,z) for x,y in [(b-w,l),(w-b,l),(w,l+b),(t,h-b),(t-b,h),(b-t,h),(-t,h-b),(-w,l+b)]])
    end=len(verts)-8
    for i in range(end):
        j=(i//8)*8+(i+1)%8
        faces.append((i,j,j+8,i+8))
    faces.extend([tuple(reversed(range(8))),tuple(range(end,end+8))])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    for f in mesh.polygons:f.use_smooth=True
    if rows[0][0] in (-2.88,-2.84):
        bpy.ops.mesh.primitive_cube_add(size=2, location=(0,2.07,-.201))
        opening=bpy.context.object
        opening.scale=(.924,1,.88)
        opening.hide_render=True;opening.display_type='WIRE'
        pocket=obj.modifiers.new('Cabin','BOOLEAN')
        pocket.operation='DIFFERENCE';pocket.object=opening;pocket.solver='EXACT'
    bevel=obj.modifiers.new('Edge fillets','BEVEL');bevel.width=.042 if name=='body' else .024
    bevel.segments=3;bevel.limit_method='ANGLE';bevel.angle_limit=math.radians(16)
    bevel.harden_normals=True;bevel.use_clamp_overlap=True
    weighted=obj.modifiers.new('Panel normals','WEIGHTED_NORMAL')
    weighted.weight=65;weighted.keep_sharp=True
    evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    g=evaluated.to_mesh();g.calc_loop_triangles()
    points={};ind=[]
    for tri in g.loop_triangles:
        for li in tri.loops:
            vert=g.vertices[g.loops[li].vertex_index].co
            normal=g.corner_normals[li].vector
            key=struct.pack('<hhhbbb',*[round(x*5000) for x in vert],*[round(x*127) for x in normal])
            ind.append(points.setdefault(key,len(points)))
    data=b''.join(points)+struct.pack('<%dH'%len(ind),*ind)
    k=str(round(rows[0][0]*1000))
    assert k not in parts
    parts[k]=[len(points),base64.b64encode(data).decode()]
    print(name,material,k,len(points),len(ind)//3)
    evaluated.to_mesh_clear()
assert len(parts)>=15
Path('packed/hulls.json').write_text(json.dumps(parts,separators=(',',':')))
