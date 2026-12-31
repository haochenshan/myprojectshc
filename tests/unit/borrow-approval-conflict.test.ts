import { describe, expect, it } from 'vitest';
import { findApprovalConflict } from '../../src/domain/borrow-approval';

const asOf = '2026-12-31';

describe('审批冲突识别', () => {
  it.each([
    {
      label: '已通过',
      request: { id: 2, status: '已通过', dueDate: null },
      status: '已通过',
    },
    {
      label: '已借出',
      request: {
        id: 2,
        status: '已借出',
        dueDate: '2027-01-06',
      },
      status: '已借出',
    },
    {
      label: '已逾期',
      request: {
        id: 2,
        status: '已借出',
        dueDate: '2026-12-27',
      },
      status: '已逾期',
    },
  ])('$label 申请构成审批占用冲突 @ac AC-2.3', ({ request, status }) => {
    const current = { id: 1, status: '待审', dueDate: null };
    const conflict = findApprovalConflict([current, request], asOf, 1);

    expect(conflict).toMatchObject({
      request: { id: 2 },
      status,
    });
  });

  it.each([
    { status: '待审', dueDate: null },
    { status: '已驳回', dueDate: null },
    { status: '已取消', dueDate: null },
    { status: '已归还', dueDate: '2026-12-28' },
  ])('$status 不构成设备占用冲突 @ac AC-2.3', (request) => {
    const current = { id: 1, status: '待审', dueDate: null };
    const other = { id: 2, ...request };

    expect(findApprovalConflict([current, other], asOf, 1)).toBeUndefined();
  });

  it('排除正在审批的申请自身 @ac AC-2.3', () => {
    const current = { id: 1, status: '已通过', dueDate: null };

    expect(findApprovalConflict([current], asOf, 1)).toBeUndefined();
  });
});
