/** Escape dynamic strings for safe HTML interpolation (XSS prevention). */
export function escapeHtml(input: unknown): string {
  const str = String(input ?? '');
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Validate file magic bytes match the declared MIME type (PDF, JPEG, PNG, WebP). */
export async function validateFileSignature(file: File): Promise<boolean> {
  if (!file || file.size < 4) return false;
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());

  switch (file.type) {
    case 'application/pdf':
      // %PDF
      return header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46;
    case 'image/png':
      // 89 50 4E 47
      return header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47;
    case 'image/jpeg':
      // FF D8 FF
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    case 'image/webp':
      // RIFF....WEBP
      return (
        header.length >= 12 &&
        header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
        header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50
      );
    default:
      return false;
  }
}

/** Validate signed URLs before rendering in HTML reports. */
export function isTrustedStorageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}
