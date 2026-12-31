import { deriveBorrowRequestStatus } from './borrow-request-status';

export type OccupancyStatus =
  | '可借/未占用'
  | '占用中（待借出）'
  | '占用中（借出中）'
  | '占用中（已逾期）'
  | '占用中';

type OccupancyInput = {
  status: string;
  dueDate?: string | null;
};

export function deriveDeviceOccupancy(
  requests: readonly OccupancyInput[],
  asOf?: string,
): OccupancyStatus {
  if (requests.some((request) => request.status === '已通过')) {
    return '占用中（待借出）';
  }

  const borrowedRequest = requests.find(
    (request) => request.status === '已借出',
  );

  if (borrowedRequest) {
    if (
      asOf &&
      deriveBorrowRequestStatus(borrowedRequest, asOf) === '已逾期'
    ) {
      return '占用中（已逾期）';
    }

    return '占用中（借出中）';
  }

  return '可借/未占用';
}
