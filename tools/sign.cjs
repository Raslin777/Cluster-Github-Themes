'use strict';
// My Cluster theme library - signs the catalog
// Copyright (C) 2026 Raslin777
// SPDX-License-Identifier: GPL-3.0-or-later
//
//   node tools/sign.cjs [--root <folder>]
//
// Signs the text of catalog.json's list (its "body") with the library's private key and writes
// the signature into the same file. The key is read from the environment variable
// LIBRARY_SIGNING_KEY (a PEM text, ECDSA on the curve P-256) and from nowhere else: it is never a
// file of this repository. On GitHub it is a secret of the repository that only the step running
// this file is given.
//
// With no key in the environment nothing is signed and nothing is changed. That is how a library
// somebody added to the app by hand runs: the app marks it "nobody checked it" and reads its
// list without a signature.
//
// This file is short on purpose: it is all the code that ever sees the key. It reads one file,
// parses it as JSON and uses Node's own crypto. Nothing here asks a network.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const KEY_FILE = 'library-key.pub.pem';

function sign(root, pem, out) {
    const file = path.join(root, 'catalog.json');
    const env = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!env || typeof env.body !== 'string') throw new Error('catalog.json is no catalog');
    JSON.parse(env.body);
    const publicFile = path.join(root, KEY_FILE);
    const publicPem = fs.existsSync(publicFile) ? fs.readFileSync(publicFile, 'utf8') : '';
    const good = sig => { try { return !!sig && !!publicPem && crypto.createVerify('SHA256').update(env.body, 'utf8').verify(publicPem, Buffer.from(sig, 'base64')); } catch (e) { return false; } };
    if (!pem) {
        if (publicPem && !good(env.sig)) throw new Error('this library has a key (' + KEY_FILE + ') but LIBRARY_SIGNING_KEY is not set: the catalog cannot be signed');
        out(publicPem ? 'catalog.json: its signature is good already' : 'catalog.json: no key, left unsigned');
        return false;
    }
    // (an ECDSA signature is different every time: a catalog that is signed already is left as it is)
    if (good(env.sig)) { out('catalog.json: its signature is good already'); return false; }
    const sig = crypto.createSign('SHA256').update(env.body, 'utf8').sign(pem).toString('base64');
    if (publicPem && !good(sig)) throw new Error('LIBRARY_SIGNING_KEY is not the key of ' + KEY_FILE + ': nothing was written');
    fs.writeFileSync(file, JSON.stringify({ sig: sig, body: env.body }) + '\n');
    out('catalog.json: signed' + (publicPem ? ', and the signature passes ' + KEY_FILE : ' (no ' + KEY_FILE + ' here to check it with)'));
    return true;
}

module.exports = { sign, KEY_FILE };

if (require.main === module) {
    const args = process.argv.slice(2);
    const at = args.indexOf('--root');
    const root = at >= 0 ? path.resolve(args[at + 1]) : path.join(__dirname, '..');
    try { sign(root, process.env.LIBRARY_SIGNING_KEY || '', line => console.log(line)); } catch (e) { console.error((e && e.message) || e); process.exitCode = 1; }
}
