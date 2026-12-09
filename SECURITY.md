# Security Policy

## Reporting a Vulnerability

Please report security issues privately via this repository's GitHub page under **Security -> Report a vulnerability**; do not open a public issue.

Please include as much of the following as you can:

- The affected file or component
- Reproduction steps or a minimal reproduction
- An impact assessment (for example: sandbox escape, arbitrary code execution, verifier bypass)

We will acknowledge the report as soon as possible and follow up.

## Scope

This repository contains Harbor optimization tasks and a local Web UI. Security-relevant areas include:

- **Verifier bypass**: a candidate cartridge obtaining an undeserved reward by evading the behavior-equivalence checks
- **Sandbox escape**: breaking out of the evaluation container (`network_mode`, read-only mounts, UID 65534 isolation)
- **Web UI**: input handling in the local `server.mjs` and the Docker-sandboxed play path

## Supported Versions

The project is in the `0.x` stage; security fixes target only the latest state of the `main` branch.
