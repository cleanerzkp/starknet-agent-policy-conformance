import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const FELT252_PRIME = BigInt(
  "0x800000000000011000000000000000000000000000000000000000000000001",
);
const U32_MAX = (1n << 32n) - 1n;
const U64_MAX = (1n << 64n) - 1n;
const U128_MAX = (1n << 128n) - 1n;

function uint(value, path, maximum, typeName) {
  if (typeof value !== "string" || !/^(?:0|[1-9][0-9]*)$/.test(value)) {
    throw new TypeError(`${path} must be a canonical decimal string`);
  }
  const parsed = BigInt(value);
  if (parsed > maximum) {
    throw new RangeError(`${path} exceeds ${typeName}`);
  }
  return parsed;
}

function felt(value, path) {
  if (typeof value !== "string" || !/^0x(?:0|[1-9a-f][0-9a-f]*)$/.test(value)) {
    throw new TypeError(`${path} must be a canonical lowercase hexadecimal string`);
  }
  const parsed = BigInt(value);
  if (parsed >= FELT252_PRIME) {
    throw new RangeError(`${path} exceeds felt252`);
  }
  return parsed;
}

export function normalizeCorpus(raw) {
  const amountUnit = felt(raw.defaults.amountUnit, "defaults.amountUnit");

  return {
    ...raw,
    defaults: { amountUnit },
    vectors: raw.vectors.map((vector, vectorIndex) => ({
      ...vector,
      policy: {
        ...vector.policy,
        chainId: felt(vector.policy.chainId, `vectors[${vectorIndex}].policy.chainId`),
        policyId: felt(vector.policy.policyId, `vectors[${vectorIndex}].policy.policyId`),
        amountUnit:
          vector.policy.amountUnit === undefined
            ? amountUnit
            : felt(vector.policy.amountUnit, `vectors[${vectorIndex}].policy.amountUnit`),
        validAfter: uint(
          vector.policy.validAfter,
          `vectors[${vectorIndex}].policy.validAfter`,
          U64_MAX,
          "u64",
        ),
        validUntil: uint(
          vector.policy.validUntil,
          `vectors[${vectorIndex}].policy.validUntil`,
          U64_MAX,
          "u64",
        ),
        maxCalls: uint(
          vector.policy.maxCalls,
          `vectors[${vectorIndex}].policy.maxCalls`,
          U32_MAX,
          "u32",
        ),
        maxTotalAmount: uint(
          vector.policy.maxTotalAmount,
          `vectors[${vectorIndex}].policy.maxTotalAmount`,
          U128_MAX,
          "u128",
        ),
      },
      context: {
        ...vector.context,
        chainId: felt(vector.context.chainId, `vectors[${vectorIndex}].context.chainId`),
        policyId: felt(vector.context.policyId, `vectors[${vectorIndex}].context.policyId`),
        amountUnit:
          vector.context.amountUnit === undefined
            ? amountUnit
            : felt(vector.context.amountUnit, `vectors[${vectorIndex}].context.amountUnit`),
        now: uint(
          vector.context.now,
          `vectors[${vectorIndex}].context.now`,
          U64_MAX,
          "u64",
        ),
      },
      rules: vector.rules.map((rule, ruleIndex) => ({
        target: felt(rule.target, `vectors[${vectorIndex}].rules[${ruleIndex}].target`),
        selector: felt(rule.selector, `vectors[${vectorIndex}].rules[${ruleIndex}].selector`),
        maxAmount: uint(
          rule.maxAmount,
          `vectors[${vectorIndex}].rules[${ruleIndex}].maxAmount`,
          U128_MAX,
          "u128",
        ),
      })),
      calls: vector.calls.map((call, callIndex) => ({
        target: felt(call.target, `vectors[${vectorIndex}].calls[${callIndex}].target`),
        selector: felt(call.selector, `vectors[${vectorIndex}].calls[${callIndex}].selector`),
        amount: uint(
          call.amount,
          `vectors[${vectorIndex}].calls[${callIndex}].amount`,
          U128_MAX,
          "u128",
        ),
      })),
    })),
  };
}

