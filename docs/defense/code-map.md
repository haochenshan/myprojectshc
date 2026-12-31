# 代码地图

> 本文件记录第 11 组 CLI 本地命令行项目的目录结构、实体与入口。随迭代增量更新。

## 当前目录树（iter-02 完成 AC-1.1/1.2/1.3/6.1/6.2）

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
│  │  ├─ device-occupancy.ts         # 设备占用派生：待审不占用
│  │  ├─ borrow-request-status.ts   # 逾期派生与未结束申请判断
│  │  └─ loan-days.ts                # 借期整数与 1–14 天校验
│  ├─ use-cases/
│  │  ├─ device.ts                   # 设备建档、查询、停用
│  │  └─ borrow-request.ts           # 提交申请、我的申请列表
│  └─ infra/
│     └─ data-source.ts
└─ tests/
   ├─ borrow-request.test.ts         # AC-1.1、AC-1.2、AC-1.3 验收测试
   ├─ device-availability.test.ts    # AC-6.1、AC-6.2 验收测试
   ├─ support/
   │  └─ borrow-request-fixtures.ts  # 测试夹具：准备后续轮次状态
   └─ unit/
      ├─ device-occupancy.test.ts
      ├─ borrow-request-status.test.ts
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
- 对应 AC：AC-6.1、AC-6.2；AC-1.1 依赖设备可用性。
- 删除策略：设备不做物理删除，停用通过 `availability = unavailable` 表达。

### BorrowRequest

- 文件：`src/entities/BorrowRequest.ts`
- 表名：`borrow_requests`
- 字段：`id`、`deviceId`、`studentId`、`loanDays`、`status`、`createdAt`、`updatedAt`、`borrowedAt`、`dueDate`
- 对应 AC：AC-1.1、AC-1.2、AC-1.3、AC-6.2。
- 说明：`borrowedAt`、`dueDate` 在本轮仅保留可空字段；借出与应还日期计算属于后续 AC-3.1。
- 唯一策略：不建立“学生 + 设备”普通唯一索引，避免驳回、取消或归还后无法再次申请。
- 查重口径：按 `studentId + deviceId` 查询申请，再用 `borrow-request-status.ts` 派生状态；`待审、已通过、已借出、已逾期` 属于未结束申请，`已驳回、已取消、已归还` 属于结束状态。本轮验收为顺序提交，未做并发压测；并发审批冲突留到 AC-2.3 相关轮次验证。
- 删除策略：申请单不物理删除，不配置 `onDelete: CASCADE`。

## CLI 入口

- 测试与真实 CLI 共用 `createCliApp({ database })` / `app.run(args)` / `app.close()`。
- 已支持命令：
  - `device add --asset-code <编号> --name <名称>`
  - `device show <编号>`
  - `device set-availability <编号> --availability available|unavailable`
  - `borrow submit --user-id <学号> --device <设备编号> --days <天数> [--as-of YYYY-MM-DD]`
  - `borrow list-mine --user-id <学号>`
- 退出码：成功 `0`；业务拒绝 `1`；参数格式错误 `2`。
- 原因码：`CONFLICT`、`OUT_OF_RANGE`、`VALIDATION_ERROR`、`NOT_FOUND`。

## 当前检查状态

- `pnpm check`：通过。
- `pnpm lint`：通过。
- `pnpm test`：5 个测试文件、39 个测试全部通过。
- `node tools/ac-coverage.mjs --iter 2`：5 条 AC（AC-1.1、AC-1.2、AC-1.3、AC-6.1、AC-6.2）全部通过，红绿证据与变异记录齐全。
