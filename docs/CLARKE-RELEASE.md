# Clarke release checkpoint

The verified official Clarke SDK endpoint accepted the owner-approved unsigned constructor simulation and returned status 0 on GenVM v0.4.0-rc1. Chain ID, genesis hash, and AddressManager were checked before sending the scanned contract source. [Unsigned evidence](../artifacts/clarke-unsigned.json)

## Test-wallet plan

The minimum is two distinct controllers. Use the Atlas wallet for deployment, task ownership, the original lease, checkpoint acceptance, and evaluation. The second wallet can control both Relay and Sable manifests because the contract requires separation between the active holder and each offered successor. Using a third dedicated wallet for Relay is appropriate when demonstrating independent providers for both offers. No public address was supplied or verified for any wallet. The local demo uses fixture addresses.

| Evidence | Wallet A | Wallet B | Total |
|---|---:|---:|---:|
| Deploy, register three manifests, create task and submit and accept the initial checkpoint | 5 | 2 | 7 |
| Propose, accept, and evaluate the rejected and accepted offers | 4 | 2 | 6 |
| Optional completion after the transfer | 1 | 2 | 3 |

The minimum handoff proof is 13 transactions. Including completion gives 16. Both counts assume no retries or appeals and a read-only stale-lease check.

The verified low-preset default deposit was 0.003000000000018429 GEN for a single transaction. Applying that default to this count gives 0.039000000000239577 GEN for 13 transactions or 0.048000000000294864 GEN for 16. This is an illustrative deposit budget. EVM gas is additional, actual fees and refunds vary, and method-specific quotes need the deployed contract and finalized representative state. Each transaction still requires explicit wallet confirmation.
