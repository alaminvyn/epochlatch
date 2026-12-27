# Builder submission draft

**Project name**

EpochLatch

**Primary tag**

Agent Infrastructure

**Secondary tags**

Intelligent Contracts, A2A

**One-liner** (150 / 180 characters)

EpochLatch transfers unfinished work between agents using GenLayer consensus, preserving accepted checkpoints and granting one active execution lease.

**Description** (641 / 1000 characters)

EpochLatch is a continuity protocol for independent agents. The task owner accepts a checkpoint, the successor commits to its artifacts, and GenLayer validators independently assess the continuation plan against immutable requirements. A compatible decision advances the execution epoch and transfers the active lease. A rejected offer preserves the current holder. The A2A demonstration builds a source-linked technical brief, interrupts Atlas, rejects an offer that drops required caveats, and lets Sable resume from the accepted checkpoint. EpochLatch rejects writes from the previous epoch and retains every accepted artifact commitment.

**Walkthrough**

Open Operations in the control room. Inspect Checkpoint 01, then open the rejected Relay offer and the accepted Sable offer. Compare the active holder, epoch, and checkpoint digest. Open Previous epoch blocked and Brief completed, then compare the source-note commitment across the two checkpoints. The saved run uses real loopback A2A services and scripted local assessments.

**Expected verification outcome** (278 / 500 characters)

Relay’s offer retains Atlas at epoch 01. Sable’s compatible offer transfers authority to epoch 02 and preserves the accepted checkpoint digest. The previous epoch cannot commit, and Sable completes with all three cited notes. This behavior is recorded in the local replay.

**Release metadata**

[Public repository](https://github.com/alaminvyn/epochlatch) · [Control room](https://epochlatch.vercel.app/) · [Source versions and verification](../docs/SOURCE-VERSIONS.md)

The walkthrough is a scripted local replay. Studio independently exercised the patched evaluator with genuine model responses in a single leader simulation. Clarke has a historical deployment and receipts. The recorded finalized Clarke task remains with Atlas at epoch 1. The updated patch is undeployed and transactions are on hold.
