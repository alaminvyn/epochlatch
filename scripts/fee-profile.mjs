/** Profile representative writes on an approved deployed contract. Never signs. */
import { readFile } from 'node:fs/promises';
import { createClient } from 'genlayer-js';
import { studionet, testnetBradbury, testnetClarke } from 'genlayer-js/chains';
import { TransactionHashVariant } from 'genlayer-js/types';

const targets = {
  clarke: [testnetClarke, '0xa79da7c238905fd0f10298cd579b0733ad1b1d0e'],
  bradbury: [testnetBradbury, '0x0192c6c9482251790965b7136352b26234d81d79'],
  studionet: [studionet, null],
};
const [network, contract, input] = process.argv.slice(2);
if (!Object.hasOwn(targets, network) || !/^0x[0-9a-f]{40}$/i.test(contract ?? '') || !input) {
  throw new Error('Usage: node scripts/fee-profile.mjs clarke|bradbury|studionet CONTRACT CASES.json');
}
const [chain, manager] = targets[network];
const client = createClient({ chain });
const consensus = chain.consensusMainContract.address;
if (await client.getChainId() !== chain.id) throw new Error('CHAIN_ID_MISMATCH');
if (manager) {
  const [block, result] = await Promise.all([
    client.getBlock({ blockNumber: 0n }),
    client.call({ to: consensus, data: '0x5492f302' }),
  ]);
  if (block.hash !== '0x17d89764d4f4f963158fc4c5e8f2cb670c2837740b35f37081c12860c3df97e4' ||
      result.data?.slice(-40).toLowerCase() !== manager.slice(2)) throw new Error('CONSENSUS_DEPLOYMENT_MISMATCH');
}
const variant = TransactionHashVariant.LATEST_FINAL;
const protocol = await client.readContract({ address: contract, functionName: 'protocol', transactionHashVariant: variant });
if (protocol !== 'epochlatch/1') throw new Error('CONTRACT_MISMATCH');
const methods = {};
const observed = [];
const cases = JSON.parse(await readFile(input, 'utf8'));
const numeric = value => typeof value === 'string' && /^u256:\d+$/.test(value) ? BigInt(value.slice(5)) : value;
if (!Array.isArray(cases) || !cases.length) throw new Error('At least one authorized public test case is required.');
for (const sample of cases) {
  if (!/^[a-z_]{3,27}$/.test(sample.method) || !/^0x[0-9a-f]{40}$/i.test(sample.from) || !Array.isArray(sample.args)) {
    throw new Error('Invalid method, sender or arguments in a test case.');
  }
  const estimate = await client.estimateTransactionFeesForWrite({
    address: contract, functionName: sample.method, args: sample.args.map(numeric),
    account: { address: sample.from, type: 'json-rpc' }, transactionHashVariant: variant,
  });
  if (!estimate.observed || estimate.observed.recommendedExecutionBudgetPerRound <= 0n) {
    throw new Error(`RPC did not return measured execution accounting for ${sample.method}.`);
  }
  const keys = ['leaderTimeunitsAllocation', 'validatorTimeunitsAllocation', 'executionBudgetPerRound', 'totalMessageFees'];
  const highest = methods[sample.method] ?? {};
  for (const key of keys) {
    const value = estimate.distribution[key];
    if (value > BigInt(highest[key] ?? '-1')) highest[key] = value.toString();
  }
  methods[sample.method] = highest;
  observed.push({ method: sample.method, observed: estimate.observed });
}
console.log(JSON.stringify({
  version: 1, network, contract, consensus, chainId: chain.id, measuredAt: new Date().toISOString(),
  methods, observed,
}, (_, value) => typeof value === 'bigint' ? value.toString() : value, 2));
