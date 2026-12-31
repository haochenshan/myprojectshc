import type { Repository } from 'typeorm';
import { BorrowRequest } from '../entities/BorrowRequest';
import { Device } from '../entities/Device';
import { AppError } from '../domain/errors';
import {
  deriveBorrowRequestStatus,
  isUnfinishedBorrowRequest,
} from '../domain/borrow-request-status';
import { parseRejectReason } from '../domain/reject-reason';

export type SubmitBorrowRequestInput = {
  studentId: string;
  deviceId: string;
  loanDays: number;
  asOf: string;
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

  if (device.availability !== 'available') {
    throw new AppError(
      'CONFLICT',
      `设备不可借/已停用：${device.assetCode}`,
    );
  }

  const existingRequests = await borrowRequestRepository.find({
    where: {
      studentId: input.studentId,
      deviceId: input.deviceId,
    },
    order: { id: 'ASC' },
  });

  const unfinishedRequest = existingRequests.find((request) =>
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
      `重复申请：该设备已有未结束申请 ${requestNumber}（当前状态：${currentStatus}）`,
    );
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

export type ApproveBorrowRequestInput = {
  requestId: string;
};

function parseRequestId(requestId: string): number {
  const match = /^R(\d+)$/i.exec(requestId.trim());

  if (!match) {
    throw new AppError(
      'VALIDATION_ERROR',
      `申请编号格式错误：${requestId}`,
      2,
    );
  }

  return Number(match[1]);
}

export async function approveBorrowRequest(
  borrowRequestRepository: Repository<BorrowRequest>,
  input: ApproveBorrowRequestInput,
): Promise<BorrowRequest> {
  const id = parseRequestId(input.requestId);
  const request = await borrowRequestRepository.findOneBy({ id });

  if (!request) {
    throw new AppError('NOT_FOUND', `申请 ${input.requestId} 不存在`);
  }

  request.status = '已通过';
  return borrowRequestRepository.save(request);
}

export type RejectBorrowRequestInput = {
  requestId: string;
  reason: string | undefined;
};

export async function rejectBorrowRequest(
  borrowRequestRepository: Repository<BorrowRequest>,
  input: RejectBorrowRequestInput,
): Promise<BorrowRequest> {
  const reason = parseRejectReason(input.reason);
  const id = parseRequestId(input.requestId);
  const request = await borrowRequestRepository.findOneBy({ id });

  if (!request) {
    throw new AppError('NOT_FOUND', `申请 ${input.requestId} 不存在`);
  }

  request.status = '已驳回';
  request.rejectReason = reason;
  return borrowRequestRepository.save(request);
}
