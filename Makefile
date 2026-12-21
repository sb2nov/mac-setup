.PHONY: ci build deploy deps lint serve typecheck test verify-build

YARN			= $(shell command -v yarn 2> /dev/null)
MARKDOWNLINT	= $(shell command -v ./node_modules/.bin/markdownlint 2> /dev/null)

# This is run on CI to verify linting/types are OK and that the guide builds
ci: lint typecheck test build verify-build

# Build the Docusaurus site
build:
ifeq ($(YARN),)
	$(error "yarn is not available, please install Yarn")
else
	$(YARN) run build
endif

# Deploy new version of the guide
deploy:
	bash ./scripts/publish_docusaurus.sh

test:
	$(YARN) run test

verify-build:
	$(YARN) run verify:build

# Install dependencies
deps:
ifeq ($(YARN),)
	$(error "yarn is not available, please install Yarn")
else
	$(YARN) install
endif

# Type-check the Docusaurus config and React components
typecheck:
ifeq ($(YARN),)
	$(error "yarn is not available, please install Yarn")
else
	$(YARN) run typecheck
endif

# Lint markdown files
lint:
ifeq ($(MARKDOWNLINT),)
	$(error "markdownlint is not installed, run 'make deps' to install it")
else
	@$(MARKDOWNLINT) . --ignore node_modules --ignore build && echo 'All good 👌'
endif

# Start a development server
serve:
ifeq ($(YARN),)
	$(error "yarn is not available, please install Yarn")
else
	@$(YARN) start || (echo "❌ Error: 'make serve' failed!" && echo "💡 Try running 'make deps' first to install dependencies" && exit 1)
endif

