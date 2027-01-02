# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `2.x`   | Yes       |
| `< 2.0` | No        |

## Reporting a Vulnerability

Please do **not** open a public GitHub issue for security vulnerabilities.

Instead, report privately through **GitHub Security Advisories**:

1. Open the repository **Security** tab.
2. Click **Report a vulnerability**.
3. Include steps to reproduce, affected path/endpoint, and impact summary.

## Response Timeline

- **Initial acknowledgment:** within **48 hours**
- **Fix & disclosure:** coordinated privately before any public write-up

## Scope

- **In scope:** `roommate-app/`, `roommate-server/`, production `Dockerfile` configs, authentication, multi-tenant household isolation, and API endpoints.
- **Out of scope:** Local development-only tools (`Dozzle` on `localhost:9999`, Scalar `/docs` disabled in production, `/dev/seed` disabled outside local dev).
