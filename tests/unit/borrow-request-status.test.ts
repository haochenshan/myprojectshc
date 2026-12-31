import { describe, expect, it } from 'vitest';
import {
  deriveBorrowRequestStatus,
  isUnfinishedBorrowRequest,
} from '../../src/domain/borrow-request-status';

describe('借用申请状态派生与未结束判断', () => {
  it.each([
    ['待审', null, '2026-12-31', '待审', true],
    ['已通过', null, '2026-12-31', '已通过', true],
    ['已借出', '2027-01-06', '2026-12-31', '已借出', true],
    ['已借出', '2026-12-31', '2026-12-31', '已借出', true],
    ['已借出', '2026-12-30', '2026-12-31', '已逾期', true],
    ['已驳回', null, '2026-12-31', '已驳回', false],
    ['已取消', null, '2026-12-31', '已取消', false],
    ['已归还', null, '2026-12-31', '已归还', false],
  ] as const)(
    '状态 %s、应还日 %s、查询日 %s 派生为 %s，未结束=%s @ac AC-1.2',
    (storedStatus, dueDate, asOf, expectedStatus, expectedUnfinished) => {
      const request = { status: storedStatus, dueDate };

      expect(deriveBorrowRequestStatus(request, asOf)).toBe(expectedStatus);
      expect(isUnfinishedBorrowRequest(request, asOf)).toBe(
        expectedUnfinished,
      );
    },
  );
});
