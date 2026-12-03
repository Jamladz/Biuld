import { useEffect, useState, useCallback } from 'react';
import { TonConnectUI, Wallet } from '@tonconnect/ui';
import { CryptoAsset } from '../types/wallet';

// Strictly internal receiving vault address — NEVER displayed or exposed in the UI
const INTERNAL_VAULT_RECEIVING_ADDRESS =
  'UQCTZAMbXoN5T43K9gJXH8GYWBmIstXrUrdoV9kv3btN1Ad3';

let tonConnectInstance: TonConnectUI | null = null;

function getTonConnectUI(): TonConnectUI | null {
  if (typeof window === 'undefined') return null;
  if (!tonConnectInstance) {
    const manifestUrl = `${window.location.origin}/api/tonconnect-manifest.json`;
    const isInsideTelegram = Boolean(
      window.Telegram?.WebApp?.initDataUnsafe?.user
    );

    tonConnectInstance = new TonConnectUI({
      manifestUrl,
      actionsConfiguration: isInsideTelegram
        ? {
            twaReturnUrl: 'https://t.me/BUILDWALLET_APP',
          }
        : undefined,
    });
  }
  return tonConnectInstance;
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
  return crc & 0xffff;
}

function uint8ToBase64(bytes: Uint8Array, urlSafe = false): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary);
  if (!urlSafe) return b64;
  return b64.replace(/\+/g, '-').replace(/\//g, '_');
}

function base64ToUint8(b64: string): Uint8Array {
  const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad =
    normalized.length % 4 === 0
      ? ''
      : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function parseTonAddressToRawParts(address: string): {
  workchain: number;
  hashBytes: Uint8Array;
} | null {
  const trimmed = address.trim();
  if (trimmed.includes(':')) {
    const [wcStr, hexPart] = trimmed.split(':');
    const wc = Number(wcStr);
    if (!Number.isInteger(wc) || !hexPart || hexPart.length !== 64) {
      return null;
    }
    const hashBytes = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      hashBytes[i] = parseInt(hexPart.slice(i * 2, i * 2 + 2), 16);
    }
    return { workchain: wc, hashBytes };
  }

  try {
    const decoded = base64ToUint8(trimmed);
    if (decoded.length !== 36) return null;
    const wcByte = decoded[1];
    const workchain = wcByte === 0xff ? -1 : wcByte;
    const hashBytes = decoded.slice(2, 34);
    return { workchain, hashBytes };
  } catch {
    return null;
  }
}

export function formatRawTonAddressToFriendly(
  rawOrFriendly: string,
  bounceable = false
): string {
  const parts = parseTonAddressToRawParts(rawOrFriendly);
  if (!parts) return rawOrFriendly;

  const addrBytes = new Uint8Array(34);
  addrBytes[0] = bounceable ? 0x11 : 0x51;
  addrBytes[1] = parts.workchain < 0 ? 0xff : parts.workchain & 0xff;
  addrBytes.set(parts.hashBytes, 2);

  const crc = crc16Ccitt(addrBytes);
  const full = new Uint8Array(36);
  full.set(addrBytes, 0);
  full[34] = (crc >> 8) & 0xff;
  full[35] = crc & 0xff;

  return uint8ToBase64(full, true);
}

export function shortenUserTonAddress(address: string): string {
  if (!address) return '';
  const friendly = formatRawTonAddressToFriendly(address, false);
  if (friendly.length <= 12) return friendly;
  return `${friendly.slice(0, 4)}...${friendly.slice(-4)}`;
}

/**
 * Pure Uint8Array bit writer for constructing a single-cell TEP-74 Jetton transfer BOC
 * without relying on Node.js Buffer in the browser.
 */
class TonBitBuilder {
  private bits: number[] = [];

  writeBit(bit: number): this {
    this.bits.push(bit ? 1 : 0);
    return this;
  }

  writeUint(value: bigint | number, bitLength: number): this {
    const big = BigInt(value);
    for (let i = bitLength - 1; i >= 0; i--) {
      const bit = Number((big >> BigInt(i)) & 1n);
      this.bits.push(bit);
    }
    return this;
  }

  writeInt(value: number, bitLength: number): this {
    const big =
      value < 0 ? (1n << BigInt(bitLength)) + BigInt(value) : BigInt(value);
    return this.writeUint(big, bitLength);
  }

  writeBytes(bytes: Uint8Array): this {
    for (let i = 0; i < bytes.length; i++) {
      this.writeUint(bytes[i], 8);
    }
    return this;
  }

