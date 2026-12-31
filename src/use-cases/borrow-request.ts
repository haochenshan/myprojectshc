import type { Repository } from 'typeorm';
import { BorrowRequest } from '../entities/BorrowRequest';
import { Device } from '../entities/Device';
import { AppError } from '../domain/errors';
import {
  deriveBorrowRequestStatus,
  isReturnableBorrowRequest,
  isUnfinishedBorrowRequest,
} from '../domain/borrow-request-status';
import { parseRejectReason } from '../domain/reject-reason';
import { findApprovalConflict } from '../domain/borrow-approval';
import { addLoanDays, parseLoanDate } from '../domain/loan-date';
import { findOverdueBorrowRequests } from '../domain/overdue-requests';
import { parseCancelReason } from '../domain/cancel-reason';
import { isCancellableBorrowRequest } from '../domain/borrow-cancellation';
import {
  isApprovableBorrowRequest,
  isLendableBorrowRequest,
  isRejectableBorrowRequest,
} from '../domain/borrow-transition';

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

export async function listOverdueBorrowRequests(
  borrowRequestRepository: Repository<BorrowRequest>,
  asOfInput: string,
): Promise<BorrowRequest[]> {
  const asOf = parseLoanDate(asOfInput);
  const requests = await borrowRequestRepository.find({
    order: { id: 'ASC' },
  });

  return findOverdueBorrowRequests(requests, asOf);
}

export type ApproveBorrowRequestInput = {
  requestId: string;
  asOf: string;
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

  if (!isApprovableBorrowRequest(request)) {
    const currentStatus = deriveBorrowRequestStatus(request, input.asOf);
    throw new AppError(
      'INVALID_STATE',
      `当前状态为 ${currentStatus}，只有待审申请可以审批`,
      1,
    );
  }

  const deviceRequests = await borrowRequestRepository.find({
    where: { deviceId: request.deviceId },
    order: { id: 'ASC' },
  });
  const conflict = findApprovalConflict(
    deviceRequests,
    input.asOf,
    request.id,
  );

  if (conflict) {
    const conflictNumber = `R${String(conflict.request.id).padStart(3, '0')}`;
    const requestNumber = `R${String(request.id).padStart(3, '0')}`;

    throw new AppError(
      'CONFLICT',
      `审批冲突：设备 ${request.deviceId} 已被申请 ${conflictNumber}（当前状态：${conflict.status}）占用，申请 ${requestNumber} 保持待审`,
    );
  }

  request.status = '已通过';
  return borrowRequestRepository.save(request);
}

export type LendBorrowRequestInput = {
  requestId: string;
  borrowedAt: string;
};

export type ReturnBorrowRequestInput = {
  requestId: string;
};

export type CancelBorrowRequestInput = {
  requestId: string;
  reason: string | undefined;
  operatorId: string;
  asOf: string;
};

export type RejectBorrowRequestInput = {
  requestId: string;
  reason: string | undefined;
};

export async function lendBorrowRequest(
  borrowRequestRepository: Repository<BorrowRequest>,
  input: LendBorrowRequestInput,
): Promise<BorrowRequest> {
  const borrowedAt = parseLoanDate(input.borrowedAt);
  const id = parseRequestId(input.requestId);
  const request = await borrowRequestRepository.findOneBy({ id });

  if (!request) {
    throw new AppError('NOT_FOUND', `申请 ${input.requestId} 不存在`);
  }

  if (!isLendableBorrowRequest(request)) {
    throw new AppError(
      'INVALID_STATE',
      `当前状态为 ${request.status}，只有已通过申请可以登记借出`,
      1,
    );
  }

  request.status = '已借出';
  request.borrowedAt = borrowedAt;
  request.dueDate = addLoanDays(borrowedAt, request.loanDays);
  return borrowRequestRepository.save(request);
}

export async function returnBorrowRequest(
  borrowRequestRepository: Repository<BorrowRequest>,
  input: ReturnBorrowRequestInput,
): Promise<BorrowRequest> {
  const id = parseRequestId(input.requestId);
  const request = await borrowRequestRepository.findOneBy({ id });

  if (!request) {
    throw new AppError('NOT_FOUND', `申请 ${input.requestId} 不存在`);
  }

  if (!isReturnableBorrowRequest(request)) {
    throw new AppError(
      'INVALID_STATE',
      `当前状态为 ${request.status}，不能登记归还`,
      1,
    );
  }

  request.status = '已归还';
  return borrowRequestRepository.save(request);
}

export async function cancelBorrowRequest(
  borrowRequestRepository: Repository<BorrowRequest>,
  input: CancelBorrowRequestInput,
): Promise<BorrowRequest> {
  const reason = parseCancelReason(input.reason);
  const id = parseRequestId(input.requestId);
  const request = await borrowRequestRepository.findOneBy({ id });

  if (!request) {
    throw new AppError('NOT_FOUND', `申请 ${input.requestId} 不存在`);
  }

  if (!isCancellableBorrowRequest(request)) {
    const currentStatus = deriveBorrowRequestStatus(request, input.asOf);
    throw new AppError(
      'INVALID_STATE',
      `当前状态为 ${currentStatus}，只有已通过（待借出）申请可以取消`,
      1,
    );
  }

  request.status = '已取消';
  request.cancelReason = reason;
  request.cancelledBy = input.operatorId;
  request.cancelledAt = new Date();
  return borrowRequestRepository.save(request);
}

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

  if (!isRejectableBorrowRequest(request)) {
    throw new AppError(
      'INVALID_STATE',
      `当前状态为 ${request.status}，只有待审申请可以驳回`,
      1,
    );
  }

  request.status = '已驳回';
  request.rejectReason = reason;
  return borrowRequestRepository.save(request);
}
