type CancellableBorrowRequestInput = {
  status: string;
};

export function isCancellableBorrowRequest(
  request: CancellableBorrowRequestInput,
): boolean {
  // “已逾期”是“已借出 + 超过应还日期”的派生态，存储状态仍为“已借出”。
  return request.status === '已通过';
}
