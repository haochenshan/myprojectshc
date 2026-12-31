import type { Repository } from 'typeorm';
import { Device } from '../entities/Device';
import { BorrowRequest } from '../entities/BorrowRequest';
import { AppError } from '../domain/errors';
import { deriveDeviceOccupancy } from '../domain/device-occupancy';
import {
  deriveBorrowRequestStatus,
  isUnfinishedBorrowRequest,
} from '../domain/borrow-request-status';

export type DeviceView = Device & {
  occupancy: ReturnType<typeof deriveDeviceOccupancy>;
  dueDate: string | null;
  borrowerId: string | null;
};

export type CreateDeviceInput = {
  assetCode: string;
  name: string;
};

export async function createDevice(
  deviceRepository: Repository<Device>,
  input: CreateDeviceInput,
): Promise<Device> {
  const existing = await deviceRepository.findOneBy({
    assetCode: input.assetCode,
  });

  if (existing) {
    throw new AppError('CONFLICT', `设备编号 ${input.assetCode} 已存在`);
  }

  const device = deviceRepository.create({
    assetCode: input.assetCode,
    name: input.name,
    availability: 'available',
  });

  return deviceRepository.save(device);
}

export async function getDevice(
  deviceRepository: Repository<Device>,
  borrowRequestRepository: Repository<BorrowRequest>,
  assetCode: string,
  asOf?: string,
): Promise<DeviceView> {
  const device = await deviceRepository.findOneBy({ assetCode });

  if (!device) {
    throw new AppError('NOT_FOUND', `设备 ${assetCode} 不存在`);
  }

  const requests = await borrowRequestRepository.find({
    where: { deviceId: assetCode },
    select: { status: true, dueDate: true, studentId: true },
  });
  const occupyingRequest = requests.find(
    (request) =>
      request.status === '已通过' || request.status === '已借出',
  );

  return {
    ...device,
    occupancy: deriveDeviceOccupancy(requests, asOf),
    dueDate: occupyingRequest?.dueDate ?? null,
    borrowerId: occupyingRequest?.studentId ?? null,
  };
}

export type SetDeviceAvailabilityInput = {
  assetCode: string;
  availability: 'available' | 'unavailable';
  asOf: string;
};

export async function setDeviceAvailability(
  deviceRepository: Repository<Device>,
  borrowRequestRepository: Repository<BorrowRequest>,
  input: SetDeviceAvailabilityInput,
): Promise<Device> {
  const device = await deviceRepository.findOneBy({
    assetCode: input.assetCode,
  });

  if (!device) {
    throw new AppError('NOT_FOUND', `设备 ${input.assetCode} 不存在`);
  }

  if (
    input.availability !== 'available' &&
    input.availability !== 'unavailable'
  ) {
    throw new AppError(
      'VALIDATION_ERROR',
      '设备可用性必须是 available 或 unavailable',
      2,
    );
  }

  if (input.availability === 'unavailable') {
    const requests = await borrowRequestRepository.find({
      where: { deviceId: input.assetCode },
      order: { id: 'ASC' },
    });

    const unfinishedRequest = requests.find((request) =>
      isUnfinishedBorrowRequest(request, input.asOf),
    );

    if (unfinishedRequest) {
      const requestNumber = `R${String(unfinishedRequest.id).padStart(3, '0')}`;
      const currentStatus = deriveBorrowRequestStatus(
        unfinishedRequest,
        input.asOf,
      );

      throw new AppError(
        'CONFLICT',
        `设备 ${input.assetCode} 存在未结束申请 ${requestNumber}（当前状态：${currentStatus}），不能停用`,
      );
    }
  }

  device.availability = input.availability;
  return deviceRepository.save(device);
}
