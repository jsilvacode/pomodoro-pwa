const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const origin = 'https://www.flowmodoro.cloud/';

test('sponsorship stays in guides and requires a localized HTTPS placement', () => {
  assert.ok(!read('index.html').includes('sponsorship.js'));
  const source = read('sponsorship.js').replace('const placements = {};', '');
  for (const lang of ['es', 'en', 'pt']) {
    assert.ok(read(lang + '/index.html').includes('../sponsorship.js'));
    const link = {href:'mailto:test@example.org'};
    const label = {};
    const slot = {querySelector: key => key === 'a' ? link : label};
    const document = {documentElement:{lang},querySelector: () => slot};
    const placements = {[lang]:{url:'http://example.org',text:'Example'}};
    vm.runInNewContext(source, {document, placements});
    assert.equal(link.href, 'mailto:test@example.org');
    placements[lang].url = 'https://example.org';
    vm.runInNewContext(source, {document, placements});
    assert.equal(link.href, 'https://example.org');
    assert.match(link.rel, /sponsored/);
    assert.ok(label.textContent);
  }
});

test('sitemap, canonicals and alternate guides agree', () => {
  const sitemap = read('sitemap.xml');
  const home = read('index.html');
  assert.equal(JSON.parse(home.match(/application\/ld\+json">([^<]+)/)[1]).url, origin);
  assert.ok(read('robots.txt').includes(`Sitemap: ${origin}sitemap.xml`));
  for (const route of ['', 'es/', 'en/', 'pt/']) {
    const page = read(route + 'index.html');
    assert.ok(sitemap.includes(`<loc>${origin}${route}</loc>`));
    assert.ok(page.includes(`rel="canonical" href="${origin}${route}"`));
    if (!route) continue;
    assert.ok(home.includes(`href="${route}"`));
    for (const lang of ['es', 'en', 'pt']) {
      assert.ok(page.includes(`hreflang="${lang}" href="${origin}${lang}/"`));
    }
    const result = { textContent: page.match(/<output[^>]*>([^<]+)/)[1] };
    const minutes = { valueAsNumber: 40, addEventListener(_, fn) { this.slide = fn; } };
    vm.runInNewContext(read('guide.js'), {
      document: { getElementById: id => ({ minutes, result })[id] },
      window: { addEventListener() {} }
    });
    for (const n of [5, 45, 120]) {
      minutes.valueAsNumber = n;
      minutes.slide();
      assert.deepEqual(result.value.match(/\d+/g).map(Number), [n, n / 5]);
    }
  }
});

test('guide navigation and HTTP errors cannot replace the offline timer', async () => {
  const handlers = {};
  const store = new Map([[origin + 'index.html', 'timer']]);
  const guide = { ok: true, headers: new Headers({'content-type':'text/html'}), clone: () => 'guide' };
  let response = guide;
  vm.runInNewContext(read('service-worker.js'), {
    self: { location: new URL(origin + 'service-worker.js'), addEventListener: (k, fn) => handlers[k] = fn },
    URL, Response, fetch: async () => { if (!response) throw Error('offline'); return response; },
    caches: { open: async () => ({put: (key, value) => store.set(key, value)}), match: key => store.get(key) }
  });
  function visit(route) {
    let promise;
    handlers.fetch({request: {url: origin + route, method:'GET', mode:'navigate'}, respondWith: p => promise = p});
    return promise;
  }
  await visit('es/?utm_source=test');
  response = {ok:false};
  await visit('');
  response = null;
  assert.equal(await visit('es/'), 'guide');
  assert.equal(await visit(''), 'timer');
});
