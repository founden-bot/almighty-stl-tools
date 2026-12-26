bl_info = {
    "name": "Almighty GLB & Mixamo Prep",
    "author": "Almighty (O-mega Enterprise, Inc.)",
    "version": (1, 0, 0),
    "blender": (4, 0, 0),
    "location": "View3D > Sidebar (N) > Almighty",
    "description": "Audit mesh triangle budgets, textures, and transforms, normalize pivots to ground Z=0, and export clean WebGL/Three.js/Godot GLB or Mixamo-ready FBX with embedded textures.",
    "category": "Import-Export",
    "doc_url": "https://almighty.you/blend-to-glb",
}

import os
import bpy
import bmesh
from mathutils import Vector


def _selected_meshes(context):
    return [o for o in context.selected_objects if o.type == "MESH"]


def _audit_selection(context):
    meshes = _selected_meshes(context)
    armatures = [o for o in context.selected_objects if o.type == "ARMATURE"]
    tris = 0
    non_manifold = 0
    unapplied = []
    oversized_textures = []
    seen_imgs = set()

    for obj in meshes:
        if any(abs(s - 1.0) > 1e-4 for s in obj.scale) or any(abs(r) > 1e-4 for r in obj.rotation_euler):
            unapplied.append(obj.name)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        tris += len(bm.faces)
        non_manifold += sum(1 for e in bm.edges if not e.is_manifold)
        bm.free()

        for slot in obj.material_slots:
            mat = slot.material
            if not mat or not mat.use_nodes:
                continue
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image and node.image.name not in seen_imgs:
                    seen_imgs.add(node.image.name)
                    w, h = node.image.size[0], node.image.size[1]
                    if max(w, h) > 2048:
                        oversized_textures.append(f"{node.image.name} ({w}x{h})")

    bones = sum(len(a.data.bones) for a in armatures)
    return {
        "meshes": len(meshes),
        "armatures": len(armatures),
        "bones": bones,
        "tris": tris,
        "non_manifold": non_manifold,
        "unapplied": unapplied,
        "oversized_textures": oversized_textures,
    }


class ALMIGHTY_OT_normalize_export(bpy.types.Operator):
    bl_idname = "almighty.normalize_export"
    bl_label = "Normalize & Ground (Z=0)"
    bl_description = "Apply rotation/scale and place selection bottom center on Z=0 for Three.js, Godot, Unity, and Roblox"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        meshes = _selected_meshes(context)
        if not meshes:
            self.report({"WARNING"}, "Select at least one mesh object first.")
            return {"CANCELLED"}
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        min_z = min((obj.matrix_world @ Vector(corner)).z for obj in meshes for corner in obj.bound_box)
        if abs(min_z) > 1e-5:
            for obj in context.selected_objects:
                if obj.parent is None:
                    obj.location.z -= min_z
        self.report({"INFO"}, f"Applied transforms and grounded {len(meshes)} mesh(es) to Z=0.")
        return {"FINISHED"}


class ALMIGHTY_OT_export_webgl_glb(bpy.types.Operator):
    bl_idname = "almighty.export_webgl_glb"
    bl_label = "Export WebGL GLB (Draco)"
    bl_description = "Export selected objects as a Draco-compressed glTF Binary (.glb) with +Y Up and materials"

    filepath: bpy.props.StringProperty(subtype="FILE_PATH")

    def invoke(self, context, event):
        name = context.active_object.name if context.active_object else "model"
        self.filepath = os.path.join(os.path.dirname(bpy.data.filepath) or os.path.expanduser("~"), f"{name}-web.glb")
        context.window_manager.fileselect_add(self)
        return {"RUNNING_MODAL"}

    def execute(self, context):
        if not context.selected_objects:
            self.report({"WARNING"}, "Select objects to export first.")
            return {"CANCELLED"}
        bpy.ops.export_scene.gltf(
            filepath=self.filepath,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_texcoords=True,
            export_normals=True,
            export_materials="EXPORT",
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_animations=True,
        )
        self.report({"INFO"}, f"Exported Draco WebGL GLB to {self.filepath}")
        return {"FINISHED"}


