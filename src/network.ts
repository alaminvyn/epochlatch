import { abi, createClient } from 'genlayer-js';
import { TransactionHashVariant, type TransactionHash } from 'genlayer-js/types';
import { studionet, testnetBradbury, testnetClarke } from 'genlayer-js/chains';
import { createTransactionKit } from '@genlayer/transaction-kit';
import type { Eip1193Provider, FeeSuggestions, PolicyQuote, SubmitInput, TrackedStatus } from '@genlayer/transaction-kit';
import type { Authority, Agent, Checkpoint, Proposal } from './types';

export type Address = `0x${string}`;

const genesis = '0x17d89764d4f4f963158fc4c5e8f2cb670c2837740b35f37081c12860c3df97e4';
export const NETWORKS = {
  bradbury: { name: 'Bradbury · Phase 3', chain: testnetBradbury, manager: '0x0192c6c9482251790965b7136352b26234d81d79' },
  clarke: { name: 'Clarke', chain: testnetClarke, manager: '0xa79da7c238905fd0f10298cd579b0733ad1b1d0e' },
  studionet: { name: 'Studionet', chain: studionet, manager: null },
};
const requestedNetwork = import.meta.env.VITE_EPOCHLATCH_NETWORK || 'clarke';
export const networkKey = Object.hasOwn(NETWORKS, requestedNetwork) ? requestedNetwork as keyof typeof NETWORKS : null;
export const network = networkKey && NETWORKS[networkKey];
export const contractAddress = address(import.meta.env.VITE_EPOCHLATCH_CONTRACT);
export const defaultTask = String(import.meta.env.VITE_EPOCHLATCH_TASK || '');
export const TOKEN = /^[a-z0-9][a-z0-9._-]{0,47}$/;
export const QUOTE_TTL = 60_000;

export function address(value: unknown): Address | null {
  return typeof value === 'string' && /^0x[0-9a-f]{40}$/i.test(value) && !/^0x0{40}$/.test(value)
    ? value.toLowerCase() as Address : null;
}

export function walletError(error: unknown) {
  const value = error as { code?: number; shortMessage?: string; message?: string; cause?: unknown };
  let cursor = value;
  for (let depth = 0; cursor && depth < 5; depth += 1) {
    if (cursor.code === 4001 || /user (rejected|denied)|cancelled by user/i.test(cursor.message ?? '')) {
      return 'Wallet request cancelled.';
    }
    if (/insufficient funds|exceeds.*balance/i.test(cursor.message ?? '')) {
      return 'Insufficient test GEN for the fee deposit and network gas.';
    }
    cursor = cursor.cause as typeof value;
  }
  return value?.shortMessage ?? value?.message ?? 'The request could not be completed.';
}

export function requireFreshQuote(original: PolicyQuote, current: PolicyQuote, issued: number, now: number,
  originalHash: string, currentHash: string) {
  if (now - issued >= QUOTE_TTL || original.verification.status !== 'verified' ||
    current.verification.status !== 'verified' || original.total !== current.total || originalHash !== currentHash) {
    throw new Error('The quote expired or the live fee policy changed. Request a new quote.');
  }
}

export function receiptSucceeded(status: TrackedStatus) {
  return status.statusName === 'FINALIZED' && status.executionResultName === 'FINISHED_WITH_RETURN' && status.successful === true;
}

export function statusExplorer(id: string) {
  return network ? `${network.chain.blockExplorers?.default.url ?? ''}/tx/${id}` : null;
}

function configured() {
  if (!network || !contractAddress) throw new Error('No approved EpochLatch deployment is configured.');
  return { ...network, target: contractAddress, sdk: createClient({ chain: network.chain }) };
}

async function finalized(method: string, args: (string | bigint)[] = []) {
  const { sdk, target } = configured();
  return sdk.readContract({ address: target, functionName: method, args, transactionHashVariant: TransactionHashVariant.LATEST_FINAL });
}

