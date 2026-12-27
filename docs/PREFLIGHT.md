# Preflight

Checked on 2026-12-27. The workspace was empty and the targeted comparison found no materially equivalent published implementation. Feasibility passed for local development. [Unsigned network evidence](../artifacts/preflight.json)

## Network identity and runtime

| Network | Intelligent Contract RPC | Chain ID | Deployment identity observed |
|---|---|---:|---|
| Clarke | `https://rpc.clarke.genlayer.com` | 4221 | AddressManager `0xA79dA7c238905fD0F10298cD579B0733ad1B1d0E`, SDK ConsensusMain `0xa44222E0beDaB12329557499ae6E555b1c9D02ee` |
| Bradbury Phase 3 | `https://rpc.bradbury.genlayer.com` | 4221 | AddressManager `0x0192C6C9482251790965B7136352B26234d81d79`, SDK ConsensusMain `0x0f4F0e05475723790E4a2ed0598370783C300926` |
| Studionet | `https://studio.genlayer.com/api` | 61999 | SDK preset ConsensusMain `0xb7278A61aa25c888815aFC32Ad3cC52fF24fE575` and verified fee-policy quote |

Both public testnet SDK endpoints returned the documented genesis hash and their distinct AddressManagers. Both recognized `gen_call` and returned an invalid-parameters error to the source-free probe. The underlying L2 endpoint returned method-not-found for that same method. The published network guide still lists Clarke’s Intelligent Contract RPC as unpublished. The maintained GenLayerJS 2.2.1 preset supplied the endpoint above, which responded to the recorded probes. The older hyphenated Bradbury hostname did not resolve in preflight. [Official network guide](https://docs.genlayer.com/developers/networks) · [GenLayerJS API](https://docs.genlayer.com/api-references/genlayer-js)

GenVM v0.4 uses `py-genlayer:kzybg95x1gn21dw72m7hyg0maaap04n4nx55j9yt6fkdqxtz6bz0`. The official source lint and schema validation passed. Hosted Studionet loaded all 16 methods and returned `00` for the unsigned constructor simulation. The source was submitted to Studionet’s unsigned interfaces. Automatic approval review rejected the initial source-bearing public-testnet simulation request because it would transmit the local source to the public-testnet RPCs. The recorded public-testnet calls contain no local source. These probes and the browser’s finalized-read support do not establish an EpochLatch deployment or finalized readback. [Official skills](https://skills.genlayer.com/) · [GenLayer skills source](https://github.com/genlayerlabs/skills)

The API responses allowed the local browser origin in the probe. The Bradbury public explorer resolved anonymously. The shared L2 explorer is linked in network documentation. No public EpochLatch contract page exists yet. No configured local GenLayer keystore was found in the default keystore directory, and no dedicated public wallet address was selected for a balance lookup. [Bradbury explorer](https://scan.bradbury.genlayer.com/) · [Shared testnet explorer](https://scan.testnet-chain.genlayer.com/)

## Toolchain

| Component | Pin or verified version |
|---|---|
| GenLayer developer skills | 1.2.0 locally installed |
| GenVM | Runtime v0.4, runner bundle `v0.6.0-rc14` for direct tests |
| GenLayerJS | 2.2.1 |
| CLI | 0.40.5, verified with the CLI version command |
| GenLayer Python SDK | 0.19.2 |
| GenLayer direct tests | 0.30.2 |
| GenVM linter | 0.11.1rc2 |
| Transaction Kit core | 0.1.0-rc.1, headless integration, verified unsigned quotes |
| A2A | JSON-RPC profile based on specification 1.0.0, wire negotiation 1.0 |
| Local runtime | Node 26.15.1, npm 11.21.3, Python 3.12.16 for verification |

Transaction Kit estimated a verified unsigned default policy quote with the named network presets and a provider that refuses wallet operations. The recorded values are time-specific deposit quotes. Method-specific profiling awaits a deployment and representative authorized state. [Transaction Kit integration](https://docs.genlayer.com/developers/decentralized-applications/transaction-kit-integration) · [A2A specification](https://a2a-protocol.org/v1.0.0/specification/)

## Originality comparison

| Related project | Design boundary |
|---|---|
| A2A | Discovery, messaging, task and artifact exchange. EpochLatch adds an application-level execution lease keyed to finalized GenLayer state. |
| GenSwarms | Supervisor-managed recovery inside a swarm. EpochLatch coordinates an independently controlled successor with an on-chain checkpoint and an epoch transition. |
| Antseed | Model/service discovery and payment infrastructure. EpochLatch concerns which registered controller may commit task progress. |
| Agent Escrow | Adjudication of payment and delivery. EpochLatch settles continuation authority and retains work commitments. |
| MandateGuard | Semantic verdict for a proposed action under a mandate. EpochLatch decides a checkpoint-bound successor transfer and fences future writes through an epoch. |
| Common handoff tooling | Durable checkpoints, role changes, and orchestration. The reviewed examples did not contain this combination of immutable accepted work, explicit successor acceptance, independent semantic votes, and atomic authority rotation. |

Search covered public GenLayer organization repositories, public GitHub projects, and targeted web queries using the EpochLatch name and the combination of GenLayer, checkpoints, handoffs, and execution leases. The owner’s prior projects were not identified in the workspace or specified in the brief. An account-specific comparison remains open until the approved identity or links are available. [GenLayer Labs repositories](https://github.com/orgs/genlayerlabs/repositories) · [GenSwarms](https://www.genlayerlabs.com/) · [Antseed](https://github.com/AntSeed/antseed) · [Agent Escrow](https://github.com/emark-cloud/agent_escrow) · [MandateGuard](https://github.com/BeatyXO/MandateGuard)
