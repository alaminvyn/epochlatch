/** Read-only authority bridge for standalone loopback A2A workers. */
import { createServer } from 'node:http';
import { createClient } from 'genlayer-js';
import { studionet, testnetBradbury, testnetClarke } from 'genlayer-js/chains';
import { TransactionHashVariant } from 'genlayer-js/types';

const targets = {
  clarke: [testnetClarke, '0xa79da7c238905fd0f10298cd579b0733ad1b1d0e'],
  bradbury: [testnetBradbury, '0x0192c6c9482251790965b7136352b26234d81d79'],
  studionet: [studionet, null],
};
const [name, address, port = '8790'] = process.argv.slice(2);
if (!Object.hasOwn(targets, name) || !/^0x[0-9a-f]{40}$/i.test(address ?? '') ||
    !/^\d{1,5}$/.test(port) || +port < 1024 || +port > 65535) {
  throw new Error('Usage: node scripts/live-authority.mjs clarke|bradbury|studionet CONTRACT [PORT]');
}
const [chain, manager] = targets[name];
const client = createClient({ chain });
const read = (functionName, args) => client.readContract({
  address, functionName, args, transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
});

async function verify() {
  if (await client.getChainId() !== chain.id) throw new Error('CHAIN_ID_MISMATCH');
  if (manager) {
    const [block, result] = await Promise.all([
      client.getBlock({ blockNumber: 0n }),
      client.call({ to: chain.consensusMainContract.address, data: '0x5492f302' }),
    ]);
    if (block.hash !== '0x17d89764d4f4f963158fc4c5e8f2cb670c2837740b35f37081c12860c3df97e4' ||
        result.data?.slice(-40).toLowerCase() !== manager.slice(2)) throw new Error('CONSENSUS_DEPLOYMENT_MISMATCH');
  } else {
    await client.getCurrentFeePolicy();
  }
  if (await read('protocol', []) !== 'epochlatch/1') throw new Error('CONTRACT_MISMATCH');
}
await verify();
createServer(async (request, response) => {
  response.setHeader('content-type', 'application/json');
  response.setHeader('cache-control', 'no-store');
  const taskId = /^\/authority\/([a-z0-9][a-z0-9._-]{0,47})$/.exec(request.url)?.[1];
  if (request.method !== 'GET' || !taskId) {
    response.writeHead(404).end('{"error":"not found"}');
    return;
  }
  try {
    await verify();
    const task = await read('get_task', [taskId]);
    if (!task.id) {
      response.writeHead(404).end('{"error":"unknown finalized task"}');
      return;
    }
    const checkpoint = task.checkpoint ? await read('get_checkpoint', [taskId, BigInt(task.checkpoint)]) : null;
    if (checkpoint && checkpoint.digest !== task.checkpointDigest) throw new Error('CHECKPOINT_MISMATCH');
    response.end(JSON.stringify({ ...task, acceptedArtifacts: checkpoint?.artifacts ?? {} }));
  } catch {
    response.writeHead(503).end('{"error":"finalized authority unavailable"}');
  }
}).listen(Number(port), '127.0.0.1', () => console.log(`Authority at http://127.0.0.1:${port}/authority`));
