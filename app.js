
'use strict';

const $ = id => document.getElementById(id),
    enc = new TextEncoder(),
    dec = new TextDecoder();

let auth = null, posts = [], editing = null,
    photos = [], busy = false, base = '', docs = {};

const AUTH_KEY = 'mobilni-automehanicar-admin-auth-v1';

const status = s => $('status').textContent = s;

const b64 = bytes => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 8192)
        s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
};

const un64 = s => dec.decode(
    Uint8Array.from(atob(s), c => c.charCodeAt(0))
);

// Čuvanje i učitavanje prijave

function forgetAuth() {
    try {
        localStorage.removeItem(AUTH_KEY);
        return true;
    } catch {
        return false;
    }
}

function loadAuth() {
    try {
        const a = JSON.parse(localStorage.getItem(AUTH_KEY));

        return a && ['owner', 'repo', 'branch', 'token'].every(
            k => typeof a[k] === 'string' && a[k].trim()
        ) ? a : null;
    } catch {
        return null;
    }
}

// GitHub API

async function api(path, method = 'GET', body) {
    const r = await fetch('https://api.github.com' + path, {
        method,
        headers: {
            Authorization: 'Bearer ' + auth.token,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            ...(body ? {'Content-Type': 'application/json'} : {})
        },
        body: body ? JSON.stringify(body) : undefined
    });

    if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw Error(`${r.status}: ${e.message || r.statusText}`);
    }

    return r.json();
}

const endpoint = p =>
    `/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(auth.repo)}${p}`;

const ref = () => api(endpoint(
    '/git/ref/heads/' +
    auth.branch.split('/').map(encodeURIComponent).join('/')
));

async function read(path, sha) {
    const f = await api(endpoint(
        '/contents/' + path + '?ref=' + encodeURIComponent(sha)
    ));
    return un64(f.content);
}

function parse(html) {
    return new DOMParser().parseFromString(html, 'text/html');
}

function extract(d) {
    return [...d.querySelectorAll('#workgrid .work')].map((w, i) => {
        const tag = w.querySelector('.worktag').textContent
            .match(/(\d{2})\.(\d{2})\.(\d{4})/);

        return {
            id: w.dataset.id || 'old-' + i,
            title: w.querySelector('h3').textContent,
            category: w.dataset.category,
            date: tag ? `${tag[3]}-${tag[2]}-${tag[1]}` : '',
            description: w.querySelector('.posttext').textContent,
            photos: [...w.querySelectorAll('.postphotos a')]
                .map(a => a.getAttribute('href'))
        };
    });
}

function drawList() {
    const q = $('search').value.toLowerCase();

    $('count').textContent = posts.length + ' radova';

    $('list').replaceChildren(
        ...posts.filter(p => p.title.toLowerCase().includes(q)).map(p => {
            const b = document.createElement('button');

            b.textContent = p.title + ' · ' + p.date;
            b.className = p.id === editing ? 'active' : '';

            b.onclick = () => {
                if (!busy) open(p);
            };

            return b;
        })
    );
}

function open(p) {
    editing = p?.id || null;

    $('heading').textContent = p ? 'Izmena rada' : 'Novi rad';
    $('title').value = p?.title || '';
    $('category').value = p?.category || 'Intervencije';
    $('date').value = p?.date || new Date().toLocaleDateString('sv-SE');
    $('description').value = p?.description || '';

    photos = (p?.photos || []).map(path => ({path}));

    $('remove').hidden = !p;

    drawPhotos();
    drawList();
}

function drawPhotos() {
    $('photos').replaceChildren(...photos.map((p, i) => {
        const a = document.createElement('article'),
            im = document.createElement('img'),
            bar = document.createElement('div');

        im.src = p.preview ||
            `https://raw.githubusercontent.com/${auth.owner}/${auth.repo}/${base}/${p.path}`;

        im.alt = i === 0 ? 'Naslovna' : 'Fotografija';

        a.append(im, bar);

        for (const [label, fn] of [
            ['←', () => {
                if (i > 0)
                    [photos[i - 1], photos[i]] = [photos[i], photos[i - 1]];
            }],
            ['→', () => {
                if (i < photos.length - 1)
                    [photos[i + 1], photos[i]] = [photos[i], photos[i + 1]];
            }],
            ['×', () => photos.splice(i, 1)]
        ]) {
            const b = document.createElement('button');

            b.type = 'button';
            b.textContent = label;

            b.onclick = () => {
                if (!busy) {
                    fn();
                    drawPhotos();
                }
            };

            bar.append(b);
        }

        return a;
    }));
}

