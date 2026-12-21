const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {test} = require('node:test');
const {verifyBuild} = require('./verify-build');

function fixture(t, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mac-setup-build-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const canonical = 'https://sourabhbajaj.com/mac-setup/python/';
  const folder = path.join(root, options.folder || 'python');
  fs.mkdirSync(folder);
  fs.writeFileSync(path.join(root, '.nojekyll'), '');
  fs.writeFileSync(path.join(root, 'sitemap.xml'), `<urlset><url><loc>${canonical}</loc></url></urlset>`);
  fs.writeFileSync(path.join(folder, 'index.html'),
    `<link rel="canonical" href="${options.canonical || canonical}">${options.extra || ''}`);
  return root;
}

test('accepts an indexable sitemap target with matching canonical and links', (t) => {
  assert.equal(verifyBuild(fixture(t, {extra: '<a href="/mac-setup/python/#install">Python</a>'})), 1);
});

test('rejects the deployed Python/python casing mismatch even on macOS', (t) => {
  assert.throws(() => verifyBuild(fixture(t, {folder: 'Python'})), /Missing or noncanonical/);
});

test('rejects a canonical pointing to another URL', (t) => {
  assert.throws(() => verifyBuild(fixture(t, {canonical: 'https://sourabhbajaj.com/mac-setup/Python/'})), /Canonical mismatch/);
});

test('rejects noindex pages in the sitemap', (t) => {
  assert.throws(() => verifyBuild(fixture(t, {extra: '<meta content="noindex, follow" name="robots">'})), /Noindex page/);
});

test('rejects broken internal links', (t) => {
  assert.throws(() => verifyBuild(fixture(t, {extra: '<a href="/mac-setup/Python/">Python</a>'})), /Broken internal link/);
});

test('rejects a CNAME that could redirect the GitHub Pages proxy origin', (t) => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, 'CNAME'), 'sourabhbajaj.com');
  assert.throws(() => verifyBuild(root), /CNAME must not redirect/);
});


test('checks unquoted attributes in minified Docusaurus HTML', (t) => {
  const root = fixture(t);
  const file = path.join(root, 'python/index.html');
  fs.writeFileSync(file, '<link rel=canonical href=https://sourabhbajaj.com/mac-setup/python/ />');
  assert.equal(verifyBuild(root), 1);
  fs.appendFileSync(file, '<meta property=robots content="noindex, follow"/>');
  assert.throws(() => verifyBuild(root), /Noindex page/);
});
