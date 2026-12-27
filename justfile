# The checks of this repo. CI runs the same recipes: a pass here is a pass there.

set shell := ["bash", "-euo", "pipefail", "-c"]

python := "uv run --no-project --python '>=3.14.2,<3.15' --with-requirements requirements-dev.txt"
semgrep := "uvx --python 3.13 semgrep@1.190.0"
gitleaks := "ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f"
trivy := "aquasec/trivy:0.74.0@sha256:62b1e65e8869bc4b4c6aa4fa2b21595256c7c2f6018a9d9ad61caf87187c1969"
actionlint := "rhysd/actionlint:1.7.12@sha256:b1934ee5f1c509618f2508e6eb47ee0d3520686341fec936f3b79331f9315667"
shellcheck := "koalaman/shellcheck:v0.11.0@sha256:61862eba1fcf09a484ebcc6feea46f1782532571a34ed51fedf90dd25f925a8d"
hassfest := "ghcr.io/home-assistant/hassfest@sha256:26397c976eabb4f614cb11359c84afab05eb17c53b633a0ef4a891e00c5fdc94"
docker := "docker run --rm -v " + quote(justfile_directory()) + ":/repo:ro -w /repo"

# Show the recipes.
default:
    @just --list

# Install the dependencies and the Git hook. Run it one time after the clone.
[group('setup')]
setup:
    git config core.hooksPath .githooks
    git show-ref -q refs/heads/upstream || git fetch origin upstream:upstream
    cd frontend && npm ci --ignore-scripts && npm rebuild esbuild

# Write requirements-dev.txt again from requirements-dev.in.
[group('setup')]
lock:
    uv pip compile -q --python-version 3.14.2 --universal --generate-hashes requirements-dev.in -o requirements-dev.txt

# Run each check. The same as CI.
[group('ci')]
ci: privacy lint build network test security

# Build the files of the map.
[group('build')]
build:
    cd frontend && npm run build

# Make the zips of a release and their sha256 in dist/, and look for private data in them.
[group('build')]
package: build network
    python3 scripts/package.py
    just privacy dist/neonplan3d.zip dist/robot_room.zip

# Refuse private data in the files and in each commit that is not on GitHub.
[group('privacy')]
privacy *zips:
    python3 scripts/privacy_check.py --history "HEAD --not --remotes" {{ zips }}

# Refuse the address of another host in the source and in the built files.
[group('privacy')]
network:
    python3 scripts/network_check.py

# Run each lint check.
[group('lint')]
lint: lint-python lint-types lint-frontend lint-files lint-ha changes

[group('lint')]
lint-python:
    {{ python }} ruff check custom_components robot tests scripts
    {{ python }} ruff format --check custom_components robot tests scripts

# Python 3.13 and its Home Assistant: the newer one has types that the original does not use yet.
[group('lint')]
lint-types:
    uv run --no-project --python 3.13 --with mypy==2.5.0 --with homeassistant==2026.2.3 mypy custom_components/neonplan3d robot/custom_components/robot_room

[group('lint')]
lint-frontend:
    cd frontend && npm run typecheck
    cd frontend && npm run lint

# YAML, shell scripts, and workflows.
[group('lint')]
lint-files:
    {{ python }} yamllint --strict .
    {{ docker }} {{ shellcheck }} .githooks/pre-push .githooks/commit-msg
    {{ docker }} {{ actionlint }}
    {{ python }} zizmor --offline .github

# The rules of Home Assistant for an integration.
[group('lint')]
lint-ha:
    docker run --rm --platform linux/amd64 -v {{ quote(justfile_directory()) }}:/github/workspace:ro {{ hassfest }}
    docker run --rm --platform linux/amd64 -v {{ quote(justfile_directory() + "/robot") }}:/github/workspace:ro {{ hassfest }}

# Each changed file of the original must be in docs/CHANGES_FROM_UPSTREAM.md.
[group('lint')]
changes:
    python3 scripts/check_changes.py

# Run each test.
[group('test')]
test: test-repo test-python test-frontend test-browser

# The scripts of this repo.
[group('test')]
test-repo:
    python3 -m unittest discover -s tests/repo

# The integration, on Home Assistant. Run `just build` first: a test reads the built files.
[group('test')]
test-python *args:
    {{ python }} python -m pytest -q --ignore=tests/repo {{ args }}

# The map. A test of the sun needs a fixed time zone.
[group('test')]
test-frontend:
    cd frontend && TZ=UTC npm test

# The built map in Chrome: no contact with another host, and time travel. Run `just build` first.
[group('test')]
test-browser:
    cd frontend && npm run test:browser

# Run each security check.
[group('security')]
security: security-secrets security-sast security-sca security-licenses security-misconfig

# Secrets in the files and in each commit.
[group('security')]
security-secrets:
    {{ docker }} {{ gitleaks }} git --no-banner --redact --verbose /repo
    {{ docker }} -v trivy-cache:/root/.cache {{ trivy }} fs --quiet --scanners secret --exit-code 1 --skip-dirs '**/node_modules' .

# Dangerous code (SAST).
[group('security')]
security-sast:
    {{ semgrep }} scan --metrics=off --quiet --error --config p/typescript --config p/python --config p/security-audit --config p/secrets --config p/github-actions .

# Known vulnerabilities in the dependencies (SCA).
[group('security')]
security-sca:
    {{ docker }} -v trivy-cache:/root/.cache {{ trivy }} fs --quiet --scanners vuln --include-dev-deps --severity MEDIUM,HIGH,CRITICAL --exit-code 1 .
    cd frontend && npm audit --audit-level=moderate && npm audit signatures

# Licenses that do not fit with MIT.
[group('security')]
security-licenses:
    {{ docker }} -v trivy-cache:/root/.cache {{ trivy }} fs --quiet --scanners license --severity HIGH,CRITICAL,UNKNOWN --exit-code 1 frontend

[group('security')]
security-misconfig:
    {{ docker }} -v trivy-cache:/root/.cache {{ trivy }} config --quiet --severity MEDIUM,HIGH,CRITICAL --exit-code 1 .
