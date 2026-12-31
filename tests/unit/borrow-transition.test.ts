import { describe, expect, it } from 'vitest';
import {
  isApprovableBorrowRequest,
  isCancellableBorrowRequest,
  isLendableBorrowRequest,
  isRejectableBorrowRequest,
  isReturnableBorrowRequest,
} from '../../src/domain/borrow-transition';

const storedStatuses = [
  '待审',
  '已通过',
  '已借出',
  '已归还',
  '已驳回',
  '已取消',
] as const;

describe('审批与驳回源状态', () => {
  it.each(storedStatuses)('只有待审申请可以审批或驳回：%s', (status) => {
    const request = { status };
    const expected = status === '待审';

    expect(isApprovableBorrowRequest(request)).toBe(expected);
    expect(isRejectableBorrowRequest(request)).toBe(expected);
  });
});

describe('借出源状态', () => {
  it.each(storedStatuses)('只有已通过申请可以借出：%s', (status) => {
    expect(isLendableBorrowRequest({ status })).toBe(status === '已通过');
  });
});

describe('归还源状态', () => {
  it.each(storedStatuses)('只有已借出存储状态可以归还：%s', (status) => {
    expect(isReturnableBorrowRequest({ status })).toBe(status === '已借出');
  });

  it('已逾期是已借出的派生态，仍可归还', () => {
    expect(isReturnableBorrowRequest({
      status: '已借出',
      dueDate: '2026-12-27',
    })).toBe(true);
  });
});

describe('取消源状态', () => {
  it.each(storedStatuses)('只有已通过申请可以取消：%s', (status) => {
    expect(isCancellableBorrowRequest({ status })).toBe(status === '已通过');
  });
});
