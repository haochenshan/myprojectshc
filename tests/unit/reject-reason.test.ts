import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/domain/errors';
import { parseRejectReason } from '../../src/domain/reject-reason';

describe('驳回原因解析', () => {
  it('去除首尾空白并保留原因内容 @ac AC-2.2', () => {
    expect(parseRejectReason('  设备需要检修  ')).toBe('设备需要检修');
  });

  it.each([undefined, '', '   '])(
    '空原因 %p 抛出 VALIDATION_ERROR 且退出码为 2 @ac AC-2.2',
    (raw) => {
      try {
        parseRejectReason(raw);
        throw new Error('应当拒绝空驳回原因');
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
