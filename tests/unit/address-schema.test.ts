import { describe, it, expect } from 'vitest';
import { AddressInput } from '@/lib/validation/address';

const ok = { fullName: 'Ravi Kumar', phone: '9335744055', addressLine1: '12 Gandhi Road', city: 'Mirzapur', state: 'Uttar Pradesh', pincode: '231001' };

describe('AddressInput', () => {
  it('accepts a normal address and normalises names', () => {
    const r = AddressInput.safeParse({ ...ok, isDefault: true });
    expect(r.success && r.data).toMatchObject({ name: 'Ravi Kumar', line1: '12 Gandhi Road', line2: null, isDefault: true });
    const short = AddressInput.safeParse({ name: 'Ravi', phone: '9335744055', line1: '12 Road', city: 'Mirzapur', state: 'UP', pincode: '231001' });
    expect(short.success).toBe(true);
  });
  it('rejects bad pincode, phone and oversized fields', () => {
    expect(AddressInput.safeParse({ ...ok, pincode: '12345' }).success).toBe(false);
    expect(AddressInput.safeParse({ ...ok, pincode: '012345' }).success).toBe(false);
    expect(AddressInput.safeParse({ ...ok, phone: 'abc' }).success).toBe(false);
    expect(AddressInput.safeParse({ ...ok, addressLine1: 'x'.repeat(201) }).success).toBe(false);
    expect(AddressInput.safeParse({ ...ok, fullName: '' }).success).toBe(false);
    expect(AddressInput.safeParse(null).success).toBe(false);
  });
  it('ignores unknown fields such as user_id or role', () => {
    const r = AddressInput.safeParse({ ...ok, user_id: 'someone-else', role: 'admin' });
    expect(r.success && Object.keys(r.data)).not.toContain('user_id');
  });
});
