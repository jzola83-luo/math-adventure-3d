"""Generate the city's six-sided wayfinding monument in Unreal Geometry Script."""
import math
import os
from pathlib import Path

import unreal as ue

mesh = ue.DynamicMesh()
primitives = ue.GeometryScript_Primitives
options = ue.GeometryScriptPrimitiveOptions()


def frustum(x, y, z, base, top, height, sides):
    transform = ue.Transform(location=[x, y, z])
    primitives.append_cone(mesh, options, transform, base, top, height, sides, 0)


# Stepped plinth, fluted shaft, stepped capital, faceted lantern and finial.
for z, base, top, height in [
    (0, 92, 92, 16), (16, 88, 76, 12), (28, 70, 70, 18),
    (46, 63, 48, 18), (64, 42, 33, 160), (224, 38, 55, 15),
    (239, 55, 55, 9), (248, 40, 34, 58), (306, 54, 54, 8),
    (314, 54, 16, 34), (348, 16, 0, 42),
]:
    frustum(0, 0, z, base, top, height, 6)

for index in range(6):
    angle = math.tau * index / 6
    x, y = math.cos(angle), math.sin(angle)
    frustum(42*x, 42*y, 52, 13, 5, 166, 4)
    frustum(47*x, 47*y, 245, 5, 4, 65, 4)
    frustum(67*x, 67*y, 29, 15, 0, 65, 4)

asset, outcome = ue.GeometryScript_NewAssetUtils.create_new_static_mesh_asset_from_mesh(
    mesh, '/Game/RuinCity/SM_Wayfinder', ue.GeometryScriptCreateNewStaticMeshAssetOptions())
if not asset:
    raise RuntimeError(str(outcome))
opts = ue.GLTFExportOptions()
opts.bake_material_inputs = ue.GLTFMaterialBakeMode.DISABLED
target = Path(os.environ['RUIN_EXPORT_DIR']) / 'wayfinder.glb'
ue.GLTFExporter.export_to_gltf(asset, str(target), opts, set())
if not target.is_file():
    raise RuntimeError('Unreal glTF export failed')
ue.log(f'Wayfinder export complete: {target.stat().st_size} bytes')
