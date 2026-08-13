# Local Evidence

Observed on August 13, 2026. This evidence proves only the local, offline PoC.

## Toolchain

- Scarb: 2.20.0
- Cairo compiler: 2.20.0
- Sierra: 1.9.3
- Scarb archive: official `aarch64-apple-darwin` release
- Expected and observed archive SHA-256: `308072b0942ce2145cce6e8360698575d99259bf0c61155b25fe643e1aedb981`
- CI Scarb archive: official `x86_64-unknown-linux-gnu` release
- Published CI archive SHA-256 pinned in the workflow: `7ec4f7afb34f41c1e16f4e2288aa23261b67e285bb9e2f9d436462b998eba44d`
- Node.js: 24.15.0
- npm: 11.17.0

The official latest-release metadata also identified Starknet Foundry 0.63.0. Foundry was pinned for future adapter work but was not installed or used by this PoC.

## Passing gates

```sh
scarb --offline fmt --check
scarb --offline build
scarb --offline lint --test
scarb --offline test
npm test
npm run check:release
```

Observed results:

- Cairo format: pass.
- Cairo build: pass.
- Cairo lint, including tests: pass with no diagnostics.
- Cairo tests: 27 passed, 0 failed. The suite is generated from the JSON corpus.
- Node tests: 48 passed, 0 failed.
- Release checks: 9 passed, 0 failed.
- Generated-suite drift check: the Cairo file embeds canonical corpus SHA-256 `5acc1f69813ba14b69b2c1502b6ba0443518eaf85aeb5ef79644236af1c560b1` and byte-matches an independently formatted generation.
- Cross-platform digest regression: CRLF, LF, and extra trailing-newline fixtures produce the same canonical digest.
- Portable schema checks reject noncanonical and out-of-range `felt252`, `u32`, `u64`, and `u128` values.
- JSON parse: pass.
- npm and Scarb package manifests: strict public allowlists; private grant draft and local build output absent.
- Public repository allowlist and focused secret/personal-data scan: pass.
- CI workflow contract checks: immutable action pins, exact Scarb archive checksum, read-only permissions, no secret references, and all documented commands present.
- `actionlint` 1.7.12: pass.

`scarb test` emitted a deprecation notice for the bundled Cairo test runner. This does not invalidate the results. A future contract-integration phase should migrate to the pinned Starknet Foundry runner.

## What this does not prove

- No Starknet contract was compiled or deployed.
- No account implementation adapter was tested.
- No RPC, testnet, mainnet, signer, wallet, or funded credential was used.
- No third-party audit occurred.
- No maintainer accepted the scope.
- The public source repository exists at `https://github.com/cleanerzkp/starknet-agent-policy-conformance`.
- Hosted run `31716731317` failed at revision `c47671d` because the generated header used a pre-commit trailing-newline digest. This local fix has not been pushed, so no passing hosted receipt for it was observed during this evidence capture.
- No user, integration, partnership, grant submission, or award exists.
