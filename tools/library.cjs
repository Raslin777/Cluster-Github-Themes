'use strict';
// My Cluster theme library - the tool that keeps it
// Copyright (C) 2026 Raslin777
// SPDX-License-Identifier: GPL-3.0-or-later
//
// A library is three things in one public repository:
//   sources/<id>.idv7theme   a theme file as idv7lol Studio saves it; this is what people send
//   themes/<id>.idv7pkg      the same theme compiled for the car, made here; one the library's
//                            owner put here is kept as it is when it holds what its theme file
//                            compiles to
//   catalog.json             the list the car app and the gallery page read, made here
//   sketches/<id>.json       a rough picture of each theme for the gallery page, made here
//
//   node tools/library.cjs check     every theme file compiles and the car app would take it;
//                                    nothing is written (what a pull request is put through)
//   node tools/library.cjs build     compile what is new or changed and write catalog.json (not
//                                    signed: tools/sign.cjs signs it). It deletes nothing: a
//                                    compiled theme whose file is gone only leaves the list
//   node tools/library.cjs verify    catalog.json and the files in themes/ belong together, and
//                                    its signature is the one of library-key.pub.pem, when the
//                                    library has that file
// A folder other than this repository's: --root <folder> (the tests use it).
//
// Needs Node 18 or newer and nothing else: the compiler and the car app's own check of a theme
// are the three files in tools/check. Nothing here asks a network.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const usb = require('./check/usb_themes.js');
const SHADERS = require('./check/shaders.js');
const compiler = require('./check/compile-theme.cjs');

// The idv7lol the car app is made from: a compiled theme says which one it needs.
const APP_VERSION = '0.2.34';
const FONTS = ['sans'];
// What the car app takes (store.js LIMITS of My Cluster), and what is sensible for a source.
const LIMITS = { packageBytes: 8 * 1024 * 1024, sourceBytes: 24 * 1024 * 1024, themes: 500, catalogBytes: 512 * 1024 };
const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SOURCE_EXT = '.idv7theme';
const PACKAGE_EXT = '.idv7pkg';
const KEY_FILE = 'library-key.pub.pem';
const LISTING_NAMES = { __proto__: null, 'g12-drive8': 'Drive 8', 'g12-drive8m': 'Drive 8 M' };
const listingDescription = (id, description) => LISTING_NAMES[id]
    ? String(description || '').replace(/\s*Private: BMW artwork\.\s*$/, '')
    : description;
// Owner-accepted layout warnings apply only to these exact source bytes.
const ACCEPTED_WARNINGS = {
    c67f9c4409545ad46c30493cf8b197116caa212190f67000b4b01ca627b65c60: [
        'layout.reserved:revs-cover-3',
        'layout.reserved:revs-cover-4'
    ],
    '3e7e603899fd3fb9abec47b3d5d1abb58a9c6a2b222b6387290d99558a8e61dd': [
        'layout.reserved:revs-cover-1',
        'layout.reserved:revs-cover-3',
        'layout.reserved:revs-cover-5',
        'budget.layers:'
    ],
    // Brass Nixie 1.0.0: the rev needle and the rev arc's band round the gear display, 56 layers
    d6a05b54202825212b0735b8915db0fe9d0c530cfd9ef107f6a90c0ae20c6553: [
        'layout.reserved:tach-gauge',
        'layout.reserved:rev-arc-cover',
        'budget.layers:'
    ],
    // Code Rain 1.6.1: the hidden text gear indicator in the gear bracket (not drawn; the gear is
    // written by the rain), 61 layers and 12.3 MiB of pictures (9-frame rain loops everywhere)
    d42559a913d944104c397c5b7350baaf7b107561e1223985f469075f5d6efbee: [
        'layout.reserved:indicator-gear-1',
        'budget.layers:',
        'budget.images:'
    ],
    // Drive 8 - M5 Classic 5.2.0: the rev needle, its trail and the digital revs round the gear
    // display, 50 layers
    '9bc4124145a931062049f3709a213d6b3688b8b4e680327e51c061bd4fce927e': [
        'layout.reserved:wake-rpm',
        'layout.reserved:digital-rpm',
        'layout.reserved:needle-rpm',
        'budget.layers:'
    ]
};

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const cut = (value, most) => String(value === undefined || value === null ? '' : value).slice(0, most);
// A text in one line, ended at a word when it is longer than the list has room for.
function brief(value, most) {
    const text = cut(value, 4000).replace(/\s+/g, ' ').trim();
    if (text.length <= most) return text;
    const part = text.slice(0, most - 3);
    return part.slice(0, Math.max(part.lastIndexOf(' '), most >> 1)).replace(/[\s,;:.]+$/, '') + '...';
}

