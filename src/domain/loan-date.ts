import { AppError } from './errors';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseLoanDate(raw: string | undefined): string {
  const value = raw?.trim() ?? '';
  const match = DATE_PATTERN.exec(value);

  if (!match) {
    throw new AppError(
      'VALIDATION_ERROR',
      '借出日期格式错误：必须是 YYYY-MM-DD 且为真实日期',
      2,
    );
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new AppError(
      'VALIDATION_ERROR',
      '借出日期格式错误：必须是 YYYY-MM-DD 且为真实日期',
      2,
    );
  }

  return value;
}

export function addLoanDays(borrowedAt: string, loanDays: number): string {
  const date = new Date(`${borrowedAt}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + loanDays);
  return date.toISOString().slice(0, 10);
}
