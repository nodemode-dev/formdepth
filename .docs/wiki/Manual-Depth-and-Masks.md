# Depth and Masks

The Depth module works on one picture at a time: you make its depth map, shape it with Adjust, cut out a subject with a mask, and write the result in the formats you need. Open it with View, Depth, the pill in the top bar, or Ctrl+1 (Cmd+1 on a Mac).

## The parts of the module

| Part | What it does |
| --- | --- |
| Run bar | the model, the input size (empty means the model's own: 518 for V2, 504 for Depth Anything 3; 140 to 2016, larger is finer and slower), the files to write, **Make depth** (Ctrl+Enter), **All pictures** and **Stop**, with the job's progress. In a narrow window the file choices fold into a **Files** button that opens them as a menu, and narrower still the buttons become icons with tooltips |
| Strip | the project's pictures and videos along the bottom, with how many maps each has. Click or use the arrow keys to choose one; the bin removes it from the project. Choosing a video opens Video |
| Navigator | the whole picture small, with the part on the stage outlined; click to move there |
| Presets | twelve starting points: Plain, Clean relief, Stencil layers, Fog pass, Near subject, Background only, High contrast, Spectral, Turbo, Thermal, Terrain and Contours. Each sets the Adjust sliders and the colour map, which you can take further |
| Depth maps | every map made for this picture: model, input size, time, unit and number of files. Click one to show it. "Focal length guessed" beside the metres of Depth Anything 3 Metric Large means the file did not say its focal length, so a 26 mm lens was assumed and every distance can be off by the same factor |
| Stage | the picture and its map. Scroll to zoom about the pointer, drag to move, double-click to fit. Under it: Depth, Picture, Wipe (drag the divider), Side, Normals (once a normal map is made), the zoom, 1:1 and Fit |
| Adjust | Smoothing (keeps edges), Near and Far (what becomes black and white), Gamma, Contrast, Brightness, Levels (steps, for stencils) and Invert. The stage, the histogram, Video and 3D all follow these at once; the reset tool puts them back |
| Masks | the mask tool (below) |
| Develop and send | writes the map again from the model's raw values with the Adjust settings, in the formats ticked, and on request through the nineteen Default colour maps or through every map once. The FormVFX row sends the depth, its colour version or the picture to FormVFX |
| Geometry and links | the camera, normal maps and the sends to Blender, FormSculpt and FormVis; see [[Manual-3D-and-Sending]] |
| Colour map | the Default nineteen or the Full list of 170, each also reversed, with a filter, and Grey. The choice recolours the map at once |
| Histogram | how the depth values spread after Adjust, far on the left and near on the right, in the chosen colours |
| Export | copies the shown map's files to the folder typed above it (`~` is your home folder) |

Under 1180 pixels wide the left column folds away, and under 860 the right one. Every side column is made of sections: click a heading to fold it, Alt-click to keep only that one open, and drag a heading to reorder. A slider takes a drag (hold Shift for fine steps), the arrow keys, or a typed number; double-click its track to reset it.

## Make a depth map

1. Choose a picture in the strip.
2. Pick the model in the run bar and, if you want, an input size.
3. Tick the files to write: 16-bit PNG, Float TIFF, 8-bit PNG, EXR, Colour PNG.
4. Press **Make depth** (Ctrl+Enter, or Depth, Make Depth Map). **All pictures** runs every picture in the project in turn; **Stop** ends the job.

A picture with nothing to measure (one flat colour) is refused with `flat_map`, and the rest of a batch goes on. A run that would not fit in this computer's memory is refused with `input_too_large` and names the largest input size that fits.

## Masks

Download SAM 2.1 Tiny or Base Plus first ([[Manual-Home-and-Models]]). Then, in the Masks section, or with Depth, Mask Tool:

1. Choose **Click** (or **Box** to drag a box).
2. Click what to keep. Shift-click or Alt-click what to leave out. The mask shows at once over the picture with its score.
3. **Keep as mask** saves it. **Replace** makes the selected mask again. Escape or **Clear** forgets the clicks.
4. Each kept mask has a name you can type over, its share of the picture and a bin. **Grow**, **Feather** and **Invert** change the selected one.
5. **Show depth**: Whole, Subject or Background. With Subject or Background, Develop and 3D write only that part, and **Fit** stretches the depth range over it.

**Off** turns the tool off.

## Develop and colour

Develop writes new files from the run's raw values, so nothing is lost by adjusting first. Developed files go into the map's developed folder beside the run's own files, and the colour-map set into a maps folder inside it. A file developed through a mask also gets an `_alpha.png` matte beside it ([[Manual-Files-and-Export]]).

## Related

[[User-Manual]] · [[Manual-Library-and-Video]] · [[Manual-3D-and-Sending]] · [[Depth-and-Develop]] · [[Masks-and-Video]]
