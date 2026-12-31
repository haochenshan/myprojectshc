import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/domain/errors';
import {
  addLoanDays,
  parseLoanDate,
} from '../../src/domain/loan-date';

describe('借出日期与应还日期计算', () => {
  it('合法日期保持 YYYY-MM-DD 格式 @ac AC-3.1', () => {
    expect(parseLoanDate('2026-12-30')).toBe('2026-12-30');
  });

  it('借出日加7天得到2027-01-06 @ac AC-3.1', () => {
    expect(addLoanDays('2026-12-30', 7)).toBe('2027-01-06');
  });

  it('跨年份和非闰年2月的日期加法正确 @ac AC-3.1', () => {
    expect(addLoanDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addLoanDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addLoanDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it.each([undefined, '', 'abc', '2026-02-30', '2026-13-01'])(
    '非法借出日期 %p 抛出 VALIDATION_ERROR 且退出码为2 @ac AC-3.1',
    (raw) => {
      try {
        parseLoanDate(raw);
        throw new Error('应当拒绝非法日期');
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        expect(error).toMatchObject({
          code: 'VALIDATION_ERROR',
          exitCode: 2,
        });
      }
    },
  );
});
