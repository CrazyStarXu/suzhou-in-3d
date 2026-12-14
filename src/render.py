import sys,os,math
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'.blender')
import bpy
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(Path('../水城苏州.glb').resolve()))
sc.render.engine='CYCLES'
sc.cycles.samples=6
sc.cycles.max_bounces=3
sc.cycles.use_denoising=True
sc.render.resolution_percentage=100
sc.view_settings.view_transform='Khronos PBR Neutral'
sc.view_settings.exposure=-.46
sc.world=bpy.data.worlds.new('Sky')
sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.83,.94,1,1);bg.inputs[1].default_value=1.13
bpy.ops.object.light_add(type='SUN',location=(-64,-58,94))
ob=bpy.context.object
ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
ob.data.energy=3.9;ob.data.angle=.14;ob.data.color=(1,.88,.72)
bpy.ops.mesh.primitive_plane_add(size=2000,location=(0,0,-3.63))
floor=bpy.context.object;floor.name='Backdrop | 展台背景'
mat=bpy.data.materials.new('Soft ivory');mat.diffuse_color=(.79,.79,.69,1)
floor.data.materials.append(mat)
bpy.ops.object.camera_add()
sc.camera=bpy.context.object
cam=sc.camera;cam.data.type='ORTHO';cam.data.clip_end=1200
def shot(file,x,y,z,az,el,scale,width,height,samples):
 sc.render.resolution_x=width;sc.render.resolution_y=height
 sc.cycles.samples=samples
 az,el=map(math.radians,(az,el))
 delta=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
 cam.location=Vector((x,y,z))+delta*200
 cam.rotation_euler=(-delta).to_track_quat('-Z','Y').to_euler()
 cam.data.ortho_scale=scale
 sc.render.filepath=str(Path(file+'.png').resolve())
 bpy.ops.render.render(write_still=True)
if 'test' in sys.argv:
 shot('check',0,0,3,17,36,151,1360,850,4)
else:
 shot('../古城水巷',-24,3,4,24,29,57,1920,1280,12)
 shot('../金鸡湖畔',24,10,9,22,22,83,1920,1280,12)
 shot('../水城苏州',0,0,3,17,36,151,2880,1800,14)
 bpy.ops.object.select_all(action='DESELECT')
 for o in [ob,cam,floor]:o.hide_set(True)
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active
   view.shading.type='SOLID'
   view.shading.color_type='VERTEX'
   view.shading.show_cavity=True
   view.shading.cavity_type='WORLD'
   view.overlay.show_overlays=False
   view.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
   view.region_3d.view_location=(0,0,3)
   view.region_3d.view_distance=92
   view.region_3d.view_perspective='ORTHO'
 bpy.ops.wm.save_as_mainfile(filepath=str(Path('../水城苏州.blend').resolve()),compress=True)
