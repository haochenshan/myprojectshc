export type ErrorCode =
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'INVALID_STATE'
  | 'OUT_OF_RANGE'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR';

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly exitCode: 1 | 2 = 1,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
