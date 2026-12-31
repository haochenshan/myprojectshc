import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BorrowRequest } from '../src/entities/BorrowRequest';
import { createBorrowRequestTestContext, type BorrowRequestTestContext } from './support/borrow-request-fixtures';
describe('AC-7.2 非法状态流转矩阵', () => {
  let context: BorrowRequestTestContext;
  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  const matrix = buildMatrix();

  it.each(matrix)('$action 对 $state 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2', async (testCase) => {
    await context.seedRequest({
      status: testCase.storedStatus,
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
      borrowedAt: testCase.borrowedAt,
      dueDate: testCase.dueDate,
    });

    const beforeRequests = await context.listRequests();
    const beforeDevice = await context.getDevice('D001');

    const result = await context.app.run(buildCommand(testCase.action));

    expect(result.exitCode).toBe(1);
    expect(result.stderr.startsWith('INVALID_STATE:')).toBe(true);
    expect(result.stdout).toBe('');

    const afterRequests = await context.listRequests();
    const afterDevice = await context.getDevice('D001');
    expect(afterRequests).toEqual(beforeRequests);
    expect(afterDevice).toEqual(beforeDevice);
  });
});

type MatrixCase = {
  action: string;
  state: string;
  storedStatus: BorrowRequest['status'];
  borrowedAt: string | null;
  dueDate: string | null;
};

function datesForState(state: string): Pick<MatrixCase, 'borrowedAt' | 'dueDate'> {
  if (state === '已逾期') {
    return { borrowedAt: '2026-12-20', dueDate: '2026-12-27' };
  }
  if (state === '已借出' || state === '已归还') {
    return { borrowedAt: '2026-12-23', dueDate: '2026-12-30' };
  }
  return { borrowedAt: null, dueDate: null };
}

function buildMatrix(): MatrixCase[] {
  const cases: MatrixCase[] = [];
  const add = (action: string, states: string[], storedStatusFor: (state: string) => BorrowRequest['status']) => {
    for (const state of states) {
      cases.push({
        action,
        state,
        storedStatus: storedStatusFor(state),
        ...datesForState(state),
      });
    }
  };

  const nonPending = ['已通过', '已借出', '已逾期', '已归还', '已驳回', '已取消'];
  const nonApproved = ['待审', '已借出', '已逾期', '已归还', '已驳回', '已取消'];
  const nonReturnable = ['待审', '已通过', '已归还', '已驳回', '已取消'];
  const nonCancellable = ['待审', '已借出', '已逾期', '已归还', '已驳回', '已取消'];

  add('approve', nonPending, (state) => state === '已逾期' ? '已借出' : state as BorrowRequest['status']);
  add('reject', nonPending, (state) => state === '已逾期' ? '已借出' : state as BorrowRequest['status']);
  add('lend', nonApproved, (state) => state === '已逾期' ? '已借出' : state as BorrowRequest['status']);
  add('return', nonReturnable, (state) => state as BorrowRequest['status']);
  add('cancel', nonCancellable, (state) => state === '已逾期' ? '已借出' : state as BorrowRequest['status']);

  return cases;
}

function buildCommand(action: string): string[] {
  const base = [
    'borrow', action,
    '--as', 'admin',
    '--user-id', 'M001',
    '--request', 'R001',
  ];

  if (action === 'approve') {
    return [...base, '--as-of', '2026-12-31'];
  }
  if (action === 'reject') {
    return [...base, '--reason', '状态非法驳回', '--as-of', '2026-12-31'];
  }
  if (action === 'lend') {
    return [...base, '--borrowed-at', '2026-12-31'];
  }
  if (action === 'cancel') {
    return [...base, '--reason', '状态非法取消', '--as-of', '2026-12-31'];
  }
  return base;
}
