import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createBorrowRequestTestContext,
  type BorrowRequestTestContext,
} from './support/borrow-request-fixtures';

describe('AC-4.1 逾期按日期派生判定', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('到期当天不逾期，次日逾期，已归还不列入，非法日期被拒绝 @ac AC-4.1', async () => {
    await context.seedRequest({
      status: '已借出',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
      borrowedAt: '2026-12-23',
      dueDate: '2026-12-30',
    });
    await context.seedRequest({
      status: '已归还',
      studentId: 'S002',
      deviceCode: 'D001',
      loanDays: 7,
      borrowedAt: '2026-12-13',
      dueDate: '2026-12-20',
    });

    const dueDay = await context.app.run([
      'borrow',
      'list-overdue',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--as-of',
      '2026-12-30',
    ]);
    expect(dueDay.exitCode).toBe(0);
    expect(dueDay.stdout).not.toContain('R001');
    expect(dueDay.stdout).not.toContain('已逾期');
    expect(dueDay.stdout).toContain('暂无逾期申请');

    const nextDay = await context.app.run([
      'borrow',
      'list-overdue',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--as-of',
      '2026-12-31',
    ]);
    expect(nextDay.exitCode).toBe(0);
    expect(nextDay.stdout).toContain('R001');
    expect(nextDay.stdout).toContain('D001');
    expect(nextDay.stdout).toContain('S001');
    expect(nextDay.stdout).toContain('2026-12-30');
    expect(nextDay.stdout).toContain('已逾期');
    expect(nextDay.stdout).not.toContain('R002');

    const invalidDate = await context.app.run([
      'borrow',
      'list-overdue',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--as-of',
      '2026-02-30',
    ]);
    expect(invalidDate.exitCode).toBe(2);
    expect(invalidDate.stderr.startsWith('VALIDATION_ERROR:')).toBe(true);

    const requests = await context.listRequests();
    expect(requests).toHaveLength(2);
    expect(requests.map((request) => request.status)).toEqual([
      '已借出',
      '已归还',
    ]);
  });
});
