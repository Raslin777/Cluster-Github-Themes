# What a theme is checked with

These three files are not written here. They are the parts of the car app
that decide whether a theme is one the car can draw, kept as they are so that
the library's answer is the car's answer.

| File | What it is |
|---|---|
| `compile-theme.cjs` | idv7lol's theme compiler, made into one file by the build of My Cluster. Turns a theme file (`.idv7theme`) into a compiled theme (`.idv7pkg`), with the same errors and warnings idv7lol Studio shows. |
| `usb_themes.js` | The car app's own check of a compiled theme (`readPackage`): its size, its fields, the pictures it brings, the drawing programs it names. Unchanged from idv7lol 0.2.34. |
| `shaders.js` | The drawing programs the car app has. A theme may name these and no others. Unchanged from idv7lol 0.2.34. |

`../../NOTICE` says where each is from and under which licence.

## When the car app changes

A new version of My Cluster may take themes this copy refuses, or the other
way round. Then all three are replaced together, from the same version of the
app:

- `usb_themes.js` and `shaders.js` from the app's folder `apps/my_cluster`;
- `compile-theme.cjs` from the app's build (`python tools/build.py` writes it
  to `.cache/compiler/compile-theme.cjs`);
- `APP_VERSION` in `../library.cjs`, when the idv7lol version the app is made
  from changed.

After that, `node tools/library.cjs check` and
`node --test tests/library.test.cjs` say whether every theme of the library
still passes.

Do not edit these files by hand.
