# Threat Model

## Overview

SAPC is an offline Cairo library, portable vector corpus, and dependency-free test runner. Its intended users are Starknet account, wallet, and session-key maintainers who need reproducible policy checks. The PoC does not sign or submit transactions and has no network runtime.

The protected assets are user funds, account authority, policy integrity, implementation compatibility, and truthful test evidence.

## Threat Model, Trust Boundaries, and Assumptions

The reference evaluator trusts its normalized `EvaluationContext`, `Policy`, `Rule`, and `CallIntent` inputs. A production integration cannot make that assumption. Its adapter crosses the main trust boundary from attacker-controlled calldata and agent requests into normalized policy inputs.

Attacker-controlled inputs include targets, selectors, calldata, call ordering, batch size, token choice, recipient, amount, and timing attempts. Operator-controlled inputs include the approved policy, expiry, caps, adapter configuration, and deployment version. Developer-controlled inputs include parser code, fixture changes, dependency pins, and CI configuration.

The model assumes the underlying Starknet account correctly enforces signatures, nonces, replay protection, transaction hashes, and upgrades. SAPC does not replace those controls.

## Attack Surface, Mitigations, and Attacker Stories

The highest-risk surface is adapter normalization. An agent could describe a call as low value while calldata transfers more, hide an approval in a multicall, use an allowed selector on a different target, exploit token decimal confusion, or nest calls in unsupported entrypoints. A conforming adapter must parse trusted raw calldata and reject unknown shapes.

Policy ambiguity is another surface. v0.1 avoids wildcards, rejects duplicate target-selector rules, binds one semantic amount unit, and uses an explicit content/version ID, an inclusive start, and an exclusive expiry. Deterministic first-failure ordering prevents different clients from selecting different outcomes for one malformed batch.

Arithmetic is bounded with unsigned types and a subtraction-based total check. Portable vectors encode bounded integers as canonical strings and reject out-of-range values. A batch with one bad call fails atomically.

Fixture drift could create false confidence. The JSON corpus generates the Cairo suite with a pinned SHA-256 digest of canonical parsed JSON. The digest ignores checkout line endings and trailing newline count. CI byte-compares the generated file with an independently formatted generation before both runners execute it. Future work must add real account adapters and differential tests; passing the two reference evaluators alone is not certification.

Out of scope are compromised owner keys, broken Starknet consensus, malicious compiler binaries, unsafe account upgrades, and defects in an account implementation that does not invoke an adapter correctly.

## Severity Calibration (Critical, High, Medium, Low)

Critical: a conforming integration authorizes an unbounded transfer, bypasses target or selector restrictions, or accepts forged execution context with direct fund loss.

High: an attacker exceeds a configured spend cap, bypasses expiry, reuses a stale policy on another chain, or hides a denied call inside a batch.

Medium: two supported adapters disagree on a denial code without authorizing loss, malformed vectors pass silently, or an unsupported calldata shape produces an ambiguous result.

Low: diagnostics are unclear, documentation misstates a non-security metadata field, or formatting prevents an optional report without changing authorization behavior.