export async function loadCorpus(url) {
  const rawText = await readFile(url, "utf8");
  const raw = JSON.parse(rawText);
  // Hash the parsed JSON with one LF. The digest represents corpus content,
  // not an editor's newline style or number of trailing line terminators.
  const canonicalText = `${JSON.stringify(raw, null, 2)}\n`;
  const digest = createHash("sha256").update(canonicalText).digest("hex");
  return { corpus: normalizeCorpus(raw), digest, rawText };
}

export function evaluateVector({ policy, context, rules, calls }) {
  if (calls.length === 0) return "EmptyBatch";
  if (policy.validUntil <= policy.validAfter) return "InvalidPolicyWindow";
  if (context.now < policy.validAfter) return "NotYetValid";
  if (context.now >= policy.validUntil) return "Expired";
  if (
    context.chainId !== policy.chainId ||
    context.policyId !== policy.policyId ||
    context.amountUnit !== policy.amountUnit
  ) {
    return "ContextMismatch";
  }
  if (BigInt(calls.length) > policy.maxCalls) return "TooManyCalls";

  for (let outer = 0; outer < rules.length; outer += 1) {
    for (let inner = outer + 1; inner < rules.length; inner += 1) {
      if (
        rules[outer].target === rules[inner].target &&
        rules[outer].selector === rules[inner].selector
      ) {
        return "DuplicateRule";
      }
    }
  }

  let total = 0n;
  for (const call of calls) {
    const rule = rules.find(
      (candidate) => candidate.target === call.target && candidate.selector === call.selector,
    );
    if (!rule) return "RuleNotMatched";
    if (call.amount > rule.maxAmount) return "PerCallLimitExceeded";
    if (call.amount > policy.maxTotalAmount - total) return "TotalLimitExceeded";
    total += call.amount;
  }

  return "Allow";
}

function cairoDecision(decision) {
  return `Decision::${decision}`;
}

function cairoFelt(value) {
  return `0x${value.toString(16)}`;
}

function cairoArray(items, render) {
  if (items.length === 0) return "array![]";
  return `array![\n${items.map((item) => `        ${render(item)},`).join("\n")}\n    ]`;
}

function testName(id) {
  return `corpus_${id.toLowerCase().replaceAll("-", "_")}`;
}

export function renderCairoTests(corpus, digest) {
  const tests = corpus.vectors.map((vector) => {
    const { policy, context } = vector;
    const rules = cairoArray(
      vector.rules,
      (rule) =>
        `Rule { target: ${cairoFelt(rule.target)}, selector: ${cairoFelt(rule.selector)}, max_amount: ${rule.maxAmount} }`,
    );
    const calls = cairoArray(
      vector.calls,
      (call) =>
        `CallIntent { target: ${cairoFelt(call.target)}, selector: ${cairoFelt(call.selector)}, amount: ${call.amount} }`,
    );
    const name = testName(vector.id);

    return `#[test]\nfn ${name}() {\n    let policy = Policy {\n        chain_id: ${cairoFelt(policy.chainId)},\n        policy_id: ${cairoFelt(policy.policyId)},\n        amount_unit: ${cairoFelt(policy.amountUnit)},\n        valid_after: ${policy.validAfter},\n        valid_until: ${policy.validUntil},\n        max_calls: ${policy.maxCalls},\n        max_total_amount: ${policy.maxTotalAmount},\n    };\n    let context = EvaluationContext {\n        chain_id: ${cairoFelt(context.chainId)},\n        policy_id: ${cairoFelt(context.policyId)},\n        amount_unit: ${cairoFelt(context.amountUnit)},\n        now: ${context.now},\n    };\n    let rules = ${rules};\n    let calls = ${calls};\n\n    assert(\n        evaluate(@policy, @context, rules.span(), calls.span()) == ${cairoDecision(vector.expected)},\n        '${name.slice(0, 31)}',\n    );\n}`;
  });

  return `// @generated by scripts/generate-cairo-vectors.mjs. Do not edit.\n// Source: fixtures/policy-vectors-v0.1.json\n// SHA-256: ${digest}\n\nuse super::evaluator::evaluate;\nuse super::model::{CallIntent, Decision, EvaluationContext, Policy, Rule};\n\n${tests.join("\n\n")}\n`;
}
