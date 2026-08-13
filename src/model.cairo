/// A bounded policy for one agent session.
#[derive(Copy, Drop, Debug, PartialEq)]
pub struct Policy {
    /// Starknet chain identifier expected by the policy adapter.
    pub chain_id: felt252,
    /// Content-derived identifier for the policy version.
    pub policy_id: felt252,
    /// Identifier for the one semantic amount unit used by this policy.
    pub amount_unit: felt252,
    /// First allowed Unix timestamp, inclusive.
    pub valid_after: u64,
    /// First denied Unix timestamp, exclusive.
    pub valid_until: u64,
    /// Maximum number of calls in one atomic batch.
    pub max_calls: u32,
    /// Maximum sum of semantic amounts in one atomic batch.
    pub max_total_amount: u128,
}

/// Execution context supplied by an account-specific adapter.
#[derive(Copy, Drop, Debug, PartialEq)]
pub struct EvaluationContext {
    pub chain_id: felt252,
    pub policy_id: felt252,
    pub amount_unit: felt252,
    pub now: u64,
}

/// One exact allow rule.
#[derive(Copy, Drop, Debug, PartialEq)]
pub struct Rule {
    pub target: felt252,
    pub selector: felt252,
    /// Maximum semantic amount for this target-selector pair.
    pub max_amount: u128,
}

/// One normalized Starknet call intent.
#[derive(Copy, Drop, Debug, PartialEq)]
pub struct CallIntent {
    pub target: felt252,
    pub selector: felt252,
    /// Amount extracted by the adapter for the selected entrypoint.
    pub amount: u128,
}

/// Stable conformance result codes. The first failing check wins.
#[derive(Copy, Drop, Debug, PartialEq)]
pub enum Decision {
    Allow,
    EmptyBatch,
    InvalidPolicyWindow,
    NotYetValid,
    Expired,
    ContextMismatch,
    TooManyCalls,
    DuplicateRule,
    RuleNotMatched,
    PerCallLimitExceeded,
    TotalLimitExceeded,
}
