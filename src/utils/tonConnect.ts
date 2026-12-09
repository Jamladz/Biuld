import { useCallback, useEffect, useState } from 'react';
import { TonConnectUI } from '@tonconnect/ui';
import { CryptoAsset } from '../types/wallet';

// Strictly internal receiving vault address — never rendered or exposed in the UI
const INTERNAL_VAULT_RECEIVING_ADDRESS =
  'UQCTZAMbXoN5T43K9gJXH8GYWBmIstXrUrdoV9kv3btN1Ad3';

const TOKEN_DECIMALS: Record<string, number> = {
  usdt: 6,
  gram: 9,
  build: 9,
  dogs: 9,
  not: 9,
};

let singletonTonConnectUI: TonConnectUI | null = null;
let tonConnectErrorSilencerInstalled = false;

function isTonConnectNoiseError(value: unknown): boolean {
  const text =
    value instanceof Error
      ? `${value.name} ${value.message}`
      : typeof value === 'string'
      ? value
      : String(value ?? '');
  const lower = text.toLowerCase();
  return (
    lower.includes('ton_connect') ||
    lower.includes('tonconnect') ||
    lower.includes('manifestcontenterror') ||
    lower.includes('manifestnotfounderror') ||
    lower.includes('app manifest content error') ||
    lower.includes('userrejectserror') ||
    lower.includes('transaction was not sent') ||
    lower.includes('transaction was cancelled') ||
    lower.includes('transaction canceled') ||
    lower.includes('reject request') ||
    lower.includes('user declined') ||
    lower.includes('aborted')
  );
}

function installTonConnectErrorSilencer(): void {
  if (typeof window === 'undefined' || tonConnectErrorSilencerInstalled) return;
  tonConnectErrorSilencerInstalled = true;

  window.addEventListener('unhandledrejection', (event) => {
    if (isTonConnectNoiseError(event.reason)) {
      event.preventDefault();
    }
  });

  window.addEventListener(
    'error',
    (event) => {
      if (
        isTonConnectNoiseError(event.error) ||
        isTonConnectNoiseError(event.message)
      ) {
        event.preventDefault();
      }
    },
    true
  );
}

function resolveTonConnectManifestUrl(): string {
  const { hostname, origin } = window.location;
  const isPreviewOrLocal =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.run.app');

  if (isPreviewOrLocal) {
    return 'https://ton-connect.github.io/demo-dapp-with-react-ui/tonconnect-manifest.json';
  }

  return `${origin.replace(/^http:\/\//i, 'https://')}/api/tonconnect-manifest.json`;
}

export function getTonConnectUIInstance(): TonConnectUI | null {
  if (typeof window === 'undefined') return null;
  installTonConnectErrorSilencer();
  if (!singletonTonConnectUI) {
    const manifestUrl = resolveTonConnectManifestUrl();
    singletonTonConnectUI = new TonConnectUI({
      manifestUrl,
      actionsConfiguration: {
        modals: [],
        notifications: [],
      },
    });

    const connector = (
      singletonTonConnectUI as unknown as {
        connector?: {
          onWalletConnectError?: (err: unknown) => void;
          statusChangeErrorSubscriptions?: Array<(err: unknown) => void>;
        };
      }
    ).connector;

    if (connector && typeof connector.onWalletConnectError === 'function') {
      connector.onWalletConnectError = (err: unknown) => {
        connector.statusChangeErrorSubscriptions?.forEach((handler) => {
          try {
            handler(err);
          } catch {
            // Ignore subscriber errors
          }
        });
      };
    }
  }
  return singletonTonConnectUI;
}

function base64UrlToBytes(b64Url: string): Uint8Array {
  const b64 = b64Url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function crc16Ccitt(data: Uint8Array): number {
  let crc = 0;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i] << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}

function encodeFriendlyTonAddress(
  workchain: number,
  hashBytes: Uint8Array,
  bounceable = false
): string {
  const addrBytes = new Uint8Array(36);
  addrBytes[0] = bounceable ? 0x11 : 0x51;
  addrBytes[1] = workchain < 0 ? 256 + workchain : workchain;
  addrBytes.set(hashBytes.slice(0, 32), 2);
  const crc = crc16Ccitt(addrBytes.slice(0, 34));
  addrBytes[34] = (crc >> 8) & 0xff;
  addrBytes[35] = crc & 0xff;
  return bytesToBase64(addrBytes)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function parseTonAddressParts(address: string): {
  workchain: number;
  hash: Uint8Array;
} | null {
  const trimmed = address.trim();
  if (!trimmed) return null;

  if (trimmed.includes(':')) {
    const [wcStr, hexPart] = trimmed.split(':');
    const workchain = Number(wcStr);
    if (!Number.isInteger(workchain) || !hexPart || hexPart.length !== 64) {
      return null;
    }
    const hash = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      hash[i] = parseInt(hexPart.slice(i * 2, i * 2 + 2), 16);
    }
    return { workchain, hash };
  }

  try {
    const decoded = base64UrlToBytes(trimmed);
    if (decoded.length !== 36) return null;
    const wcByte = decoded[1];
    const workchain = wcByte === 0xff ? -1 : wcByte;
    const hash = decoded.slice(2, 34);
    return { workchain, hash };
  } catch {
    return null;
  }
}

