import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { abi, createClient } from 'genlayer-js';
import { studionet, testnetBradbury, testnetClarke } from 'genlayer-js/chains';
import { createTransactionKit } from '@genlayer/transaction-kit';

const code = await readFile(new URL('../contracts/epochlatch.py', import.meta.url), 'utf8');
const deploy = {
  type: 'deploy', from: '0x0000000000000000000000000000000000000001',
  to: '0x0000000000000000000000000000000000000000',
  data: abi.transactions.serialize([new TextEncoder().encode(code),
    abi.calldata.encode(abi.calldata.makeCalldataObject(undefined, [], undefined)), new Uint8Array([0])]),
};
const expected = {
  Bradbury: '0x0192c6c9482251790965b7136352b26234d81d79',
  Clarke: '0xa79da7c238905fd0f10298cd579b0733ad1b1d0e',
};
const genesis = '0x17d89764d4f4f963158fc4c5e8f2cb670c2837740b35f37081c12860c3df97e4';
const forbiddenProvider = { request: async () => { throw new Error('Preflight has no wallet'); } };
const checked = async fn => {
  try { return await fn(); }
  catch (error) { return { error: String(error.shortMessage ?? error.message).slice(0, 420) }; }
};
async function rpc(url, method, params) {
  const response = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:5173' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(14000),
  });
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message);
  return { data: payload.result, cors: response.headers.get('access-control-allow-origin') };
}
async function probe(name, chain) {
  const rpcUrl = chain.rpcUrls.default.http[0];
  const sdk = createClient({ chain });
  const consensus = chain.consensusMainContract;
  const [chainId, blockZero, manager, dryRun, quote, schema] = await Promise.all([
    checked(() => rpc(rpcUrl, 'eth_chainId', [])),
    checked(async () => (await rpc(rpcUrl, 'eth_getBlockByNumber', ['0x0', false])).data?.hash),
    checked(async () => {
      if (chain.isStudio) return { presetConsensus: consensus.address };
      const selector = consensus.abi.find(item => item.name === 'getAddressManager')
        ? 'getAddressManager' : 'addressManager';
      const address = await sdk.call({ to: consensus.address,
        data: selector === 'getAddressManager' ? '0x5492f302' : '0x3ab76e9f' });
      return address.data ? '0x' + address.data.slice(-40) : null;
    }),
    chain.isStudio ? checked(() => rpc(rpcUrl, 'gen_call', [deploy]))
      : checked(() => rpc(rpcUrl, 'gen_call', [])),
    checked(async () => {
      const kit = createTransactionKit({ chain, provider: forbiddenProvider });
      const value = await kit.estimate({ preset: 'low' });
      return { source: value.source, verification: value.verification.status,
        depositWei: String(value.feeValue), gasless: !!value.gasless };
    }),
    chain.isStudio ? checked(async () => {
      const result = await rpc(rpcUrl, 'gen_getContractSchemaForCode', ['0x' + Buffer.from(code).toString('hex')]);
      return { methods: Object.keys(result.data.methods), cors: result.cors };
    }) : null,
  ]);
  return { network: name, rpcUrl, expectedChainId: chain.id, chainId, blockZero, consensus: consensus.address,
    addressManager: manager, expectedAddressManager: expected[name] ?? null,
    identityConfirmed: !!expected[name] && chainId.data === '0x107d' && blockZero === genesis && manager === expected[name],
    dryRun, quote, schema };
}
const evidence = {
  kind: 'unsigned-rpc-probes',
  sourceSha256: createHash('sha256').update(code).digest('hex'),
  networks: await Promise.all([probe('Bradbury', testnetBradbury), probe('Clarke', testnetClarke), probe('Studionet', studionet)]),
};
const serialized = JSON.stringify(evidence, null, 2) + '\n';
if (process.argv.includes('--save')) await writeFile(new URL('../artifacts/preflight.json', import.meta.url), serialized);
console.log(serialized);
