# Starknet Agent Policy Conformance

Starknet Agent Policy Conformance (SAPC) is a small, deterministic test kit for bounded agent permissions on Starknet. It gives account and session-key implementers the same adversarial policy vectors and a Cairo reference result for each vector.

This proof of concept does not create a wallet, hold keys, sign transactions, connect to an RPC endpoint, or deploy a contract. It is an offline policy evaluator.

## What the PoC proves

- Exact target and selector allow rules.
- Inclusive start and exclusive expiry boundaries.
- Chain, policy-version, and semantic amount-unit binding.
- Fail-closed duplicate-rule detection.
- Per-call, batch-count, and batch-total limits.
- Atomic rejection when one call in a batch is not allowed.
- Overflow-safe total-limit evaluation, including a `u128` maximum-boundary vector.
- Stable result codes with deterministic first-failure ordering.

The Cairo implementation and language-neutral JSON corpus currently cover 27 vectors. A generator emits the Cairo suite and embeds a SHA-256 digest of canonical parsed JSON. Canonicalization uses two-space indentation and one LF, so checkout line endings and extra trailing newlines cannot change the digest. The Node checks reject schema drift and byte-compare the file with an independently formatted generation before both evaluators run the same vectors.

## Run locally

Use the pinned versions in `.tool-versions`.

```sh
scarb fmt --check
scarb build
scarb lint --test
scarb test
npm test
npm run check:release
```

No environment variables, accounts, private keys, wallets, RPC URLs, or testnet funds are needed.

## Project layout

- `src/evaluator.cairo`: Cairo reference evaluator.
- `src/model.cairo`: normalized policy, context, rule, call, and decision types.
- `src/generated_vectors.cairo`: generated Cairo tests for every JSON vector.
- `fixtures/policy-vectors-v0.1.json`: portable conformance corpus.
- `scripts/vectors.test.mjs`: dependency-free corpus runner.
- `scripts/generated.test.mjs`: generated-suite digest and drift gate.
- `.github/workflows/ci.yml`: read-only CI with immutable action pins and a checksum-pinned Scarb archive.
- `SPEC.md`: normative v0.1 semantics and adapter obligations.
- `THREAT_MODEL.md`: security boundaries and severity calibration.

## Intended integration

An account-specific adapter must normalize Starknet calldata into `CallIntent` values and derive amounts without trusting the agent. Future adapters can target maintained session-key or agent-account implementations. This PoC deliberately does not claim compatibility with any implementation until its maintainer reviews the mapping.

## Why this scope

The Starknet ecosystem already has agent wallets, signer boundaries, session-key accounts, and policy-enforced agent infrastructure. SAPC is not another competing safe-agent stack. It addresses the narrower interoperability gap: reusable adversarial vectors that different implementations can run against their own policy semantics.

## Primary references

- [Starknet Seed Grants](https://www.starknet.io/grants/seed-grants/)
- [Starknet native account abstraction and SNIP-6](https://docs.openzeppelin.com/contracts-cairo/2.x/accounts)
- [Starknet Agentic](https://github.com/keep-starknet-strange/starknet-agentic)
- [Session-key SNIP discussion](https://community.starknet.io/t/snip-session-keys-for-smart-accounts/116132)
- [Scarb testing](https://docs.swmansion.com/scarb/docs/extensions/testing.html)
- [Starknet Foundry installation](https://foundry-rs.github.io/starknet-foundry/getting-started/installation.html)

## Status

Published source PoC only. It is not deployed, audited, endorsed, or production-ready. Treat hosted CI as verified only when the workflow is green for the referenced revision.

## License

MIT. See `LICENSE`.
