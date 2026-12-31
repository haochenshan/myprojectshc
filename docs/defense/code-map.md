# 代码地图

> 本文件记录第 11 组 CLI 本地命令行项目的目录结构、实体与入口。随迭代增量更新。

## 当前目录树（iter-06 完成 AC-4.1/5.1）

```text
myprojectshc/
├─ package.json
├─ pnpm-lock.yaml
├─ tsconfig.json
├─ vitest.config.ts
├─ .gitignore
├─ src/
│  ├─ cli.ts                         # CLI 组合根、参数解析、命令输出与退出码
│  ├─ entities/
│  │  ├─ Device.ts
│  │  └─ BorrowRequest.ts
│  ├─ domain/
│  │  ├─ errors.ts                   # AppError 与原因码
│  │  ├─ device-occupancy.ts         # 设备占用派生：待借出/借出中/已逾期
│  │  ├─ borrow-request-status.ts    # 逾期派生、未结束判断、归还资格
│  │  ├─ borrow-approval.ts          # 审批冲突识别：已通过/已借出/已逾期占用
│  │  ├─ borrow-cancellation.ts      # 取消资格：仅已通过（待借出）可取消
│  │  ├─ overdue-requests.ts         # 逾期申请筛选
│  │  ├─ cancel-reason.ts            # 取消原因非空校验
│  │  ├─ loan-date.ts                # 借出日期校验与应还日期加法
│  │  ├─ loan-days.ts                # 借期整数与 1–14 天校验
│  │  └─ reject-reason.ts            # 驳回原因非空校验
│  ├─ use-cases/
│  │  ├─ device.ts                   # 设备建档、查询、停用
│  │  └─ borrow-request.ts           # 提交、查询、审批、借出、归还、取消、驳回
│  └─ infra/
│     └─ data-source.ts
└─ tests/
   ├─ borrow-request.test.ts         # AC-1.1、AC-1.2、AC-1.3 验收测试
   ├─ borrow-approval.test.ts        # AC-2.1、AC-2.2、AC-2.3 验收测试
   ├─ borrow-return.test.ts         # AC-3.1、AC-3.2 验收测试
   ├─ overdue-list.test.ts           # AC-4.1 验收测试
   ├─ borrow-cancel.test.ts          # AC-5.1 验收测试
   ├─ device-availability.test.ts    # AC-6.1、AC-6.2 验收测试
   ├─ support/
   │  └─ borrow-request-fixtures.ts  # 测试夹具：准备后续轮次状态
   └─ unit/
      ├─ device-occupancy.test.ts
      ├─ borrow-request-status.test.ts
      ├─ borrow-approval-conflict.test.ts
      ├─ overdue-requests.test.ts
      ├─ borrow-cancellation.test.ts
      ├─ cancel-reason.test.ts
      ├─ loan-date.test.ts
      ├─ reject-reason.test.ts
      └─ loan-days.test.ts
```

## 数据库与实体

- 数据库：本地 SQLite，测试使用 `:memory:`。
- 组装位置：`src/infra/data-source.ts` 的 `createDataSource()`。
- 表结构由 TypeORM `synchronize: true` 按实体类自动生成；不手写建表 SQL，不使用 migration，不设置 `dropSchema: true`。

### Device

- 文件：`src/entities/Device.ts`
- 表名：`devices`
- 字段：`id`、`assetCode`（唯一）、`name`、`availability`
- 对应 AC：AC-6.1、AC-6.2；AC-1.1、AC-2.1、AC-2.3、AC-3.1、AC-3.2、AC-4.1、AC-5.1 依赖设备可用性与占用派生。
- 删除策略：设备不做物理删除，停用通过 `availability = unavailable` 表达。
- 两个维度：`availability` 表示设备是否允许借用；“占用中/可借”是根据申请单派生的占用状态，审批、借出、归还和取消都不会把 `available` 改成 `unavailable`。

### BorrowRequest

