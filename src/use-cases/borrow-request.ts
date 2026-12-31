import type { Repository } from 'typeorm';
import { BorrowRequest } from '../entities/BorrowRequest';
import { Device } from '../entities/Device';
import { AppError } from '../domain/errors';

export type SubmitBorrowRequestInput = {
  studentId: string;
  deviceId: string;
  loanDays: number;
};

export async function submitBorrowRequest(
  borrowRequestRepository: Repository<BorrowRequest>,
  deviceRepository: Repository<Device>,
  input: SubmitBorrowRequestInput,
): Promise<BorrowRequest> {
  const device = await deviceRepository.findOneBy({
    assetCode: input.deviceId,
  });

  if (!device) {
    throw new AppError('NOT_FOUND', `设备 ${input.deviceId} 不存在`);
  }

  const request = borrowRequestRepository.create({
    deviceId: device.assetCode,
    studentId: input.studentId,
    loanDays: input.loanDays,
    status: '待审',
    borrowedAt: null,
    dueDate: null,
  });

  return borrowRequestRepository.save(request);
}

export async function listMyBorrowRequests(
  borrowRequestRepository: Repository<BorrowRequest>,
  studentId: string,
): Promise<BorrowRequest[]> {
  return borrowRequestRepository.find({
    where: { studentId },
    order: { id: 'ASC' },
  });
}
