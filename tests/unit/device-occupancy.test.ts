import { describe, expect, it } from 'vitest';
import { deriveDeviceOccupancy } from '../../src/domain/device-occupancy';

describe('设备占用派生', () => {
  it('待审申请不占用设备，无申请时为可借 @ac AC-1.1', () => {
    expect(deriveDeviceOccupancy([{ status: '待审' }])).toBe('可借/未占用');
    expect(deriveDeviceOccupancy([])).toBe('可借/未占用');
  });

  it('已通过申请派生为待借出占用 @ac AC-2.1', () => {
    expect(deriveDeviceOccupancy([{ status: '已通过' }])).toBe(
      '占用中（待借出）',
    );
  });
});
