# Verification

The patched EpochLatch deployment on Clarke completed the full 16-transaction workflow. Every transaction finalized with successful execution and majority agreement. Task `docs-brief-042` is `COMPLETED` under Sable at epoch 2. Checkpoint 2 links to checkpoint 1 and preserves the original discovery digest alongside the two remaining artifact commitments. [Finalized completion](../artifacts/clarke-patched-finalized-completion.json) · [Read-only refresh](../artifacts/clarke-patched-final-readiness-refresh.json) · [All 16 transactions](../submission-assets/CLARKE-EVIDENCE.md)

| Evidence | What it establishes |
|---|---|
| [Finalized Relay evaluation](../artifacts/clarke-patched-tx10-receipt.json) | Clarke’s committee reached majority agreement on `INCOMPATIBLE`. The owner’s accepted checkpoint and Atlas’s epoch-1 lease stayed intact. |
| [Finalized Sable evaluation](../artifacts/clarke-patched-tx13-receipt.json) and [finalized completion](../artifacts/clarke-patched-finalized-completion.json) | Clarke’s committee reached majority agreement on `COMPATIBLE`. The final readback records Sable at epoch 2, all three artifacts, both decisions, and both checkpoints. |
| [Worker evidence](../artifacts/clarke-patched-atlas-worker.json) and [Sable run](../artifacts/clarke-patched-sable-worker.json) | Both local HTTP workers used finalized authority. The stale Atlas dispatch was rejected. |
| [Unsigned stale call](../artifacts/clarke-patched-stale-epoch-unsigned.json) | Clarke rejected an epoch-1 completion from Atlas after epoch 2 settled. The public RPC returned a generic user error. |
| [Studio preflight](../artifacts/epochlatch-studio-model-preflight.json) | Model-backed unsigned leader execution checked both semantic paths and checkpoint preservation. |
| [Local replay](../public/reviewer-evidence.json) | Scripted walkthrough of the worker and contract flow. |
| [Exact source records](SOURCE-VERSIONS.md) and [evidence hashes](../artifacts/clarke-patched-submission-evidence-manifest.json) | Reproduce the deployed patch and distinguish the original deployment and its historical receipts. |

The Vercel site presents these records with the wallet-free replay and configuration-gated live tools. Browser-side live reads remain unavailable on the public site. [Reviewer guide](REVIEWER.md) · [Public Verification](https://epochlatch.vercel.app/#verification)
