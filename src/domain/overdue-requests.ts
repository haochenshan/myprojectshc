import { deriveBorrowRequestStatus } from './borrow-request-status';

type OverdueRequestInput = {
  status: string;
  dueDate?: string | null;
};

export function findOverdueBorrowRequests<T extends OverdueRequestInput>(
  requests: readonly T[],
  asOf: string,
): T[] {
  return requests.filter(
    (request) =>
      deriveBorrowRequestStatus(request, asOf) === '已逾期',
  );
}
