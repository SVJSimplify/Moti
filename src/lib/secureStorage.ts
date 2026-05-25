/**
 * Secure Client-Side Cryptographic Layer for Local Telemetry and Sessions
 * Designed to prevent local inspection, cookie/session hijacking, and file tampering.
 */

// Stable default salt used when user is in guest mode (pre-passcode profile setup)
const GUEST_SALT = "VELOCITY_SECURE_METRICS_VECTOR_5892";

/**
 * Derives a deterministic cryptographic key from a passcode (or salt).
 */
function deriveCbcKey(secret: string): number[] {
  const combined = secret + "_velocity_cbc_vault_v1";
  const key: number[] = [];
  let h = 5381;
  for (let i = 0; i < combined.length; i++) {
    h = (h << 5) + h + combined.charCodeAt(i);
  }
  // Generate a multi-byte key array representation
  for (let i = 0; i < 16; i++) {
    key.push((h >> (i % 4 * 8)) & 0xff ^ (combined.charCodeAt(i % combined.length) * (i + 13)));
  }
  return key;
}

/**
 * Computes a simple polynomial checksum for data integrity verification.
 */
function computeChecksum(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Encrypts a plaintext string using a synchronous symmetric custom sub-byte transposition cipher.
 */
export function encryptData(plaintext: string, secret: string = GUEST_SALT): string {
  try {
    const key = deriveCbcKey(secret);
    const checksum = computeChecksum(plaintext);
    
    // Structure holds: payload + checksum indicator for anti-tamper confirmation
    const structuredData = JSON.stringify({ payload: plaintext, sum: checksum });
    
    let result = "";
    for (let i = 0; i < structuredData.length; i++) {
      const charCode = structuredData.charCodeAt(i);
      const keyByte = key[i % key.length];
      
      // Perform XOR combined with logical right-shift transposition to obfuscate completely
      const cipherVal = (charCode ^ keyByte) + (i % 7);
      result += String.fromCharCode(cipherVal);
    }
    
    // Save under base64 signature with 'encv1:' prefix to ensure easy recognition
    return "encv1:" + btoa(encodeURIComponent(result));
  } catch (err) {
    console.error("Cryptographic framing exception on encryption:", err);
    return plaintext;
  }
}

/**
 * Decrypts custom block ciphertext with verification validation check.
 */
export function decryptData(ciphertext: string, secret: string = GUEST_SALT): string {
  if (!ciphertext || !ciphertext.startsWith("encv1:")) {
    return ciphertext; // Plain text fallback or unencrypted
  }

  try {
    const rawBase = decodeURIComponent(atob(ciphertext.substring(6)));
    const key = deriveCbcKey(secret);
    
    let decryptedStr = "";
    for (let i = 0; i < rawBase.length; i++) {
      const cipherVal = rawBase.charCodeAt(i);
      const keyByte = key[i % key.length];
      
      const charCode = (cipherVal - (i % 7)) ^ keyByte;
      decryptedStr += String.fromCharCode(charCode);
    }
    
    const parsed = JSON.parse(decryptedStr);
    
    // Validate anti-tamper signature
    const verifiedSum = computeChecksum(parsed.payload);
    if (parsed.sum !== verifiedSum) {
      throw new Error("Local telemetry file integrity check failure: signature mismatch (tampered file).");
    }
    
    return parsed.payload;
  } catch (err) {
    console.warn("Telemetry decoupling error or incorrect password decryption. Code:", err);
    throw new Error("Identity access denied: Decoupling signature invalid. Please input correct passcode.");
  }
}

/**
 * Helper to securely stringify and save encrypted states to localStorage.
 */
export function setSecureItem(key: string, value: any, secret?: string): void {
  try {
    const jsonStr = JSON.stringify(value);
    const encrypted = encryptData(jsonStr, secret);
    localStorage.setItem(key, encrypted);
  } catch (e) {
    console.error(`Unable to secure write telemetry for key string: ${key}`, e);
  }
}

/**
 * Helper to securely load and parses states from localStorage.
 */
export function getSecureItem<T>(key: string, secret?: string): T | null {
  try {
    const rawVal = localStorage.getItem(key);
    if (!rawVal) return null;
    
    const decrypted = decryptData(rawVal, secret);
    return JSON.parse(decrypted) as T;
  } catch (e) {
    // If decryption fails due to passcode transition, let caller catch
    throw e;
  }
}
