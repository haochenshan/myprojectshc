import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createBorrowRequestTestContext,
  type BorrowRequestTestContext,
} from './support/borrow-request-fixtures';

describe('AC-2.1 管理员审核通过', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('管理员通过待审申请后，申请变为已通过且设备进入待借出占用 @ac AC-2.1', async () => {
    const original = await context.seedRequest({
      status: '待审',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
    });

    const approve = await context.app.run([
      'borrow',
      'approve',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
    ]);

    expect(approve.exitCode).toBe(0);
    expect(approve.stdout).toContain('R001');
    expect(approve.stdout).toContain('D001');
    expect(approve.stdout).toContain('已通过');

    const requests = await context.listRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: original.id,
      status: '已通过',
      borrowedAt: null,
      dueDate: null,
    });

    const show = await context.app.run(['device', 'show', 'D001']);
    expect(show.exitCode).toBe(0);
    expect(show.stdout).toContain('available');
    expect(show.stdout).toContain('占用中（待借出）');
    expect(show.stdout).not.toContain('可借/未占用');

    const mine = await context.app.run([
      'borrow',
      'list-mine',
      '--as',
      'student',
      '--user-id',
      'S001',
    ]);
    expect(mine.exitCode).toBe(0);
    expect(mine.stdout).toContain('R001');
    expect(mine.stdout).toContain('已通过');
  });
});
