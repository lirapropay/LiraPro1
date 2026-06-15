---
name: VAPID key format
description: VAPID keys must be generated via web-push library, not WebCrypto. Wrong format causes push subscription failures.
---

## Rule
Always generate VAPID keys using `web-push.generateVAPIDKeys()`, never via `crypto.subtle.generateKey()`.

**Why:** Push notification VAPID keys must be 65-byte uncompressed EC public keys (starting with `0x04`). WebCrypto's `generateKey` produces keys in a different format (JWK or raw bytes without the prefix) that the web-push library rejects at runtime.

**How to apply:**
```js
import webpush from 'web-push';
const { publicKey, privateKey } = webpush.generateVAPIDKeys();
```
Store as `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` secrets. The public key is Base64url-encoded, 87 characters long.
