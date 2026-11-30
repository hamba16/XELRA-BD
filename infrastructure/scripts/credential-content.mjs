// Cryptography SDKs contain the PEM delimiter as a parser string. Match key
// material after it, including escaped newlines in JS/JSON bundles.
export function hasPrivateCredential(text) {
  return /sb_secret_[A-Za-z0-9_-]{20,}|-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----(?:\s|\\[rn])+[A-Za-z0-9+/=]{32,}/.test(text);
}
