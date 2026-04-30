# Security Policy

## Scope

This repository is a **personal proof-of-concept / portfolio project**. It is
not a production application, has not been security-audited, and is not
intended to be deployed or used with real personal or financial data.

There is no backend, no authentication, and no network transport of user
data — everything is stored in the browser's `localStorage`.

## Reporting issues

If you find something that looks like a security problem (XSS in a component,
a way real data could leak, a vulnerable dependency, etc.), please open a
**GitHub issue** describing what you found.

Because this is a personal project with no SLA:

- There is no guaranteed response time.
- There is no bug bounty.
- Fixes are best-effort.

Please do **not** report issues that depend on the user pasting their own
malicious input into a form they control on their own machine — that is the
expected threat model for a single-user, browser-only app.

## Supported versions

Only the `main` branch is "supported" in any sense. The `feature-data-export-*`
branches are exploratory and may be deleted or rewritten without notice.
