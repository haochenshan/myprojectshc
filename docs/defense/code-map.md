# 代码地图

> 本文件记录第 11 组 CLI 本地命令行项目的目录结构、实体与入口。随迭代增量更新。

## 当前目录树（iter-02 骨架阶段）

```text
myprojectshc/
├─ package.json
├─ pnpm-lock.yaml
├─ tsconfig.json
├─ vitest.config.ts
├─ .gitignore
├─ src/
│  ├─ entities/
│  │  ├─ Device.ts
│  │  └─ BorrowRequest.ts
│  ├─ domain/
│  │  └─ .gitkeep
│  ├─ use-cases/
│  │  └─ .gitkeep
│  └─ infra/
│     └─ data-source.ts
└─ tests/
   └─ unit/
      └─ .gitkeep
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
- 说明：`borrowedAt`、`dueDate` 在本轮仅保留可空字段，借出与应还日期计算属于后续 AC-3.1。
- 唯一策略：不建立“学生 + 设备”普通唯一索引，避免驳回、取消或归还后无法再次申请；未结束申请查重在业务事务内按 `studentId`、`deviceId`、`status` 执行。
- 删除策略：申请单不物理删除，不配置 `onDelete: CASCADE`。

## 当前检查状态

- `pnpm check`：通过。
- `pnpm lint`：通过。
- `pnpm test`：验收测试尚未编写，待进入 TDD 红→绿循环后更新。
