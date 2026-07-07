# Security Policy

## Vulnerability Disclosure

If you think you have discovered a security vulnerability in Compose, please report it immediately to our security response team:
Email: **[security@raindeer.social](mailto:security@raindeer.social)**

We appreciate your effort to responsibly disclose vulnerabilities to us before making them public. We will acknowledge receipt of your report within 24 hours and provide weekly updates on our progress toward mitigation.

## Cryptographic Master-Key Rotation

If the `MASTER_ENCRYPTION_KEY` of the application must be rotated, execute the master key rotation script to migrate existing database tokens cleanly without breaking active LinkedIn sessions:

```bash
# Execute key rotation script (migrates all stored tokens from OLD_KEY to NEW_KEY)
npx tsx scripts/rotate-master-key.ts --old-key="<old_base64_key>" --new-key="<new_base64_key>"
```
See [scripts/rotate-master-key.ts](scripts/rotate-master-key.ts) for details.
