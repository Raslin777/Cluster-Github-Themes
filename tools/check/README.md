# What a theme is checked with

These four files are not written here. They are the parts of the car app
that decide whether a theme is one the car can draw, kept as they are so that
the library's answer is the car's answer. They are My Cluster 0.2.2's.

| File | What it is |
|---|---|
| `compile-theme.cjs` | idv7lol's theme compiler (commit `6ea6e49`), made into one file by the build of My Cluster 0.2.2. Turns a theme file (`.idv7theme`) into a compiled theme (`.idv7pkg`), with the same errors and warnings idv7lol Studio shows, and with the theme's options. |
| `usb_themes.js` | The car app's own check of a compiled theme (`readPackage`): its size, its fields, the pictures it brings, the drawing programs it names, the options it offers. Unchanged from idv7lol 0.2.35, as My Cluster 0.2.2 has it. |
| `options.js` | The car app's check of a theme's options, which `usb_themes.js` uses. Unchanged from idv7lol 0.2.35, as My Cluster 0.2.2 has it. |
| `shaders.js` | The drawing programs the car app has. A theme may name these and no others. Unchanged from idv7lol 0.2.34 (0.2.35 has the same file). |

Until 2026-12-12 these were older copies (compiler at idv7lol commit `28098e2`), and that
compiler left a theme's options out of what it compiled: Code Rain was listed without its
Background rain, Centre console and readout choices.

`../../NOTICE` says where each is from and under which licence.

## When the car app changes

A new version of My Cluster may take themes this copy refuses, or the other
way round. Then all four are replaced together, from the same version of the
app:

- `usb_themes.js`, `options.js` and `shaders.js` from the app's folder `apps/my_cluster`;
- `compile-theme.cjs` from the app's build (`python tools/build.py` writes it
  to `.cache/compiler/compile-theme.cjs`);
- `APP_VERSION` in `../library.cjs`, when the idv7lol version the app is made
  from changed.

After that, `node tools/library.cjs check` and
`node --test tests/library.test.cjs` say whether every theme of the library
still passes.

Do not edit these files by hand.
