# Asset Foundation — 2.10.0 alpha

Initial trial models: Mint Modeler, CC0 1.0 Universal, generated static textured models; not botanical scans or archaeological evidence.
- Oak: https://mint.gg/free-3d-models/old-oak-tree
- Linden: https://mint.gg/free-3d-models/linden-tree
- Hazel: https://mint.gg/free-3d-models/hazelnut-tree

The exact model viewer URLs are recorded in js/systems/asset-manager.js. Local copies may be placed as oak.glb, linden.glb, hazel.glb in assets/models/trees/. They are NOT committed in this alpha. Browser fetch from source is attempted if enabled; access/CORS and appearance have not been independently tested. Each model is limited to 12 MiB and 60k triangles. Existing geometry is retained on any failure. The original renderer always retains its old tree geometry. Nearby replacements are selected within the existing hypothetical placement and distance tiers, not from archaeological measurements. Buildings and terrain remain unchanged in this release. Babylon.js and loaders pinned to 8.0.0.
