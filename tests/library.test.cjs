'use strict';
// The library's tool on copies of the library in a temporary folder. Nothing here asks a network,
// and the keys are made anew for each test and never written anywhere but that folder's public half.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..');
const library = require(path.join(root, 'tools', 'library.cjs'));
const { sign } = require(path.join(root, 'tools', 'sign.cjs'));

// A library of its own with the theme files named (all of this repository's when none are).
function copy(t, names) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-library-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    fs.mkdirSync(path.join(dir, 'sources'));
    for (const name of names || fs.readdirSync(path.join(root, 'sources')).filter(n => /\.idv7theme$/.test(n)))
        fs.copyFileSync(path.join(root, 'sources', name), path.join(dir, 'sources', name));
    return dir;
}
const lines = () => { const said = []; return { said: said, out: line => said.push(line) }; };
const catalog = dir => { const env = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json'), 'utf8')); return { sig: env.sig, body: JSON.parse(env.body), text: env.body }; };
const ONE = 'g12-chicane.idv7theme';
const TWO = ['g12-arrowhead-serif.idv7theme', ONE];
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function keys() {
    const pair = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    return { secret: pair.privateKey.export({ type: 'sec1', format: 'pem' }), open: pair.publicKey.export({ type: 'spki', format: 'pem' }) };
}

// (Whether catalog.json matches the theme files is not asked here: right after a theme file was
// merged it does not yet, and the build that follows makes it so. `library.cjs verify` asks that.)
test('the library as it is here: every theme file passes, and no private key is among its files', async () => {
    const checked = lines();
    assert.equal(await library.check(root, checked.out), 0, checked.said.join('\n'));
    // no private key is among the files, whatever their names
    const walk = dir => fs.readdirSync(dir).flatMap(name => {
        const file = path.join(dir, name);
        return fs.statSync(file).isDirectory() ? (name === '.git' || name === 'node_modules' ? [] : walk(file)) : [file];
    });
    for (const file of walk(root)) {
        if (fs.statSync(file).size > 4 * 1024 * 1024) continue;
        assert.ok(fs.readFileSync(file).indexOf('PRIVATE ' + 'KEY-----') < 0, path.relative(root, file) + ' holds a private key');
    }
});

for (const [id, warnings] of [
    ['g12-drive8', [/warning \[revs-cover-3\] layout\.reserved/, /warning \[revs-cover-4\] layout\.reserved/]],
    ['g12-drive8m', [/warning \[revs-cover-1\] layout\.reserved/, /warning \[revs-cover-3\] layout\.reserved/, /warning \[revs-cover-5\] layout\.reserved/, /warning budget\.layers/]],
    ['g12-brass-nixie', [/warning \[tach-gauge\] layout\.reserved/, /warning \[rev-arc-cover\] layout\.reserved/, /warning budget\.layers/]],
    ['g12-code-rain', [/warning \[indicator-gear-1\] layout\.reserved/, /warning budget\.layers/, /warning budget\.images/]],
    ['g12-drive8-m5-classic', [/warning \[wake-rpm\] layout\.reserved/, /warning \[digital-rpm\] layout\.reserved/, /warning \[needle-rpm\] layout\.reserved/, /warning budget\.layers/]]
]) {
    test('the accepted ' + id + ' source passes unchanged, but its warnings refuse an edited source', async t => {
        const dir = copy(t, [id + '.idv7theme']);
        const source = library.sources(dir)[0];
        const original = fs.readFileSync(source.file);
        const made = await library.make(source);
        assert.equal(made.ok, true, made.problems.join('\n'));
        assert.equal(made.item.id, id);
        assert.ok(fs.readFileSync(source.file).equals(original));
        fs.appendFileSync(source.file, '\n');
        const changed = await library.make(source);
        assert.equal(changed.ok, false);
        for (const warning of warnings) assert.match(changed.problems.join('\n'), warning);
    });
}

test('a theme\'s options are compiled in and the car app keeps them (Code Rain)', async t => {
    const dir = copy(t, ['g12-code-rain.idv7theme']);
    const made = await library.make(library.sources(dir)[0]);
    assert.equal(made.ok, true, made.problems.join('\n'));
    const usb = require(path.join(root, 'tools', 'check', 'usb_themes.js'));
    const shaders = require(path.join(root, 'tools', 'check', 'shaders.js'));
    const checked = usb.readPackage(made.bytes, { appVersion: '0.2.34', shaders: shaders, fonts: ['sans'] });
    assert.deepEqual((checked.theme.options || []).map(o => o.id), ['rain', 'console', 'slot-a', 'slot-b']);
});

test('Drive listings omit private labels, including cached entries, without changing themes or packages', async t => {
    const ids = ['g12-drive8', 'g12-drive8m'];
    const dir = copy(t, ids.map(id => id + '.idv7theme'));
    fs.mkdirSync(path.join(dir, 'themes'));
    for (const id of ids) fs.copyFileSync(path.join(root, 'themes', id + '.idv7pkg'), path.join(dir, 'themes', id + '.idv7pkg'));
    assert.equal((await library.build(dir, lines().out)).failed, 0);
    const env = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json'), 'utf8'));
    const body = JSON.parse(env.body);
    for (const item of body.themes) {
        item.name += ' (private)';
        item.description += ' Private: BMW artwork.';
    }
    env.body = JSON.stringify(body);
    fs.writeFileSync(path.join(dir, 'catalog.json'), JSON.stringify(env));
    assert.deepEqual(await library.build(dir, lines().out), { failed: 0, changed: true });
    const cat = catalog(dir);
    assert.deepEqual(cat.body.themes.map(item => item.name), ['Drive 8', 'Drive 8 M']);
    for (const item of cat.body.themes) {
        assert.doesNotMatch(item.description, /private/i);
        const sketch = JSON.parse(fs.readFileSync(path.join(dir, 'sketches', item.id + '.json'), 'utf8'));
        assert.doesNotMatch(sketch.description, /private/i);
        for (const relative of [item.source, item.path]) assert.ok(fs.readFileSync(path.join(dir, relative)).equals(fs.readFileSync(path.join(root, relative))));
    }
    assert.deepEqual(await library.build(dir, lines().out), { failed: 0, changed: false });
    assert.deepEqual(library.verify(dir, lines().out), []);
});

test('a build compiles each theme file once, lists it as the car app reads it, and a second build changes nothing', async t => {
    const dir = copy(t, [ONE]);
    const first = lines();
    assert.deepEqual(await library.build(dir, first.out, () => new Date('2026-12-06T12:00:00Z')), { failed: 0, changed: true });
    const cat = catalog(dir);
    assert.equal(cat.sig, '', 'a build never signs');
    assert.equal(cat.body.v, 1);
    assert.equal(cat.body.seq, Math.floor(Date.parse('2026-12-06T12:00:00Z') / 1000));
    assert.equal(cat.body.themes.length, 1);
    const item = cat.body.themes[0];
    const bytes = fs.readFileSync(path.join(dir, 'themes', 'g12-chicane.idv7pkg'));
    assert.equal(item.id, 'g12-chicane');
    assert.equal(item.name, 'Chicane');
    assert.equal(item.path, 'themes/g12-chicane.idv7pkg');
    assert.equal(item.size, bytes.length);
    assert.equal(item.sha256, crypto.createHash('sha256').update(bytes).digest('hex'));
    assert.match(item.background, /^(#[0-9a-fA-F]{6,8}|\$[a-z0-9-]+)$/);
    assert.ok(Object.keys(item.colors).length >= 3 && item.preview.length >= 5 && item.layers > 10);
    assert.equal(item.source, 'sources/' + ONE);
    assert.ok(item.description.length <= 240 && /\.\.\.$/.test(item.description) && !/\s\.\.\.$/.test(item.description), 'a long text ends at a word');
    assert.ok(bytes.length <= library.LIMITS.packageBytes);
    const sketch = JSON.parse(fs.readFileSync(path.join(dir, 'sketches', 'g12-chicane.json'), 'utf8'));
    assert.ok(sketch.shapes.length > item.preview.length, 'the page gets the pictures as tiles; the catalog stays small');
    assert.ok(sketch.description.length > item.description.length && sketch.description.indexOf(item.description.slice(0, -3)) === 0, 'and the text in full');
    assert.deepEqual(library.verify(dir, lines().out), []);
    // again: not a byte changes, so the car's copy stays the one the catalog names
    const file = fs.readFileSync(path.join(dir, 'catalog.json'));
    assert.deepEqual(await library.build(dir, lines().out, () => new Date('2027-01-01T00:00:00Z')), { failed: 0, changed: false });
    assert.ok(fs.readFileSync(path.join(dir, 'catalog.json')).equals(file));
    assert.ok(fs.readFileSync(path.join(dir, 'themes', 'g12-chicane.idv7pkg')).equals(bytes));
});

test('a changed theme file is compiled again under a higher number; one that is gone leaves the list, and its files stay', async t => {
    const dir = copy(t, TWO);
    await library.build(dir, lines().out, () => new Date('2026-12-06T12:00:00Z'));
    const before = catalog(dir);
    assert.equal(before.body.themes.length, 2);
    const other = fs.readFileSync(path.join(dir, 'themes', 'g12-arrowhead-serif.idv7pkg'));
    // a new version of one theme
    const source = path.join(dir, 'sources', ONE);
    const doc = JSON.parse(fs.readFileSync(source, 'utf8'));
    doc.version = '1.0.1';
    fs.writeFileSync(source, JSON.stringify(doc));
    const said = lines();
    // (the clock of this build is behind the last one: the number still grows)
    assert.deepEqual(await library.build(dir, said.out, () => new Date('2026-12-01T00:00:00Z')), { failed: 0, changed: true });
    assert.ok(said.said.some(line => /^UPDATED {2}g12-chicane\.idv7theme {2}"Chicane" 1\.0\.1$/.test(line)), said.said.join('\n'));
    const after = catalog(dir);
    assert.equal(after.body.seq, before.body.seq + 1);
    assert.equal(after.body.themes.filter(x => x.id === 'g12-chicane')[0].version, '1.0.1');
    assert.notEqual(after.body.themes.filter(x => x.id === 'g12-chicane')[0].sha256, before.body.themes.filter(x => x.id === 'g12-chicane')[0].sha256);
    assert.ok(fs.readFileSync(path.join(dir, 'themes', 'g12-arrowhead-serif.idv7pkg')).equals(other), 'the other theme was left alone');
    assert.deepEqual(library.verify(dir, lines().out), []);
    // the theme file is taken out: the theme leaves the list, and the library deletes nothing
    const kept = fs.readFileSync(path.join(dir, 'themes', 'g12-chicane.idv7pkg'));
    fs.unlinkSync(source);
    const gone = lines();
    await library.build(dir, gone.out);
    assert.deepEqual(catalog(dir).body.themes.map(x => x.id), ['g12-arrowhead-serif']);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'themes')).sort(), ['g12-arrowhead-serif.idv7pkg', 'g12-chicane.idv7pkg']);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'sketches')).sort(), ['g12-arrowhead-serif.json', 'g12-chicane.json']);
    assert.ok(fs.readFileSync(path.join(dir, 'themes', 'g12-chicane.idv7pkg')).equals(kept), 'not a byte of it changed');
    assert.ok(gone.said.some(line => /^LEFT {5}themes\/g12-chicane\.idv7pkg: no theme file in sources\/ has its id, so it is not listed/.test(line)), gone.said.join('\n'));
    const checked = lines();
    assert.deepEqual(library.verify(dir, checked.out), [], 'what the list does not name is no fault');
    assert.ok(checked.said.some(line => /^NOTE {5}themes\/g12-chicane\.idv7pkg is not in the catalog/.test(line)), checked.said.join('\n'));
});