async function compress(file) {
    const bitmap = await createImageBitmap(file),
        scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)),
        c = document.createElement('canvas');

    c.width = Math.max(1, Math.round(bitmap.width * scale));
    c.height = Math.max(1, Math.round(bitmap.height * scale));

    c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);

    bitmap.close();

    const blob = await new Promise(resolve =>
        c.toBlob(resolve, 'image/webp', .82)
    );

    if (!blob || blob.type !== 'image/webp')
        throw Error('Pregledač ne podržava WebP kompresiju.');

    return {
        path: 'media/' + crypto.randomUUID() + '.webp',
        content: b64(new Uint8Array(await blob.arrayBuffer())),
        preview: URL.createObjectURL(blob)
    };
}

function lock(v) {
    busy = v;

    document.querySelectorAll('button,input,select,textarea')
        .forEach(e => e.disabled = v);
}

// Povezivanje i pamćenje prijave

async function connect(credentials, remember) {
    auth = credentials;

    lock(true);
    status('Povezivanje sa GitHubom…');

    try {
        base = (await ref()).object.sha;

        const [g, h] = await Promise.all([
            read('galerija.html', base),
            read('index.html', base)
        ]);

        docs = {
            gallery: parse(g),
            home: parse(h)
        };

        posts = extract(docs.gallery);

        open();

        $('login').hidden = true;
        $('dashboard').hidden = false;

        let saved = true;

        if (remember) {
            try {
                localStorage.setItem(
                    AUTH_KEY,
                    JSON.stringify(credentials)
                );
            } catch {
                saved = false;
            }
        } else {
            saved = forgetAuth();
        }

        status(saved
            ? 'Povezano.'
            : 'Povezano, ali nije moguće promeniti sačuvanu prijavu u pregledaču.'
        );

    } catch (e) {
        auth = null;

        $('login').hidden = false;
        $('dashboard').hidden = true;

        if (/^401:/.test(e.message)) {
            forgetAuth();
            status('Token nije važeći ili je istekao. Unesi novi token.');
        } else {
            status('Povezivanje nije uspelo: ' + e.message);
        }

    } finally {
        lock(false);
    }
}

$('connect').onsubmit = e => {
    e.preventDefault();

    const credentials = {
        owner: $('owner').value.trim(),
        repo: $('repo').value.trim(),
        branch: $('branch').value.trim(),
        token: $('token').value.trim()
    };

    $('token').value = '';

    connect(credentials, $('remember').checked);
};

// Kontrole admin panela

$('new').onclick = () => open();

$('search').oninput = drawList;

// Odjava i brisanje sačuvanih podataka

$('logout').onclick = () => {
    if (forgetAuth()) {
        auth = null;
        location.reload();
    } else {
        auth = null;

        $('dashboard').hidden = true;
        $('login').hidden = false;

        status('Odjavljeno, ali pregledač nije dozvolio brisanje sačuvanih podataka. Obriši podatke sajta u podešavanjima pregledača.');
    }
};

$('files').onchange = async e => {
    const files = [...e.target.files];

    lock(true);

    try {
        for (const f of files)
            photos.push(await compress(f));

        drawPhotos();

        status('Fotografije spremne za objavu.');

    } catch (e) {
        status(e.message);
    } finally {
        lock(false);
        $('files').value = '';
    }
};

