import { pathToFileURL } from 'node:url';
import type { DataSource, Repository } from 'typeorm';
import { createDataSource } from './infra/data-source';
import { Device } from './entities/Device';
import { BorrowRequest } from './entities/BorrowRequest';
import { AppError } from './domain/errors';
import {
  assertCommandAllowed,
  parseActorRole,
} from './domain/role-authorization';
import { projectDeviceViewForRole } from './domain/device-privacy';
import { parseLoanDays } from './domain/loan-days';
import { deriveBorrowRequestStatus } from './domain/borrow-request-status';
import {
  createDevice,
  getDevice,
  setDeviceAvailability,
} from './use-cases/device';
import {
  approveBorrowRequest,
  cancelBorrowRequest,
  lendBorrowRequest,
  listMyBorrowRequests,
  listOverdueBorrowRequests,
  rejectBorrowRequest,
  returnBorrowRequest,
  submitBorrowRequest,
} from './use-cases/borrow-request';

export type CliResult = {
  exitCode: number;
  stdout: string;
  stderr: string;
};

export type CliApp = {
  run(args: string[]): Promise<CliResult>;
  close(): Promise<void>;
};

type Repositories = {
  deviceRepository: Repository<Device>;
  borrowRequestRepository: Repository<BorrowRequest>;
};

type ParsedCommand = {
  group: string;
  action: string;
  positional: string[];
  options: Map<string, string>;
};

function parseCommand(argv: string[]): ParsedCommand {
  const [group = '', action = '', ...rest] = argv;
  const positional: string[] = [];
  const options = new Map<string, string>();

  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];

    if (token.startsWith('--')) {
      const key = token.slice(2);
      const value = rest[index + 1];

      if (value === undefined || value.startsWith('--')) {
        throw new AppError('VALIDATION_ERROR', `参数 --${key} 缺少值`, 2);
      }

      options.set(key, value);
      index += 1;
    } else {
      positional.push(token);
    }
  }

  return { group, action, positional, options };
}

function requireOption(options: Map<string, string>, key: string): string {
  const value = options.get(key);

  if (!value) {
    throw new AppError('VALIDATION_ERROR', `缺少参数 --${key}`, 2);
  }

  return value;
}