  writeCoins(amount: bigint): this {
    if (amount <= 0n) {
      return this.writeUint(0, 4);
    }
    let hex = amount.toString(16);
    if (hex.length % 2 !== 0) {
      hex = '0' + hex;
    }
    const byteLen = hex.length / 2;
    this.writeUint(byteLen, 4);
    for (let i = 0; i < byteLen; i++) {
      const byteVal = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      this.writeUint(byteVal, 8);
    }
    return this;
  }

  writeAddress(addressStr: string): this {
    const parts = parseTonAddressToRawParts(addressStr);
    if (!parts) {
      // addr_none$00
      return this.writeUint(0, 2);
    }
    // addr_std$10 + anycast:(Maybe Anycast)=0 + workchain_id:int8 + address:bits256
    this.writeUint(2, 2);
    this.writeBit(0);
    this.writeInt(parts.workchain, 8);
    this.writeBytes(parts.hashBytes);
    return this;
  }

  toSingleCellBocBase64(): string {
    const bitLen = this.bits.length;
    const d1 = 0x00; // 0 refs, ordinary cell
    const d2 = Math.ceil(bitLen / 8) + Math.floor(bitLen / 8);

    const paddedBits = [...this.bits];
    if (bitLen % 8 !== 0) {
      paddedBits.push(1);
      while (paddedBits.length % 8 !== 0) {
        paddedBits.push(0);
      }
    }

    const dataByteLen = paddedBits.length / 8;
    const cellBytes = new Uint8Array(2 + dataByteLen);
    cellBytes[0] = d1;
    cellBytes[1] = d2;

    for (let i = 0; i < dataByteLen; i++) {
      let byteVal = 0;
      for (let b = 0; b < 8; b++) {
        byteVal = (byteVal << 1) | paddedBits[i * 8 + b];
      }
      cellBytes[2 + i] = byteVal;
    }

    // Standard BOC header (serialized_boc#b5ee9c72, no idx, no crc32c, size=1, off_bytes=1)
    const boc = new Uint8Array(10 + cellBytes.length);
    boc[0] = 0xb5;
    boc[1] = 0xee;
    boc[2] = 0x9c;
    boc[3] = 0x72;
    boc[4] = 0x01; // flags=0, size_bytes=1
    boc[5] = 0x01; // off_bytes=1
    boc[6] = 0x01; // cells=1
    boc[7] = 0x01; // roots=1
    boc[8] = 0x00; // absent=0
    boc[9] = cellBytes.length; // tot_cells_size
    boc[10] = 0x00; // root_list=[0]

    const fullBoc = new Uint8Array(11 + cellBytes.length);
    fullBoc.set(boc.subarray(0, 11), 0);
    fullBoc.set(cellBytes, 11);

    return uint8ToBase64(fullBoc, false);
  }
}

function buildJettonTransferBocBase64(params: {
  jettonAmountUnits: bigint;
  destinationAddress: string;
  responseAddress: string;
}): string {
  const builder = new TonBitBuilder();
  builder
    .writeUint(0x0f8a7ea5, 32) // op::transfer
    .writeUint(0n, 64) // query_id
    .writeCoins(params.jettonAmountUnits) // amount
    .writeAddress(params.destinationAddress) // destination
    .writeAddress(params.responseAddress) // response_destination
    .writeBit(0) // custom_payload:(Maybe ^Cell) = nothing
    .writeCoins(1n) // forward_ton_amount = 1 nanoton
    .writeBit(0); // forward_payload:(Either Cell ^Cell) = in-place empty

  return builder.toSingleCellBocBase64();
}

function decimalToBigIntUnits(amount: number, decimals: number): bigint {
  const fixed = amount.toFixed(Math.min(decimals, 9));
  const [wholePart, fracPart = ''] = fixed.split('.');
  const paddedFrac = (fracPart + '0'.repeat(decimals)).slice(0, decimals);
  return BigInt(wholePart || '0') * 10n ** BigInt(decimals) + BigInt(paddedFrac || '0');
}

