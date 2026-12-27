# Deployment runbook

The patched EpochLatch contract is deployed on GenLayer Clarke. All 16 verification transactions finalized with successful execution and majority agreement. [Finalized verification](VERIFICATION.md)

## Published release

| Evidence | Verified result |
|---|---|
| Repository and demo | [GitHub](https://github.com/alaminvyn/epochlatch) · [Vercel verification](https://epochlatch.vercel.app/#verification) |
| Patched Clarke contract | [`0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1`](https://scan.testnet-chain.genlayer.com/address/0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1) |
| Exact deployed source | [Commit `036b1379bcabd172126caa1e0c8d17967deb3d42`](https://github.com/alaminvyn/epochlatch/blob/036b1379bcabd172126caa1e0c8d17967deb3d42/contracts/epochlatch.py) · SHA-256 `58de87af75712dbd24c04f48827ac9987d1419c45f4073db4237069d303209eb` |
| Deployment, handoff, and completion | [All 16 GenLayer transaction IDs and explorer links](../submission-assets/CLARKE-EVIDENCE.md) |
| Finalized state | Relay was incompatible and Atlas retained epoch 1. Sable acquired epoch 2 and completed `docs-brief-042` at checkpoint 2. Checkpoint 2 links to checkpoint 1, preserves the original discovery commitment, and records all three artifact commitments. [Finalized readback](../artifacts/clarke-patched-finalized-completion.json) |
| Browser verification | Production presents the recorded finalized evidence and a wallet-free replay. The browser’s live contract tools are unconfigured. [Reviewer guide](REVIEWER.md) |

The [original deployment and source](SOURCE-VERSIONS.md), [preflight](PREFLIGHT.md), and [original release preparation](CLARKE-RELEASE.md) are historical records.

## Approval and identity for future deployments

1. Confirm the authorized GitHub account or organization and the public `EpochLatch` repository. Verify the authenticated owner before publishing. Confirm a clean local commit and exact source digest.
2. Obtain Vercel production deployment approval for the named account and project. The existing production hostname is `epochlatch.vercel.app`. Use the locked dependencies, Vite preset, and `dist/` build output.
3. Select Clarke by default and obtain explicit approval for source-bearing testnet simulation and signing. Verify public addresses and test GEN balances without transferring funds. Use authorized test wallets for the task owner and agent controllers. Each signer must confirm their own transaction.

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

## Evidence checklist for future deployments

For each write, record the method, expected epoch, GenLayer transaction ID, EVM hash and explorer link where available, finality, execution result, consensus result, and semantic decision where relevant. Link the finalized state readback. Verify the site anonymously on desktop and mobile.
