import { describe, expect, it } from 'vitest';
import { projectDeviceViewForRole } from '../../src/domain/device-privacy';

const deviceView = {
  assetCode: 'D001',
  name: '示波器',
  availability: 'available',
  occupancy: '占用中（借出中）',
  dueDate: '2026-12-30',
  borrowerId: 'S002',
};

describe('设备详情角色投影', () => {
  it('学生视图保留占用和应还日期，但移除借用人编号', () => {
    const result = projectDeviceViewForRole(deviceView, 'student');

    expect(result).toMatchObject({
      assetCode: 'D001',
      occupancy: '占用中（借出中）',
      dueDate: '2026-12-30',
      borrowerId: null,
    });
    expect(result).not.toHaveProperty('borrowerId', 'S002');
  });

  it('管理员视图保留借用人编号和应还日期', () => {
    const result = projectDeviceViewForRole(deviceView, 'admin');

    expect(result).toMatchObject({
      dueDate: '2026-12-30',
      borrowerId: 'S002',
    });
  });
});
