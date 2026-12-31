import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createBorrowRequestTestContext,
  type BorrowRequestTestContext,
} from './support/borrow-request-fixtures';

describe('AC-5.1 管理员取消已通过申请', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('已通过申请取消后变为已取消，记录审计信息并释放设备 @ac AC-5.1', async () => {
    const original = await context.seedRequest({
      status: '已通过',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
    });

    const cancelled = await context.app.run([
      'borrow',
      'cancel',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
      '--reason',
      '学生放弃借用',
    ]);

    expect(cancelled.exitCode).toBe(0);
    expect(cancelled.stdout).toContain('R001');
    expect(cancelled.stdout).toContain('已取消');
    expect(cancelled.stdout).toContain('学生放弃借用');

    const requests = await context.listRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: original.id,
      status: '已取消',
      cancelReason: '学生放弃借用',
      cancelledBy: 'M001',
      cancelledAt: expect.any(Date),
    });

    const show = await context.app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
    expect(show.exitCode).toBe(0);
    expect(show.stdout).toContain('available');
    expect(show.stdout).toContain('可借/未占用');
    expect(show.stdout).not.toContain('占用中');
  });

  it.each([
    { label: '缺少原因', reason: undefined },
    { label: '原因为空白', reason: '   ' },
  ])('$label 时取消被拒绝且申请保持已通过 @ac AC-5.1', async ({ reason }) => {
    const original = await context.seedRequest({
      status: '已通过',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
    });

    const args = [
      'borrow',
      'cancel',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
    ];
    if (reason !== undefined) {
      args.push('--reason', reason);
    }

    const result = await context.app.run(args);

    expect(result.exitCode).toBe(2);
    expect(result.stderr.startsWith('VALIDATION_ERROR:')).toBe(true);

    const requests = await context.listRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: original.id,
      status: '已通过',
      cancelReason: null,
      cancelledAt: null,
      cancelledBy: null,
    });

    const show = await context.app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
    expect(show.stdout).toContain('占用中（待借出）');
  });

  it.each([
    {
      label: '未逾期已借出',
      dueDate: '2027-01-06',
      expectedStatus: '已借出',
    },
    {
      label: '已逾期',
      dueDate: '2026-12-27',
      expectedStatus: '已逾期',
    },
  ])('$label 申请不能取消，必须走归还 @ac AC-5.1', async ({
    dueDate,
    expectedStatus,
  }) => {
    const original = await context.seedRequest({
      status: '已借出',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
      borrowedAt: '2026-12-20',
      dueDate,
    });

    const result = await context.app.run([
      'borrow',
      'cancel',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
      '--reason',
      '尝试取消已借出申请',
    ]);

    expect(result.exitCode).toBe(1);
    expect(result.stderr.startsWith('INVALID_STATE:')).toBe(true);
    expect(result.stderr).toContain(expectedStatus);

    const requests = await context.listRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: original.id,
      status: '已借出',
      cancelReason: null,
      cancelledAt: null,
      cancelledBy: null,
    });

    const show = await context.app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
    expect(show.exitCode).toBe(0);
    expect(show.stdout).toContain('占用中');
    expect(show.stdout).not.toContain('可借/未占用');
  });
});
