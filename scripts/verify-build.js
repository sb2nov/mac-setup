#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

// Docusaurus minifies HTML and can emit attributes without quotes.
function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`));
  return (match?.[1] ?? match?.[2] ?? match?.[3])?.replaceAll('&amp;', '&');
}

// Check path components explicitly: existsSync alone misses casing bugs on macOS.
function exactFile(root, relative) {
  let current = root;
  for (const part of relative.split('/').filter(Boolean)) {
    if (part === '.' || part === '..' || !fs.existsSync(current) ||
        !fs.statSync(current).isDirectory() || !fs.readdirSync(current).includes(part)) {
      return false;
    }
    current = path.join(current, part);
  }
  return fs.statSync(current).isFile();
}

function verifyBuild(directory) {
  const root = path.resolve(directory);
  const base = new URL('https://sourabhbajaj.com/mac-setup/');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const errors = [];
  if (!urls.length) errors.push('Sitemap contains no URLs');
  if (!exactFile(root, '.nojekyll')) errors.push('Missing .nojekyll');
  if (fs.existsSync(path.join(root, 'CNAME'))) errors.push('CNAME must not redirect the proxy origin');

  function localFile(url) {
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
    const relative = decodeURIComponent(url.pathname.slice(base.pathname.length));
    return relative.endsWith('/') || !relative ? `${relative}index.html` : relative;
  }

  for (const address of urls) {
    const url = new URL(address);
    const relative = localFile(url);
    if (relative === null || !url.pathname.endsWith('/') || url.search || url.hash ||
        !exactFile(root, relative)) {
      errors.push(`Missing or noncanonical sitemap target: ${address}`);
      continue;
    }
    const html = fs.readFileSync(path.join(root, relative), 'utf8');
    const canonical = [...html.matchAll(/<link\b[^>]*>/g)]
      .map(([tag]) => tag).find((tag) => attribute(tag, 'rel') === 'canonical');
    if (!canonical || attribute(canonical, 'href') !== address) {
      errors.push(`Canonical mismatch: ${address} -> ${canonical && attribute(canonical, 'href')}`);
    }
    if ([...html.matchAll(/<meta\b[^>]*>/g)].some(([tag]) =>
      /^(robots|googlebot)$/.test(attribute(tag, 'name') || attribute(tag, 'property') || '') &&
      /\bnoindex\b/.test(attribute(tag, 'content') || ''))) {
      errors.push(`Noindex page in sitemap: ${address}`);
    }
    for (const [tag] of html.matchAll(/<a\b[^>]*>/g)) {
      const href = attribute(tag, 'href');
      if (!href) continue;
      const linked = new URL(href, url);
      const file = localFile(linked);
      if (file !== null && !exactFile(root, file)) {
        errors.push(`Broken internal link on ${address}: ${linked.pathname}`);
      }
    }
  }
  if (errors.length) throw new Error([...new Set(errors)].join('\n'));
  return urls.length;
}

module.exports = {verifyBuild};

if (require.main === module) {
  try {
    const count = verifyBuild(process.argv[2] || 'build');
    console.log(`Verified ${count} sitemap URLs, canonicals, and internal links (case sensitive).`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