export async function verifyDeployment() {
  const { sdk, chain, manager } = configured();
  const consensus = chain.consensusMainContract?.address;
  if (!consensus || await sdk.getChainId() !== chain.id) throw new Error('Network identity could not be verified.');
  if (manager) {
    const [block, result] = await Promise.all([
      sdk.getBlock({ blockNumber: 0n }),
      sdk.call({ to: consensus, data: '0x5492f302' }),
    ]);
    if (block.hash !== genesis || result.data?.toLowerCase().slice(-40) !== manager.slice(2)) {
      throw new Error('Consensus deployment identity differs from the selected network.');
    }
  } else {
    // Studio emulates the consensus fee-policy call at the configured preset address.
    await sdk.getCurrentFeePolicy();
  }
  if (await finalized('protocol') !== 'epochlatch/1') throw new Error('Configured address did not return EpochLatch v1.');
}

function found<T>(value: unknown) {
  return value && typeof value === 'object' && Object.keys(value).length ? value as T : null;
}

export async function loadTask(id: string) {
  if (!TOKEN.test(id)) throw new Error('Enter a task ID using lowercase letters, numbers, dots, dashes or underscores.');
  await verifyDeployment();
  const task = found<Authority>(await finalized('get_task', [id]));
  if (!task) return null;
  const checkpointCount = Math.min(task.checkpoint, 12);
  const proposalCount = Math.min(task.proposalCount, 12);
  const [checkpoints, proposals, pending, holder] = await Promise.all([
    Promise.all(Array.from({ length: checkpointCount }, (_, i) =>
      finalized('get_checkpoint', [id, BigInt(task.checkpoint - i)]).then(found<Checkpoint>))),
    Promise.all(Array.from({ length: proposalCount }, (_, i) =>
      finalized('get_proposal_at', [id, BigInt(task.proposalCount - i)]).then(found<Proposal>))),
    finalized('get_pending', [id]).then(found<Checkpoint>),
    finalized('get_manifest', [task.holder, BigInt(task.holderRevision)]).then(found<Agent>),
  ]);
  return { task, pending, holder, checkpoints: checkpoints.filter(item => item !== null),
    proposals: proposals.filter(item => item !== null) };
}

export async function loadAgent(id: string, pinnedRevision?: bigint) {
  if (!TOKEN.test(id)) throw new Error('Enter a valid agent ID.');
  await verifyDeployment();
  const identity = found<Agent>(await finalized('get_agent', [id]));
  return identity ? found<Agent>(await finalized('get_manifest', [id, pinnedRevision ?? BigInt(identity.revision)])) : null;
}

export async function loadProposal(task: string, id: string) {
  await verifyDeployment();
  return found<Proposal>(await finalized('get_proposal', [task, id]));
}

export interface Wallet extends Eip1193Provider {
  on?: (event: string, callback: () => void) => void;
  removeListener?: (event: string, callback: () => void) => void;
}

export function getWallet() {
  return (window as Window & { ethereum?: Wallet }).ethereum;
}

async function walletIdentity(provider: Wallet, prompt: boolean) {
  const { chain } = configured();
  const networkId = await provider.request({ method: 'eth_chainId' });
  if (typeof networkId !== 'string' || !/^0x[0-9a-f]+$/i.test(networkId) || Number(networkId) !== chain.id) {
    throw new Error(`Switch the wallet to chain ${chain.id} before continuing.`);
  }
  const accounts = await provider.request({ method: prompt ? 'eth_requestAccounts' : 'eth_accounts' });
  const selected = Array.isArray(accounts) && address(accounts[0]);
  if (!selected) throw new Error('Select an authorized dedicated test wallet.');
  return selected;
}