function readJson(file) {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
}

// The catalog as it is on disk: { sig, seq, themes } or null.
function readCatalog(root) {
    const env = readJson(path.join(root, 'catalog.json'));
    if (!env || typeof env.body !== 'string') return null;
    let body;
    try { body = JSON.parse(env.body); } catch (e) { return null; }
    if (!body || body.v !== 1 || !Array.isArray(body.themes)) return null;
    return { sig: typeof env.sig === 'string' ? env.sig : '', text: env.body, seq: typeof body.seq === 'number' ? body.seq : 0, themes: body.themes };
}

// The theme files of the library: [{ id, file, problem }], by name.
function sources(root) {
    const dir = path.join(root, 'sources');
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).sort().filter(name => name !== '.gitkeep').map(name => {
        const file = path.join(dir, name);
        const id = name.slice(0, -SOURCE_EXT.length);
        let problem = '';
        if (!fs.statSync(file).isFile()) problem = 'not a file';
        else if (name.slice(-SOURCE_EXT.length) !== SOURCE_EXT) problem = 'only theme files (' + SOURCE_EXT + ') belong in sources/';
        else if (!ID_RE.test(id)) problem = 'the file name must be the theme\'s id (small letters, digits and -, 64 at most) and ' + SOURCE_EXT;
        else if (fs.statSync(file).size > LIMITS.sourceBytes) problem = 'larger than ' + Math.round(LIMITS.sourceBytes / 1048576) + ' MiB';
        return { id: id, name: name, file: file, problem: problem };
    });
}

// One theme file compiled and put through the car app's check.
// Gives { ok, problems: [text], bytes, item (its entry in the catalog) }.
async function make(source, now) {
    if (source.problem) return { ok: false, problems: [source.problem] };
    const text = fs.readFileSync(source.file);
    let made;
    try { made = await compiler.compileFile(source.file, now ? { now: now } : undefined); } catch (e) { return { ok: false, problems: ['the compiler stopped: ' + ((e && e.message) || e)] }; }
    const say = (kind, list) => (list || []).map(f => kind + (f.where ? ' [' + f.where + ']' : '') + ' ' + f.code + ': ' + f.message);
    if (!made.ok) return { ok: false, problems: say('error', made.errors).concat(say('warning', made.warnings)) };
    // Unaccepted warnings still refuse publication, including any edited source.
    const accepted = ACCEPTED_WARNINGS[sha256(text)] || [];
    const warnings = made.warnings.filter(f => !accepted.includes(f.code + ':' + (f.where || '')));
    if (warnings.length) return { ok: false, problems: say('warning', warnings).concat(['Fix these in idv7lol Studio (Build & Deploy shows them) and send the file again.']) };
    const bytes = Buffer.from(made.bytes);
    if (bytes.length > LIMITS.packageBytes) return { ok: false, problems: ['compiled it is ' + bytes.length + ' bytes; the car app takes ' + LIMITS.packageBytes + ' at most'] };
    let checked;
    try { checked = usb.readPackage(bytes, { appVersion: APP_VERSION, shaders: SHADERS, fonts: FONTS }); } catch (e) { return { ok: false, problems: ['the car app would not take it: ' + ((e && e.message) || e)] }; }
    if (checked.meta.id !== source.id) return { ok: false, problems: ['the theme\'s id is "' + checked.meta.id + '" but the file is named "' + source.name + '": name the file ' + checked.meta.id + SOURCE_EXT] };
    return { ok: true, problems: [], bytes: bytes, item: itemOf(source, text, bytes, checked) };
}

// A theme's entry in the catalog, from its compiled package as the car app's check read it.
function itemOf(source, text, bytes, checked) {
    const theme = checked.theme;
    return {
        id: source.id, name: cut(checked.meta.name, 60), author: cut(checked.meta.author, 60), version: cut(checked.meta.version, 20),
        description: brief(theme.description, 240),
        size: bytes.length, sha256: sha256(bytes), path: 'themes/' + source.id + PACKAGE_EXT,
        layers: theme.pieces.length + theme.images.length,
        background: typeof theme.background === 'string' ? theme.background : '#000000',
        colors: coloursOf(theme), preview: theme.preview,
        source: 'sources/' + source.name, sourceSha256: sha256(text)
    };
}

