import type { Repository } from 'typeorm';
import { Device } from '../entities/Device';
import { BorrowRequest } from '../entities/BorrowRequest';
import { AppError } from '../domain/errors';
import { deriveDeviceOccupancy } from '../domain/device-occupancy';

export type DeviceView = Device & {
  occupancy: ReturnType<typeof deriveDeviceOccupancy>;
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
): Promise<DeviceView> {
  const device = await deviceRepository.findOneBy({ assetCode });

  if (!device) {
    throw new AppError('NOT_FOUND', `设备 ${assetCode} 不存在`);
  }

  const requests = await borrowRequestRepository.find({
    where: { deviceId: assetCode },
    select: { status: true },
  });

  return {
    ...device,
    occupancy: deriveDeviceOccupancy(requests),
  };
}