test('a compiled file put in themes/ by hand is kept byte for byte when it holds what its theme file compiles to, and never overwritten when it does not', async t => {
    const dir = copy(t, [ONE]);
    // the same theme compiled on another day and packed another way, as the library's owner may upload it
    const made = await library.make(library.sources(dir)[0], () => new Date('2026-11-01T08:00:00Z'));
    assert.ok(made.ok, made.problems.join('\n'));
    const byHand = zlib.gzipSync(zlib.gunzipSync(made.bytes), { level: 1 });
    assert.ok(!byHand.equals(made.bytes));
    fs.mkdirSync(path.join(dir, 'themes'));
    fs.writeFileSync(path.join(dir, 'themes', 'g12-chicane.idv7pkg'), byHand);
    const said = lines();
    assert.deepEqual(await library.build(dir, said.out, () => new Date('2026-12-06T12:00:00Z')), { failed: 0, changed: true });
    assert.ok(said.said.some(line => /^ADDED {4}g12-chicane\.idv7theme {2}"Chicane" [0-9.]+ {2}\(the compiled file in themes\/ is kept as it is\)$/.test(line)), said.said.join('\n'));
    assert.ok(fs.readFileSync(path.join(dir, 'themes', 'g12-chicane.idv7pkg')).equals(byHand), 'the file is the one that was put there');
    const item = catalog(dir).body.themes[0];
    assert.equal(item.size, byHand.length);
    assert.equal(item.sha256, sha(byHand), 'the list names that file, so the car checks what it gets against it');
    assert.equal(item.sourceSha256, sha(fs.readFileSync(path.join(dir, 'sources', ONE))));
    assert.ok(fs.existsSync(path.join(dir, 'sketches', 'g12-chicane.json')));
    assert.deepEqual(library.verify(dir, lines().out), []);
    assert.deepEqual(await library.build(dir, lines().out), { failed: 0, changed: false });
    assert.ok(fs.readFileSync(path.join(dir, 'themes', 'g12-chicane.idv7pkg')).equals(byHand));

    // one that holds something else (here an older version) is left as it is, and nothing is listed
    const other = copy(t, [ONE]);
    const doc = JSON.parse(zlib.gunzipSync(made.bytes).toString('utf8'));
    doc.version = '0.9.0';
    const older = zlib.gzipSync(Buffer.from(JSON.stringify(doc)));
    fs.mkdirSync(path.join(other, 'themes'));
    fs.writeFileSync(path.join(other, 'themes', 'g12-chicane.idv7pkg'), older);
    const refused = lines();
    assert.equal((await library.build(other, refused.out)).failed, 1);
    assert.match(refused.said.join('\n'), /REFUSED {2}g12-chicane\.idv7theme\n +themes\/g12-chicane\.idv7pkg is there already and does not hold what this theme file compiles to\./);
    assert.ok(fs.readFileSync(path.join(other, 'themes', 'g12-chicane.idv7pkg')).equals(older), 'not overwritten');
    assert.ok(!fs.existsSync(path.join(other, 'catalog.json')));
});

