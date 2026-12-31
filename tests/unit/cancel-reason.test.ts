import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/domain/errors';
import { parseCancelReason } from '../../src/domain/cancel-reason';

describe('取消原因校验', () => {
  it('去除首尾空白后保存 @ac AC-5.1', () => {
    expect(parseCancelReason('  学生放弃借用  ')).toBe('学生放弃借用');
  });

  it.each([undefined, '', '   '])('空原因 %p 被拒绝 @ac AC-5.1', (reason) => {
    try {
      parseCancelReason(reason);
      throw new Error('应当抛出校验错误');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe('VALIDATION_ERROR');
      expect((error as AppError).exitCode).toBe(2);
    }
  });
});
