# 3D and Sending to Other Apps

The 3D module raises a depth map into a relief you can turn and export. Geometry and links, in the Depth module, makes normal maps and sends results to Blender, FormSculpt and FormVis; FormVFX has its own rows in Depth and Video. Sending to other apps is not available on Android.

## The 3D module

Open it with View, 3D, the pill in the top bar, or Ctrl+4 (Cmd+4). It shows the map shown in Depth, or the Video playhead's frame when that frame has depth. The 3D view needs WebGL2.

- Drag to turn it, right-drag or Shift-drag to move it, scroll to come closer.
- Under the stage: Front, Angle, Top and Side, Spin, Grid, and the counts.

| Section | What it does |
| --- | --- |
| Shape | Mesh, Wire or Points; Step (every n-th pixel), Depth (how far the nearest point stands out, in picture heights), Edge cut (leaves out triangles stretched from a near subject to the background; 0 keeps all) and Point size |
| Look | colour from the Picture, the Colour map or Grey, and Flat or Lit shading |
| Export | GLB, PLY or OBJ, a mesh or points as shown, to the folder typed (`~/Documents/FormDepth` at first). Place in metres is for maps from a metric model. Picture as a texture puts the picture on a GLB mesh. Camera in the file adds the picture's camera. Normals takes the model's own (MoGe-2), works them out from the depth, or leaves them out. Triangles brings a mesh down to at most that many |

The stage builds from the 8-bit map for speed; the file is written from the full values. With Subject or Background chosen in Masks, both keep only that part. Files are made from picture maps: for a video frame, export the frame from Video and add it as a picture.

## Geometry and links

The section under Develop and send in the Depth module.

| Part | What it does |
| --- | --- |
| Camera | the map's camera: view across in degrees, focal length on 36 mm film, and where it came from (estimated by MoGe-2, the picture's own focal length, or a 26 mm guess) |
| Normal map | **Make** writes a normal map beside the developed files, in OpenGL (Blender, glTF) or DirectX colours, from the model's own normals or worked out from the depth. The stage's Normals view shows it |
| Blender | Send as a Plane, a Mesh (textured, with normals) or Points. **Add-on** saves the FormDepth Link add-on |
| FormSculpt | **Send with GoF** writes the mesh into FormSculpt's GoF folder as OBJ and lists it there. The line says where the folder is and whether FormSculpt runs |
| FormVis | **Send as a layer** gives FormVis the depth map, colour depth, normal map, the selected mask's matte or the picture |

MoGe-2 (Small, Base, Large) makes depth in metres with its own camera and normals, so its meshes stand in metres in front of a camera that sees them as the picture. It needs PyTorch.

## Blender, step by step

1. In Geometry and links, Blender, press **Add-on** and save the file.
2. In Blender: Edit, Preferences, Extensions, Install from Disk, and pick it.
3. In Blender's sidebar (N), the FormDepth tab has **Import Latest**, **Import Project Item** (any picture and depth map) and **Live** (brings each send in as it arrives).
4. Back in FormDepth, Send as a Plane, a Mesh or Points. Each arrives with a camera matched to the picture and the render size set to the picture's.

## FormVis and FormVFX

- FormVis: when it runs and allows outside agents (its Preferences, Plugins), it asks you and adds the layer to its open document. Otherwise the file waits in FormDepth's hand-off folder for you to open.
- FormVFX: FormDepth finds a running FormVFX by itself. What you send arrives in its open composition after you allow it there; the status line says when it is sent. Renders FormVFX finishes are listed in Video's FormVFX section while it runs, each with **Add**.

Every send is a question in the window when an agent asks for it, every time ([[Manual-Assistant-and-Agents]]).

## Related

[[User-Manual]] · [[Manual-Depth-and-Masks]] · [[Manual-Files-and-Export]] · [[Geometry-and-Bridges]]