class ALMIGHTY_OT_export_mixamo_fbx(bpy.types.Operator):
    bl_idname = "almighty.export_mixamo_fbx"
    bl_label = "Export Mixamo / Unity FBX"
    bl_description = "Export selected objects as binary FBX with embedded textures and no leaf bones"

    filepath: bpy.props.StringProperty(subtype="FILE_PATH")

    def invoke(self, context, event):
        name = context.active_object.name if context.active_object else "character"
        self.filepath = os.path.join(os.path.dirname(bpy.data.filepath) or os.path.expanduser("~"), f"{name}-mixamo.fbx")
        context.window_manager.fileselect_add(self)
        return {"RUNNING_MODAL"}

    def execute(self, context):
        if not context.selected_objects:
            self.report({"WARNING"}, "Select objects to export first.")
            return {"CANCELLED"}
        bpy.ops.export_scene.fbx(
            filepath=self.filepath,
            use_selection=True,
            path_mode="COPY",
            embed_textures=True,
            add_leaf_bones=False,
            bake_anim=True,
            apply_scale_options="FBX_SCALE_ALL",
        )
        self.report({"INFO"}, f"Exported embedded-texture FBX to {self.filepath}")
        return {"FINISHED"}


class ALMIGHTY_PT_prep_panel(bpy.types.Panel):
    bl_label = "Almighty GLB & Mixamo Prep"
    bl_idname = "ALMIGHTY_PT_prep_panel"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "Almighty"

    def draw(self, context):
        layout = self.layout
        stats = _audit_selection(context)

        box = layout.box()
        box.label(text="Selection Export Audit", icon="CHECKMARK")
        if stats["meshes"] == 0:
            box.label(text="Select one or more meshes.")
        else:
            box.label(text=f"Meshes: {stats['meshes']} | Triangles: {stats['tris']:,}")
            if stats["armatures"]:
                box.label(text=f"Armatures: {stats['armatures']} | Bones: {stats['bones']}")
            box.label(
                text="Roblox 20K limit: OK" if stats["tris"] <= 20000 else "Roblox 20K limit: OVER (decimate)",
                icon="CHECKMARK" if stats["tris"] <= 20000 else "ERROR",
            )
            box.label(
                text="WebGL 50K budget: OK" if stats["tris"] <= 50000 else "WebGL 50K budget: Heavy",
                icon="CHECKMARK" if stats["tris"] <= 50000 else "INFO",
            )
            if stats["non_manifold"]:
                box.label(text=f"Non-manifold edges: {stats['non_manifold']:,}", icon="ERROR")
            if stats["unapplied"]:
                box.label(text=f"Unapplied transforms: {len(stats['unapplied'])}", icon="ERROR")
            if stats["oversized_textures"]:
                box.label(text=f"Textures >2K: {len(stats['oversized_textures'])}", icon="INFO")

        col = layout.column(align=True)
        col.operator("almighty.normalize_export", icon="OBJECT_ORIGIN")
        col.separator()
        col.operator("almighty.export_webgl_glb", icon="EXPORT")
        col.operator("almighty.export_mixamo_fbx", icon="ARMATURE_DATA")

        links = layout.box()
        links.label(text="Browser Tools & Custom 3D", icon="URL")
        op1 = links.operator("wm.url_open", text="Compress GLB (Draco + WebP)")
        op1.url = "https://almighty.you/glb-compressor"
        op2 = links.operator("wm.url_open", text="Auto-Rig & Mixamo Export")
        op2.url = "https://almighty.you/auto-rig"
        op3 = links.operator("wm.url_open", text="Generate Custom 3D Packs ($2-$15)")
        op3.url = "https://almighty.you/pricing#packs"


CLASSES = (
    ALMIGHTY_OT_normalize_export,
    ALMIGHTY_OT_export_webgl_glb,
    ALMIGHTY_OT_export_mixamo_fbx,
    ALMIGHTY_PT_prep_panel,
)


def register():
    for cls in CLASSES:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(CLASSES):
        bpy.utils.unregister_class(cls)


if __name__ == "__main__":
    register()