function card(d, p) {
    const el = (tag, cls, txt) => {
        const x = d.createElement(tag);

        if (cls) x.className = cls;
        if (txt !== undefined) x.textContent = txt;

        return x;
    };

    const a = el('article', 'work');

    a.dataset.category = p.category;
    a.dataset.id = p.id;

    const photo = (path, cls, i) => {
        const l = el('a', cls),
            im = el('img');

        l.setAttribute('href', path);
        im.setAttribute('src', path);

        im.alt = p.title + ' – fotografija ' + (i + 1);
        im.loading = 'lazy';

        l.append(im);

        return l;
    };

    a.append(photo(p.photos[0], 'cover', 0));

    const body = el('div', 'workbody'),
        det = el('details'),
        grid = el('div', 'postphotos');

    body.append(
        el('span', 'worktag',
            p.category + ' · ' +
            p.date.split('-').reverse().join('.') + '.'
        ),
        el('h3', '', p.title)
    );

    det.append(
        el('summary', '',
            'Detalji i fotografije (' + p.photos.length + ')'
        ),
        el('p', 'posttext', p.description)
    );

    p.photos.forEach((path, i) =>
        grid.append(photo(path, '', i))
    );

    det.append(grid);
    body.append(det);
    a.append(body);

    return a;
}

// Objavljivanje na GitHubu

async function publish(next, uploads) {
    lock(true);

    try {
        status('Priprema objave…');

        if ((await ref()).object.sha !== base)
            throw Error('Repozitorijum je promenjen. Ponovo se prijavi pre objavljivanja.');

        const commit = await api(endpoint('/git/commits/' + base));

        const g = docs.gallery,
            h = docs.home;

        g.querySelector('#workgrid').replaceChildren(
            ...next.map(p => card(g, p))
        );

        g.querySelector('#workcount').textContent =
            next.length + ' radova';

        h.querySelector('.workgrid').replaceChildren(
            ...next.slice(0, 3).map(p => card(h, p))
        );

        const entries = [
            ...uploads.map(p => ({
                path: p.path,
                content: p.content
            })),

            ...[[g, 'galerija.html'], [h, 'index.html']]
                .map(([d, path]) => ({
                    path,
                    content: b64(enc.encode(
                        '<!doctype html>\n' +
                        d.documentElement.outerHTML
                    ))
                }))
        ];

        const tree = [];

        for (const [i, p] of entries.entries()) {
            status(`Otpremanje ${i + 1}/${entries.length}…`);

            const blob = await api(
                endpoint('/git/blobs'),
                'POST',
                {
                    content: p.content,
                    encoding: 'base64'
                }
            );

            tree.push({
                path: p.path,
                mode: '100644',
                type: 'blob',
                sha: blob.sha
            });
        }

        const t = await api(
            endpoint('/git/trees'),
            'POST',
            {
                base_tree: commit.tree.sha,
                tree
            }
        );

        const c = await api(
            endpoint('/git/commits'),
            'POST',
            {
                message: 'CMS: ažuriranje radova',
                tree: t.sha,
                parents: [base]
            }
        );

        await api(
            endpoint(
                '/git/refs/heads/' +
                auth.branch.split('/').map(encodeURIComponent).join('/')
            ),
            'PATCH',
            {
                sha: c.sha,
                force: false
            }
        );

        base = c.sha;
        posts = next;

        open();

        status('Objavljeno na GitHubu. GitHub Pages će prikazati izmene nakon uspešnog deploy-a.');

    } catch (e) {
        status('Objava nije završena: ' + e.message);

    } finally {
        lock(false);
    }
}

$('edit').onsubmit = e => {
    e.preventDefault();

    if (busy) return;

    if (!photos.length) {
        status('Dodaj najmanje jednu fotografiju.');
        return;
    }

    const p = {
        id: editing || crypto.randomUUID(),
        title: $('title').value.trim(),
        category: $('category').value,
        date: $('date').value,
        description: $('description').value.trim(),
        photos: photos.map(p => p.path)
    };

    if (!p.title || !p.description) return;

    publish(
        [p, ...posts.filter(x => x.id !== p.id)]
            .sort((a, b) => b.date.localeCompare(a.date)),
        photos.filter(p => p.content)
    );
};

$('remove').onclick = () => {
    if (editing && confirm(
        'Ukloniti ovaj rad sa sajta? Fotografije ostaju u repozitorijumu.'
    )) {
        publish(posts.filter(p => p.id !== editing), []);
    }
};

// Automatsko povezivanje prilikom otvaranja aplikacije

const cachedAuth = loadAuth();

if (cachedAuth) {
    for (const k of ['owner', 'repo', 'branch']) {
        $(k).value = cachedAuth[k];
    }

    $('remember').checked = true;

    connect(cachedAuth, true);
}
