export type OccupancyStatus = '可借/未占用' | '占用中';

type OccupancyInput = {
  status: string;
};

const OCCUPYING_STATUSES = new Set(['已通过', '已借出']);

export function deriveDeviceOccupancy(
  requests: readonly OccupancyInput[],
): OccupancyStatus {
  return requests.some((request) => OCCUPYING_STATUSES.has(request.status))
    ? '占用中'
    : '可借/未占用';
}
