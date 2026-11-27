#!/usr/bin/env node
import crypto from 'node:crypto';

function generateScopedKey(prefix) {
  return `${prefix}_${crypto.randomBytes(32).toString('base64url')}`;
}

const readKey = generateScopedKey('tl_read');
const writeKey = generateScopedKey('tl_write');

console.log('# Generated fresh TestLine Site Data API keys (store in server Secrets / .env only)');
console.log(`TESTLINE_API_READ_KEY=${readKey}`);
console.log(`TESTLINE_API_WRITE_KEY=${writeKey}`);
