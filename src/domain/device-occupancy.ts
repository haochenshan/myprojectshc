export type OccupancyStatus =
  | '可借/未占用'
  | '占用中（待借出）'
  | '占用中';

type OccupancyInput = {
  status: string;
};

export function deriveDeviceOccupancy(
  requests: readonly OccupancyInput[],
): OccupancyStatus {
  if (requests.some((request) => request.status === '已通过')) {
    return '占用中（待借出）';
  }

  if (requests.some((request) => request.status === '已借出')) {
    return '占用中';
  }

  return '可借/未占用';
}
