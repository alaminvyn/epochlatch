# EpochLatch portal submission fields

Paste-ready copy for manual submission. The tag suggestions and character limits follow the project brief. Match them against the form when submitting.

| Field | Value |
|---|---|
| Project name | EpochLatch |
| Track, if requested | Builder / Intelligent Contracts |
| Primary tag | Agent Infrastructure, if offered |
| Secondary tags | Intelligent Contracts and A2A, if offered |
| GitHub repository | [alaminvyn/epochlatch](https://github.com/alaminvyn/epochlatch) |
| Product or demo URL | [EpochLatch control room](https://epochlatch.vercel.app/) |
| Verification page | [Finalized Clarke verification and Studio preflight](https://epochlatch.vercel.app/#verification) |
| Network | GenLayer Clarke testnet, chain ID 4221 |
| Deployed contract | [`0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1`](https://scan.testnet-chain.genlayer.com/address/0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1) |
| Logo | [project-logo.png](project-logo.png), PNG, 1024 × 1024, 55,558 bytes |
| Deployment transaction | [Clarke EVM submission](https://scan.testnet-chain.genlayer.com/tx/0x72706b9ebd7634a4dac645f502ccff6b09ffaafad8a38b02c2fceddf849dd89f) |
| Completion transaction | [Clarke EVM submission](https://scan.testnet-chain.genlayer.com/tx/0x2d21fe6eac3a5c9fbbfc34a7eda84802f9d0baad90950069e9a8171ef22ab773) |
| Public machine-readable evidence | [Finalized Clarke evidence](https://epochlatch.vercel.app/clarke-finalized-evidence.json) |
| Exact deployed source | [Pinned Python source](https://github.com/alaminvyn/epochlatch/blob/036b1379bcabd172126caa1e0c8d17967deb3d42/contracts/epochlatch.py) |
| Source SHA-256 | `58de87af75712dbd24c04f48827ac9987d1419c45f4073db4237069d303209eb` |

## One-liner (152 / 180)

EpochLatch uses GenLayer consensus to hand off unfinished work between agents while preserving accepted checkpoints and a single active execution lease.

## Description (650 / 1,000)

EpochLatch coordinates continuity across independent agents. A task owner accepts a checkpoint, a successor binds its plan to the exact artifact commitments, and GenLayer validators independently evaluate that plan against immutable requirements. On Clarke, Relay was rejected for incompatibility and Atlas retained epoch 1. Sable passed the semantic evaluation, took authority at epoch 2, and completed the task with three source-linked notes. Both checkpoints carry the same original discovery commitment. The public control room includes a wallet-free replay. A separate finalized Clarke trace documents the deployed patch and all 16 transactions.

## Reviewer instructions (386 characters)

Open the control room without a wallet. In Operations, select Handoff rejected and Handoff accepted. Compare the execution holder, epoch and checkpoint digest. Select Previous epoch blocked and Brief completed to see the guard and the three artifacts. This timeline is the scripted replay. Open Verification for the finalized Clarke evidence, exact contract, and full transaction index.

## Expected verification outcome (272 / 500)

Clarke finalized all 16 transactions. Relay was incompatible and Atlas kept epoch 1. Sable was compatible and obtained epoch 2 without changing checkpoint 1. Sable completed the task at checkpoint 2 with three artifact commitments and the original discovery digest intact.

## Exact evidence

Use the [Clarke evidence index](CLARKE-EVIDENCE.md) for all 16 GenLayer IDs and their EVM explorer links. EVM submissions locate transactions. The finalized GenLayer receipts and latest-final state establish the semantic decisions and completion.

The [source-version record](../docs/SOURCE-VERSIONS.md) pins the original and finalized patched source. The public [finalized evidence JSON](https://epochlatch.vercel.app/clarke-finalized-evidence.json) records committee outcomes and checkpoint commitments.