- 文件：`src/entities/BorrowRequest.ts`
- 表名：`borrow_requests`
- 字段：`id`、`deviceId`、`studentId`、`loanDays`、`status`、`rejectReason`、`cancelReason`、`cancelledAt`、`cancelledBy`、`createdAt`、`updatedAt`、`borrowedAt`、`dueDate`
- 对应 AC：AC-1.1、AC-1.2、AC-1.3、AC-6.2、AC-2.1、AC-2.2、AC-2.3、AC-3.1、AC-3.2、AC-4.1、AC-5.1。
- `rejectReason`：可空文本，由 AC-2.2 逼出；管理员驳回时写入，学生不可修改，不加唯一约束。
- `cancelReason`、`cancelledAt`、`cancelledBy`：由 AC-5.1 逼出的取消审计字段；管理员取消已通过申请时写入，学生不可修改，不加唯一约束。
- `borrowedAt`：实际登记借出日期，由 `borrow lend --borrowed-at YYYY-MM-DD` 写入；不是提交日期或审批日期。
- `dueDate`：应还日期，计算口径为 `borrowedAt + loanDays`；到期日当天不算逾期，`dueDate < asOf` 的次日起算。
- `borrowedAt`、`dueDate` 在归还后保留，用于历史记录和逾期核对；当前不记录归还时间戳、不计算滞纳金。
- 唯一策略：不建立“学生 + 设备”普通唯一索引，避免驳回、取消或归还后无法再次申请。
- 查重口径：按 `studentId + deviceId` 查询申请，再用 `borrow-request-status.ts` 派生状态；`待审、已通过、已借出、已逾期` 属于未结束申请，`已驳回、已取消、已归还` 属于结束状态。
- 审批冲突口径：`borrow-approval.ts` 只把 `已通过、已借出、已逾期` 视为设备占用；其他学生的 `待审` 申请不占用设备，因此多条待审申请可并存。冲突时抛出 `CONFLICT`，当前申请保持 `待审`，不自动驳回。
- 借出与归还口径：AC-3.1 主路径从 `已通过` 登记借出；借出后存储状态为 `已借出`，`已逾期` 只是日期派生态，不落库。归还资格判断只允许存储状态为 `已借出` 的记录，因此已逾期但未归还的记录也可归还；归还后状态为 `已归还`，设备占用派生恢复为 `可借/未占用`。借出命令对非 `已通过` 状态的完整非法流转拦截、以及 CLI 错误输出矩阵按闸门 A2 留到 AC-7.2，当前不声称已覆盖。
- 逾期查询口径：`findOverdueBorrowRequests` 复用状态派生，只返回存储状态为 `已借出` 且 `dueDate < asOf` 的申请；`已归还` 即使应还日期已过也不进入逾期清单。`list-overdue` 只读，不把 `已逾期` 写入数据库。
- 取消口径：`isCancellableBorrowRequest` 只允许 `已通过（待借出）` 申请取消；`已借出` 和派生的 `已逾期` 必须走归还。取消成功后状态为 `已取消`，写入取消原因、操作人和时间，设备占用派生恢复为 `可借/未占用`。
- 并发说明：本轮验收为顺序命令场景，查重、审批冲突、借出、归还、逾期查询和取消判断均在应用层查询后执行，未显式使用数据库事务或条件更新；两个管理员同时操作同一申请的并发竞态留待后续如课程要求再补集成测试。
- 删除策略：申请单不物理删除，不配置 `onDelete: CASCADE`。

## CLI 入口

- 测试与真实 CLI 共用 `createCliApp({ database })` / `app.run(args)` / `app.close()`。
- 已支持命令：
  - `device add --asset-code <编号> --name <名称>`
  - `device show <编号> [--as-of YYYY-MM-DD]`
  - `device set-availability <编号> --availability available|unavailable [--as-of YYYY-MM-DD]`
  - `borrow submit --user-id <学号> --device <设备编号> --days <天数> [--as-of YYYY-MM-DD]`
  - `borrow list-mine --user-id <学号>`
  - `borrow list-overdue --as-of YYYY-MM-DD`
  - `borrow approve --request <申请编号> [--as-of YYYY-MM-DD]`
  - `borrow lend --request <申请编号> --borrowed-at YYYY-MM-DD`
  - `borrow return --request <申请编号>`
  - `borrow cancel --request <申请编号> --user-id <操作人> --reason <取消原因> [--as-of YYYY-MM-DD]`
  - `borrow reject --request <申请编号> --reason <驳回原因>`
- 退出码：成功 `0`；业务拒绝 `1`；参数格式错误 `2`。
- 原因码：`CONFLICT`、`OUT_OF_RANGE`、`VALIDATION_ERROR`、`NOT_FOUND`、`INVALID_STATE`。
- 当前身份参数 `--as`、`--user-id` 已在命令中保留；`cancel` 会把 `--user-id` 写入 `cancelledBy`，但学生越权审批、越权借出/归还/取消等完整权限矩阵仍按闸门 A2 留到 AC-7.1 相关轮次。

## 当前检查状态

- `pnpm check`：通过。
- `pnpm lint`：通过。
- `pnpm test`：15 个测试文件、103 个测试全部通过。
- `node tools/ac-coverage.mjs --iter 6`：2 条 AC（AC-4.1、AC-5.1）全部通过，红绿证据与变异记录齐全。
