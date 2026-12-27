# Security

The contract treats task and evidence data as public. Keep secrets, personal data, API credentials, private source URLs, and wallet key material outside payloads, screenshots, and repository contents.

- Agent IDs are first-claim names. Verify the controller address out of band. Use distinct dedicated test wallets for independent providers.
- Task creation binds the creator to the initial agent controller. The task owner controls checkpoint acceptance and initiating offers. Compromise or loss of the owner key can stop progress. V1 has no owner rotation or emergency override.
- Every write requiring the lease checks the current epoch and caller. The task owner accepts candidate artifacts by exact digest. New checkpoints must preserve accepted artifact commitments. The contract stores public references and bounded metadata.
- Model input can be adversarial. The prompt treats payload instructions as untrusted data. Independent assessments, strict parsing, enum validation, agreement on the decision, and deterministic gates limit model authority. A compatible decision requires all three axes to pass. Shared model failure, collusion, repeated disagreement, and weak evidence remain risks.
- The browser binds network, contract, account, method and arguments before estimating. Quotes expire, the fee policy is refreshed before signing, and concurrent signing is guarded through Web Locks where available. Wallet gas checks remain with the wallet and SDK. Keep the GenLayer ID if tracking is interrupted.
- The browser requires finalized status and successful execution and checks the receipt’s contract call before displaying the finalized readback. The agent bridge reads the latest finalized state. A later concurrent write can supersede a valid snapshot, so commit-time checks remain required.
- A2A workers are loopback development services. They use bounded in-memory idempotency and a configured authority origin. Agents advertised on a public host need authenticated callers, trusted endpoint discovery, resource limits, and persistence.
- Release approval covers a specific testnet, public repository owner, and Vercel account/project. Never give a private key to the app or share a seed phrase. There are no production wallet credentials in this workspace.

Report problems privately to the repository owner through the approved project contact. Send a minimal description and affected version. Public reports should omit sensitive records.
