import { describe, expect, it } from 'vitest';
import { checkPublicUrl, isBlockedAddress } from './ssrf';

describe('isBlockedAddress', () => {
  it.each([
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0',
    '224.0.0.1', '255.255.255.255', '198.18.0.1', '::1', '::', 'fe80::1', 'fc00::1', 'fd00:ec2::254', '::ffff:127.0.0.1',
    '::ffff:169.254.169.254', '::ffff:7f00:1', '64:ff9b::a00:1', 'ff02::1', '2001:db8::1', 'not-an-ip',
  ])('blocks %s', (ip) => expect(isBlockedAddress(ip)).toBe(true));

  it.each(['8.8.8.8', '1.1.1.1', '172.32.0.1', '93.184.216.34', '2606:4700:4700::1111', '::ffff:8.8.8.8'])('allows %s', (ip) =>
    expect(isBlockedAddress(ip)).toBe(false),
  );
});

describe('checkPublicUrl', () => {
  it('adds https and accepts public hosts', () => {
    const r = checkPublicUrl('exemple.com/path#frag');
    expect(r.ok && r.url.toString()).toBe('https://exemple.com/path');
  });
  it.each([
    ['ftp://exemple.com', 'protocol'],
    ['file:///etc/passwd', 'protocol'],
    ['http://user:pw@exemple.com', 'credentials'],
    ['http://exemple.com:8080', 'port'],
    ['http://localhost', 'hostname'],
    ['http://intranet', 'hostname'],
    ['http://metadata.google.internal', 'hostname'],
    ['http://127.0.0.1', 'ip'],
    ['http://[::1]/', 'ip'],
    ['http://169.254.169.254/latest/meta-data', 'ip'],
    ['http://0x7f000001', 'ip'],
  ])('rejects %s (%s)', (url, reason) => {
    const r = checkPublicUrl(url);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe(reason);
  });
});
