import { describe, expect, it } from 'vitest';
import { isCancellableBorrowRequest } from '../../src/domain/borrow-cancellation';

describe('取消资格判断', () => {
  it.each([
    ['已通过待借出', { status: '已通过' }, true],
    ['待审', { status: '待审' }, false],
    ['未逾期已借出', { status: '已借出', dueDate: '2027-01-06' }, false],
    ['已逾期但存储为已借出', { status: '已借出', dueDate: '2026-12-27' }, false],
    ['已归还', { status: '已归还' }, false],
    ['已驳回', { status: '已驳回' }, false],
    ['已取消', { status: '已取消' }, false],
  ] as const)('%s 时可取消=%s @ac AC-5.1', (_label, request, expected) => {
    expect(isCancellableBorrowRequest(request)).toBe(expected);
  });
});
