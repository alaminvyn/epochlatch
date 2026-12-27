# Reviewer guide

Open **Reviewer mode** from the home page or use `/#reviewer`. The application opens without a wallet. **Next step** moves through the saved record. Any row can be opened directly.

1. Inspect **Checkpoint 01 accepted** and open the discovery note. It includes a canonical A2A source URL and a content commitment.
2. Open **Atlas interrupted**. The fixture deliberately stops Atlas after its first accepted note.
3. Open **Handoff rejected**. Relay’s method drops required caveats. The saved verdict is incompatible, Atlas retains epoch 01, and the checkpoint digest stays fixed.
4. Open **Handoff accepted**. Compare the bound offer and the authority card. Sable holds epoch 02 against the same checkpoint and evidence that commits to the accepted note.
5. Open **Previous epoch blocked**. The old worker cannot dispatch under epoch 01 and the contract rejects completion from that epoch.
6. Open **Brief completed**. Checkpoint 02 carries all three source notes. The original note keeps its exact digest.

The HTTP workers generated the artifacts and a local adapter executed the contract source with scripted leader and validator assessments. Download [the machine-readable run](../public/reviewer-evidence.json). The GenVM direct tests replay validator callbacks separately with matching, divergent, and malformed model fixtures. [Unsigned RPC evidence](../artifacts/preflight.json) captures network and runtime checks independently.

Latest visual QA is available for [desktop workspace](../artifacts/workspace-desktop.png), [mobile workspace](../artifacts/workspace-mobile.png), [desktop reviewer](../artifacts/reviewer-desktop.png), and [mobile reviewer](../artifacts/reviewer-mobile.png).

**Live network** exposes finalized task and agent reads when an approved deployment address is configured. Public transaction links and finalized on-chain evidence are pending.
