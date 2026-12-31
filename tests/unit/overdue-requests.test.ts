import { describe, expect, it } from 'vitest';
import { findOverdueBorrowRequests } from '../../src/domain/overdue-requests';

describe('逾期申请筛选', () => {
  it.each([
    [
      '已借出且应还日早于查询日',
      { status: '已借出', dueDate: '2026-12-30' },
      '2026-12-31',
      1,
    ],
    [
      '应还日等于查询日时不算逾期',
      { status: '已借出', dueDate: '2026-12-30' },
      '2026-12-30',
      0,
    ],
    [
      '应还日晚于查询日时不算逾期',
      { status: '已借出', dueDate: '2027-01-06' },
      '2026-12-31',
      0,
    ],
    [
      '已归还申请即使日期已过也不列入',
      { status: '已归还', dueDate: '2026-12-20' },
      '2026-12-31',
      0,
    ],
    [
      '已通过申请不列入逾期清单',
      { status: '已通过', dueDate: null },
      '2026-12-31',
      0,
    ],
  ] as const)(
    '%s @ac AC-4.1',
    (_label, request, asOf, expectedCount) => {
      expect(
        findOverdueBorrowRequests([request], asOf),
      ).toHaveLength(expectedCount);
    },
  );
});
