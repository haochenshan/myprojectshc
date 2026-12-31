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

    const show = await context.app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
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

describe('AC-2.2 管理员审核驳回', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('驳回原因保存后申请结束，学生可以重新申请同一设备 @ac AC-2.2', async () => {
    const original = await context.seedRequest({
      status: '待审',
      studentId: 'S001',
      deviceCode: 'D001',
      loanDays: 7,
    });

    const reject = await context.app.run([
      'borrow',
      'reject',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
      '--reason',
      '设备需要检修',
    ]);

    expect(reject.exitCode).toBe(0);
    expect(reject.stdout).toContain('R001');
    expect(reject.stdout).toContain('已驳回');
    expect(reject.stdout).toContain('设备需要检修');

    const requestsAfterReject = await context.listRequests();
    expect(requestsAfterReject).toHaveLength(1);
    expect(requestsAfterReject[0]).toMatchObject({
      id: original.id,
      status: '已驳回',
      rejectReason: '设备需要检修',
      borrowedAt: null,
      dueDate: null,
    });

    const show = await context.app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
    expect(show.exitCode).toBe(0);
    expect(show.stdout).toContain('可借/未占用');
    expect(show.stdout).not.toContain('占用中');

    const resubmit = await context.app.run([
      'borrow',
      'submit',
      '--as',
      'student',
      '--user-id',
      'S001',
      '--device',
      'D001',
      '--days',
      '7',
    ]);

    expect(resubmit.exitCode).toBe(0);
    expect(resubmit.stdout).toContain('R002');
    expect(resubmit.stdout).toContain('待审');

    const requestsAfterResubmit = await context.listRequests();
    expect(requestsAfterResubmit).toHaveLength(2);
    expect(requestsAfterResubmit[0]).toMatchObject({
      id: original.id,
      status: '已驳回',
      rejectReason: '设备需要检修',
    });
    expect(requestsAfterResubmit[1]).toMatchObject({
      studentId: 'S001',
      deviceId: 'D001',
      loanDays: 7,
      status: '待审',
      rejectReason: null,
    });
  });

  it.each([
    {
      label: '缺少驳回原因',
      reasonArgs: [] as string[],
    },
    {
      label: '驳回原因只有空白',
      reasonArgs: ['--reason', '   '] as string[],
    },
  ])('$label 时命令失败且申请保持待审 @ac AC-2.2', async ({ reasonArgs }) => {
    const original = await context.seedRequest({
      status: '待审',
      studentId: 'S001',
      deviceCode: 'D001',
    });

    const reject = await context.app.run([
      'borrow',
      'reject',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--request',
      'R001',
      ...reasonArgs,
    ]);

    expect(reject.exitCode).toBe(2);
    expect(reject.stderr.startsWith('VALIDATION_ERROR:')).toBe(true);
    expect(reject.stdout).toBe('');

    const requests = await context.listRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      id: original.id,
      status: '待审',
      rejectReason: null,
    });

    const show = await context.app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
    expect(show.stdout).toContain('可借/未占用');
  });
});

describe('AC-2.3 审批时设备被占用', () => {
  const cases = [
    {
      label: '已通过',
      storedStatus: '已通过',
      borrowedAt: null,
      dueDate: null,
      derivedStatus: '已通过',
    },
    {
      label: '已借出',
      storedStatus: '已借出',
      borrowedAt: '2026-12-30',
      dueDate: '2027-01-06',
      derivedStatus: '已借出',
    },
    {
      label: '已逾期',
      storedStatus: '已借出',
      borrowedAt: '2026-12-20',
      dueDate: '2026-12-27',
      derivedStatus: '已逾期',
    },
  ] as const;

  it.each(cases)(
    '$label 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3',
    async (testCase) => {
      const context = await createBorrowRequestTestContext();

      try {
        const pending = await context.seedRequest({
          status: '待审',
          studentId: 'S001',
          deviceCode: 'D001',
        });
        const occupied = await context.seedRequest({
          status: testCase.storedStatus,
          studentId: 'S002',
          deviceCode: 'D001',
          borrowedAt: testCase.borrowedAt,
          dueDate: testCase.dueDate,
        });
        const before = await context.listRequests();

        const approve = await context.app.run([
          'borrow',
          'approve',
          '--as',
          'admin',
          '--user-id',
          'M001',
          '--request',
          'R001',
          '--as-of',
          '2026-12-31',
        ]);

        expect(approve.exitCode).toBe(1);
        expect(approve.stderr.startsWith('CONFLICT:')).toBe(true);
        expect(approve.stderr).toContain('R002');
        expect(approve.stderr).toContain(testCase.derivedStatus);
        expect(approve.stdout).toBe('');

        const after = await context.listRequests();
        expect(after).toHaveLength(2);
        expect(after).toEqual(before);
        expect(after[0]).toMatchObject({
          id: pending.id,
          status: '待审',
          rejectReason: null,
          borrowedAt: null,
          dueDate: null,
        });
        expect(after[1]).toMatchObject({
          id: occupied.id,
          status: testCase.storedStatus,
          borrowedAt: testCase.borrowedAt,
          dueDate: testCase.dueDate,
        });

        const show = await context.app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
        expect(show.exitCode).toBe(0);
        expect(show.stdout).toContain('available');
        expect(show.stdout).toContain('占用中');
        expect(show.stdout).not.toContain('可借/未占用');
      } finally {
        await context.app.close();
      }
    },
  );
});
