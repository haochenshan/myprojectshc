import { isReturnableBorrowRequest } from './borrow-request-status';
import { isCancellableBorrowRequest } from './borrow-cancellation';

type BorrowRequestStatusInput = {
  status: string;
};

export function isApprovableBorrowRequest(
  request: BorrowRequestStatusInput,
): boolean {
  return request.status === '待审';
}

export function isRejectableBorrowRequest(
  request: BorrowRequestStatusInput,
): boolean {
  return request.status === '待审';
}

export function isLendableBorrowRequest(
  request: BorrowRequestStatusInput,
): boolean {
  return request.status === '已通过';
}

export { isReturnableBorrowRequest, isCancellableBorrowRequest };
