//! Starknet Agent Policy Conformance reference evaluator.
//!
//! This package is a deterministic policy kernel and test-vector corpus. It is
//! not an account contract, signer, wallet, or authorization system.

pub mod evaluator;

#[cfg(test)]
mod generated_vectors;
pub mod model;
