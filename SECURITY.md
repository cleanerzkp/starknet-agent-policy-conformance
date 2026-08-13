# Security Policy

## Status

This repository is an unaudited offline proof of concept. Do not use the reference evaluator as an authorization boundary in production.

## Security invariants

- The evaluator denies empty and malformed policy windows.
- Every call must match an exact target-selector rule.
- One denied call rejects the complete batch.
- Time, chain, and policy-version context must match.
- Per-call and batch limits fail closed.
- Total-limit evaluation must not overflow.
- Adapters must never trust an agent-provided amount or call summary.

## Secret handling

This project needs no secret. Do not add private keys, seed phrases, wallet files, RPC credentials, funded account data, signing services, or production addresses.

## Reporting

Do not disclose a suspected production-account weakness in a public issue.

After the repository is public and before inviting vulnerability reports, the repository owner must enable GitHub private vulnerability reporting:

1. Open the repository's **Settings** page.
2. Select **Security** and then **Advanced Security**.
3. Enable **Private vulnerability reporting**.
4. Open the repository's **Security** tab and then **Advisories**.
5. Verify that **Report a vulnerability** starts a private report.

GitHub exposes this feature for public repositories, so this setup cannot be completed while no public repository exists. Until the verification succeeds, do not solicit security reports or describe a private channel as available.