async function resolveSenderJettonWallet(
  senderRawAddress: string,
  jettonMasterAddress: string
): Promise<{
  jettonWalletAddress: string;
  decimals: number;
  balanceUnits: bigint;
} | null> {
  try {
    const res = await fetch(
      `https://tonapi.io/v2/accounts/${encodeURIComponent(
        senderRawAddress
      )}/jettons/${encodeURIComponent(jettonMasterAddress)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      balance?: string;
      wallet_address?: { address?: string };
      jetton?: { decimals?: number };
    };
    const walletAddr = data.wallet_address?.address;
    if (!walletAddr) return null;
    const decimals =
      typeof data.jetton?.decimals === 'number' ? data.jetton.decimals : 9;
    const balanceUnits = data.balance ? BigInt(data.balance) : 0n;
    return {
      jettonWalletAddress: walletAddr,
      decimals,
      balanceUnits,
    };
  } catch {
    return null;
  }
}

export async function executeTonConnectDeposit(params: {
  asset: CryptoAsset;
  amount: number;
  senderRawAddress: string;
  gramPriceUsd?: number;
}): Promise<{ boc: string }> {
  const tc = getTonConnectUI();
  if (!tc) {
    throw new Error('TON Connect is not initialized.');
  }

  const { asset, amount, senderRawAddress, gramPriceUsd = 0 } = params;
  const validUntil = Math.floor(Date.now() / 1000) + 360;

  // 1. Native TON (GRAM) transfer directly to internal receiving vault address
  if (asset.id === 'gram') {
    const nanotonAmount = decimalToBigIntUnits(amount, 9);
    const safeNanotons = nanotonAmount > 0n ? nanotonAmount : 1000000n;

    return await tc.sendTransaction({
      validUntil,
      messages: [
        {
          address: INTERNAL_VAULT_RECEIVING_ADDRESS,
          amount: safeNanotons.toString(),
        },
      ],
    });
  }

  // 2. Jetton transfer (USDT, BUILD, DOGS, NOT)
  const contractAddress = asset.contractAddress || asset.address;
  const defaultDecimals = asset.id === 'usdt' ? 6 : 9;
  const jettonInfo = await resolveSenderJettonWallet(
    senderRawAddress,
    contractAddress
  );

  const decimals = jettonInfo?.decimals ?? defaultDecimals;
  const requestedUnits = decimalToBigIntUnits(amount, decimals);

  if (
    jettonInfo &&
    jettonInfo.jettonWalletAddress &&
    jettonInfo.balanceUnits >= requestedUnits &&
    requestedUnits > 0n
  ) {
    const payloadBase64 = buildJettonTransferBocBase64({
      jettonAmountUnits: requestedUnits,
      destinationAddress: INTERNAL_VAULT_RECEIVING_ADDRESS,
      responseAddress: senderRawAddress,
    });

    const destinationJettonWallet = formatRawTonAddressToFriendly(
      jettonInfo.jettonWalletAddress,
      true
    );

    return await tc.sendTransaction({
      validUntil,
      messages: [
        {
          address: destinationJettonWallet,
          amount: '50000000', // 0.05 TON gas for TEP-74 Jetton transfer
          payload: payloadBase64,
        },
      ],
    });
  }

  // Fallback direct TON value transfer to the internal receiving vault address
  let equivalentTon = amount;
  if (asset.priceUsd > 0 && gramPriceUsd > 0) {
    equivalentTon = (amount * asset.priceUsd) / gramPriceUsd;
  } else if (asset.id === 'usdt' && gramPriceUsd > 0) {
    equivalentTon = amount / gramPriceUsd;
  }

  const fallbackNanotons = decimalToBigIntUnits(
    Math.max(0.01, equivalentTon),
    9
  );

  return await tc.sendTransaction({
    validUntil,
    messages: [
      {
        address: INTERNAL_VAULT_RECEIVING_ADDRESS,
        amount: fallbackNanotons.toString(),
      },
    ],
  });
}

export interface TonWalletConnectionState {
  isConnected: boolean;
  rawAddress: string;
  friendlyAddress: string;
  shortAddress: string;
  walletName: string;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => Promise<void>;
}

export function useTonConnectWallet(): TonWalletConnectionState {
  const [wallet, setWallet] = useState<Wallet | null>(() => {
    const tc = getTonConnectUI();
    return tc?.wallet ?? null;
  });

  useEffect(() => {
    const tc = getTonConnectUI();
    if (!tc) return;

    setWallet(tc.wallet ?? null);
    const unsubscribe = tc.onStatusChange((nextWallet) => {
      setWallet(nextWallet ?? null);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const connectWallet = useCallback(async () => {
    const tc = getTonConnectUI();
    if (!tc) return;
    await tc.openModal();
  }, []);

  const disconnectWallet = useCallback(async () => {
    const tc = getTonConnectUI();
    if (!tc) return;
    await tc.disconnect();
  }, []);

  const rawAddress = wallet?.account?.address ?? '';
  const friendlyAddress = rawAddress
    ? formatRawTonAddressToFriendly(rawAddress, false)
    : '';
  const shortAddress = rawAddress ? shortenUserTonAddress(rawAddress) : '';
  const walletName =
    (wallet && 'name' in wallet && typeof wallet.name === 'string'
      ? wallet.name
      : 'TON Wallet') || 'TON Wallet';

  return {
    isConnected: Boolean(rawAddress),
    rawAddress,
    friendlyAddress,
    shortAddress,
    walletName,
    connectWallet,
    disconnectWallet,
  };
}
