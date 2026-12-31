import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createBorrowRequestTestContext,
  type BorrowRequestTestContext,
} from './support/borrow-request-fixtures';

describe('AC-3.1 登记借出并计算应还日期', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('已通过申请登记借出后变为已借出，应还日期为借出日加7天 @ac AC-3.1', async () => {
    const original = await context.seedRequest({
      status: '已通过',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
      borrowedAt: null,
      dueDate: null,
    });

    const lend = await context.app.run([
      'borrow',
      'lend',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
      '--borrowed-at',
      '2026-12-30',
    ]);

    expect(lend.exitCode).toBe(0);
    expect(lend.stdout).toContain('R001');
    expect(lend.stdout).toContain('D001');
    expect(lend.stdout).toContain('已借出');
    expect(lend.stdout).toContain('2026-12-30');
    expect(lend.stdout).toContain('2027-01-06');

    const requests = await context.listRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: original.id,
      status: '已借出',
      borrowedAt: '2026-12-30',
      dueDate: '2027-01-06',
    });

    const show = await context.app.run(['device', 'show', 'D001']);
    expect(show.exitCode).toBe(0);
    expect(show.stdout).toContain('available');
    expect(show.stdout).toContain('占用中（借出中）');
    expect(show.stdout).not.toContain('可借/未占用');
  });

  it.each([
    { label: '不存在的日期', borrowedAt: '2026-02-30' },
    { label: '日期格式错误', borrowedAt: 'abc' },
  ])('$label 时借出被拒绝且申请保持已通过 @ac AC-3.1', async ({ borrowedAt }) => {
    const original = await context.seedRequest({
      status: '已通过',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
    });

    const lend = await context.app.run([
      'borrow',
      'lend',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
      '--borrowed-at',
      borrowedAt,
    ]);

    expect(lend.exitCode).toBe(2);
    expect(lend.stderr.startsWith('VALIDATION_ERROR:')).toBe(true);
    expect(lend.stdout).toBe('');

    const requests = await context.listRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: original.id,
      status: '已通过',
      borrowedAt: null,
      dueDate: null,
    });
  });
});
