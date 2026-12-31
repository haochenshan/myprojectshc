import { AppError } from './errors';

export type ActorRole = 'student' | 'admin';

export type CommandScope = {
  group: string;
  action: string;
};

const ADMIN_ONLY_COMMANDS = new Set([
  'device:add',
  'device:set-availability',
  'borrow:approve',
  'borrow:reject',
  'borrow:lend',
  'borrow:return',
  'borrow:cancel',
  'borrow:list-overdue',
]);

const STUDENT_ONLY_COMMANDS = new Set([
  'borrow:submit',
]);

export function parseActorRole(value: string | undefined): ActorRole {
  if (value === 'student' || value === 'admin') {
    return value;
  }

  throw new AppError(
    'VALIDATION_ERROR',
    '参数 --as 必须是 student 或 admin',
    2,
  );
}

export function assertCommandAllowed(
  role: ActorRole,
  command: CommandScope,
): void {
  const commandKey = `${command.group}:${command.action}`;

  if (ADMIN_ONLY_COMMANDS.has(commandKey) && role !== 'admin') {
    throw new AppError(
      'FORBIDDEN',
      `学生无权执行管理员命令：${command.group} ${command.action}`,
      1,
    );
  }

  if (STUDENT_ONLY_COMMANDS.has(commandKey) && role !== 'student') {
    throw new AppError(
      'FORBIDDEN',
      `管理员不能以学生身份提交借用申请：${command.group} ${command.action}`,
      1,
    );
  }
}
