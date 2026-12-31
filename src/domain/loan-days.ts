import { AppError } from './errors';

export const MIN_LOAN_DAYS = 1;
export const MAX_LOAN_DAYS = 14;

export function parseLoanDays(raw: string | undefined): number {
  const trimmed = raw?.trim() ?? '';

  if (!/^-?\d+$/.test(trimmed)) {
    throw new AppError(
      'VALIDATION_ERROR',
      '借期格式错误：必须是整数天数',
      2,
    );
  }

  const loanDays = Number(trimmed);

  if (loanDays < MIN_LOAN_DAYS || loanDays > MAX_LOAN_DAYS) {
    throw new AppError(
      'OUT_OF_RANGE',
      `借期超出允许范围：必须为 ${MIN_LOAN_DAYS}–${MAX_LOAN_DAYS} 天`,
      1,
    );
  }

  return loanDays;
}
