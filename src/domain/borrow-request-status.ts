export type StoredBorrowRequestStatus =
  | '待审'
  | '已通过'
  | '已借出'
  | '已驳回'
  | '已取消'
  | '已归还';

export type DerivedBorrowRequestStatus =
  | StoredBorrowRequestStatus
  | '已逾期';

type BorrowRequestStatusInput = {
  status: string;
  dueDate?: string | null;
};

const UNFINISHED_STATUSES = new Set<DerivedBorrowRequestStatus>([
  '待审',
  '已通过',
  '已借出',
  '已逾期',
]);

export function deriveBorrowRequestStatus(
  request: BorrowRequestStatusInput,
  asOf: string,
): DerivedBorrowRequestStatus {
  if (
    request.status === '已借出' &&
    request.dueDate !== null &&
    request.dueDate !== undefined &&
    request.dueDate < asOf
  ) {
    return '已逾期';
  }

  return request.status as DerivedBorrowRequestStatus;
}

export function isUnfinishedBorrowRequest(
  request: BorrowRequestStatusInput,
  asOf: string,
): boolean {
  return UNFINISHED_STATUSES.has(
    deriveBorrowRequestStatus(request, asOf),
  );
}

export function isReturnableBorrowRequest(
  request: Pick<BorrowRequestStatusInput, 'status' | 'dueDate'>,
): boolean {
  // 已逾期是“已借出 + 超过应还日期”的派生态，存储状态仍为“已借出”。
  return request.status === '已借出';
}
