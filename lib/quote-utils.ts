import * as Crypto from "expo-crypto";

export function normalizeQuoteText(text: string): string {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase("en-US")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export async function fingerprintQuote(text: string): Promise<string> {
  const normalized = normalizeQuoteText(text);
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, normalized);
}