function todayAsOf(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatBorrowRequest(
  request: BorrowRequest,
  asOf?: string,
): string {
  const status = asOf
    ? deriveBorrowRequestStatus(request, asOf)
    : request.status;

  return [
    `申请编号：R${String(request.id).padStart(3, '0')}`,
    `设备编号：${request.deviceId}`,
    `学生编号：${request.studentId}`,
    `借期：${request.loanDays} 天`,
    `状态：${status}`,
    ...(request.borrowedAt
      ? [`借出日期：${request.borrowedAt}`]
      : []),
    ...(request.dueDate ? [`应还日期：${request.dueDate}`] : []),
    ...(request.rejectReason
      ? [`驳回原因：${request.rejectReason}`]
      : []),
    ...(request.cancelReason
      ? [`取消原因：${request.cancelReason}`]
      : []),
    ...(request.cancelledBy
      ? [`取消操作人：${request.cancelledBy}`]
      : []),
    ...(request.cancelledAt
      ? [`取消时间：${request.cancelledAt.toISOString()}`]
      : []),
  ].join('\n');
}

async function runCli(
  argv: string[],
  repositories: Repositories,
): Promise<CliResult> {
  const stdoutLines: string[] = [];

  try {
    const command = parseCommand(argv);
    const actorRole = parseActorRole(command.options.get('as'));
    assertCommandAllowed(actorRole, {
      group: command.group,
      action: command.action,
    });

    if (command.group === 'device' && command.action === 'add') {
      const assetCode = requireOption(command.options, 'asset-code');
      const name = requireOption(command.options, 'name');
      const device = await createDevice(repositories.deviceRepository, {
        assetCode,
        name,
      });

      stdoutLines.push(
        `设备已创建：${device.assetCode}（${device.name}），可用性：${device.availability}`,
      );
    } else if (command.group === 'device' && command.action === 'show') {
      const assetCode =
        command.positional[0] ??
        requireOption(command.options, 'asset-code');
      const asOf = command.options.get('as-of') ?? todayAsOf();
      const device = await getDevice(
        repositories.deviceRepository,
        repositories.borrowRequestRepository,
        assetCode,
        asOf,
      );
      const visibleDevice = projectDeviceViewForRole(device, actorRole);

      stdoutLines.push(
        [
          `设备编号：${visibleDevice.assetCode}`,
          `名称：${visibleDevice.name}`,
          `可用性：${visibleDevice.availability}`,
          `占用状态：${visibleDevice.occupancy}`,
          ...(visibleDevice.dueDate
            ? [`预计归还日期：${visibleDevice.dueDate}`]
            : []),
          ...(visibleDevice.borrowerId
            ? [`借用人编号：${visibleDevice.borrowerId}`]
            : []),
        ].join('\n'),
      );
    } else if (
      command.group === 'device' &&
      command.action === 'set-availability'
    ) {
      const assetCode =
        command.positional[0] ??
        requireOption(command.options, 'asset-code');
      const availability = requireOption(command.options, 'availability');
      const asOf = command.options.get('as-of') ?? todayAsOf();
      const device = await setDeviceAvailability(
        repositories.deviceRepository,
        repositories.borrowRequestRepository,
        {
          assetCode,
          availability: availability as 'available' | 'unavailable',
          asOf,
        },
      );

      stdoutLines.push(
        `设备可用性已更新：${device.assetCode} -> ${device.availability}`,
      );
    } else if (command.group === 'borrow' && command.action === 'submit') {
      const studentId = requireOption(command.options, 'user-id');
      const deviceId = requireOption(command.options, 'device');
      const loanDays = parseLoanDays(command.options.get('days'));
      const asOf = command.options.get('as-of') ?? todayAsOf();
      const request = await submitBorrowRequest(
        repositories.borrowRequestRepository,
        repositories.deviceRepository,
        { studentId, deviceId, loanDays, asOf },
      );

      stdoutLines.push(formatBorrowRequest(request));
    } else if (command.group === 'borrow' && command.action === 'approve') {
      const requestId = requireOption(command.options, 'request');
      const asOf = command.options.get('as-of') ?? todayAsOf();
      const request = await approveBorrowRequest(
        repositories.borrowRequestRepository,
        { requestId, asOf },
      );

      stdoutLines.push(formatBorrowRequest(request));
    } else if (command.group === 'borrow' && command.action === 'lend') {
      const requestId = requireOption(command.options, 'request');
      const borrowedAt = requireOption(command.options, 'borrowed-at');
      const request = await lendBorrowRequest(
        repositories.borrowRequestRepository,
        { requestId, borrowedAt },
      );

      stdoutLines.push(formatBorrowRequest(request));
    } else if (command.group === 'borrow' && command.action === 'return') {
      const requestId = requireOption(command.options, 'request');
      const request = await returnBorrowRequest(
        repositories.borrowRequestRepository,
        { requestId },
      );

      stdoutLines.push(formatBorrowRequest(request));
    } else if (command.group === 'borrow' && command.action === 'cancel') {
      const requestId = requireOption(command.options, 'request');
      const operatorId = requireOption(command.options, 'user-id');
      const asOf = command.options.get('as-of') ?? todayAsOf();
      const request = await cancelBorrowRequest(
        repositories.borrowRequestRepository,
        {
          requestId,
          reason: command.options.get('reason'),
          operatorId,
          asOf,
        },
      );

      stdoutLines.push(formatBorrowRequest(request));
    } else if (command.group === 'borrow' && command.action === 'reject') {
      const requestId = requireOption(command.options, 'request');
      const request = await rejectBorrowRequest(
        repositories.borrowRequestRepository,
        {
          requestId,
          reason: command.options.get('reason'),
        },
      );

      stdoutLines.push(formatBorrowRequest(request));
    } else if (
      command.group === 'borrow' &&
      command.action === 'list-overdue'
    ) {
      const asOf = requireOption(command.options, 'as-of');
      const requests = await listOverdueBorrowRequests(
        repositories.borrowRequestRepository,
        asOf,
      );

      if (requests.length === 0) {
        stdoutLines.push('暂无逾期申请');
      } else {
        stdoutLines.push(
          requests.map((request) => formatBorrowRequest(request, asOf)).join('\n\n'),
        );
      }
    } else if (
      command.group === 'borrow' &&
      command.action === 'list-mine'
    ) {
      const studentId = requireOption(command.options, 'user-id');
      const requests = await listMyBorrowRequests(
        repositories.borrowRequestRepository,
        studentId,
      );

      if (requests.length === 0) {
        stdoutLines.push('暂无申请记录');
      } else {
        stdoutLines.push(
          requests.map((request) => formatBorrowRequest(request)).join('\n\n'),
        );
      }
    } else {
      throw new AppError(
        'VALIDATION_ERROR',
        `未知命令：${argv.join(' ')}`,
        2,
      );
    }

    return {
      exitCode: 0,
      stdout: `${stdoutLines.join('\n')}\n`,
      stderr: '',
    };
  } catch (error) {
    if (error instanceof AppError) {
      return {
        exitCode: error.exitCode,
        stdout: '',
        stderr: `${error.code}: ${error.message}\n`,
      };
    }

    throw error;
  }
}

export async function createCliApp(
  options: { database?: string; dataSource?: DataSource } = {},
): Promise<CliApp> {
  const dataSource =
    options.dataSource ?? createDataSource(options.database ?? ':memory:');

  if (!dataSource.isInitialized) {
    await dataSource.initialize();
  }

  const deviceRepository = dataSource.getRepository(Device);
  const borrowRequestRepository = dataSource.getRepository(BorrowRequest);

  return {
    run: (args) =>
      runCli(args, { deviceRepository, borrowRequestRepository }),
    close: () => dataSource.destroy(),
  };
}

const isMainModule =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  const app = await createCliApp();
  const result = await app.run(process.argv.slice(2));

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }

  if (result.stderr) {
    process.stderr.write(result.stderr);
  }

  await app.close();
  process.exitCode = result.exitCode;
}
