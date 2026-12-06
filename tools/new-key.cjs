'use strict';
// My Cluster theme library - makes the library's signing key
// Copyright (C) 2026 Raslin777
// SPDX-License-Identifier: GPL-3.0-or-later
//
//   node tools/new-key.cjs | gh secret set LIBRARY_SIGNING_KEY
//
// Makes a new key pair (ECDSA on the curve P-256). The public half is written to
// library-key.pub.pem, which belongs in the repository. The private half is written to standard
// output and to nowhere else, so that it goes straight into the command that stores it as the
// repository's secret. It is never shown: run without a pipe, this refuses.
//
// A library has one key. This refuses when library-key.pub.pem is there already, because a car
// app that was built with the old public half would stop taking the library's list.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const KEY_FILE = 'library-key.pub.pem';

// Writes the public half into `root` and gives the private half as PEM text.
function newKey(root) {
    const file = path.join(root, KEY_FILE);
    if (fs.existsSync(file)) throw new Error(KEY_FILE + ' is there already: this library has a key. Nothing was made.');
    const pair = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    fs.writeFileSync(file, pair.publicKey.export({ type: 'spki', format: 'pem' }), { flag: 'wx' });
    return pair.privateKey.export({ type: 'sec1', format: 'pem' });
}

module.exports = { newKey, KEY_FILE };

if (require.main === module) {
    const args = process.argv.slice(2);
    const at = args.indexOf('--root');
    const root = at >= 0 ? path.resolve(args[at + 1]) : path.join(__dirname, '..');
    if (process.stdout.isTTY) {
        console.error('This writes the private key to standard output. Pipe it into the command that stores it, for example:');
        console.error('  node tools/new-key.cjs | gh secret set LIBRARY_SIGNING_KEY');
        process.exitCode = 2;
    } else {
        try {
            process.stdout.write(newKey(root));
            console.error(KEY_FILE + ' written. Commit it. The private half went to standard output only.');
        } catch (e) { console.error((e && e.message) || e); process.exitCode = 1; }
    }
}
