import { AppError } from './errors';

export function parseRejectReason(raw: string | undefined): string {
  const reason = raw?.trim() ?? '';

  if (!reason) {
    throw new AppError(
      'VALIDATION_ERROR',
      '驳回原因不能为空',
      2,
    );
  }

  return reason;
}