// What a compiled theme holds, apart from the two times the compiler writes into it (when it was
// compiled and when it was packed): two packages that give the same text hold the same theme,
// compiled at different times. null for a file that is no package.
function contentOf(bytes) {
    const plain = value => {
        if (Array.isArray(value)) return '[' + value.map(plain).join(',') + ']';
        if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + plain(value[key])).join(',') + '}';
        return JSON.stringify(value);
    };
    try {
        if (bytes.length > LIMITS.packageBytes) return null;
        const doc = JSON.parse(zlib.gunzipSync(bytes).toString('utf8'));
        if (!doc || typeof doc !== 'object' || !doc.theme || typeof doc.theme !== 'object') return null;
        delete doc.createdAt;
        delete doc.theme.compiledAt;
        return plain(doc);
    } catch (e) { return null; }
}

// The compiled file already in themes/ kept as it is, when it holds what the theme file compiles
// to (made.bytes) and the car app takes it: its catalog entry, or null.
function keptAs(source, there, made) {
    const held = contentOf(there);
    if (held === null || held !== contentOf(made.bytes)) return null;
    try {
        const checked = usb.readPackage(there, { appVersion: APP_VERSION, shaders: SHADERS, fonts: FONTS });
        return checked.meta.id === source.id ? itemOf(source, fs.readFileSync(source.file), there, checked) : null;
    } catch (e) { return null; }
}

// The colours of a theme's first palette, as the catalog and a sketch carry them.
function coloursOf(theme) {
    const palette = theme.palettes[theme.paletteSelection.default];
    const colors = {};
    Object.keys((palette && palette.colors) || {}).slice(0, 64).forEach(key => {
        if (/^[a-z0-9-]{1,32}$/.test(key) && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(palette.colors[key])) colors[key] = palette.colors[key];
    });
    return colors;
}

// The rough picture of a compiled theme for the gallery page: the shapes of the catalog's small
// sketch and, for a theme made of pictures, those pictures as coarse tiles, with what its maker
// wrote about it in full. Only the page reads it; the car app never does.
function sketchFile(bytes) {
    const checked = usb.readPackage(bytes, { appVersion: APP_VERSION, shaders: SHADERS, fonts: FONTS });
    const theme = checked.theme;
    const shapes = theme.sketch && theme.sketch.length > theme.preview.length ? theme.sketch : theme.preview;
    return JSON.stringify({ v: 1, background: typeof theme.background === 'string' ? theme.background : '#000000', colors: coloursOf(theme), description: brief(listingDescription(checked.meta.id, theme.description), 2000), shapes: shapes }) + '\n';
}

// check: every theme file, nothing written. Gives the number of files that failed.
async function check(root, out) {
    const list = sources(root);
    let failed = 0;
    const ids = {};
    for (const source of list) {
        const made = await make(source);
        if (made.ok && ids[made.item.name.toLowerCase()]) made.problems.push('note: "' + made.item.name + '" is also the name of ' + ids[made.item.name.toLowerCase()]);
        if (made.ok) ids[made.item.name.toLowerCase()] = source.name;
        if (!made.ok) failed++;
        out((made.ok ? 'OK       ' : 'REFUSED  ') + source.name + (made.ok ? '  "' + made.item.name + '" ' + made.item.version + ' by ' + (made.item.author || '?') + ', ' + made.item.layers + ' layers, ' + made.item.size + ' bytes compiled' : ''));
        made.problems.forEach(line => out('         ' + line));
    }
    if (list.length > LIMITS.themes) { failed++; out('REFUSED  more than ' + LIMITS.themes + ' themes: the car app reads no more'); }
    out(list.length + ' theme file(s), ' + failed + ' refused');
    return failed;
}

