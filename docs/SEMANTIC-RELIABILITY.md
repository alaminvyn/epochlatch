# Clarke semantic consensus diagnosis

The deployed source at `0xBF44d2db8A7805F479781A8eAD196cc4BE5085cD` matched SHA-256 `ec598d4acda7ef353dea28a74dd5b604216dc9acc0691bc3ecc75e81e779a74e`. The original bytes are preserved at `97176cb5bc637b7a6c80024fdcb9b0d112545ca4:contracts/epochlatch.py`. This diagnosis records the original deployment and pre-deployment testing. The local patch was subsequently deployed at a new Clarke address and all 16 transactions finalized. [Current source and evidence](SOURCE-VERSIONS.md)

## What Clarke recorded

| Evaluation | Leader output decoded from Clarke’s equivalence block | Network outcome |
| --- | --- | --- |
| Relay | FAIL for requirements, continuity, and output | Majority agreement, `INCOMPATIBLE` |
| Original Sable, before appeal | PASS on all three axes | Two matching returns, two nondeterministic disagreements and one timeout. `NO_MAJORITY`. |
| Original Sable appeal | PASS on all three axes | Five matching returns, five nondeterministic disagreements and one timeout. `NO_MAJORITY`. |
| Clarified Sable offer | `axes: null` | Majority agreement on the fail-closed `INSUFFICIENT_EVIDENCE` outcome |

The original validator required its complete parsed axis map to equal the leader’s. For the two original Sable rounds, the public evidence shows a valid all-PASS leader result and too few matching independent results. An independently returned FAIL, UNCLEAR or malformed reply would all disagree with that leader. The public votes do not identify which kind of mismatch a particular validator returned.

For the clarified offer, a valid UNCLEAR assessment would still have populated `axes`. The recorded null means the deployed parser did not accept the leader response. It required bare JSON within 256 characters, exactly three keys, and exact enum strings. The public receipt contains the normalized output only. The Clarke debug endpoint declined full trace access, so the original rejected text and its exact formatting or schema defect cannot be recovered from this evidence. A fenced JSON reply is a verified reproduction of the parser failure, not a claim that Clarke received that particular reply.

[Public receipts](../artifacts/clarke-semantic-public-receipts.json) · [Decoded outputs and historical first-round snapshot](../artifacts/clarke-semantic-decoded-evidence.json) · [Original evaluation](../artifacts/clarke-write-13-receipt.json) · [Appeal](../artifacts/clarke-sable-appeal-decision.json) · [Clarified evaluation](../artifacts/clarke-write-recovery-3-receipt.json)

## Targeted local patch

- The parser accepts bare JSON or one enclosing JSON fence within 512 bytes. It rejects duplicate keys, extra fields, invalid enums, surrounding prose, and multiple documents. The pinned SDK’s JSON mode parses into a dictionary before contract validation and does not preserve duplicate keys. The patch keeps strict parsing of the raw response to retain that check. [GenLayer prompting guidance](https://docs.genlayer.com/developers/intelligent-contracts/crafting-prompts)
- The prompt gives explicit anchors for all three axes. It separates already-accepted commitments from the work being evaluated, while still requiring evidence that the plan preserves accepted work and satisfies the original constraints.
- Every validator still performs its own full assessment. A valid result can agree on the operational outcome without having to identify identical failed axes. Any independent FAIL or UNCLEAR still rejects a leader’s compatible verdict. The compatible class contains only one triplet, three PASS values. A malformed result cannot validate a substantive assessment. For non-compatible decisions, stored axes are the leader’s diagnostic assessment under a validated outcome.
- Authorization, checkpoint and manifest bindings, hard constraints, evidence digest, replay checks, and lease state transitions are unchanged.

## Verification and recovery

Official GenVM lint and schema validation passed. Fifteen targeted GenVM direct cases covered positive Sable, negative Relay, malformed outputs, independent validator comparisons, and stale lease rejection. The in-process GLSim unsigned RPC test used recorded Relay evidence and the actual clarified Clarke Sable input. Scripted responses exercised positive and negative decisions, malformed evidence handling, and stale-epoch rejection. The unsigned calls preserved state. No external model request was made. GLSim supplies local execution and mocked responses; the direct runner separately exercised independent validator comparisons.

On the existing deployment, an unsigned `propose_handoff` simulation succeeded against checkpoint 1 and the task’s current epoch 1 authority. A subsequent read confirmed the probe proposal did not persist. A fresh separately approved offer is therefore technically possible on the existing deployment. This only proves proposal admission. It does not predict a compatible verdict or resolve the original response-handling and validator-agreement risk. Appeals also remain subject to their decision windows and any further approval. [Existing deployment probe](../artifacts/clarke-existing-recovery-probe.json)

The existing constructor did not register an authorized upgrader, and the contract exposes no code upgrade method. The runtime locks its code slot by default. Applying the local patch on-chain would require a revised deployment and approval. The existing contract and evidence can remain as historical verification. [GenLayer upgradability](https://docs.genlayer.com/developers/intelligent-contracts/features/upgradability)
