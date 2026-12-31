import {
  deriveBorrowRequestStatus,
  type DerivedBorrowRequestStatus,
} from './borrow-request-status';

export type ApprovalConflictInput = {
  id: number;
  status: string;
  dueDate?: string | null;
};

export type ApprovalConflict = {
  request: ApprovalConflictInput;
  status: DerivedBorrowRequestStatus;
};

const OCCUPYING_STATUSES = new Set<DerivedBorrowRequestStatus>([
  '已通过',
  '已借出',
  '已逾期',
]);

export function findApprovalConflict(
  requests: readonly ApprovalConflictInput[],
  asOf: string,
  excludeRequestId?: number,
): ApprovalConflict | undefined {
  for (const request of requests) {
    if (request.id === excludeRequestId) {
      continue;
    }

    const status = deriveBorrowRequestStatus(request, asOf);

    if (OCCUPYING_STATUSES.has(status)) {
      return { request, status };
    }
  }

  return undefined;
}
