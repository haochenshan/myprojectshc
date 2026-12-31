import type { DataSource } from 'typeorm';
import { createDataSource } from '../../src/infra/data-source';
import { Device } from '../../src/entities/Device';
import { BorrowRequest } from '../../src/entities/BorrowRequest';
import { createCliApp, type CliApp } from '../../src/cli';

export type SeedRequestInput = {
  status: BorrowRequest['status'];
  studentId?: string;
  deviceCode?: string;
  loanDays?: number;
  borrowedAt?: string | null;
  dueDate?: string | null;
};

export type BorrowRequestTestContext = {
  app: CliApp;
  dataSource: DataSource;
  seedRequest(input: SeedRequestInput): Promise<BorrowRequest>;
  listRequests(studentId?: string): Promise<BorrowRequest[]>;
  getDevice(assetCode: string): Promise<Device>;
};

export async function createBorrowRequestTestContext(): Promise<BorrowRequestTestContext> {
  const dataSource = createDataSource(':memory:');
  await dataSource.initialize();

  const deviceRepository = dataSource.getRepository(Device);
  const borrowRequestRepository = dataSource.getRepository(BorrowRequest);

  await deviceRepository.save(
    deviceRepository.create({
      assetCode: 'D001',
      name: '示波器',
      availability: 'available',
    }),
  );

  const app = await createCliApp({ dataSource });

  return {
    app,
    dataSource,
    async seedRequest(input) {
      return borrowRequestRepository.save(
        borrowRequestRepository.create({
          deviceId: input.deviceCode ?? 'D001',
          studentId: input.studentId ?? 'S001',
          loanDays: input.loanDays ?? 7,
          status: input.status,
          borrowedAt: input.borrowedAt ?? null,
          dueDate: input.dueDate ?? null,
        }),
      );
    },
    async listRequests(studentId) {
      return borrowRequestRepository.find({
        where: studentId ? { studentId } : {},
        order: { id: 'ASC' },
      });
    },
    async getDevice(assetCode) {
      return deviceRepository.findOneByOrFail({ assetCode });
    },
  };
}