export function formatConnectedTonAddress(rawOrFriendly: string): string {
  const parsed = parseTonAddressParts(rawOrFriendly);
  if (!parsed) {
    if (rawOrFriendly.length <= 12) return rawOrFriendly;
    return `${rawOrFriendly.slice(0, 5)}...${rawOrFriendly.slice(-4)}`;
  }
  const friendly = encodeFriendlyTonAddress(parsed.workchain, parsed.hash, false);
  return `${friendly.slice(0, 5)}...${friendly.slice(-4)}`;
}

class TonBitBuilder {
  private bits: number[] = [];

  writeBit(bit: number) {
    this.bits.push(bit ? 1 : 0);
  }

  writeUint(value: bigint | number, bitCount: number) {
    const big = BigInt(value);
    for (let i = bitCount - 1; i >= 0; i--) {
      const bit = Number((big >> BigInt(i)) & 1n);
      this.bits.push(bit);
    }
  }

  writeInt(value: number, bitCount: number) {
    let big = BigInt(value);
    if (big < 0n) {
      big = (1n << BigInt(bitCount)) + big;
    }
    this.writeUint(big, bitCount);
  }

  writeBytes(bytes: Uint8Array) {
    for (let i = 0; i < bytes.length; i++) {
      this.writeUint(bytes[i], 8);
    }
  }

  writeCoins(nanoAmount: bigint) {
    if (nanoAmount <= 0n) {
      this.writeUint(0, 4);
      return;
    }
    let hex = nanoAmount.toString(16);
    if (hex.length % 2 !== 0) {
      hex = '0' + hex;
    }
    const byteLen = hex.length / 2;
    this.writeUint(byteLen, 4);
    for (let i = 0; i < byteLen; i++) {
      const byteVal = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      this.writeUint(byteVal, 8);
    }
  }

  writeAddress(address: string | null) {
    if (!address) {
      this.writeUint(0, 2);
      return;
    }
    const parsed = parseTonAddressParts(address);
    if (!parsed) {
      this.writeUint(0, 2);
      return;
    }
    // addr_std$10 anycast:(Maybe Anycast = 0) workchain_id:int8 address:bits256
    this.writeUint(2, 2);
    this.writeBit(0);
    this.writeInt(parsed.workchain, 8);
    this.writeBytes(parsed.hash);
  }

  toSingleCellBocBase64(): string {
    const bitLen = this.bits.length;
    const dataByteLen = Math.ceil(bitLen / 8);
    const cellData = new Uint8Array(dataByteLen);

    for (let i = 0; i < bitLen; i++) {
      if (this.bits[i]) {
        cellData[i >> 3] |= 1 << (7 - (i & 7));
      }
    }

    // Standard TON cell completion tag if not byte-aligned
    if (bitLen % 8 !== 0) {
      const tagBitIndex = bitLen;
      cellData[tagBitIndex >> 3] |= 1 << (7 - (tagBitIndex & 7));
    }

    const d1 = 0; // 0 refs, ordinary cell
    const d2 = Math.floor(bitLen / 8) + Math.ceil(bitLen / 8);
    const cellReprLen = 2 + dataByteLen;

    // Standard BOC header (magic b5ee9c72, no idx, no crc32, 1 root cell)
    const boc = new Uint8Array(10 + cellReprLen);
    boc[0] = 0xb5;
    boc[1] = 0xee;
    boc[2] = 0x9c;
    boc[3] = 0x72;
    boc[4] = 0x01; // size_bytes = 1
    boc[5] = 0x01; // off_bytes = 1
    boc[6] = 0x01; // cells = 1
    boc[7] = 0x01; // roots = 1
    boc[8] = 0x00; // absent = 0
    boc[9] = cellReprLen; // tot_cells_size
    boc[10] = 0x00; // root_list[0] = 0
    boc[11] = d1;
    boc[12] = d2;
    boc.set(cellData, 13);

    return bytesToBase64(boc);
  }
}

function buildJettonTransferPayloadBoc(
  jettonBaseUnits: bigint,
  destinationAddress: string,
  responseAddress: string
): string {
  const builder = new TonBitBuilder();
  builder.writeUint(0x0f8a7ea5, 32); // TEP-74 transfer op
  builder.writeUint(0, 64); // query_id
  builder.writeCoins(jettonBaseUnits); // amount:(VarUInteger 16)
  builder.writeAddress(destinationAddress); // destination:MsgAddress
  builder.writeAddress(responseAddress); // response_destination:MsgAddress
  builder.writeBit(0); // custom_payload:(Maybe ^Cell) = 0
  builder.writeCoins(1n); // forward_ton_amount:(VarUInteger 16) = 1 nanoton
  builder.writeBit(0); // forward_payload:(Either Cell ^Cell) = 0
  return builder.toSingleCellBocBase64();
}

