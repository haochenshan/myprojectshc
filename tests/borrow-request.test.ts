import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCliApp, type CliApp } from '../src/cli';
import { createBorrowRequestTestContext } from './support/borrow-request-fixtures';

describe('AC-1.1 提交申请成功', () => {
  let app: CliApp;

  beforeEach(async () => {
    app = await createCliApp({ database: ':memory:' });
  });

  afterEach(async () => {
    await app.close();
  });

  it('学生提交7天申请后生成待审记录，且设备仍可借 @ac AC-1.1', async () => {
    const device = await app.run([
      'device',
      'add',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--asset-code',
      'D001',
      '--name',
      '示波器',
    ]);
    expect(device.exitCode).toBe(0);

    const submit = await app.run([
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

    expect(submit.exitCode).toBe(0);
    expect(submit.stdout).toContain('R001');
    expect(submit.stdout).toContain('D001');
    expect(submit.stdout).toContain('7 天');
    expect(submit.stdout).toContain('待审');

    const show = await app.run(['device', 'show', 'D001', '--as', 'student', '--user-id', 'S001']);
    expect(show.exitCode).toBe(0);
    expect(show.stdout).toContain('available');
    expect(show.stdout).toContain('可借/未占用');
    expect(show.stdout).not.toContain('占用中（待借出）');

    const mine = await app.run([
      'borrow',
      'list-mine',
      '--as',
      'student',
      '--user-id',
      'S001',
    ]);
    expect(mine.exitCode).toBe(0);
    expect(mine.stdout).toContain('R001');
    expect(mine.stdout).toContain('D001');
    expect(mine.stdout).toContain('7 天');
    expect(mine.stdout).toContain('待审');
    expect(mine.stdout.match(/申请编号：R\d{3}/g)).toHaveLength(1);
  });
});

describe('AC-1.2 同学生同设备重复提交被拒', () => {
  const cases = [
    {
      label: '待审',
      storedStatus: '待审',
      borrowedAt: null,
      dueDate: null,
      blocking: true,
    },
    {
      label: '已通过',
      storedStatus: '已通过',
      borrowedAt: null,
      dueDate: null,
      blocking: true,
    },
    {
      label: '已借出',
      storedStatus: '已借出',
      borrowedAt: '2026-12-30',
      dueDate: '2027-01-06',
      blocking: true,
    },
    {
      label: '已逾期（已借出且应还日早于查询日）',
      storedStatus: '已借出',
      borrowedAt: '2026-12-20',
      dueDate: '2026-12-27',
      blocking: true,
    },
    {
      label: '已驳回',
      storedStatus: '已驳回',
      borrowedAt: null,
      dueDate: null,
      blocking: false,
    },
    {
      label: '已取消',
      storedStatus: '已取消',
      borrowedAt: null,
      dueDate: null,
      blocking: false,
    },
    {
      label: '已归还',
      storedStatus: '已归还',
      borrowedAt: '2026-12-28',
      dueDate: '2027-01-04',
      blocking: false,
    },
  ] as const;

  it.each(cases)(
    '$label 状态下重复提交的结果符合规则 @ac AC-1.2',
    async (testCase) => {
      const context = await createBorrowRequestTestContext();

      try {
        const original = await context.seedRequest({
          status: testCase.storedStatus,
          borrowedAt: testCase.borrowedAt,
          dueDate: testCase.dueDate,
        });

        const before = await context.listRequests();
        const result = await context.app.run([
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
          '--as-of',
          '2026-12-31',
        ]);
        const after = await context.listRequests();

        if (testCase.blocking) {
          expect(result.exitCode).toBe(1);
          expect(result.stderr.startsWith('CONFLICT:')).toBe(true);
          expect(result.stderr).toContain('重复申请');
          expect(result.stdout).not.toContain('R002');
          expect(after).toHaveLength(before.length);
          expect(after[0]).toEqual(original);
        } else {
          expect(result.exitCode).toBe(0);
          expect(result.stdout).toContain('R002');
          expect(result.stdout).toContain('待审');
          expect(after).toHaveLength(before.length + 1);
          expect(after[0]).toEqual(original);
          expect(after[1]).toMatchObject({
            studentId: 'S001',
            deviceId: 'D001',
            loanDays: 7,
            status: '待审',
          });
        }
      } finally {
        await context.app.close();
      }
    },
  );
});

describe('AC-1.3 借期范围与格式校验', () => {
  async function addDevice(app: CliApp, assetCode: string) {
    const result = await app.run([
      'device',
      'add',
      '--as',
      'admin',
      '--user-id',
      'M001',
      '--asset-code',
      assetCode,
      '--name',
      `设备${assetCode}`,
    ]);

    expect(result.exitCode).toBe(0);
  }

  it.each([
    { days: '15', exitCode: 1, errorCode: 'OUT_OF_RANGE', range: true },
    { days: '0', exitCode: 1, errorCode: 'OUT_OF_RANGE', range: true },
    { days: '-1', exitCode: 1, errorCode: 'OUT_OF_RANGE', range: true },
    { days: '7.5', exitCode: 2, errorCode: 'VALIDATION_ERROR', range: false },
    { days: 'abc', exitCode: 2, errorCode: 'VALIDATION_ERROR', range: false },
    { days: undefined, exitCode: 2, errorCode: 'VALIDATION_ERROR', range: false },
  ] as const)(
    '借期 $days 被拒绝且不入库 @ac AC-1.3',
    async (testCase) => {
      const context = await createBorrowRequestTestContext();

      try {
        await addDevice(context.app, 'D002');

        const args = [
          'borrow',
          'submit',
          '--as',
          'student',
          '--user-id',
          'S001',
          '--device',
          'D002',
          '--as-of',
          '2026-12-31',
        ];

        if (testCase.days !== undefined) {
          args.push('--days', testCase.days);
        }

        const result = await context.app.run(args);
        const requests = await context.listRequests();

        expect(result.exitCode).toBe(testCase.exitCode);
        expect(result.stderr.startsWith(`${testCase.errorCode}:`)).toBe(true);

        if (testCase.range) {
          expect(result.stderr).toContain('1–14');
        }

        expect(requests).toHaveLength(0);
      } finally {
        await context.app.close();
      }
    },
  );

  it('借期14天是合法上界，申请成功并入库 @ac AC-1.3', async () => {
    const context = await createBorrowRequestTestContext();

    try {
      await addDevice(context.app, 'D003');

      const result = await context.app.run([
        'borrow',
        'submit',
        '--as',
        'student',
        '--user-id',
        'S001',
        '--device',
        'D003',
        '--days',
        '14',
        '--as-of',
        '2026-12-31',
      ]);
      const requests = await context.listRequests();

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('R001');
      expect(result.stdout).toContain('D003');
      expect(result.stdout).toContain('14 天');
      expect(result.stdout).toContain('待审');
      expect(requests).toHaveLength(1);
      expect(requests[0]).toMatchObject({
        deviceId: 'D003',
        studentId: 'S001',
        loanDays: 14,
        status: '待审',
      });
    } finally {
      await context.app.close();
    }
  });
});
