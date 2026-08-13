use super::model::{CallIntent, Decision, EvaluationContext, Policy, Rule};

/// Evaluate a normalized batch with deterministic, fail-closed ordering.
pub fn evaluate(
    policy: @Policy, context: @EvaluationContext, rules: Span<Rule>, calls: Span<CallIntent>,
) -> Decision {
    let policy = *policy;
    let context = *context;

    if calls.is_empty() {
        return Decision::EmptyBatch;
    }

    if policy.valid_until <= policy.valid_after {
        return Decision::InvalidPolicyWindow;
    }

    if context.now < policy.valid_after {
        return Decision::NotYetValid;
    }

    if context.now >= policy.valid_until {
        return Decision::Expired;
    }

    if context.chain_id != policy.chain_id
        || context.policy_id != policy.policy_id
        || context.amount_unit != policy.amount_unit {
        return Decision::ContextMismatch;
    }

    if calls.len() > policy.max_calls {
        return Decision::TooManyCalls;
    }

    if has_duplicate_rules(rules) {
        return Decision::DuplicateRule;
    }

    let mut total_amount: u128 = 0;
    let mut index: usize = 0;

    while index < calls.len() {
        let call = *calls.at(index);
        let rule_limit = find_rule_limit(rules, call);

        match rule_limit {
            Option::None => { return Decision::RuleNotMatched; },
            Option::Some(max_amount) => {
                if call.amount > max_amount {
                    return Decision::PerCallLimitExceeded;
                }
            },
        }

        // This subtraction-based check cannot overflow. The previous iteration
        // guarantees total_amount <= max_total_amount.
        if call.amount > policy.max_total_amount - total_amount {
            return Decision::TotalLimitExceeded;
        }

        total_amount += call.amount;
        index += 1;
    }

    Decision::Allow
}

fn find_rule_limit(rules: Span<Rule>, call: CallIntent) -> Option<u128> {
    let mut index: usize = 0;

    while index < rules.len() {
        let rule = *rules.at(index);
        if rule.target == call.target && rule.selector == call.selector {
            return Option::Some(rule.max_amount);
        }
        index += 1;
    }

    Option::None
}

fn has_duplicate_rules(rules: Span<Rule>) -> bool {
    let mut outer: usize = 0;

    while outer < rules.len() {
        let outer_rule = *rules.at(outer);
        let mut inner = outer + 1;

        while inner < rules.len() {
            let inner_rule = *rules.at(inner);
            if outer_rule.target == inner_rule.target
                && outer_rule.selector == inner_rule.selector {
                return true;
            }
            inner += 1;
        }

        outer += 1;
    }

    false
}