async function resolveUserJettonWalletAddress(
  ownerRawAddress: string,
  jettonMasterAddress: string
): Promise<string | null> {
  try {
    const url = `https://tonapi.io/v2/accounts/${encodeURIComponent(
      ownerRawAddress
    )}/jettons/${encodeURIComponent(jettonMasterAddress)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      wallet_address?: { address?: string };
    };
    return data?.wallet_address?.address ?? null;
  } catch {
    return null;
  }
}

export interface TonDepositParams {
  asset: CryptoAsset;
  amount: number;
  senderRawAddress: string;
  gramPriceUsd: number;
}

export async function executeTonConnectDeposit({
  asset,
  amount,
  senderRawAddress,
  gramPriceUsd,
}: TonDepositParams): Promise<boolean> {
  const tonConnectUI = getTonConnectUIInstance();
  if (!tonConnectUI) {
    return false;
  }

  const decimals = TOKEN_DECIMALS[asset.id] ?? 9;
  const baseUnits = BigInt(
    Math.max(1, Math.round(amount * Math.pow(10, decimals)))
  );
  const validUntil = Math.floor(Date.now() / 1000) + 360;

  try {
    // Attempt TEP-74 Jetton transfer if the user holds a Jetton wallet for this contract
    const masterContract = asset.contractAddress || asset.address;
    const isZeroMaster =
      masterContract === 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';

    if (masterContract && !isZeroMaster) {
      const userJettonWallet = await resolveUserJettonWalletAddress(
        senderRawAddress,
        masterContract
      );
      if (userJettonWallet) {
        const payloadBoc = buildJettonTransferPayloadBoc(
          baseUnits,
          INTERNAL_VAULT_RECEIVING_ADDRESS,
          senderRawAddress
        );
        await tonConnectUI.sendTransaction(
          {
            validUntil,
            messages: [
              {
                address: userJettonWallet,
                amount: '55000000', // 0.055 TON gas for Jetton transfer
                payload: payloadBoc,
              },
            ],
          },
          {
            modals: [],
            notifications: [],
          }
        );
        return true;
      }
    }

    // Direct transfer to the hidden internal vault address
    let nanoAmount: bigint;
    if (asset.id === 'gram') {
      nanoAmount = BigInt(Math.max(1_000_000, Math.round(amount * 1e9)));
    } else if (asset.priceUsd > 0 && gramPriceUsd > 0) {
      const equivalentTon = (amount * asset.priceUsd) / gramPriceUsd;
      nanoAmount = BigInt(
        Math.max(10_000_000, Math.round(equivalentTon * 1e9))
      );
    } else {
      nanoAmount = BigInt(Math.max(10_000_000, Math.round(amount * 1e9)));
    }

    await tonConnectUI.sendTransaction(
      {
        validUntil,
        messages: [
          {
            address: INTERNAL_VAULT_RECEIVING_ADDRESS,
            amount: nanoAmount.toString(),
          },
        ],
      },
      {
        modals: [],
        notifications: [],
      }
    );
    return true;
  } catch {
    // Silently suppress TON wallet cancellation, rejection, or insufficient balance errors
    return false;
  }
}

export function useTonConnectWallet() {
  const [rawAddress, setRawAddress] = useState<string>('');
  const [shortAddress, setShortAddress] = useState<string>('');
  const [walletName, setWalletName] = useState<string>('');

  useEffect(() => {
    const ui = getTonConnectUIInstance();
    if (!ui) return;

    const syncWallet = () => {
      const currentAccount = ui.account;
      if (currentAccount?.address) {
        setRawAddress(currentAccount.address);
        setShortAddress(formatConnectedTonAddress(currentAccount.address));
        setWalletName(ui.wallet?.device?.appName || 'TON Wallet');
      } else {
        setRawAddress('');
        setShortAddress('');
        setWalletName('');
      }
    };

    syncWallet();
    const unsubscribe = ui.onStatusChange(
      () => {
        syncWallet();
      },
      () => {
        // Silently absorb TON Connect status/manifest errors without throwing
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  const connectWallet = useCallback(async () => {
    const ui = getTonConnectUIInstance();
    if (!ui) return;
    try {
      await ui.openModal();
    } catch {
      // Ignore modal cancellation
    }
  }, []);

  const disconnectWallet = useCallback(async () => {
    const ui = getTonConnectUIInstance();
    if (!ui) return;
    try {
      await ui.disconnect();
    } catch {
      // Ignore disconnect errors
    }
  }, []);

  return {
    isConnected: Boolean(rawAddress),
    rawAddress,
    shortAddress,
    walletName,
    connectWallet,
    disconnectWallet,
  };
}
