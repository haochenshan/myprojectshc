import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBorrowRequestTestContext, type BorrowRequestTestContext } from './support/borrow-request-fixtures';

describe('端到端借用归还主流程', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('学生申请、管理员审批借出、逾期查询、归还，并覆盖驳回和取消分支', async () => {
    const submit = await context.app.run([
      'borrow', 'submit', '--as', 'student', '--user-id', 'S001',
      '--device', 'D001', '--days', '7', '--as-of', '2026-12-23',
    ]);
    expect(submit.exitCode).toBe(0);
    expect(submit.stdout).toContain('R001');
    expect(submit.stdout).toContain('待审');

    const approve = await context.app.run([
      'borrow', 'approve', '--as', 'admin', '--user-id', 'M001',
      '--request', 'R001', '--as-of', '2026-12-23',
    ]);
    expect(approve.exitCode).toBe(0);
    expect(approve.stdout).toContain('已通过');

    const lend = await context.app.run([
      'borrow', 'lend', '--as', 'admin', '--user-id', 'M001',
      '--request', 'R001', '--borrowed-at', '2026-12-23',
    ]);
    expect(lend.exitCode).toBe(0);
    expect(lend.stdout).toContain('已借出');
    expect(lend.stdout).toContain('2026-12-30');

    const dueDay = await context.app.run([
      'borrow', 'list-overdue', '--as', 'admin', '--user-id', 'M001',
      '--as-of', '2026-12-30',
    ]);
    expect(dueDay.exitCode).toBe(0);
    expect(dueDay.stdout).toContain('暂无逾期申请');

    const nextDay = await context.app.run([
      'borrow', 'list-overdue', '--as', 'admin', '--user-id', 'M001',
      '--as-of', '2026-12-31',
    ]);
    expect(nextDay.exitCode).toBe(0);
    expect(nextDay.stdout).toContain('R001');
    expect(nextDay.stdout).toContain('已逾期');

    const returned = await context.app.run([
      'borrow', 'return', '--as', 'admin', '--user-id', 'M001',
      '--request', 'R001',
    ]);
    expect(returned.exitCode).toBe(0);
    expect(returned.stdout).toContain('已归还');

    const rejectSubmit = await context.app.run([
      'borrow', 'submit', '--as', 'student', '--user-id', 'S002',
      '--device', 'D001', '--days', '3', '--as-of', '2026-12-31',
    ]);
    expect(rejectSubmit.exitCode).toBe(0);
    expect(rejectSubmit.stdout).toContain('R002');

    const rejected = await context.app.run([
      'borrow', 'reject', '--as', 'admin', '--user-id', 'M001',
      '--request', 'R002', '--reason', '设备检修',
    ]);
    expect(rejected.exitCode).toBe(0);
    expect(rejected.stdout).toContain('已驳回');
    expect(rejected.stdout).toContain('设备检修');

    const cancelSubmit = await context.app.run([
      'borrow', 'submit', '--as', 'student', '--user-id', 'S003',
      '--device', 'D001', '--days', '5', '--as-of', '2026-12-31',
    ]);
    expect(cancelSubmit.exitCode).toBe(0);
    expect(cancelSubmit.stdout).toContain('R003');

    const cancelApprove = await context.app.run([
      'borrow', 'approve', '--as', 'admin', '--user-id', 'M001',
      '--request', 'R003', '--as-of', '2026-12-31',
    ]);
    expect(cancelApprove.exitCode).toBe(0);

    const cancelled = await context.app.run([
      'borrow', 'cancel', '--as', 'admin', '--user-id', 'M001',
      '--request', 'R003', '--reason', '学生放弃借用', '--as-of', '2026-12-31',
    ]);
    expect(cancelled.exitCode).toBe(0);
    expect(cancelled.stdout).toContain('已取消');
    expect(cancelled.stdout).toContain('学生放弃借用');

    const device = await context.app.run([
      'device', 'show', 'D001', '--as', 'student', '--user-id', 'S001',
      '--as-of', '2026-12-31',
    ]);
    expect(device.exitCode).toBe(0);
    expect(device.stdout).toContain('可借/未占用');
  });
});
