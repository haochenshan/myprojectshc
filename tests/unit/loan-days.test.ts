import { describe, expect, it } from 'vitest';
import { parseLoanDays } from '../../src/domain/loan-days';
import { AppError } from '../../src/domain/errors';

describe('借期解析与范围校验 @ac AC-1.3', () => {
  it.each([
    ['1', 1],
    ['7', 7],
    ['14', 14],
  ])('合法整数借期 %s 解析为 %s', (raw, expected) => {
    expect(parseLoanDays(raw)).toBe(expected);
  });

  it.each([
    ['15', 1],
    ['0', 1],
    ['-1', 1],
  ])('越界借期 %s 返回 OUT_OF_RANGE 和退出码 1', (raw, exitCode) => {
    try {
      parseLoanDays(raw);
      throw new Error('应当抛出 AppError');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe('OUT_OF_RANGE');
      expect((error as AppError).exitCode).toBe(exitCode);
      expect((error as AppError).message).toContain('1–14');
    }
  });

  it.each([['7.5'], ['abc'], [''], [undefined]])(
    '格式错误借期 %s 返回 VALIDATION_ERROR 和退出码 2',
    (raw) => {
      try {
        parseLoanDays(raw);
        throw new Error('应当抛出 AppError');
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        expect((error as AppError).code).toBe('VALIDATION_ERROR');
        expect((error as AppError).exitCode).toBe(2);
      }
    },
  );
});