async function suggestions(): Promise<FeeSuggestions | undefined> {
  if (!network || !contractAddress) return undefined;
  const response = await fetch('/fee-profile.json', { cache: 'no-store' });
  if (!response.ok) return undefined;
  try {
    const profile = await response.json();
    if (profile.network === networkKey && address(profile.contract) === contractAddress &&
      profile.consensus?.toLowerCase() === network.chain.consensusMainContract?.address.toLowerCase()) return profile;
  } catch {
    // A profile is optional, and an unverifiable profile is ignored.
  }
  return undefined;
}

export async function prepareWallet(method: string, args: (string | bigint)[]) {
  const provider = getWallet();
  if (!provider) throw new Error('An EIP-1193 wallet is required for testnet writes.');
  const { chain, target, sdk } = configured();
  await verifyDeployment();
  const account = await walletIdentity(provider, true);
  let sentHash: Address | undefined;
  const guardedProvider: Wallet = {
    request: async (input) => {
      if (input.method === 'eth_sendTransaction' && await walletIdentity(provider, false) !== account) {
        throw new Error('The selected wallet account changed.');
      }
      const result = await provider.request(input);
      if (input.method === 'eth_sendTransaction' && typeof result === 'string' && /^0x[0-9a-f]{64}$/i.test(result)) {
        sentHash = result as Address;
      }
      return result;
    },
  };
  const kit = createTransactionKit({ chain, provider: guardedProvider, account, suggestions: await suggestions() });
  const tx: SubmitInput = { kind: 'write', method, address: target, args };
  const quote = await kit.estimate({ preset: 'low' }, tx);
  if (quote.verification.status !== 'verified') throw new Error('Live fee policy verification failed.');
  return {
    quote, account, issued: Date.now(), tx,
    submit: async (issued: number) => {
      if (await walletIdentity(provider, false) !== account) throw new Error('The selected wallet account changed.');
      await verifyDeployment();
      const current = await kit.estimate({ preset: 'low' }, tx);
      requireFreshQuote(quote, current, issued, Date.now(),
        kit.verification(quote, tx).feeConfigHash, kit.verification(current, tx).feeConfigHash);
      if (await sdk.getBalance({ address: account }) < quote.total) {
        throw new Error('Insufficient funds for the quoted fee deposit.');
      }
      return kit.submit(quote, tx);
    },
    evmHash: () => sentHash,
  };
}

export async function track(hash: Address, update: (state: TrackedStatus) => void) {
  const { chain } = configured();
  const kit = createTransactionKit({ chain, provider: { request: async () => {
    throw new Error('Read-only transaction tracker.');
  } } });
  let latest: TrackedStatus | undefined;
  try {
    return await kit.track(hash, state => {
      latest = state;
      update(state);
      if (['CANCELED', 'UNDETERMINED', 'LEADER_TIMEOUT', 'VALIDATORS_TIMEOUT'].includes(state.statusName ?? '')) {
        throw new Error('NETWORK_REPORTED_UNRESOLVED');
      }
    }, { until: 'finalized' });
  } catch (error) {
    if (latest && error instanceof Error && error.message === 'NETWORK_REPORTED_UNRESOLVED') return latest;
    throw error;
  }
}

export async function readReceiptBinding(hash: Address, method: string, subject: string, proposal?: string) {
  const { sdk, target } = configured();
  if (!/^0x[0-9a-f]{64}$/i.test(hash)) throw new Error('Invalid GenLayer transaction ID.');
  const receipt = await sdk.getTransaction({ hash: hash as TransactionHash });
  const decoded = receipt.txDataDecoded;
  const raw = receipt.data?.calldata as { raw?: number[] } | undefined;
  const call = decoded && 'callData' in decoded ? decoded.callData
    : raw?.raw ? abi.calldata.decode(Uint8Array.from(raw.raw)) : null;
  if (address(receipt.recipient ?? receipt.to_address) !== target ||
      !call || call[''] !== method || call.args?.[0] !== subject ||
      (proposal && call.args?.[1] !== proposal)) {
    throw new Error('The finalized receipt could not be bound to this contract method and record.');
  }
  return receipt.resultName;
}
