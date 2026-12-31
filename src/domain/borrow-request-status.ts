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
