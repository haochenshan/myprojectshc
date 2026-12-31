import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCliApp, type CliApp } from '../src/cli';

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

    const show = await app.run(['device', 'show', 'D001']);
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
