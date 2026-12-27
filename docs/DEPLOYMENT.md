# Deployment runbook

GitHub and Vercel publication are complete. Clarke signing and Builder Portal submission still require separate approvals. The production deployment uses the verified prebuilt static output.

## Approval and identity

1. Obtain the exact authorized GitHub account or organization and permission to create the public `EpochLatch` repository. Verify the authenticated owner before creating or pushing the repository. Confirm a clean local commit and exact source digest.
2. Obtain Vercel production deployment approval for the named account and project. The suggested hostname is `epochlatch.vercel.app`, subject to availability. Use the locked dependencies, Vite preset, and `dist/` build output.
3. Select Clarke by default and obtain explicit approval for source-bearing testnet simulation and signing. Verify public addresses and test GEN balances without transferring funds. Use dedicated test wallets for Atlas, Relay, and Sable. Each signer must confirm their own transaction.

## Network proof

1. Resolve the SDK preset and read the expected chain ID, genesis, and AddressManager. Capture the actual RPC and explorer.
2. Run an approved constructor simulation on that exact network and obtain a live deploy quote. Confirm the deposit and gas in the test wallet, then deploy once.
3. Record the GenLayer ID, EVM hash if present, contract address, exact execution result, consensus result, and finalized `protocol()` readback. Query network contract source using the SDK and compare its SHA-256 digest to the pinned source in the repo.
4. Publish the minimum demo state. Register the three manifests, create one task, submit one checkpoint, and accept its exact digest. Each controller action requires its own approved test transaction.
5. For Relay and Sable, propose, accept from the successor controller, and evaluate. Both branches must exercise semantic consensus with the same required schema. Capture the negative decision with epoch 01 and the positive decision with epoch 02. In both readbacks, verify the original accepted digest. Use a read-only simulation for a stale completion check where supported.
6. For a completion evidence record, submit and accept the successor’s checkpoint, then complete. Capture the artifacts, terminal state, and lease closure.
7. Measure representative methods with network-specific accounting and capture the evidence. An unsupported accounting RPC leaves that profile pending. Enable the public app address only after verification.

The deploy and each proposed write can be tracked through the official SDK and Transaction Kit. Wait for finalized and verify `FINISHED_WITH_RETURN`, then read the expected state with `latest-final`. A failed execution or unresolved outcome should have its own evidence entry and receive no successful execution label. [SDK lifecycle](https://docs.genlayer.com/api-references/genlayer-js)

## Method-specific fees

The profiling command uses unsigned SDK calls for an approved deployed contract. The JSON input contains cases with `method`, public `from` address, and `args` in ABI order. Encode numeric ABI values such as epoch 2 as `"u256:2"`. Use a representative finalized state and collect both semantic outcomes for `evaluate_handoff`. No private keys are needed. Evaluation simulations may invoke network model execution and require owner approval.

```sh
node scripts/fee-profile.mjs clarke 0xYOUR_APPROVED_CONTRACT /path/to/cases.json > /tmp/epochlatch-fee-profile.json
```

Inspect the output and copy a successful reviewed profile to `public/fee-profile.json`. It includes the exact network, chain ID, contract, consensus deployment, time, and observed accounting per case. A failed or unsupported probe must not produce a guessed allocation. The browser checks profile identity and clearly labels when its quote uses the live network allocation. [GenLayer fee profiling](https://docs.genlayer.com/developers/decentralized-applications/fee-profiling-and-estimation)

## Evidence to publish after approval

| Evidence | Current value |
|---|---|
| Public GitHub and Vercel URLs | [Repository](https://github.com/alaminvyn/epochlatch) and [production reviewer](https://epochlatch.vercel.app/#reviewer) |
| Committed contract source | `contracts/epochlatch.py` |
| SHA-256 of source verified by unsigned preflight | `ec598d4acda7ef353dea28a74dd5b604216dc9acc0691bc3ecc75e81e779a74e` |
| Deployed source SHA-256 and exact source commit | Pending deployment |
| Consensus identity and network RPC | See [preflight](PREFLIGHT.md) |
| Deployment, handoff and completion IDs | Pending approval and signer |
| Outcomes, consensus and finalized readback | Pending execution |
| Anonymous public desktop and mobile QA | Passed on [desktop](../artifacts/production-desktop.png) and [mobile](../artifacts/production-mobile.png) |

Record each write with its method, expected epoch, GenLayer transaction ID, hash if available, explorer link, finalization and execution names, transaction consensus result, semantic decision where relevant, and exact finalized readback. Verify the website anonymously on desktop and mobile. Save the production captures in `artifacts/`. Builder Portal access and submission remain separate from this runbook.