test('what is not a theme the car would take is refused with the reason, and nothing is listed', async t => {
    const dir = copy(t, [ONE]);
    await library.build(dir, lines().out);
    const good = fs.readFileSync(path.join(dir, 'catalog.json'));
    const put = (name, text) => fs.writeFileSync(path.join(dir, 'sources', name), text);
    put('not-a-theme.idv7theme', '{"hello": "there"}');
    put('plain-text.idv7theme', 'nothing like JSON');
    put('renamed.idv7theme', fs.readFileSync(path.join(dir, 'sources', ONE)));
    put('Bad Name.idv7theme', '{}');
    put('notes.txt', 'hello');
    put('compiled.idv7theme', JSON.stringify({ idv7pkg: 1 }));
    const said = lines();
    assert.equal(await library.check(dir, said.out), 6, said.said.join('\n'));
    const text = said.said.join('\n');
    assert.match(text, /REFUSED {2}Bad Name\.idv7theme\n +the file name must be the theme's id/);
    assert.match(text, /REFUSED {2}notes\.txt\n +only theme files \(\.idv7theme\) belong in sources\//);
    assert.match(text, /REFUSED {2}plain-text\.idv7theme\n +error file\.json: This is not a theme file from idv7lol Studio\./);
    assert.match(text, /REFUSED {2}not-a-theme\.idv7theme\n +error /);
    assert.match(text, /REFUSED {2}compiled\.idv7theme\n +error file\.package: This is a compiled theme already\./);
    assert.match(text, /REFUSED {2}renamed\.idv7theme\n +the theme's id is "g12-chicane" but the file is named "renamed\.idv7theme": name the file g12-chicane\.idv7theme/);
    assert.match(text, /OK {7}g12-chicane\.idv7theme {2}"Chicane"/);
    assert.match(text, /7 theme file\(s\), 6 refused/);
    // a build with a refused file writes no list: the one that was there stays
    const built = await library.build(dir, lines().out);
    assert.equal(built.failed, 6);
    assert.ok(fs.readFileSync(path.join(dir, 'catalog.json')).equals(good));
});

test('verify finds a package that was changed by hand and a theme file that is not listed, and notes a stray file', async t => {
    const dir = copy(t, [ONE]);
    await library.build(dir, lines().out);
    const file = path.join(dir, 'themes', 'g12-chicane.idv7pkg');
    const bytes = fs.readFileSync(file);
    bytes[bytes.length - 9] ^= 1;
    fs.writeFileSync(file, bytes);
    fs.writeFileSync(path.join(dir, 'themes', 'stray.idv7pkg'), 'x');
    fs.writeFileSync(path.join(dir, 'sketches', 'stray.json'), '{}');
    fs.copyFileSync(path.join(root, 'sources', 'g12-arrowhead-serif.idv7theme'), path.join(dir, 'sources', 'g12-arrowhead-serif.idv7theme'));
    const said = lines();
    const wrong = library.verify(dir, said.out).join('\n');
    assert.match(wrong, /g12-chicane\.idv7pkg is not the file the catalog names/);
    assert.match(wrong, /sources\/g12-arrowhead-serif\.idv7theme is not in the catalog/);
    assert.doesNotMatch(wrong, /stray/);
    const text = said.said.join('\n');
    assert.match(text, /NOTE {5}themes\/stray\.idv7pkg is not in the catalog/);
    assert.match(text, /NOTE {5}sketches\/stray\.json belongs to no theme of the catalog/);
    // a build does not overwrite the changed package: the catalog named another file
    const refused = lines();
    assert.equal((await library.build(dir, refused.out)).failed, 1);
    assert.match(refused.said.join('\n'), /REFUSED {2}g12-chicane\.idv7theme\n +themes\/g12-chicane\.idv7pkg is there already/);
    assert.ok(fs.readFileSync(file).equals(bytes));
});

test('signing: only with the key in the environment, checked against the public half, and left alone when good', async t => {
    const dir = copy(t, [ONE]);
    await library.build(dir, lines().out);
    const unsigned = fs.readFileSync(path.join(dir, 'catalog.json'));
    // no key and no public half: a library somebody added by hand. Nothing changes.
    assert.equal(sign(dir, '', lines().out), false);
    assert.ok(fs.readFileSync(path.join(dir, 'catalog.json')).equals(unsigned));
    assert.deepEqual(library.verify(dir, lines().out), []);
    // the library gets a key: its public half is a file, the other half only ever a value
    const mine = keys();
    const other = keys();
    fs.writeFileSync(path.join(dir, library.KEY_FILE), mine.open);
    assert.match(library.verify(dir, lines().out).join('\n'), /the catalog is not signed, and this library has a key/);
    assert.throws(() => sign(dir, '', lines().out), /LIBRARY_SIGNING_KEY is not set/);
    assert.throws(() => sign(dir, other.secret, lines().out), /is not the key of library-key\.pub\.pem: nothing was written/);
    assert.ok(fs.readFileSync(path.join(dir, 'catalog.json')).equals(unsigned));
    assert.equal(sign(dir, mine.secret, lines().out), true);
    const signed = catalog(dir);
    assert.ok(crypto.createVerify('SHA256').update(signed.text, 'utf8').verify(mine.open, Buffer.from(signed.sig, 'base64')), 'as the car app checks it');
    assert.equal(signed.text, JSON.parse(unsigned.toString()).body, 'the list itself is untouched');
    assert.deepEqual(library.verify(dir, lines().out), []);
    // signed already: not signed again (every signature differs, and a file that changes for nothing is a commit for nothing)
    const file = fs.readFileSync(path.join(dir, 'catalog.json'));
    assert.equal(sign(dir, mine.secret, lines().out), false);
    assert.equal(sign(dir, '', lines().out), false);
    assert.deepEqual(await library.build(dir, lines().out), { failed: 0, changed: false });
    assert.ok(fs.readFileSync(path.join(dir, 'catalog.json')).equals(file));
    // a list changed after it was signed no longer passes
    const env = JSON.parse(file.toString());
    env.body = env.body.replace('"Chicane"', '"Chicanery"');
    fs.writeFileSync(path.join(dir, 'catalog.json'), JSON.stringify(env));
    assert.match(library.verify(dir, lines().out).join('\n'), /the signature is not the one of library-key\.pub\.pem/);
    // and the key never reached a file
    for (const name of fs.readdirSync(dir)) {
        const one = path.join(dir, name);
        if (fs.statSync(one).isFile()) assert.ok(fs.readFileSync(one, 'utf8').indexOf(mine.secret.split('\n')[1]) < 0, name);
    }
});

test('a new key: the public half becomes a file, the private half only ever leaves by standard output, and never twice', async t => {
    const { spawnSync } = require('node:child_process');
    const dir = copy(t, [ONE]);
    await library.build(dir, lines().out);
    const run = () => spawnSync(process.execPath, [path.join(root, 'tools', 'new-key.cjs'), '--root', dir], { encoding: 'utf8' });
    const made = run();
    assert.equal(made.status, 0, made.stderr);
    // (the words are put together here so that this file does not look like it holds a key)
    const words = 'EC PRIVATE ' + 'KEY-----';
    assert.ok(made.stdout.startsWith('-----BEGIN ' + words + '\n') && made.stdout.endsWith('\n-----END ' + words + '\n'), 'a PEM private key and nothing else');
    assert.match(made.stderr, /library-key\.pub\.pem written/);
    assert.ok(made.stderr.indexOf(made.stdout.split('\n')[1]) < 0, 'what is said about it does not show it');
    const open = fs.readFileSync(path.join(dir, library.KEY_FILE), 'utf8');
    assert.match(open, /^-----BEGIN PUBLIC KEY-----\n/);
    // the pair belongs together: the list signed with one half passes the other, here and in the car app's way
    assert.equal(sign(dir, made.stdout, lines().out), true);
    assert.deepEqual(library.verify(dir, lines().out), []);
    const signed = catalog(dir);
    assert.ok(crypto.createVerify('SHA256').update(signed.text, 'utf8').verify(open, Buffer.from(signed.sig, 'base64')));
    // a library has one key
    const again = run();
    assert.equal(again.status, 1);
    assert.equal(again.stdout, '');
    assert.match(again.stderr, /is there already: this library has a key/);
    assert.equal(fs.readFileSync(path.join(dir, library.KEY_FILE), 'utf8'), open);
    // only the public half is in the folder
    for (const name of fs.readdirSync(dir)) {
        const one = path.join(dir, name);
        if (fs.statSync(one).isFile()) assert.ok(fs.readFileSync(one, 'utf8').indexOf('PRIVATE ' + 'KEY') < 0, name);
    }
});
