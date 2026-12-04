import { describe, it, expect } from 'vitest';
import { parsePhone, mergeSiteProfile, SiteContentSchema, DEFAULT_ANNOUNCEMENTS, DEFAULT_SITE_PROFILE } from '@/lib/site-profile';
import { BUSINESS } from '@/lib/constants';

describe('parsePhone', () => {
  it('accepts common Indian formats', () => {
    for (const v of ['9335744055', '93357 44055', '+91 93357 44055', '919335744055', '09335744055']) {
      expect(parsePhone(v)).toEqual({ display: '+91 93357 44055', tel: '+919335744055', wa: '919335744055' });
    }
  });
  it('rejects invalid numbers', () => {
    for (const v of ['', '12345', '5335744055', '93357440551234', 'abc']) expect(parsePhone(v)).toBeNull();
  });
});

describe('mergeSiteProfile', () => {
  it('falls back to the verified defaults', () => {
    expect(DEFAULT_SITE_PROFILE.tagline).toBe(BUSINESS.tagline);
    expect(DEFAULT_SITE_PROFILE.announcements).toEqual(DEFAULT_ANNOUNCEMENTS);
    expect(mergeSiteProfile(null).email).toBe(BUSINESS.email);
  });
  it('applies owner overrides and ignores blanks', () => {
    const p = mergeSiteProfile({ tagline: 'Sweet boxes', email: '', phone1: '98765 43210', announcements: ['Diwali open'] });
    expect(p.tagline).toBe('Sweet boxes');
    expect(p.email).toBe(BUSINESS.email);
    expect(p.phones[0].tel).toBe('+919876543210');
    expect(p.announcements).toEqual(['Diwali open']);
  });
  it('ignores an invalid phone instead of breaking the site', () => {
    expect(mergeSiteProfile({ phone1: 'nope' }).phones[0].display).toBe(BUSINESS.phones[0].display);
  });
});

describe('SiteContentSchema', () => {
  it('accepts an empty object and normalises GSTIN', () => {
    expect(SiteContentSchema.safeParse({}).success).toBe(true);
    const r = SiteContentSchema.safeParse({ gstin: ' 09abcde1234f1z5 ' });
    expect(r.success && r.data.gstin).toBe('09ABCDE1234F1Z5');
  });
  it('rejects bad input', () => {
    expect(SiteContentSchema.safeParse({ tagline: 'x'.repeat(161) }).success).toBe(false);
    expect(SiteContentSchema.safeParse({ email: 'bad' }).success).toBe(false);
    expect(SiteContentSchema.safeParse({ instagram: 'http://insecure.example' }).success).toBe(false);
    expect(SiteContentSchema.safeParse({ phone1: '123' }).success).toBe(false);
    expect(SiteContentSchema.safeParse({ announcements: Array(7).fill('a') }).success).toBe(false);
  });
});
