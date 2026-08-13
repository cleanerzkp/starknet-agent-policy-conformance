# SAPC Policy Semantics v0.1

Status: proof of concept. This document is not a Starknet standard or SNIP.

## Inputs

A conforming evaluator receives:

1. One `Policy` with chain, policy ID, semantic amount unit, validity window, call-count cap, and batch-total cap.
2. One trusted `EvaluationContext` supplied by the account adapter.
3. Zero or more exact `Rule` values.
4. A normalized atomic batch of zero or more `CallIntent` values.

All amounts are unsigned 128-bit integers in the policy's one declared semantic unit. An amount is data extracted or normalized from calldata by an account-specific adapter. It is not `msg.value`. A heterogeneous batch must be normalized to the declared unit or rejected.

Portable JSON vectors encode `u32`, `u64`, and `u128` values as canonical base-10 strings. They encode `felt252` values as canonical lowercase hexadecimal strings. Parsers must reject values outside the corresponding Cairo type. This avoids precision loss in runtimes whose JSON numbers use IEEE-754 doubles.

## Time semantics

`valid_after` is inclusive. `valid_until` is exclusive.

The policy window is invalid when `valid_until <= valid_after`. An invalid window must never authorize a call.

## Rule semantics

A rule matches only when both `target` and `selector` are equal. v0.1 has no wildcard.

Duplicate target-selector rules are invalid. An evaluator must reject them instead of selecting the first or last value.

The matched rule defines the maximum semantic amount for one call. The policy defines the maximum sum for the atomic batch.

Every call must match a rule. One rejected call rejects the whole batch.

## Evaluation order

The first failing check determines the result:

1. The batch is not empty.
2. The policy window is valid.
3. The context time is at or after `valid_after`.
4. The context time is before `valid_until`.
5. Context chain, policy ID, and semantic amount unit match the policy.
6. Call count is at most `max_calls`.
7. Target-selector rule pairs are unique.
8. Each call has an exact rule match.
9. Each call amount is at most its rule cap.
10. The running batch amount is at most the policy cap.

The subtraction-based total check avoids unsigned addition overflow.

## Stable decision codes

- `Allow`
- `EmptyBatch`
- `InvalidPolicyWindow`
- `NotYetValid`
- `Expired`
- `ContextMismatch`
- `TooManyCalls`
- `DuplicateRule`
- `RuleNotMatched`
- `PerCallLimitExceeded`
- `TotalLimitExceeded`

Renaming a code, changing check order, or changing a boundary requires a specification version change and new vectors.

## Adapter obligations

An adapter is security-critical. It must:

- Derive chain ID and time from trusted Starknet execution context.
- Bind `policy_id` to the exact authorized policy content or version.
- Bind one declared amount unit to the policy and reject or normalize heterogeneous assets explicitly.
- Parse the selected entrypoint's calldata with a fixed, reviewed schema.
- Derive token amounts, recipients, and nested calls without agent-supplied summaries.
- Reject unknown selectors, malformed calldata, unsupported multicalls, and ambiguous amount units.
- Preserve the account implementation's signature, nonce, replay, and upgrade protections.
- Run the corpus against the real implementation, not only this reference evaluator.

## Non-goals

v0.1 does not define signatures, session-key issuance, nonce handling, revocation, token decimal conversion, paymasters, upgradeability, policy storage, or an account ABI. It does not certify any wallet or account.
