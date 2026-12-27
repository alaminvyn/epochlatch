# Reviewer guide

Open [EpochLatch Operations](https://epochlatch.vercel.app/) without a wallet. Start with the handoff timeline.

1. Open **Checkpoint 01 accepted**. Under **Checkpoint continuity**, inspect the discovery artifact and its source.
2. Select **Atlas interrupted**, then **Handoff rejected**. Relay’s continuation plan drops required caveats. Atlas retains epoch 1.
3. Select **Handoff accepted**. Sable holds epoch 2. Checkpoint 1 and the discovery commitment carry over.
4. Select **Previous epoch blocked**, then **Brief completed**. Checkpoint 2 shows all three notes and the original discovery commitment.

Operations is a scripted replay produced by local A2A workers and a local adapter. In [Verification](https://epochlatch.vercel.app/#verification), the Studio preflight records an unsigned model-backed leader simulation. The **Clarke testnet** section records finalized validator consensus on the patched deployment.

For on-chain review, open the [Clarke contract](https://scan.testnet-chain.genlayer.com/address/0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1). Match the GenLayer IDs and EVM hash links in the [16-transaction evidence index](../submission-assets/CLARKE-EVIDENCE.md). Use the [finalized state readback](../artifacts/clarke-patched-finalized-completion.json) to verify the Sable lease, completion, both checkpoints, and the three artifact commitments. Review the [exact deployed source](SOURCE-VERSIONS.md). The live browser tools are unconfigured and transactions remain on hold.
