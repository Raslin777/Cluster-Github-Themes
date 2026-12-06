'use strict';
// My Cluster theme library - the gallery page
// Copyright (C) 2026 Raslin777
// SPDX-License-Identifier: GPL-3.0-or-later
//
// Reads the same catalog.json the car app reads, draws a rough picture of each theme and hands
// out its files after checking them against the list. Everything it shows from the list is put
// on the page as text, never as HTML: a theme's name is what somebody typed.
(function () {
  const W = 1920;
  const H = 720;
  const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
  const HEX = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/;
  const SHA = /^[0-9a-f]{64}$/;

  const $ = (sel) => document.querySelector(sel);
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  const size = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

  /* ---------- where the library is ---------- */

  // On <owner>.github.io/<repository>/ the files are read from the repository itself, where they
  // are current within minutes of a change; anywhere else from next to this page. A library on
  // an address of its own names itself in the page's <meta name="library">.
  function place() {
    const meta = document.querySelector('meta[name="library"]');
    const named = meta && /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(meta.content) ? meta.content : '';
    const host = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname);
    const first = location.pathname.split('/').filter(Boolean)[0];
    const repo = named || (host && first && !/\.html?$/i.test(first) ? host[1] + '/' + first : '');
    const local = /^(localhost|127\.0\.0\.1|\[::1\])?$/.test(location.hostname);
    const bases = [];
    if (repo && !local) bases.push('https://raw.githubusercontent.com/' + repo + '/HEAD/');
    bases.push('');
    return { repo: repo, web: repo ? 'https://github.com/' + repo : '', bases: bases };
  }
  const here = place();

  async function get(path, bytes) {
    let last = new Error('nothing to ask');
    for (const base of here.bases) {
      try {
        const res = await fetch(base + path, { cache: 'no-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return bytes ? new Uint8Array(await res.arrayBuffer()) : await res.text();
      } catch (e) {
        last = e;
      }
    }
    throw last;
  }

  /* ---------- the list ---------- */

  function readCatalog(text) {
    const env = JSON.parse(text);
    if (!env || typeof env.body !== 'string') throw new Error('this is no theme list');
    const body = JSON.parse(env.body);
    if (!body || body.v !== 1 || !Array.isArray(body.themes)) throw new Error('this is no theme list');
    const themes = body.themes.filter(
      (t) =>
        t &&
        ID.test(t.id) &&
        typeof t.name === 'string' &&
        t.path === 'themes/' + t.id + '.idv7pkg' &&
        SHA.test(t.sha256) &&
        typeof t.size === 'number',
    );
    return { sig: typeof env.sig === 'string' ? env.sig : '', text: env.body, seq: body.seq, themes: themes };
  }

  // Whether the list carries the signature of the library's own key (library-key.pub.pem):
  // 'good', 'bad', 'none' (not signed, and no key here) or 'unchecked' (signed, no key here).
  async function signature(cat) {
    let pem;
    try {
      pem = await get('library-key.pub.pem');
    } catch (e) {
      return cat.sig ? 'unchecked' : 'none';
    }
    if (!/BEGIN PUBLIC KEY/.test(pem)) return cat.sig ? 'unchecked' : 'none';
    if (!cat.sig) return 'bad';
    try {
      const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
      const der = b64(pem.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, ''));
      const key = await crypto.subtle.importKey('spki', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      // the list's signature is DER (two numbers, each with its length); the browser wants them
      // as two blocks of 32 bytes
      const sig = b64(cat.sig);
      const part = (at) => {
        if (sig[at] !== 2) throw new Error('not a signature');
        let n = sig.slice(at + 2, at + 2 + sig[at + 1]);
        while (n.length > 32 && n[0] === 0) n = n.slice(1);
        if (n.length > 32) throw new Error('not a signature');
        const out = new Uint8Array(32);
        out.set(n, 32 - n.length);
        return { bytes: out, next: at + 2 + sig[at + 1] };
      };
      if (sig[0] !== 0x30) throw new Error('not a signature');
      const r = part(2);
      const s = part(r.next);
      const raw = new Uint8Array(64);
      raw.set(r.bytes, 0);
      raw.set(s.bytes, 32);
      const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, raw, new TextEncoder().encode(cat.text));
      return ok ? 'good' : 'bad';
    } catch (e) {
      return 'bad';
    }
  }

  /* ---------- the rough picture of a theme ---------- */

  const num = (...v) => v.every((x) => typeof x === 'number' && isFinite(x));

  function rounded(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // `sketch`: { background, colors, shapes } (a file of sketches/, or a theme of the list with
  // its `preview` as the shapes). The shapes are in the cluster's own 1920 x 720.
  function draw(canvas, sketch) {
    const css = canvas.clientWidth || 480;
    const w = Math.round(css * Math.min(window.devicePixelRatio || 1, 2));
    const h = Math.round((w * H) / W);
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    const k = w / W;
    const pal = sketch.colors && typeof sketch.colors === 'object' ? sketch.colors : {};
    const col = (c) => {
      if (typeof c === 'string' && c[0] === '$') c = pal[c.slice(1)];
      return typeof c === 'string' && HEX.test(c) ? c : '#808080';
    };
    g.fillStyle = !sketch.background || sketch.background === 'transparent' ? '#000000' : col(sketch.background);
    g.fillRect(0, 0, w, h);
    const shapes = Array.isArray(sketch.shapes) ? sketch.shapes : [];
    // angles of the list run clockwise from 12 o'clock, in degrees
    const rad = (deg) => ((deg - 90) * Math.PI) / 180;
    for (const p of shapes) {
      if (!Array.isArray(p)) continue;
      switch (p[0]) {
        case 'r':
          if (!num(p[1], p[2], p[3], p[4], p[5])) break;
          g.fillStyle = col(p[6]);
          if (p[5] * k >= 1) {
            rounded(g, p[1] * k, p[2] * k, p[3] * k, p[4] * k, p[5] * k);
            g.fill();
          } else g.fillRect(p[1] * k, p[2] * k, Math.max(1, p[3] * k), Math.max(1, p[4] * k));
          break;
        case 'o': {
          if (!num(p[1], p[2], p[3], p[4], p[5], p[6])) break;
          const line = Math.max(1, p[6] * k);
          g.strokeStyle = col(p[7]);
          g.lineWidth = line;
          rounded(g, p[1] * k + line / 2, p[2] * k + line / 2, p[3] * k - line, p[4] * k - line, p[5] * k - line / 2);
          g.stroke();
          break;
        }
        case 'c':
          if (!num(p[1], p[2], p[3])) break;
          g.fillStyle = col(p[4]);
          g.beginPath();
          g.arc(p[1] * k, p[2] * k, Math.max(1, p[3] * k), 0, Math.PI * 2);
          g.fill();
          break;
        case 'a': {
          if (!num(p[1], p[2], p[3], p[4], p[5], p[6])) break;
          const r1 = p[4] * k;
          const r0 = Math.max(0, Math.min(p[3] * k, r1 - 1.5));
          const span = Math.min(360, p[6] - p[5]);
          if (span <= 0 || r1 <= 0) break;
          g.fillStyle = col(p[7]);
          g.beginPath();
          if (span >= 360) {
            g.arc(p[1] * k, p[2] * k, r1, 0, Math.PI * 2);
            g.arc(p[1] * k, p[2] * k, r0, 0, Math.PI * 2, true);
          } else {
            g.arc(p[1] * k, p[2] * k, r1, rad(p[5]), rad(p[5] + span));
            g.arc(p[1] * k, p[2] * k, r0, rad(p[5] + span), rad(p[5]), true);
            g.closePath();
          }
          g.fill('evenodd');
          break;
        }
        case 'l':
          if (!num(p[1], p[2], p[3], p[4], p[5])) break;
          g.strokeStyle = col(p[6]);
          g.lineWidth = Math.max(1, p[5] * k);
          g.beginPath();
          g.moveTo(p[1] * k, p[2] * k);
          g.lineTo(p[3] * k, p[4] * k);
          g.stroke();
          break;
        case 'm': {
          // a tile of a picture, on whole pixels so that neighbours leave no seam
          if (!num(p[1], p[2], p[3], p[4])) break;
          const x0 = Math.floor(p[1] * k);
          const y0 = Math.floor(p[2] * k);
          g.fillStyle = col(p[5]);
          g.fillRect(x0, y0, Math.ceil((p[1] + p[3]) * k) - x0, Math.ceil((p[2] + p[4]) * k) - y0);
          break;
        }
        case 't': {
          if (!num(p[2], p[3], p[4])) break;
          const px = p[4] * k;
          if (px < 6) break;
          g.fillStyle = col(p[5]);
          g.font = (p[7] ? '700 ' : '500 ') + px + 'px system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
          g.textAlign = p[6] === 1 ? 'center' : p[6] === 2 ? 'right' : 'left';
          g.textBaseline = 'alphabetic';
          g.fillText(String(p[1]).slice(0, 40), p[2] * k, p[3] * k + px * 0.36);
          break;
        }
        default:
          break;
      }
    }
  }

  const sketches = {};
  // The fuller sketch of a theme (with its pictures as tiles), once; the list's small one until then.
  function fuller(theme) {
    if (!sketches[theme.id]) {
      sketches[theme.id] = get('sketches/' + theme.id + '.json')
        .then((text) => {
          const s = JSON.parse(text);
          if (!s || !Array.isArray(s.shapes)) throw new Error('no sketch');
          return s;
        })
        .catch(() => null);
    }
    return sketches[theme.id];
  }
  const small = (theme) => ({ background: theme.background, colors: theme.colors, shapes: theme.preview });

  function picture(theme) {
    const canvas = el('canvas', 'shot');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'A rough picture of the theme ' + theme.name);
    let shown = null;
    const paint = () => draw(canvas, shown || small(theme));
    const start = () => {
      paint();
      fuller(theme).then((s) => {
        if (s) {
          shown = s;
          paint();
        }
      });
    };
    return { canvas: canvas, start: start, paint: paint };
  }

  /* ---------- a file, checked against the list before it is saved ---------- */

  async function save(path, sha, name, say) {
    say('Getting ' + name + ' ...', '');
    try {
      const bytes = await get(path, true);
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const hex = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
      if (hex !== sha) return say('Not saved: this is not the file the list names (its checksum is another).', 'bad');
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
      const a = el('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return say('Saved ' + name + ' (' + size(bytes.length) + '). Its checksum is the one in the list.', 'good');
    } catch (e) {
      return say('Could not get ' + name + ': ' + ((e && e.message) || e), 'bad');
    }
  }

  /* ---------- the page ---------- */

  const watcher =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              watcher.unobserve(entry.target);
              if (entry.target.startPicture) entry.target.startPicture();
            });
          },
          { rootMargin: '300px' },
        )
      : null;

  function card(theme) {
    const node = el('article', 'card');
    const open = el('button', 'open');
    open.type = 'button';
    open.setAttribute('aria-label', 'More about ' + theme.name);
    const pic = picture(theme);
    open.appendChild(pic.canvas);
    node.appendChild(open);
    node.appendChild(el('h3', '', theme.name));
    node.appendChild(el('p', 'by', (theme.author ? 'by ' + theme.author + '  ·  ' : '') + 'version ' + (theme.version || '?')));
    node.appendChild(el('p', 'facts', (theme.layers || 0) + ' layers  ·  ' + size(theme.size)));
    open.addEventListener('click', () => detail(theme));
    node.startPicture = pic.start;
    node.repaint = pic.paint;
    if (watcher) watcher.observe(node);
    else setTimeout(pic.start, 0);
    return node;
  }

  function detail(theme) {
    const box = $('#detail');
    const body = $('#detail-body');
    body.textContent = '';
    const pic = picture(theme);
    pic.canvas.className = 'shot big';
    body.appendChild(pic.canvas);
    body.appendChild(el('h2', '', theme.name));
    body.appendChild(el('p', 'by', (theme.author ? 'by ' + theme.author + '  ·  ' : '') + 'version ' + (theme.version || '?')));
    const about = el('p', 'about', theme.description || '');
    body.appendChild(about);
    // the list carries the start of what the maker wrote; the theme's sketch has all of it
    fuller(theme).then((s) => {
      if (s && typeof s.description === 'string' && s.description.length > about.textContent.length) about.textContent = s.description.slice(0, 2000);
    });

    const colours = el('div', 'swatches');
    Object.keys(theme.colors || {})
      .slice(0, 24)
      .forEach((key) => {
        if (!HEX.test(theme.colors[key])) return;
        const dot = el('span', 'swatch');
        dot.style.background = theme.colors[key];
        dot.title = key + ' ' + theme.colors[key];
        colours.appendChild(dot);
      });
    if (colours.childNodes.length) body.appendChild(colours);

    const facts = el('dl', 'sheet');
    const fact = (name, value, cls) => {
      facts.appendChild(el('dt', '', name));
      facts.appendChild(el('dd', cls || '', value));
    };
    fact('Name in the car', theme.id);
    fact('Layers', String(theme.layers || 0));
    fact('Size in the car', size(theme.size) + ' (' + theme.size + ' bytes)');
    fact('Checksum (SHA-256)', theme.sha256, 'mono');
    body.appendChild(facts);

    const note = el('p', 'note', 'My Cluster installs a theme by itself, from its Themes tab. The files are here for looking at a theme or changing it.');
    body.appendChild(note);

    const status = el('p', 'status');
    status.setAttribute('role', 'status');
    const say = (text, kind) => {
      status.textContent = text;
      status.className = 'status ' + (kind || '');
    };
    const buttons = el('div', 'buttons');
    if (typeof theme.source === 'string' && theme.source === 'sources/' + theme.id + '.idv7theme' && SHA.test(theme.sourceSha256)) {
      const source = el('button', 'primary', 'Theme file for idv7lol Studio');
      source.type = 'button';
      source.addEventListener('click', () => save(theme.source, theme.sourceSha256, theme.id + '.idv7theme', say));
      buttons.appendChild(source);
    }
    const compiled = el('button', '', 'Compiled theme (.idv7pkg)');
    compiled.type = 'button';
    compiled.addEventListener('click', () => save(theme.path, theme.sha256, theme.id + '.idv7pkg', say));
    buttons.appendChild(compiled);
    body.appendChild(buttons);
    body.appendChild(status);

    if (typeof box.showModal === 'function') box.showModal();
    else box.setAttribute('open', '');
    pic.start();
  }

  function listed(cat, filter) {
    const grid = $('#grid');
    grid.textContent = '';
    const words = filter.trim().toLowerCase();
    const shown = cat.themes.filter((t) => !words || (t.name + ' ' + (t.author || '') + ' ' + t.id).toLowerCase().indexOf(words) >= 0);
    shown.forEach((theme) => grid.appendChild(card(theme)));
    $('#empty').hidden = shown.length > 0;
    $('#empty').textContent = cat.themes.length ? 'No theme with that in its name.' : 'This library has no themes yet.';
  }

  async function start() {
    // what the page can say only when it knows which repository it belongs to
    document.querySelectorAll('[data-repo]').forEach((node) => {
      node.textContent = here.repo || 'owner/repository';
    });
    // a copy of the library is headed by its own repository's name
    if (here.repo) {
      const name = here.repo.split('/')[1];
      document.querySelectorAll('[data-repo-name]').forEach((node) => {
        node.textContent = name;
      });
      document.title = name;
    }
    document.querySelectorAll('a[data-web]').forEach((node) => {
      if (here.web) node.href = here.web + node.getAttribute('data-web');
      else node.removeAttribute('href');
    });
    document.querySelectorAll('[data-needs-repo]').forEach((node) => {
      node.hidden = !here.web;
    });
    document.querySelectorAll('[data-without-repo]').forEach((node) => {
      node.hidden = !!here.web;
    });

    const close = $('#detail-close');
    close.addEventListener('click', () => {
      const box = $('#detail');
      if (typeof box.close === 'function') box.close();
      else box.removeAttribute('open');
    });
    $('#detail').addEventListener('click', (e) => {
      if (e.target === $('#detail') && typeof e.target.close === 'function') e.target.close();
    });

    const state = $('#state');
    let cat;
    try {
      cat = readCatalog(await get('catalog.json'));
    } catch (e) {
      state.textContent = 'The list of themes could not be read (' + ((e && e.message) || e) + '). Try again in a minute.';
      state.className = 'state bad';
      return;
    }
    const count = cat.themes.length + (cat.themes.length === 1 ? ' theme' : ' themes');
    state.textContent = count;
    const search = $('#search');
    search.hidden = cat.themes.length < 9;
    search.addEventListener('input', () => listed(cat, search.value));
    listed(cat, '');

    let repaint = 0;
    window.addEventListener('resize', () => {
      clearTimeout(repaint);
      repaint = setTimeout(() => {
        document.querySelectorAll('.card').forEach((node) => node.repaint && node.repaint());
      }, 150);
    });

    const sig = await signature(cat);
    const words = {
      good: 'the list is signed with this library\'s key',
      bad: 'the list does NOT carry the signature of this library\'s key',
      none: 'the list is not signed (a library without a key)',
      unchecked: 'the list is signed, and there is no key here to check it with',
    };
    state.textContent = count + '  ·  ' + words[sig];
    state.className = 'state ' + (sig === 'good' ? 'good' : sig === 'bad' ? 'bad' : '');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
