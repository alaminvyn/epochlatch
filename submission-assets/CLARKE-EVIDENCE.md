# EpochLatch finalized Clarke evidence

- Contract [`0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1`](https://scan.testnet-chain.genlayer.com/address/0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1), task `docs-brief-042`, chain 4221, verified Clarke ConsensusMain `0xa44222E0beDaB12329557499ae6E555b1c9D02ee`.
- Deployed source SHA-256 `58de87af75712dbd24c04f48827ac9987d1419c45f4073db4237069d303209eb`. Exact bytes are in the local bundle under `source/contracts/epochlatch.py`.
- All 16 transactions finalized successfully with majority agreement. [Finalized readback](../artifacts/clarke-patched-finalized-completion.json) · [Independent refresh](../artifacts/clarke-patched-final-readiness-refresh.json) · [Evidence checksums](../artifacts/clarke-patched-submission-evidence-manifest.json)
- Relay was incompatible with requirements and output. Sable passed requirements, continuity and output and acquired epoch 2. [Relay evaluation](https://scan.testnet-chain.genlayer.com/tx/0x6404ddca48ab7accd87634fa07612fb378bd08931156f5728c9d865fe6a8cb67) · [Sable evaluation](https://scan.testnet-chain.genlayer.com/tx/0xaf58857507e7d400bd70774b4cca43040ff79da709ae400c7996608bddff0160)
- Checkpoint 2 links to checkpoint 1. [Checkpoint 1 acceptance](https://scan.testnet-chain.genlayer.com/tx/0x8e19f770692823877968ae984346967e1958b004db00a9e8a4cbe4f4b278b9fd) · [Checkpoint 2 acceptance](https://scan.testnet-chain.genlayer.com/tx/0x09088952023fe727da32e8fca089b904af8f35da21668ab5c0166148069c0608) · [Completion](https://scan.testnet-chain.genlayer.com/tx/0x2d21fe6eac3a5c9fbbfc34a7eda84802f9d0baad90950069e9a8171ef22ab773)
- [Atlas worker](../artifacts/clarke-patched-atlas-worker.json) · [Sable worker](../artifacts/clarke-patched-sable-worker.json) · [Unsigned stale call](../artifacts/clarke-patched-stale-epoch-unsigned.json) · [Model-backed Studio leader preflight](../artifacts/epochlatch-studio-model-preflight.json) · [Scripted replay recording](https://epochlatch.vercel.app/reviewer-evidence.json)

## Checkpoints and artifact commitments

| Record | SHA-256 |
|---|---|
| Checkpoint 1 | `1bcb3b57cd64a032caf0cac1b7f2df8c43a8a0650d47430172de5fdd933d672e` |
| Checkpoint 2 | `2e5e003c9ccfe9bcd6f72ff4ae4f4aa9291220063a384de8d9dd3f9132023ae0` |
| a2a-discovery | `ca9238f17318e5d50e7d1583f03484ca0a9dbe7300e80e1d717149c62f2769a2` |
| genlayer-lifecycle | `8e96d0e62f2d9c7eb10581fc6ab345c3ac2a6460708cbf6802820a5b182c6b7e` |
| genlayer-routing | `f962444915d35bb402f05758c47f84aa4c692da9d1047abe4e2992a9a002c511` |

## Finalized transactions

| Step | Action | GenLayer ID | Public EVM evidence |
|---:|---|---|---|
| 1 | Deploy patched contract | `0xf112b07837c39b1071fe44c82b4d73f5a211155bda041e0b69c8f54f3a83d993` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x72706b9ebd7634a4dac645f502ccff6b09ffaafad8a38b02c2fceddf849dd89f) |
| 2 | Register Atlas | `0x988b8f1c1da35ff8ed3a0ad17329ebf4fc1668cf22a9ef2f2a4fafffe0b1d0c2` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x3417af0f33bf3815eb56c424cb3c7d9907ec55f213b297ee2ed2cfa7757f7c61) |
| 3 | Create the task | `0xfa045fd3ce5b3fc59d71874b90b1ea6b7453ed7b2e62c1c5639043ea32c40975` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x424de99d3bef74a06705b4ec3c42e2a8b661cadcecd6a16e2cb027dedf4bf3d7) |
| 4 | Register Relay | `0xbaf1f2ff21a3e213d12637692c2291fbd4500245307f6fcf85f4b2881a3bfd99` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x63890cf2008cbf8c324e93a319bd7b005651f082f8b755b2fc093478fc079f58) |
| 5 | Register Sable | `0x6360946a9eb3c6bd74c946f8d4657d1c6e7cebeb80d4fe59c8179289cc9f5cdf` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x87c49410483bee6387052e09634c037481ccff951e7bab42ae5d5dd0eca951a6) |
| 6 | Submit checkpoint 1 | `0xc30d913e87274d47997231645472021f75a4f2ec22393e70ade6cf0bbfd5d582` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x5c5927ab24a47ad25fb43d13e8ced35aadb9f128e19da56b16299ea18ee6bfde) |
| 7 | Accept checkpoint 1 | `0xd2a126617b9123c8869c569bf46a0afdff983b35ae9a0d122cfa2cd1d1092b0e` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x8e19f770692823877968ae984346967e1958b004db00a9e8a4cbe4f4b278b9fd) |
| 8 | Propose Relay | `0x5686e5277c7e4512657152dd73efb8a6aa560c83b649051abffaccf729ab3624` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x55711ed6797dc181a501e39531f317895315be59a89dcf6c4eae50bf0719183e) |
| 9 | Record Relay acceptance | `0x414416ed5ed013475688d3a94e8e9d14387c7e6d4b1faa7cc8a5524dc4c7431e` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x39d6a1d46ab41793e33d5cb62b56b4d5252995f3c07ed296315b6ce34f31d5bf) |
| 10 | Evaluate Relay | `0xfd776be1c3688496936567d47063ac807e23608cf4593cdab06dbf23cfce5a43` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x6404ddca48ab7accd87634fa07612fb378bd08931156f5728c9d865fe6a8cb67) |
| 11 | Propose Sable | `0xaa60085ec28e21cd8eee405f8e8e7abf6a00314001f136c82c7e3513a6928bc4` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0xdc0f1c6fa3a2ea1a4462adc98ac8e946e5bda20407dbe8140daf22264537ccb8) |
| 12 | Record Sable acceptance | `0x7c08c63a7ee019bceec6a26103d5a73d5882101ef71c66fc8589c4f5fbe93537` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0xb28140d61e361c9e863cd78d2cfac70dac5a96c31a12232d9cbd58f6751e2667) |
| 13 | Evaluate Sable | `0x9609aa021d5ba84d737d16a51fa27cbae283198cd1ab5b73a33fa14481c38274` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0xaf58857507e7d400bd70774b4cca43040ff79da709ae400c7996608bddff0160) |
| 14 | Submit checkpoint 2 | `0xaac39a0ba953651b5f0dbf00e8191a4aeccf0e70e5b817953c6d5e9c298bbac7` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0xbeb4c28aecd0141e8c315c4b86bda6b6f5b4e177dcd69521313c967ca54281ee) |
| 15 | Accept checkpoint 2 | `0x2dc5ed0530d86eef733be998e8131571c4385ee3cb3340acb88b7eb0649fa4f4` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x09088952023fe727da32e8fca089b904af8f35da21668ab5c0166148069c0608) |
| 16 | Complete the task | `0xc6ea6e07613be70cc36aa7a968f0cfdac1b4100e91314541973365e9205f98cd` | [Explorer](https://scan.testnet-chain.genlayer.com/tx/0x2d21fe6eac3a5c9fbbfc34a7eda84802f9d0baad90950069e9a8171ef22ab773) |
