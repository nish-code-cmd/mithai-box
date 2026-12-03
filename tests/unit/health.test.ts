import { describe, it, expect } from 'vitest';
import { GET } from '@/app/api/health/route';

describe('health endpoint', () => {
  it('answers 200 and never leaks values', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(['ok', 'degraded']).toContain(body.status);
    expect(Array.isArray(body.missingConfig)).toBe(true);
    expect(JSON.stringify(body)).not.toMatch(/eyJ|sb_secret|re_[A-Za-z0-9]{10}/);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
