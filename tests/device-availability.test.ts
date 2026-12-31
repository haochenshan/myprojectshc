import { describe, expect, it } from 'vitest';
import type { CliApp } from '../src/cli';
import { createBorrowRequestTestContext } from './support/borrow-request-fixtures';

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

describe('AC-6.1 标记设备不可用后不能提交新申请', () => {
  it('管理员停用D004后，学生提交被拒且不入库 @ac AC-6.1', async () => {
    const context = await createBorrowRequestTestContext();

    try {
      await addDevice(context.app, 'D004');

      const disable = await context.app.run([
        'device',
        'set-availability',
        'D004',
        '--as',
        'admin',
        '--user-id',
        'M001',
        '--availability',
        'unavailable',
      ]);
      expect(disable.exitCode).toBe(0);

      const showAfterDisable = await context.app.run(['device', 'show', 'D004', '--as', 'student', '--user-id', 'S001']);
      expect(showAfterDisable.exitCode).toBe(0);
      expect(showAfterDisable.stdout).toContain('unavailable');
      expect((await context.getDevice('D004')).availability).toBe('unavailable');

      const submit = await context.app.run([
        'borrow',
        'submit',
        '--as',
        'student',
        '--user-id',
        'S002',
        '--device',
        'D004',
        '--days',
        '7',
        '--as-of',
        '2026-12-31',
      ]);

      expect(submit.exitCode).toBe(1);
      expect(submit.stderr.startsWith('CONFLICT:')).toBe(true);
      expect(submit.stderr).toContain('设备不可借');

      const requests = await context.listRequests();
      expect(requests).toHaveLength(0);

      const showAfterSubmit = await context.app.run(['device', 'show', 'D004', '--as', 'student', '--user-id', 'S001']);
      expect(showAfterSubmit.stdout).toContain('unavailable');
      expect((await context.getDevice('D004')).availability).toBe('unavailable');
    } finally {
      await context.app.close();
    }
  });
});

describe('AC-6.2 有未结束申请时标记不可用被拒', () => {
  const cases = [
    {
      label: '待审',
      storedStatus: '待审',
      borrowedAt: null,
      dueDate: null,
      occupancy: '可借/未占用',
      derivedStatus: '待审',
    },
    {
      label: '已通过',
      storedStatus: '已通过',
      borrowedAt: null,
      dueDate: null,
      occupancy: '占用中',
      derivedStatus: '已通过',
    },
    {
      label: '已借出',
      storedStatus: '已借出',
      borrowedAt: '2026-12-30',
      dueDate: '2027-01-06',
      occupancy: '占用中',
      derivedStatus: '已借出',
    },
    {
      label: '已逾期',
      storedStatus: '已借出',
      borrowedAt: '2026-12-20',
      dueDate: '2026-12-27',
      occupancy: '占用中',
      derivedStatus: '已逾期',
    },
  ] as const;

  it.each(cases)(
    '$label 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2',
    async (testCase) => {
      const context = await createBorrowRequestTestContext();

      try {
        await addDevice(context.app, 'D005');
        const original = await context.seedRequest({
          deviceCode: 'D005',
          status: testCase.storedStatus,
          borrowedAt: testCase.borrowedAt,
          dueDate: testCase.dueDate,
        });

        const disable = await context.app.run([
          'device',
          'set-availability',
          'D005',
          '--as',
          'admin',
          '--user-id',
          'M001',
          '--availability',
          'unavailable',
          '--as-of',
          '2026-12-31',
        ]);

        expect(disable.exitCode).toBe(1);
        expect(disable.stderr.startsWith('CONFLICT:')).toBe(true);
        expect(disable.stderr).toContain('R001');
        expect(disable.stderr).toContain(testCase.derivedStatus);

        const show = await context.app.run(['device', 'show', 'D005', '--as', 'student', '--user-id', 'S001']);
        expect(show.exitCode).toBe(0);
        expect(show.stdout).toContain('available');
        expect(show.stdout).toContain(testCase.occupancy);
        expect((await context.getDevice('D005')).availability).toBe('available');

        const requests = await context.listRequests('S001');
        expect(requests).toHaveLength(1);
        expect(requests[0]).toEqual(original);
      } finally {
        await context.app.close();
      }
    },
  );
});
