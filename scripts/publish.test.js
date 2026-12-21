const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {test} = require('node:test');

function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, {cwd, env, encoding: 'utf8'});
  assert.equal(result.status, 0, `${command} ${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
  return result.stdout.trim();
}

test('publishing replaces legacy casing and stale files without switching the source branch', (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mac-setup-publish-'));
  t.after(() => fs.rmSync(temp, {recursive: true, force: true}));
  const source = path.join(temp, 'source');
  const remote = path.join(temp, 'remote.git');
  const bin = path.join(temp, 'bin');
  fs.mkdirSync(source);
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'yarn'), '#!/bin/sh\nexit 0\n', {mode: 0o755});
  const env = {...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, TMPDIR: temp};
  const git = (...args) => run('git', args, source, env);
  run('git', ['init', '--bare', remote], temp, env);
  git('init', '-b', 'main');
  git('config', 'user.name', 'Deployment test');
  git('config', 'user.email', 'deployment@example.test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.ignorecase', 'true');
  git('remote', 'add', 'origin', remote);
  fs.mkdirSync(path.join(source, 'scripts'));
  for (const file of ['publish_docusaurus.sh', 'verify-build.js']) {
    fs.copyFileSync(path.join(__dirname, file), path.join(source, 'scripts', file));
  }
  fs.writeFileSync(path.join(source, 'package.json'), '{}');
  fs.writeFileSync(path.join(source, '.gitignore'), 'build/\n');
  git('add', '.');
  git('commit', '-m', 'Source');
  const sourceHead = git('rev-parse', 'HEAD');
  git('checkout', '--orphan', 'gh-pages');
  git('rm', '-rf', '.');
  fs.mkdirSync(path.join(source, 'Python'));
  fs.writeFileSync(path.join(source, 'Python/index.html'), 'Old guide');
  fs.writeFileSync(path.join(source, 'CNAME'), 'sourabhbajaj.com');
  git('add', '.');
  git('commit', '-m', 'Legacy deployment');
  git('push', 'origin', 'gh-pages');
  const oldDeployment = git('rev-parse', 'HEAD');
  git('checkout', 'main');

  const build = path.join(source, 'build');
  fs.mkdirSync(path.join(build, 'python'), {recursive: true});
  const url = 'https://sourabhbajaj.com/mac-setup/python/';
  fs.writeFileSync(path.join(build, '.nojekyll'), '');
  fs.writeFileSync(path.join(build, 'sitemap.xml'), `<urlset><url><loc>${url}</loc></url></urlset>`);
  fs.writeFileSync(path.join(build, 'python/index.html'), `<link rel=canonical href=${url} />`);

  run('bash', ['scripts/publish_docusaurus.sh', '--dry-run'], source, env);
  assert.equal(git('rev-parse', 'origin/gh-pages'), oldDeployment);
  run('bash', ['scripts/publish_docusaurus.sh'], source, env);
  git('fetch', 'origin', 'gh-pages');
  assert.equal(git('ls-tree', '-r', '--name-only', 'origin/gh-pages'),
    '.nojekyll\npython/index.html\nsitemap.xml');
  assert.equal(git('branch', '--show-current'), 'main');
  assert.equal(git('rev-parse', 'HEAD'), sourceHead);
  assert.equal(git('status', '--porcelain'), '');

  const deployedHead = git('rev-parse', 'origin/gh-pages');
  run('bash', ['scripts/publish_docusaurus.sh'], source, env);
  git('fetch', 'origin', 'gh-pages');
  assert.equal(git('rev-parse', 'origin/gh-pages'), deployedHead);
});
