# 代码地图

> 本文件记录第 11 组 CLI 本地命令行项目的目录结构、实体与入口。随迭代增量更新。

## 当前目录树（iter-03 完成 AC-2.1/2.2/2.3）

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
│  │  ├─ device-occupancy.ts         # 设备占用派生：待审不占用、已通过为待借出
│  │  ├─ borrow-request-status.ts     # 逾期派生与未结束申请判断
│  │  ├─ borrow-approval.ts          # 审批冲突识别：已通过/已借出/已逾期占用
│  │  ├─ loan-days.ts                # 借期整数与 1–14 天校验
│  │  └─ reject-reason.ts            # 驳回原因非空校验
│  ├─ use-cases/
│  │  ├─ device.ts                   # 设备建档、查询、停用
│  │  └─ borrow-request.ts           # 提交、我的申请、审批通过、审批驳回
│  └─ infra/
│     └─ data-source.ts
└─ tests/
   ├─ borrow-request.test.ts         # AC-1.1、AC-1.2、AC-1.3 验收测试
   ├─ borrow-approval.test.ts        # AC-2.1、AC-2.2、AC-2.3 验收测试
   ├─ device-availability.test.ts    # AC-6.1、AC-6.2 验收测试
   ├─ support/
   │  └─ borrow-request-fixtures.ts  # 测试夹具：准备后续轮次状态
   └─ unit/
      ├─ device-occupancy.test.ts
      ├─ borrow-request-status.test.ts
      ├─ borrow-approval-conflict.test.ts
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
- 对应 AC：AC-6.1、AC-6.2；AC-1.1、AC-2.1、AC-2.3 依赖设备可用性与占用派生。
- 删除策略：设备不做物理删除，停用通过 `availability = unavailable` 表达。
- 两个维度：`availability` 表示设备是否允许借用；“占用中/可借”是根据申请单派生的占用状态，审批通过不会把 `available` 改成 `unavailable`。

### BorrowRequest

- 文件：`src/entities/BorrowRequest.ts`
- 表名：`borrow_requests`
- 字段：`id`、`deviceId`、`studentId`、`loanDays`、`status`、`rejectReason`、`createdAt`、`updatedAt`、`borrowedAt`、`dueDate`
- 对应 AC：AC-1.1、AC-1.2、AC-1.3、AC-6.2、AC-2.1、AC-2.2、AC-2.3。
- `rejectReason`：可空文本，由 AC-2.2 逼出；管理员驳回时写入，学生不可修改，不加唯一约束。
- `borrowedAt`、`dueDate`：当前仅保留可空字段；借出与应还日期计算属于后续 AC-3.1。
- 唯一策略：不建立“学生 + 设备”普通唯一索引，避免驳回、取消或归还后无法再次申请。
- 查重口径：按 `studentId + deviceId` 查询申请，再用 `borrow-request-status.ts` 派生状态；`待审、已通过、已借出、已逾期` 属于未结束申请，`已驳回、已取消、已归还` 属于结束状态。
- 审批冲突口径：`borrow-approval.ts` 只把 `已通过、已借出、已逾期` 视为设备占用；其他学生的 `待审` 申请不占用设备，因此多条待审申请可并存。冲突时抛出 `CONFLICT`，当前申请保持 `待审`，不自动驳回。
- 并发说明：本轮验收为顺序命令场景，冲突判断在应用层查询后执行，未显式使用数据库事务或条件更新；两个管理员同时审批同一设备的并发竞态留待后续如课程要求再补集成测试。
- 删除策略：申请单不物理删除，不配置 `onDelete: CASCADE`。

## CLI 入口

- 测试与真实 CLI 共用 `createCliApp({ database })` / `app.run(args)` / `app.close()`。
- 已支持命令：
  - `device add --asset-code <编号> --name <名称>`
  - `device show <编号>`
  - `device set-availability <编号> --availability available|unavailable`
  - `borrow submit --user-id <学号> --device <设备编号> --days <天数> [--as-of YYYY-MM-DD]`
  - `borrow list-mine --user-id <学号>`
  - `borrow approve --request <申请编号> [--as-of YYYY-MM-DD]`
  - `borrow reject --request <申请编号> --reason <驳回原因>`
- 退出码：成功 `0`；业务拒绝 `1`；参数格式错误 `2`。
- 原因码：`CONFLICT`、`OUT_OF_RANGE`、`VALIDATION_ERROR`、`NOT_FOUND`。
- 当前身份参数 `--as`、`--user-id` 已在命令中保留；学生越权审批等完整权限矩阵按闸门 A2 留到 AC-7.1 相关轮次。

## 当前检查状态

- `pnpm check`：通过。
- `pnpm lint`：通过。
- `pnpm test`：8 个测试文件、59 个测试全部通过。
- `node tools/ac-coverage.mjs --iter 3`：3 条 AC（AC-2.1、AC-2.2、AC-2.3）全部通过，红绿证据与变异记录齐全。
