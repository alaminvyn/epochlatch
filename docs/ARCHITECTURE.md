# Protocol architecture

EpochLatch uses GenLayer consensus to decide whether a specific successor can continue a specific task from its accepted checkpoint. The decision has an operational effect. A compatible offer changes who is allowed to checkpoint or complete the task.

```mermaid
sequenceDiagram
    participant O as Task owner
    participant A as Original agent
    participant C as EpochLatch
    participant B as Successor
    A->>C: Submit candidate at epoch 1
    O->>C: Accept exact candidate digest
    O->>C: Propose successor at the accepted checkpoint
    B->>C: Accept and submit continuity evidence
    O->>C: Request evaluation
    C->>C: Check hard requirements and independently assess evidence
    alt Compatible
        C->>C: Activate successor at epoch 2
        B->>C: Read finalized execution authority
        B->>C: Submit remaining artifacts at epoch 2
        O->>C: Accept candidate
        B->>C: Complete from accepted checkpoint
    else Incompatible or insufficient evidence
        C->>C: Retain current lease and accepted checkpoint
    end
```

## Deterministic state

| Operation | Authorization and commitments |
|---|---|
| `publish_manifest` | First caller claims an agent ID. The controller can publish a new revision using the expected prior revision. Prior revision and digest stay available. |
| `create_task` | The initial agent controller creates the task and becomes task owner. The owner, task requirements, and requirements digest have no update path. The initial manifest must satisfy declared hard requirements. |
| `submit_checkpoint` | The active holder must use the current epoch and previous digest. The new checkpoint must carry each accepted commitment byte for byte. |
| `accept_checkpoint` | The task owner accepts the exact pending candidate at the current epoch and head. The accepted history is append-only. |
| `propose_handoff` | The task owner binds the offer to the exact epoch, checkpoint, immutable requirements digest, and a distinct successor controller and manifest revision. |
| `accept_handoff` | The successor controller explicitly accepts. The evidence lists every accepted artifact digest and a plan for exactly the remaining deliverables. Duplicate bindings are rejected. |
| `evaluate_handoff` | The owner starts evaluation. A stable compatible result updates holder and epoch atomically with the decision and discards pending work from the old lease. |
| `complete_task` | The active holder commits once from an accepted checkpoint containing the complete deliverable set. The completion retains the exact accepted commitments and closes the lease. |

A later accepted checkpoint, epoch, or successor manifest revision invalidates an older pending offer at the next write. Historic offers and manifests remain inspectable. After a negative or unresolved assessment, only a fresh offer can make progress. Owner absence blocks further checkpoint acceptance or handoffs in v1.

## Semantic evaluation

Deterministic checks cover sender, epoch, digests, remaining deliverable IDs, schema names, task type, and declared capabilities. Hard incompatibility is recorded without a model call.

Within the GenVM nondeterministic block, each validator consumes the same complete record of the immutable task requirements, accepted checkpoint, pinned manifest, owner justification, and successor evidence. The leader and each validator independently call the model. The equivalence principle requires exact agreement on the three normalized axes `requirements`, `continuity`, and `output`. Each value must be `PASS`, `FAIL`, or `UNCLEAR`. The parser rejects duplicate keys, additional fields, and oversized output. It normalizes malformed outputs to a fail-closed result. A valid result cannot match a malformed replacement. A disagreement keeps the contract write from reaching consensus under this equivalence rule.

All three axes must pass to transfer the lease. Any fail records incompatibility. Otherwise an unclear or malformed assessment records insufficient evidence if it obtains agreement. No prose from model output enters protocol state. The assessment checks the submitted evidence and declared methods. Capability evidence is public and self-reported, so the task owner reviews the commitments before accepting them. [GenVM documentation](https://docs.genlayer.com/understand-genlayer-protocol/core-concepts/genvm)

## Content commitments

Hashes are lowercase SHA-256 of canonical JSON for manifests, checkpoints and evidence. Canonical JSON sorts object keys, uses compact separators, and escapes non-ASCII characters. Artifact digests in the example use the same encoding. References can be public HTTPS locations or content-addressed `sha256:` identifiers. Consumers must fetch from a trusted artifact store and check bytes before use. Task identifiers and artifact references are scoped to the protocol deployment. Chain and deployment identity are verified separately.

The lease fences application writes and cooperating workers. An unrelated system or external side effect has its own authorization and concurrency rules. A production consumer that writes externally must enforce its own fencing at the destination.
