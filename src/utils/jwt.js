const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** base64url -> UTF-8 string. Pure JS, so it works in Hermes and Jest alike. */
function base64UrlDecode(input) {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of b64) {
    if (ch === '=') break;
    const value = ALPHABET.indexOf(ch);
    if (value === -1) throw new Error('Invalid base64');
    buffer = buffer * 64 + value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      const unit = 2 ** bits;
      bytes.push(Math.floor(buffer / unit));
      buffer %= unit;
    }
  }
  // Bytes -> UTF-8 string.
  return decodeURIComponent(bytes.map(b => `%${b.toString(16).padStart(2, '0')}`).join(''));
}

/**
 * Returns the payload claims of a JWT, or null when the token is missing or malformed.
 * The signature is not verified here: the server does that on every request.
 */
export function decodeJwt(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const claims = JSON.parse(base64UrlDecode(parts[1]));
    return claims && typeof claims === 'object' ? claims : null;
  } catch (e) {
    return null;
  }
}
