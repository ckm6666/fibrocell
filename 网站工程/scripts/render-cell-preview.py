"""Blender-only structural geometry review, not a WebGL/browser screenshot.
Run: blender -b --python scripts/render-cell-preview.py -- input.json output.png [close]
"""
import bpy,json,sys,math
from mathutils import Matrix,Vector
args=sys.argv[sys.argv.index('--')+1:];src,out=args[:2];close=len(args)>2
D=json.load(open(src));bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
meshes={};mats={}
for key,g in D['geometries'].items():
 v=list(zip(*[iter(g['positions'])]*3));ind=g['indices'] or list(range(len(v)));faces=list(zip(*[iter(ind)]*3));m=bpy.data.meshes.new(key);m.from_pydata(v,[],faces);m.update()
 for poly in m.polygons:poly.use_smooth=True
 if g.get('colors'):
  a=m.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
  for i,c in enumerate(zip(*[iter(g['colors'])]*3)):a.data[i].color=(*c,1)
 meshes[key]=m
for key,m in D['materials'].items():
 mat=bpy.data.materials.new(key);mat.use_nodes=True;bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(*m['color'],1);bsdf.inputs['Roughness'].default_value=m['roughness'];bsdf.inputs['Metallic'].default_value=m['metalness'];bsdf.inputs['Alpha'].default_value=m['opacity'];bsdf.inputs['Coat Weight'].default_value=m['clearcoat']
 if m['vertexColors']:
  attr=mat.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Col';mix=mat.node_tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[1].default_value=(*m['color'],1);mat.node_tree.links.new(attr.outputs['Color'],mix.inputs[2]);mat.node_tree.links.new(mix.outputs[0],bsdf.inputs['Base Color'])
 mats[key]=mat
for o in D['objects']:
 mesh=meshes[o['geometry']]
 # Same geometry can be shared with different materials. Use object material slots.
 obj=bpy.data.objects.new(o['name'],mesh);bpy.context.collection.objects.link(obj)
 if not mesh.materials:mesh.materials.append(mats[o['material']])
 obj.active_material_index=0;obj.material_slots[0].link='OBJECT';obj.material_slots[0].material=mats[o['material']]
 a=o['matrix'];obj.matrix_world=Matrix([[a[c*4+r] for c in range(4)] for r in range(4)])
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False;scene.cycles.max_bounces=7;scene.cycles.transparent_max_bounces=10;scene.render.threads_mode='FIXED';scene.render.threads=8
# Preserve the coordinates exported from Three.js: Y is the cell's vertical axis.
target=Vector((-.4,.05,0)) if not close else Vector((-.2,.10,.1));yaw=.33;polar=.73;dist=16.1 if not close else 6.7
pos=target+Vector((dist*math.sin(polar)*math.sin(yaw),dist*math.cos(polar),dist*math.sin(polar)*math.cos(yaw)))
bpy.ops.object.camera_add(location=pos);cam=bpy.context.object;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=48;scene.camera=cam
# Soft lights are for offline geometry inspection, not an emulation of WebGL shaders.
def area(name,pos,power,color,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.color=color;data.shape='DISK';data.size=size;obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=pos;obj.rotation_euler=(Vector((0,0,0))-obj.location).to_track_quat('-Z','Y').to_euler()
area('key',(-3,7,5),1050,(1,.91,.84),6);area('fill',(5,4,-4),950,(.73,.86,1),5);area('rim',(-5,2,-4),850,(.79,.76,1),4)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.055,.080,.095,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.50
scene.render.film_transparent=False;scene.render.resolution_x=1400 if not close else 900;scene.render.resolution_y=840 if not close else 700;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=out;scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.3
bpy.ops.render.render(write_still=True)
print('OFFLINE_GEOMETRY_RENDER_COMPLETE',out)
