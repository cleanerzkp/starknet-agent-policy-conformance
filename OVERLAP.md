# Ecosystem Overlap and Positioning

Checked on August 13, 2026 against primary project pages.

## Existing work

- [Starknet Agentic](https://github.com/keep-starknet-strange/starknet-agentic) already provides production-oriented agent accounts, session keys, spending policies, MCP/A2A tooling, examples, and skills.
- [Starkclaw](https://github.com/keep-starknet-strange/starkclaw) already targets a mobile agent wallet with bounded delegation and audit trails.
- [SISNA](https://github.com/keep-starknet-strange/SISNA) already targets a remote signer boundary for Starknet session keys.
- The [session-key SNIP discussion](https://community.starknet.io/t/snip-session-keys-for-smart-accounts/116132) describes a reusable component with time, call, selector, and optional spending policies.
- [Braavos account contracts](https://github.com/myBraavos/braavos-account-cairo) already implement advanced signer and daily withdrawal controls.
- [OpenZeppelin Contracts for Cairo](https://docs.openzeppelin.com/contracts-cairo/2.x/accounts) already provides account building blocks and SNIP-6 interfaces.

## Deliberate gap

SAPC does not duplicate these products. It proposes a versioned, implementation-neutral adversarial corpus and a small Cairo oracle. The future grant scope is useful only if at least one maintained account or session-key project confirms that an external vector corpus and adapter report would help.

## Validation gate

Before submission, ask maintainers of Starknet Agentic and the session-key SNIP implementation whether they want:

1. A shared vector schema.
2. An adapter for their current policy semantics.
3. Differential CI that reports expected differences instead of forcing false equivalence.

Do not claim partnership, adoption, endorsement, or compatibility without a public response or accepted contribution.
