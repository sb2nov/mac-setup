# [macOS Setup Guide](https://sourabhbajaj.com/mac-setup)

[![Test](https://github.com/sb2nov/mac-setup/workflows/Test/badge.svg)](https://github.com/sb2nov/mac-setup/actions?query=workflow%3ATest) [![Validate URLs](https://github.com/sb2nov/mac-setup/actions/workflows/links.yml/badge.svg?branch=main)](https://github.com/sb2nov/mac-setup/actions/workflows/links.yml)

This guide covers the basics of setting up a development environment on a new
Mac. Whether you are an experienced programmer or not, this guide is intended
for everyone to use as a reference for setting up your environment or
installing languages/libraries.

[![Screen](https://raw.githubusercontent.com/sb2nov/mac-setup/refs/heads/main/static/assets/intro.gif)](https://raw.githubusercontent.com/sb2nov/mac-setup/refs/heads/main/static/assets/intro.gif)

Some environments we will set up are [Node](https://nodejs.org)
(JavaScript), [Python](https://www.python.org),
[C++](http://www.cplusplus.com) and [Ruby](https://www.ruby-lang.org).
Even if you don't program in all of them, they are useful to have as many
command-line tools rely on them. We'll also show you some useful daily use
applications. As you read and follow these steps, feel free to post any
feedback or comments you may have.

## Publishing

Run `make ci` to lint, type-check, test, build, and verify the generated
sitemap, canonical URLs, and internal links. Verification checks exact filename
casing even on macOS. Search pages are excluded from the sitemap.

From a clean, committed checkout, run `yarn deploy --dry-run` to inspect the
replacement of `gh-pages`, then `yarn deploy` (or `make deploy`) to publish.
Publishing uses a temporary checkout and replaces all old tracked output before
copying the new build. Your source branch and working files stay in place.
Do not copy `build/` over an existing Pages checkout: old uppercase directories
can survive and break lowercase URLs on GitHub Pages.

Pages must publish from the root of `gh-pages` without a custom domain. The
personal site's Next.js proxy serves the guide at `/mac-setup/` and permanently
redirects legacy GitBook URLs to the current lowercase routes.

## Contributing to the guide

All contributions to the guide are welcome. Please help add support for other
libraries and languages. To make a contribution please use our [contribution
template](https://github.com/sb2nov/mac-setup/blob/main/.github/CONTRIBUTION_TEMPLATE.md).

**We're looking for more contributors to maintain and extend the
documentation.**

-------------------------------------------------------------------------------

This guide is [MIT
licensed](https://github.com/sb2nov/mac-setup/blob/main/LICENSE) and has been
generated using [Docusaurus](https://docusaurus.io/). Feel free to contribute or
create new issues on [GitHub](https://github.com/sb2nov/mac-setup/issues).
