# Maintainer Validation Request

Do not send until the repository is public and the linked evidence is stable.

## Short GitHub or forum message

Subject: Scope check: shared adversarial vectors for Starknet agent policies

Hi — I am prototyping Starknet Agent Policy Conformance (SAPC), a small implementation-neutral corpus for testing bounded agent and session-key policies.

The local v0.1 has 27 positive, denial, and precedence vectors plus a Cairo reference evaluator. It covers exact target-selector rules, inclusive start/exclusive expiry, context and amount-unit binding, duplicate-rule rejection, atomic multicall denial, per-call caps, batch-total caps, the `u128` boundary, and deterministic first-failure order. It does not create another wallet, signer, or account contract.

Before expanding or applying for a Starknet Seed Grant, could you confirm whether an external vector corpus and adapter report would be useful to your implementation? If yes:

1. Which current policy module or branch should an adapter target?
2. Which semantics should remain implementation-specific instead of normalized?
3. Would a small compatibility-report PR be welcome after scope agreement?

PoC: `[PUBLIC REPOSITORY URL]`
Specification: `[PUBLIC SPEC URL]`
Current evidence: `[PUBLIC CI URL]`

No partnership, compatibility, or endorsement is assumed. I will follow the scope you consider useful.

## Safe sending checklist

- Replace all placeholders with public, secret-free URLs.
- Link only CI that actually ran the advertised revision.
- Send to one relevant maintainer channel first.
- Do not mention a grant amount as leverage.
- Do not claim that an adapter exists before it passes against the maintained implementation.
- Record the public response URL in the grant execution note.
