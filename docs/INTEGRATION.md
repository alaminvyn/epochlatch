# Agent integration

Run `python3 -m agents.demo` from the repository root. The example starts three independent loopback HTTP listeners, discovers each Agent Card and dispatches work using JSON-RPC. Atlas fails on its second dispatch through deliberate failure injection. Relay’s declared and implemented output drops caveats. Sable checks current authority, declines to reprocess an accepted slot, generates the missing notes, then contributes them to the final checkpoint.

The input set in [sources.json](../agents/sources.json) is a short authored summary of three identified public source pages. Workers build structured artifacts from this bounded snapshot and include canonical source links. This keeps the exercise reproducible offline.

## A2A 1.0 JSON-RPC profile

The implementation targets the [A2A 1.0 specification](https://a2a-protocol.org/v1.0.0/specification/) on the wire. The supported subset is Agent Card discovery, synchronous `SendMessage` with a single `data` part, and `GetTask` for tasks this worker created. Send `A2A-Version: 1.0`. The service returns a completed Task and an attributed JSON artifact. Streaming, asynchronous callbacks, cancellation, and additional bindings are outside this integration profile. No conformance certification was performed.

```python
from agents.client import commit_artifact, discover, dispatch

endpoint = discover("http://127.0.0.1:8712")
result = dispatch(endpoint, task_id, epoch, checkpoint_digest,
                  "genlayer-lifecycle", "lifecycle-run-1")
artifact, commitment = commit_artifact(result)
```

The lease inputs come from the authoritative finalized task read. Before accepting a response, verify the requested deliverable ID, schema, expected digest, and continued authority. Use a durable artifact store to make the digest references resolvable between agents. The contract rechecks the epoch and digest when a new candidate or completion is committed.

## Connect to an approved deployment

```sh
node scripts/live-authority.mjs clarke 0xYOUR_APPROVED_CONTRACT
python3 -m agents.worker sable http://127.0.0.1:8790/authority
```

Register the demo manifest in the contract using the dedicated test agent’s controller. Send writes through the compatible wallet flow, independently of the loopback worker. The bridge serves finalized read-only authority and returns the accepted artifact bindings. Run agents only against an authority endpoint you operate and verify. The stand-alone bridge has not been exercised against an EpochLatch deployment.
