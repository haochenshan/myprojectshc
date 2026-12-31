import { describe, expect, it } from 'vitest';
import {
  assertCommandAllowed,
  parseActorRole,
} from '../../src/domain/role-authorization';
import { AppError } from '../../src/domain/errors';

describe('角色参数解析', () => {
  it.each([
    ['student', 'student'],
    ['admin', 'admin'],
  ])('解析合法角色 %s', (input, expected) => {
    expect(parseActorRole(input)).toBe(expected);
  });

  it.each([undefined, '', 'root', 'STUDENT'])(
    '非法或缺失角色 %s 返回 VALIDATION_ERROR 且退出码为 2',
    (input) => {
      expect(() => parseActorRole(input)).toThrow(AppError);

      try {
        parseActorRole(input);
        throw new Error('应当抛出参数错误');
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        const appError = error as AppError;
        expect(appError.code).toBe('VALIDATION_ERROR');
        expect(appError.exitCode).toBe(2);
      }
    },
  );
});

describe('命令角色授权', () => {
  const adminCommands = [
    { group: 'device', action: 'add' },
    { group: 'device', action: 'set-availability' },
    { group: 'borrow', action: 'approve' },
    { group: 'borrow', action: 'reject' },
    { group: 'borrow', action: 'lend' },
    { group: 'borrow', action: 'return' },
    { group: 'borrow', action: 'cancel' },
    { group: 'borrow', action: 'list-overdue' },
  ];

  it('学生可以提交申请、查询设备和自己的申请', () => {
    expect(() => assertCommandAllowed('student', { group: 'borrow', action: 'submit' })).not.toThrow();
    expect(() => assertCommandAllowed('student', { group: 'device', action: 'show' })).not.toThrow();
    expect(() => assertCommandAllowed('student', { group: 'borrow', action: 'list-mine' })).not.toThrow();
  });

  it.each(adminCommands)('学生不能执行管理员命令 $group $action', (command) => {
    try {
      assertCommandAllowed('student', command);
      throw new Error('应当拒绝越权命令');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      const appError = error as AppError;
      expect(appError.code).toBe('FORBIDDEN');
      expect(appError.exitCode).toBe(1);
    }
  });

  it.each(adminCommands)('管理员可以执行管理员命令 $group $action', (command) => {
    expect(() => assertCommandAllowed('admin', command)).not.toThrow();
  });

  it('管理员不能以学生身份提交借用申请', () => {
    try {
      assertCommandAllowed('admin', { group: 'borrow', action: 'submit' });
      throw new Error('应当拒绝管理员提交申请');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      const appError = error as AppError;
      expect(appError.code).toBe('FORBIDDEN');
      expect(appError.exitCode).toBe(1);
    }
  });

  it('管理员可以查询设备和申请列表', () => {
    expect(() => assertCommandAllowed('admin', { group: 'device', action: 'show' })).not.toThrow();
    expect(() => assertCommandAllowed('admin', { group: 'borrow', action: 'list-mine' })).not.toThrow();
  });
});
