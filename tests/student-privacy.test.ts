import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBorrowRequestTestContext, type BorrowRequestTestContext } from './support/borrow-request-fixtures';

describe('AC-7.3 学生设备查询隐私裁剪', () => {
  let context: BorrowRequestTestContext;

  beforeEach(async () => {
    context = await createBorrowRequestTestContext();
  });

  afterEach(async () => {
    await context.app.close();
  });

  it('学生查询借出中设备只看到占用和应还日期，管理员对照可见借用人 @ac AC-7.3', async () => {
    await context.seedRequest({
      status: '已借出',
      studentId: 'S002',
      deviceCode: 'D001',
      loanDays: 7,
      borrowedAt: '2026-12-23',
      dueDate: '2026-12-30',
    });

    const studentAsS001 = await context.app.run([
      'device', 'show', 'D001', '--as', 'student', '--user-id', 'S001',
      '--as-of', '2026-12-28',
    ]);
    const studentImpersonatingS002 = await context.app.run([
      'device', 'show', 'D001', '--as', 'student', '--user-id', 'S002',
      '--as-of', '2026-12-28',
    ]);
    const admin = await context.app.run([
      'device', 'show', 'D001', '--as', 'admin', '--user-id', 'M001',
      '--as-of', '2026-12-28',
    ]);

    for (const result of [studentAsS001, studentImpersonatingS002]) {
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('D001');
      expect(result.stdout).toContain('示波器');
      expect(result.stdout).toContain('可用性：available');
      expect(result.stdout).toContain('占用状态：占用中（借出中）');
      expect(result.stdout).toContain('预计归还日期：2026-12-30');
      expect(result.stdout).not.toContain('S002');
      expect(result.stdout).not.toContain('学生编号');
      expect(result.stdout).not.toContain('学号');
      expect(result.stdout).not.toContain('借用人');
      expect(result.stdout).not.toContain('联系方式');
      expect(result.stdout).not.toMatch(/1[3-9]\d{9}/);
      expect(result.stdout).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    }

    expect(admin.exitCode).toBe(0);
    expect(admin.stdout).toContain('预计归还日期：2026-12-30');
    expect(admin.stdout).toContain('借用人编号：S002');
  });
});