// build: themes/ and catalog.json made to match sources/. A theme whose file did not change
// keeps its compiled package byte for byte, and so does a compiled file that is in themes/ already
// and holds what the theme file compiles to, whoever put it there. Nothing is deleted, and a
// compiled file is replaced only by a new build of the theme file it was built from: when it is
// the one the last catalog names. Gives { failed, changed }.
async function build(root, out, clock) {
    const before = readCatalog(root);
    const known = {};
    ((before && before.themes) || []).forEach(item => { if (item && typeof item.id === 'string') known[item.id] = item; });
    const dir = path.join(root, 'themes');
    const pictures = path.join(root, 'sketches');
    [dir, pictures].forEach(folder => { if (!fs.existsSync(folder)) fs.mkdirSync(folder); });
    const now = clock || (() => new Date());
    const items = [];
    let failed = 0;
    for (const source of sources(root)) {
        const old = known[source.id];
        const target = path.join(dir, source.id + PACKAGE_EXT);
        if (!source.problem && old && old.sourceSha256 === sha256(fs.readFileSync(source.file)) && fs.existsSync(target) && sha256(fs.readFileSync(target)) === old.sha256) {
            items.push(old);
            if (!fs.existsSync(path.join(pictures, source.id + '.json')) || LISTING_NAMES[source.id]) fs.writeFileSync(path.join(pictures, source.id + '.json'), sketchFile(fs.readFileSync(target)));
            continue;
        }
        const made = await make(source, now);
        if (!made.ok) {
            failed++;
            out('REFUSED  ' + source.name);
            made.problems.forEach(line => out('         ' + line));
            continue;
        }
        const there = fs.existsSync(target) ? fs.readFileSync(target) : null;
        const kept = there ? keptAs(source, there, made) : null;
        if (there && !kept && !(old && sha256(there) === old.sha256)) {
            // not made by this tool for the list, and not this theme: it is not overwritten
            failed++;
            out('REFUSED  ' + source.name);
            out('         themes/' + source.id + PACKAGE_EXT + ' is there already and does not hold what this theme file compiles to.');
            out('         The library overwrites and deletes nothing it did not make: take that file out, or put the one compiled from this theme file there.');
            continue;
        }
        const bytes = kept ? there : made.bytes;
        const item = kept || made.item;
        if (!kept) fs.writeFileSync(target, bytes);
        fs.writeFileSync(path.join(pictures, source.id + '.json'), sketchFile(bytes));
        items.push(item);
        out((old ? 'UPDATED  ' : 'ADDED    ') + source.name + '  "' + item.name + '" ' + item.version + (kept ? '  (the compiled file in themes/ is kept as it is)' : ''));
    }
    if (failed) { out('Nothing was listed: ' + failed + ' theme file(s) refused.'); return { failed: failed, changed: false }; }
    if (items.length > LIMITS.themes) { out('More than ' + LIMITS.themes + ' themes: the car app reads no more.'); return { failed: 1, changed: false }; }
    // nothing is deleted: a compiled theme whose file is gone stays where it is, with its sketch,
    // and only leaves the list (the car app and the gallery see only what the list names)
    const keep = {};
    items.forEach(item => { keep[item.id + PACKAGE_EXT] = true; });
    fs.readdirSync(dir).filter(name => name !== '.gitkeep' && !keep[name]).forEach(name => out('LEFT     themes/' + name + ': no theme file in sources/ has its id, so it is not listed. It stays where it is.'));
    items.forEach((item, i) => {
        if (LISTING_NAMES[item.id]) items[i] = { ...item, name: LISTING_NAMES[item.id], description: listingDescription(item.id, item.description) };
    });
    items.sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : a.name.toLowerCase() > b.name.toLowerCase() ? 1 : a.id < b.id ? -1 : 1));
    const same = before && JSON.stringify(before.themes) === JSON.stringify(items);
    if (same) { out('catalog.json: ' + items.length + ' theme(s), nothing changed'); return { failed: 0, changed: false }; }
    // the car app refuses a signed list that is older than the last one it saw: the number only grows
    const seq = Math.max(Math.floor(now().getTime() / 1000), ((before && before.seq) || 0) + 1);
    const body = JSON.stringify({ v: 1, seq: seq, themes: items });
    const file = JSON.stringify({ sig: '', body: body }) + '\n';
    if (Buffer.byteLength(file) > LIMITS.catalogBytes - 4096) { out('catalog.json would be ' + Buffer.byteLength(file) + ' bytes: the car app reads ' + LIMITS.catalogBytes + ' at most.'); return { failed: 1, changed: false }; }
    fs.writeFileSync(path.join(root, 'catalog.json'), file);
    out('catalog.json: ' + items.length + ' theme(s), number ' + seq + ', not signed yet');
    return { failed: 0, changed: true };
}

