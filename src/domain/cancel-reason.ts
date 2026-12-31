import { AppError } from './errors';

export function parseCancelReason(raw: string | undefined): string {
  const reason = raw?.trim() ?? '';

  if (!reason) {
    throw new AppError(
      'VALIDATION_ERROR',
      '取消原因不能为空',
      2,
    );
  }

  return reason;
}
