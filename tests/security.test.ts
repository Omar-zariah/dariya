import { describe, it, expect } from 'vitest';
import { escapeHtml, isTrustedStorageUrl, validateFileSignature } from '@/lib/security';
import { checkRateLimit } from '@/lib/rate-limit';

describe('Security helpers', () => {
  it('escapes HTML injection payloads safely', () => {
    const payload = `<script>alert("xss")</script> & 'test'`;
    const escaped = escapeHtml(payload);
    expect(escaped).not.toContain('<script>');
    expect(escaped).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;');
  });

  it('validates trusted Supabase storage URLs only', () => {
    expect(isTrustedStorageUrl('https://abcdef.supabase.co/storage/v1/object/sign/inspection-evidence/a.jpg')).toBe(true);
    expect(isTrustedStorageUrl('http://abcdef.supabase.co/test.jpg')).toBe(false);
    expect(isTrustedStorageUrl('https://evil.example.com/xss.jpg')).toBe(false);
    expect(isTrustedStorageUrl('javascript:alert(1)')).toBe(false);
    expect(isTrustedStorageUrl(null)).toBe(false);
  });

  it('validates file magic-byte signatures against MIME types', async () => {
    const validPdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])], 'doc.pdf', { type: 'application/pdf' });
    const fakePdf = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03])], 'evil.pdf', { type: 'application/pdf' });
    const validPng = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])], 'img.png', { type: 'image/png' });
    const validJpg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'img.jpg', { type: 'image/jpeg' });

    expect(await validateFileSignature(validPdf)).toBe(true);
    expect(await validateFileSignature(fakePdf)).toBe(false);
    expect(await validateFileSignature(validPng)).toBe(true);
    expect(await validateFileSignature(validJpg)).toBe(true);
  });

  it('enforces sliding-window rate limits', () => {
    const key = `test:${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });
});