// verify: what the car app will find. Gives the list of what is wrong (empty: all is well).
// A compiled theme or a sketch the list does not name is noted, not wrong: the library deletes
// nothing, and the car app and the gallery see only what the list names.
function verify(root, out) {
    const wrong = [];
    const catalog = readCatalog(root);
    if (!catalog) { out('catalog.json is missing or is no catalog'); return ['no catalog']; }
    const dir = path.join(root, 'themes');
    const listed = {};
    catalog.themes.forEach(item => {
        const name = item.id + PACKAGE_EXT;
        listed[name] = true;
        const file = path.join(dir, name);
        if (!ID_RE.test(String(item.id)) || item.path !== 'themes/' + name) return wrong.push(item.id + ': a bad id or path');
        if (!fs.existsSync(file)) return wrong.push(name + ' is listed but not there');
        const bytes = fs.readFileSync(file);
        if (bytes.length !== item.size || sha256(bytes) !== item.sha256) return wrong.push(name + ' is not the file the catalog names');
        try {
            const checked = usb.readPackage(bytes, { appVersion: APP_VERSION, shaders: SHADERS, fonts: FONTS });
            if (checked.meta.id !== item.id) wrong.push(name + ' holds another theme (' + checked.meta.id + ')');
        } catch (e) { wrong.push(name + ': the car app would not take it: ' + ((e && e.message) || e)); }
        const source = path.join(root, String(item.source || ''));
        if (!item.source || !fs.existsSync(source) || sha256(fs.readFileSync(source)) !== item.sourceSha256) wrong.push(name + ' was not made from the theme file that is in sources/ now');
        return null;
    });
    const notes = [];
    if (fs.existsSync(dir)) fs.readdirSync(dir).filter(name => name !== '.gitkeep' && !listed[name]).forEach(name => notes.push('themes/' + name + ' is not in the catalog (the car app does not see it)'));
    const pictures = path.join(root, 'sketches');
    if (fs.existsSync(pictures)) fs.readdirSync(pictures).filter(name => name !== '.gitkeep').forEach(name => {
        if (!listed[name.replace(/\.json$/, '') + PACKAGE_EXT]) return notes.push('sketches/' + name + ' belongs to no theme of the catalog (the gallery does not show it)');
        const sketch = readJson(path.join(pictures, name));
        if (!sketch || !Array.isArray(sketch.shapes)) wrong.push('sketches/' + name + ' is no sketch');
        return null;
    });
    const made = {};
    catalog.themes.forEach(item => { made[item.id] = true; });
    sources(root).filter(source => !made[source.id]).forEach(source => wrong.push('sources/' + source.name + ' is not in the catalog'));
    const keyFile = path.join(root, KEY_FILE);
    let signature = 'not signed';
    if (fs.existsSync(keyFile)) {
        let good = false;
        try { good = !!catalog.sig && crypto.createVerify('SHA256').update(catalog.text, 'utf8').verify(fs.readFileSync(keyFile, 'utf8'), Buffer.from(catalog.sig, 'base64')); } catch (e) { good = false; }
        signature = good ? 'signed with the library\'s key' : '';
        if (!good) wrong.push(catalog.sig ? 'the signature is not the one of ' + KEY_FILE : 'the catalog is not signed, and this library has a key (' + KEY_FILE + ')');
    } else if (catalog.sig) signature = 'signed, but the library has no ' + KEY_FILE + ' to check it with';
    notes.forEach(line => out('NOTE     ' + line));
    wrong.forEach(line => out('WRONG    ' + line));
    out('catalog.json: ' + catalog.themes.length + ' theme(s), number ' + catalog.seq + (signature ? ', ' + signature : '') + (wrong.length ? '; ' + wrong.length + ' thing(s) wrong' : '; all as the car app expects'));
    return wrong;
}

module.exports = { LIMITS, APP_VERSION, KEY_FILE, sources, make, check, build, verify, readCatalog, sketchFile };

if (require.main === module) {
    const args = process.argv.slice(2);
    const at = args.indexOf('--root');
    const root = at >= 0 ? path.resolve(args[at + 1]) : path.join(__dirname, '..');
    const what = args[0];
    const out = line => console.log(line);
    const run = what === 'check' ? check(root, out) : what === 'build' ? build(root, out).then(r => r.failed) : what === 'verify' ? Promise.resolve(verify(root, out).length) : null;
    if (!run) { console.log('usage: node tools/library.cjs check | build | verify  [--root <folder>]'); process.exit(2); }
    run.then(failed => { process.exitCode = failed ? 1 : 0; }, e => { console.error((e && e.stack) || e); process.exitCode = 1; });
}
