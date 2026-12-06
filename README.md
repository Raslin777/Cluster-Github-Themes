# Cluster-Github-Themes

A library of instrument cluster themes for **My Cluster**, an app for BMW
iDrive 7 head units
([source](https://github.com/Raslin777/mgu-private-apps/tree/main/projects/My-Cluster)).
Fork it to keep a library of your own.

My Cluster (0.2.0 and later) comes with this library built in and reads it by
itself. With *Settings > Online themes* switched on and internet in the car,
its Themes tab shows the themes that are here and not in the car yet, and
installs the one you pick. Nothing has to be copied by hand.

This repository is the whole library. There is no server behind it: the files
are served by GitHub, the gallery is a GitHub Pages site made of the files in
this folder, and a theme is added by pull request.

- **Look at the themes:** the gallery,
  <https://raslin777.github.io/Cluster-Github-Themes/>. (A copy of this
  library has its own at `https://<owner>.github.io/<repository>/`.)
- **Send a theme:** see [Sending a theme](#sending-a-theme).
- **Keep a library of your own:** see [A library of your own](#a-library-of-your-own).

## What is here

| | |
|---|---|
| `sources/<id>.idv7theme` | A theme as idv7lol Studio saves it. This is what people send, and the only thing they send. |
| `themes/<id>.idv7pkg` | The same theme compiled for the car. Made by the library; one the library's owner puts here is kept as it is when it holds what its theme file compiles to. |
| `catalog.json` | The list the car app and the gallery read: every theme with its size, checksum and a small sketch. Made and signed by the library. |
| `sketches/<id>.json` | A rough picture of each theme for the gallery. Made by the library. |
| `library-key.pub.pem` | The public half of the key the list is signed with (a library that signs has one). |
| `index.html`, `site.js`, `site.css` | The gallery page. |
| `tools/` | The tool that does all of the above, and the files it checks a theme with. |
| `.github/workflows/` | The two jobs GitHub runs: the check of a pull request, and publishing after a merge. |

## Sending a theme

1. Make the theme in idv7lol Studio and save its theme file (`.idv7theme`).
   *Build & Deploy* in the Studio must show no warning.
2. Name the file after the theme's id: the id `my-theme` goes in
   `my-theme.idv7theme`. An id is small letters, digits and `-`.
3. Upload the file to the folder `sources` of this repository (*Add file >
   Upload files*, with a free GitHub account) and propose the change. GitHub
   makes a copy of the library under your account and opens a pull request
   from it.
4. A check runs on the pull request and reports within a minute or two. It
   compiles the file with the same compiler the Studio uses and puts the
   result through the check the car app itself makes before it takes a theme.
5. The library's owner looks at the theme and merges the pull request, or
   says what is in the way. Nothing is listed before that.
6. After the merge the library compiles the theme, adds it to the list, signs
   the list and commits the result. Cars see it the next time they look
   (the app looks at most every five minutes, and only while its Themes or
   Libraries tab is open).

A new version of a theme is the same file sent again with a higher `version`
in it. Taking a theme out is a pull request that deletes its file: the theme
leaves the list. The library itself deletes nothing, so its compiled file
stays in `themes/`, unlisted, until the owner deletes it.

### What is taken

- **Your own work, or work you may share.** No logos, badges, wordmarks or
  pictures of anybody else, a car maker's included, and no photos you did not
  take. A theme that carries them is not merged.
- **The theme file only.** A pull request from somebody else's copy that
  changes anything outside `sources/` fails the check.
- **No warnings.** A theme the compiler warns about may draw differently in
  the car than in the Studio, so it is sent back with the warnings.
- **At most 8 MiB compiled** (the car app takes no more), and a file name that
  is the theme's id.

### Terms

By sending a theme you say that it is yours to share, and you share it under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)
(CC BY 4.0): others may use, copy and change it as long as they name you. Your
name stays in the theme as its author. Themes are shown and installed as they
were sent; the library does not change them.

A theme is merged or not at the owner's choice, and may be taken out again.

## How the list is made, and why it is signed

`node tools/library.cjs build` compiles every theme file that is new or
changed and writes `catalog.json`. A theme whose file did not change keeps its
compiled package byte for byte, and so does a compiled file that is in
`themes/` already and holds what its theme file compiles to (only the time it
was compiled may differ). The build deletes nothing and overwrites only a
compiled file it made itself: a theme whose file is gone just leaves the list,
and a compiled file that does not match its theme file stops the build with
the reason. `node tools/sign.cjs` then signs the text of the list with the
library's private key, and `node tools/library.cjs verify` checks that the
list, the files and the signature belong together. GitHub runs the three after
every change of the main branch (`.github/workflows/publish.yml`).

The car app is built with the public half of its own library's key and takes
that library's list only with a good signature, and never an older list than
the one it saw last. So somebody who could change what the car receives on the
way, but does not hold the key, cannot hand the car a list of their own. Each
theme is then checked against the size and checksum the list names before it
is used, and it is data for the app's own drawing code: a theme brings no
program.

The private half of the key is a secret of the repository
(`LIBRARY_SIGNING_KEY`). It is given to the one step that signs and is in no
file. Whoever can merge into the main branch decides what the library signs.

## The check on this PC

Node 18 or newer, nothing to install:

```
node tools/library.cjs check
node --test tests/library.test.cjs
```

`check` writes nothing. It says for each file in `sources/` whether the car
would take it, and why not.

## A library of your own

My Cluster takes more than one library: *Libraries > Add a library* in the
app, then the repository's name as `owner/repository`. A library added this
way needs no key. The app shows its themes marked as from a library nobody
checked and, as with every theme, asks once more before it installs one.

To start one from this repository:

1. Copy it (fork it, or *Use this template* where offered) into a **public**
   repository of yours, with `main` as its branch.
2. Delete `library-key.pub.pem`. That key is this library's, and without its
   private half your list could not be signed with it. Without the file your
   library publishes an unsigned list, which is what an added library is.
3. Empty `sources/` of the themes you do not want, and add yours.
4. On a fork, open the *Actions* tab once and allow the jobs to run. For the
   gallery, turn on GitHub Pages in the repository's settings: from the main
   branch, folder `/`. The publish job asks for the right to write to the
   repository by itself; should GitHub refuse it, set *Settings > Actions >
   General > Workflow permissions* to *Read and write*.
5. Push. The publish job writes `themes/`, `sketches/` and `catalog.json`.
6. In the car: *Libraries > Add a library*, and your `owner/repository`.

The app reads `catalog.json` and the files under `themes/` from the
repository's default branch (`main` here) through
`raw.githubusercontent.com`. It reads nothing else.

A key of its own only matters to a library an app is *built* with. Making
one: `node tools/new-key.cjs | gh secret set LIBRARY_SIGNING_KEY` writes the
public half to `library-key.pub.pem` and sends the private half straight into
the repository's secret without showing it.

## Limits

- 8 MiB for a compiled theme, 24 MiB for a theme file.
- The car app reads a list of at most 512 KiB and 500 themes. With the sketch
  each theme carries, about 250 themes fit; the build says so when the list
  would be too long.
- A phone's hotspot is the car's internet: a theme is its compiled size in
  mobile data, once.

## Licences

The tools, the gallery page and the jobs here are free software under the
**GNU General Public License, version 3 or (at your option) any later
version** (`LICENSE`), with no warranty. `tools/check` holds the theme
compiler and two files of idv7lol, which are under the same licence; `NOTICE`
says where each file is from.

Each theme is its author's, under CC BY 4.0 (see [Terms](#terms)), as its file
says.

Not affiliated with, endorsed by or supported by BMW AG or by the idv7lol
project. BMW is named only to say which cars the app is for.
