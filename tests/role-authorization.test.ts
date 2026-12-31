import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBorrowRequestTestContext, type BorrowRequestTestContext } from './support/borrow-request-fixtures';

describe('AC-7.1 角色越权与管理员提交限制', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  const cases: Array<{ label: string; args: string[] }> = [
    { label: '学生审批', args: ['borrow', 'approve', '--as', 'student', '--user-id', 'S001', '--request', 'R001', '--as-of', '2026-12-31'] },
    { label: '学生驳回', args: ['borrow', 'reject', '--as', 'student', '--user-id', 'S001', '--request', 'R001', '--reason', '测试驳回'] },
    { label: '学生登记借出', args: ['borrow', 'lend', '--as', 'student', '--user-id', 'S001', '--request', 'R002', '--borrowed-at', '2026-12-31'] },
    { label: '学生登记归还', args: ['borrow', 'return', '--as', 'student', '--user-id', 'S001', '--request', 'R003'] },
    { label: '学生取消申请', args: ['borrow', 'cancel', '--as', 'student', '--user-id', 'S001', '--request', 'R002', '--reason', '测试取消', '--as-of', '2026-12-31'] },
    { label: '学生停用设备', args: ['device', 'set-availability', 'D005', '--as', 'student', '--user-id', 'S001', '--availability', 'unavailable', '--as-of', '2026-12-31'] },
    { label: '学生新增设备', args: ['device', 'add', '--as', 'student', '--user-id', 'S001', '--asset-code', 'D999', '--name', '越权设备'] },
    { label: '学生查询逾期清单', args: ['borrow', 'list-overdue', '--as', 'student', '--user-id', 'S001', '--as-of', '2026-12-31'] },
    { label: '管理员提交借用申请', args: ['borrow', 'submit', '--as', 'admin', '--user-id', 'M001', '--device', 'D006', '--days', '7', '--as-of', '2026-12-31'] },
  ];
  const deviceCodes = ['D001', 'D002', 'D003', 'D004', 'D005', 'D006'];

  it.each(cases)('$label 被拒绝且数据库不变 @ac AC-7.1', async ({ args }) => {
    await seedScenario(context);
    const before = await snapshot(context, deviceCodes);

    const result = await context.app.run(args);

    expect(result.exitCode).toBe(1);
    expect(result.stderr.startsWith('FORBIDDEN:')).toBe(true);
    expect(result.stdout).toBe('');

    const after = await snapshot(context, deviceCodes);
    expect(after).toEqual(before);
  });

  it('学生合法查询和管理员合法审批不被误拦 @ac AC-7.1', async () => {
    await seedScenario(context);

    const deviceShow = await context.app.run([
      'device', 'show', 'D001', '--as', 'student', '--user-id', 'S001',
    ]);
    expect(deviceShow.exitCode).toBe(0);
    expect(deviceShow.stdout).toContain('D001');

    const mine = await context.app.run([
      'borrow', 'list-mine', '--as', 'student', '--user-id', 'S001',
    ]);
    expect(mine.exitCode).toBe(0);
    expect(mine.stdout).toContain('R001');

    const approve = await context.app.run([
      'borrow', 'approve', '--as', 'admin', '--user-id', 'M001',
      '--request', 'R001', '--as-of', '2026-12-31',
    ]);
    expect(approve.exitCode).toBe(0);
    expect(approve.stdout).toContain('已通过');
  });

  it.each([
    {
      label: '缺少角色参数',
      args: ['borrow', 'approve', '--user-id', 'M001', '--request', 'R001'],
    },
    {
      label: '角色值非法',
      args: ['borrow', 'approve', '--as', 'root', '--user-id', 'M001', '--request', 'R001'],
    },
  ])('$label 返回参数错误且不写入 @ac AC-7.1', async ({ args }) => {
    await seedScenario(context);
    const before = await snapshot(context, deviceCodes);

    const result = await context.app.run(args);

    expect(result.exitCode).toBe(2);
    expect(result.stderr.startsWith('VALIDATION_ERROR:')).toBe(true);
    expect(result.stdout).toBe('');
    expect(await snapshot(context, deviceCodes)).toEqual(before);
  });
});

async function addDevice(context: BorrowRequestTestContext, assetCode: string): Promise<void> {
  const result = await context.app.run([
    'device', 'add', '--as', 'admin', '--user-id', 'M001',
    '--asset-code', assetCode, '--name', `设备${assetCode}`,
  ]);
  expect(result.exitCode).toBe(0);
}

async function seedScenario(context: BorrowRequestTestContext): Promise<void> {
  for (const code of ['D002', 'D003', 'D004', 'D005', 'D006']) {
    await addDevice(context, code);
  }

  await context.seedRequest({ status: '待审', studentId: 'S001', deviceCode: 'D001' });
  await context.seedRequest({ status: '已通过', studentId: 'S002', deviceCode: 'D002' });
  await context.seedRequest({
    status: '已借出', studentId: 'S003', deviceCode: 'D003',
    borrowedAt: '2026-12-23', dueDate: '2026-12-30',
  });
  await context.seedRequest({
    status: '已归还', studentId: 'S004', deviceCode: 'D004',
    borrowedAt: '2026-12-20', dueDate: '2026-12-27',
  });
}

async function snapshot(context: BorrowRequestTestContext, codes: string[]) {
  const [requests, devices] = await Promise.all([
    context.listRequests(),
    Promise.all(codes.map((code) => context.getDevice(code))),
  ]);
  return { requests, devices };
}
