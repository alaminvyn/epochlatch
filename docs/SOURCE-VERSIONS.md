# EpochLatch source versions

| Version | Clarke deployment | Exact source |
|---|---|---|
| Original | `0xBF44d2db8A7805F479781A8eAD196cc4BE5085cD` | [`97176cb5bc637b7a6c80024fdcb9b0d112545ca4`](https://github.com/alaminvyn/epochlatch/blob/97176cb5bc637b7a6c80024fdcb9b0d112545ca4/contracts/epochlatch.py), SHA-256 `ec598d4acda7ef353dea28a74dd5b604216dc9acc0691bc3ecc75e81e779a74e` |
| Patched, finalized | `0x67B2687f842bEF1da9752a475ec6E4b1E27C8CC1` | [`036b1379bcabd172126caa1e0c8d17967deb3d42`](https://github.com/alaminvyn/epochlatch/blob/036b1379bcabd172126caa1e0c8d17967deb3d42/contracts/epochlatch.py), SHA-256 `58de87af75712dbd24c04f48827ac9987d1419c45f4073db4237069d303209eb` |

The original deployment’s evidence is historical. Its original Sable evaluation and appeal reached no majority. A clarified offer returned insufficient evidence. [Original receipt](../artifacts/clarke-deployment-receipt.json) · [Decoded decisions](../artifacts/clarke-semantic-decoded-evidence.json) · [Diagnosis](SEMANTIC-RELIABILITY.md)

The patched deployment completed all 16 transactions on Clarke. Relay was incompatible. Sable acquired epoch 2 and completed the task at checkpoint 2, preserving checkpoint 1 and the discovery commitment. [Patched deployment receipt](../artifacts/clarke-patched-tx1-receipt.json) · [Finalized state](../artifacts/clarke-patched-finalized-completion.json) · [Transaction links](../submission-assets/CLARKE-EVIDENCE.md)

Before deployment, Studio ran an unsigned leader simulation using a temporary constructor around the same patch. The harness SHA-256 is `53423debb6cca8f79d5f9a1306a07bc4efa6c1fdabd7c16ab9c5512af9eab3a5`. That simulation used real model responses. The finalized Clarke evidence separately records committee consensus. [Studio preflight](../artifacts/epochlatch-studio-model-preflight.json)
