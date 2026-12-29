const baseUrl = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function check() {
  const res = await fetch(baseUrl);
  if (!res.ok) {
    throw new Error(`GET ${baseUrl} failed with status ${res.status}`);
  }
  const text = await res.text();
  const cssMatch = text.match(/href="([^"]*\.css[^"]*)"/g) || [];
  const nextCss = cssMatch
    .map((m) => m.slice(6, -1))
    .find((href) => href.includes('/_next/static/') || href.startsWith('/'));

  if (!nextCss) {
    throw new Error('No Next.js CSS stylesheet link found in HTML response.');
  }

  const cssUrl = new URL(nextCss, baseUrl).toString();
  const cssRes = await fetch(cssUrl);
  if (!cssRes.ok) {
    throw new Error(`CSS fetch ${cssUrl} failed with status ${cssRes.status}`);
  }
  const cssBody = await cssRes.text();
  if (cssBody.length < 100) {
    throw new Error(`CSS bundle too small (${cssBody.length} bytes)`);
  }
  console.log(`PASS: ${cssUrl} (${cssRes.status}, ${cssBody.length} bytes)`);
}

check().catch((err) => {
  console.error('FAIL:', err?.message || err);
  process.exitCode = 1;
});
