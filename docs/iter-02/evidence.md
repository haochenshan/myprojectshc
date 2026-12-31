# iter-02 证据记录

> 当前状态：闸门已签字；项目骨架与本轮实体已完成；验收测试尚未编写，因此还没有红/绿证据。
> 不许补造红或绿输出；下一步从 AC-1.1 的失败测试开始。

## 本轮接缝

1. `createDevice(input)`：设备建档入口，测试用它准备 `D001` 等前置数据；只通过业务入口造数，不直接写数据库。
2. `getDevice(assetCode)`：查询设备可用性与派生占用状态，用于断言“待审不占用设备”。
3. `submitBorrowRequest(input)`：学生提交借用申请的业务入口；验收测试主要调用它。
4. `listMyBorrowRequests(studentId)`：查询学生本人申请，用于 AC-1.1 的“我的申请”列表断言。
5. `setDeviceAvailability(input)`：管理员标记设备 `available/unavailable` 的业务入口，用于 AC-6.1、AC-6.2。
6. CLI 应用入口 `createCliApp({ database })` → `run(args)` → `close()`：2026-12-31 学生确认 AC-1.1 起直接走命令行入口，测试捕获 `exitCode`、`stdout`、`stderr`；`src/use-cases/**` 仍作为内部编排层，验收测试不直接 import。命令行验收用例同时承担端到端冒烟。

## 造数边界

- 验收测试不得直接 `import src/infra/**`。
- 本轮已实现的状态可通过 `createDevice`、`submitBorrowRequest` 等真实业务入口准备。
- “已通过 / 已借出 / 已逾期”等后续轮次状态当前还没有对应业务入口；2026-12-31 学生确认采用 `tests/support/` 测试夹具：夹具可访问 `src/infra` 与实体来准备 Given，验收测试只调用夹具的造数/读取辅助和 CLI 入口，不直接 import `src/infra`，也不提前实现后续轮次的审核/借出业务。
- 逾期口径：`due_date < --as-of` 才派生“已逾期”；到期日当天仍为“已借出”。“已借出/已逾期”都属于未结束申请，会阻止同一学生对同一设备重复提交。

## 红证据

### AC-1.1 提交申请成功 · 红

命令：`pnpm exec vitest run tests/borrow-request.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-request.test.ts (0 test)

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/borrow-request.test.ts [ tests/borrow-request.test.ts ]
Error: Cannot find module '../src/cli' imported from C:/Users/TR/Desktop/myprojectshc/tests/borrow-request.test.ts
 ❯ tests/borrow-request.test.ts:2:1
      1| import { afterEach, beforeEach, describe, expect, it } from 'vitest';
      2| import { createCliApp, type CliApp } from '../src/cli';
       | ^
      3|
      4| describe('AC-1.1 提交申请成功', () => {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  no tests
   Start at  08:12:31
   Duration  727ms (worker 99%, environment 1%)
```
<!-- ev AC-1.1 red 2026-12-31T08:12:44+08:00 -->

### unit device-occupancy.test.ts · 红

命令：`pnpm exec vitest run tests/unit/device-occupancy.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/unit/device-occupancy.test.ts (0 test)

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/unit/device-occupancy.test.ts [ tests/unit/device-occupancy.test.ts ]
Error: Cannot find module '../../src/domain/device-occupancy' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/device-occupancy.test.ts
 ❯ tests/unit/device-occupancy.test.ts:2:1
      1| import { describe, expect, it } from 'vitest';
      2| import { deriveDeviceOccupancy } from '../../src/domain/device-occupan…
       | ^
      3|
      4| describe('设备占用派生', () => {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  no tests
   Start at  08:13:47
   Duration  325ms (worker 98%, environment 2%)
```
<!-- ev unit device-occupancy.test.ts red 2026-12-31T08:13:48+08:00 -->

### unit device-occupancy.test.ts · 绿

命令：`pnpm exec vitest run tests/unit/device-occupancy.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/device-occupancy.test.ts (1 test) 2ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  08:14:35
   Duration  314ms (transform 53%, import 33%, worker 11%, tests 3%)
```
<!-- ev unit device-occupancy.test.ts green 2026-12-31T08:14:35+08:00 -->

### AC-1.1 提交申请成功 · 实现中失败（TypeORM 1.1 语法兼容）

命令：`pnpm exec vitest run tests/borrow-request.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-request.test.ts (1 test | 1 failed) 325ms
   ❯ AC-1.1 提交申请成功 (1)
     × 学生提交7天申请后生成待审记录，且设备仍可借 @ac AC-1.1 323ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/borrow-request.test.ts > AC-1.1 提交申请成功 > 学生提交7天申请后生成待审记录，且设备仍可借 @ac AC-1.1
TypeORMError: String-array "select" syntax has been removed. Use object syntax instead, e.g. select: { id: true, name: true }. See the v1 migration guide for details.
 ❯ FindOptionsUtils.rejectStringArraySelect node_modules/.pnpm/typeorm@1.1.4_better-sqlite3@13.2.0/src/find-options/FindOptionsUtils.ts:53:19
 ❯ SelectQueryBuilder.setFindOptions node_modules/.pnpm/typeorm@1.1.4_better-sqlite3@13.2.0/src/query-builder/SelectQueryBuilder.ts:106:26
 ❯ EntityManager.find node_modules/.pnpm/typeorm@1.1.4_better-sqlite3@13.2.0/src/entity-manager/EntityManager.ts:1239:14
 ❯ Repository.find node_modules/.pnpm/typeorm@1.1.4_better-sqlite3@13.2.0/src/repository/Repository.ts:633:29
 ❯ getDevice src/use-cases/device.ts:48:50
     46|   }
     47|
     48|   const requests = await borrowRequestRepository.find({
       |                                                  ^
     49|     where: { deviceId: assetCode },
     50|     select: ['status'],
 ❯ runCli src/cli.ts:106:22
 ❯ tests/borrow-request.test.ts:49:18

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed (1)
   Start at  08:14:41
   Duration  6.34s (import 89%, tests 5%, transform 5%)
```

修复：将 `select: ['status']` 改为 TypeORM 1.1 支持的 `select: { status: true }`。

### AC-1.1 提交申请成功 · 绿

命令：`pnpm exec vitest run tests/borrow-request.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/borrow-request.test.ts (1 test) 54ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  08:14:58
   Duration  1.45s (import 89%, transform 5%, tests 4%, worker 1%)
```
<!-- ev AC-1.1 green 2026-12-31T08:14:58+08:00 -->

## 变异证据

### 变异 · AC-1.1 待审申请被误判为占用

- 改了什么：`src/domain/device-occupancy.ts` 的 `OCCUPYING_STATUSES` 临时加入 `'待审'`，把“待审不占用设备”故意改成“待审即占用”。
- 预期：AC-1.1 中 `device show D001` 应出现“占用中”，导致“可借/未占用”断言失败。

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-request.test.ts (1 test | 1 failed) 57ms
   ❯ AC-1.1 提交申请成功 (1)
     × 学生提交7天申请后生成待审记录，且设备仍可借 @ac AC-1.1 56ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/borrow-request.test.ts > AC-1.1 提交申请成功 > 学生提交7天申请后生成待审记录，且设备仍可借 @ac AC-1.1
AssertionError: expected '设备编号：D001\n名称：示波器\n可用性：available\n占用状…' to contain '可借/未占用'

- Expected
+ Received

- 可借/未占用
+ 设备编号：D001
+ 名称：示波器
+ 可用性：available
+ 占用状态：占用中
+

 ❯ tests/borrow-request.test.ts:52:25
     50|     expect(show.exitCode).toBe(0);
     51|     expect(show.stdout).toContain('available');
     52|     expect(show.stdout).toContain('可借/未占用');
       |                         ^
     53|     expect(show.stdout).not.toContain('占用中（待借出）');
     54|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed (1)
   Start at  08:15:13
   Duration  1.47s (import 89%, transform 5%, tests 5%, worker 1%)
```
<!-- ev AC-1.1 mutation 2026-12-31T08:15:13+08:00 -->

- 已改回原规则；随后运行 `pnpm test`，2 个测试文件、2 个测试全部通过：

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/device-occupancy.test.ts (1 test) 3ms
 ✓ tests/borrow-request.test.ts (1 test) 54ms

 Test Files  2 passed (2)
      Tests  2 passed (2)
   Start at  08:15:21
   Duration  1.45s (import 91%, tests 5%, transform 3%, worker 2%)
```

## AC-1.2 红/绿证据

### unit borrow-request-status.test.ts · 红

命令：`pnpm exec vitest run tests/unit/borrow-request-status.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/unit/borrow-request-status.test.ts (0 test)

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/unit/borrow-request-status.test.ts [ tests/unit/borrow-request-status.test.ts ]
Error: Cannot find module '../../src/domain/borrow-request-status' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/borrow-request-status.test.ts
 ❯ tests/unit/borrow-request-status.test.ts:2:1
      1| import { describe, expect, it } from 'vitest';
      2| import {
       | ^
      3|   deriveBorrowRequestStatus,
      4|   isUnfinishedBorrowRequest,

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  no tests
   Start at  08:18:39
   Duration  314ms (worker 98%, environment 2%)
```
<!-- ev unit borrow-request-status.test.ts red 2026-12-31T08:18:39+08:00 -->

### unit borrow-request-status.test.ts · 绿

命令：`pnpm exec vitest run tests/unit/borrow-request-status.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/borrow-request-status.test.ts (8 tests) 3ms

 Test Files  1 passed (1)
      Tests  8 passed (8)
   Start at  08:19:09
   Duration  339ms (transform 57%, import 28%, worker 10%, tests 4%)
```
<!-- ev unit borrow-request-status.test.ts green 2026-12-31T08:19:09+08:00 -->

### AC-1.2 同学生同设备重复提交被拒 · 红

命令：`pnpm exec vitest run tests/borrow-request.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-request.test.ts (8 tests | 4 failed) 79ms
   ✓ AC-1.1 提交申请成功 (1)
     ✓ 学生提交7天申请后生成待审记录，且设备仍可借 @ac AC-1.1 54ms
   ❯ AC-1.2 同学生同设备重复提交被拒 (7)
     × 待审 状态下重复提交的结果符合规则 @ac AC-1.2 8ms
     × 已通过 状态下重复提交的结果符合规则 @ac AC-1.2 3ms
     × 已借出 状态下重复提交的结果符合规则 @ac AC-1.2 4ms
     × 已逾期（已借出且应还日早于查询日） 状态下重复提交的结果符合规则 @ac AC-1.2 3ms
     ✓ 已驳回 状态下重复提交的结果符合规则 @ac AC-1.2 3ms
     ✓ 已取消 状态下重复提交的结果符合规则 @ac AC-1.2 2ms
     ✓ 已归还 状态下重复提交的结果符合规则 @ac AC-1.2 2ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/borrow-request.test.ts > AC-1.2 同学生同设备重复提交被拒 > 待审 状态下重复提交的结果符合规则 @ac AC-1.2
 FAIL  tests/borrow-request.test.ts > AC-1.2 同学生同设备重复提交被拒 > 已通过 状态下重复提交的结果符合规则 @ac AC-1.2
 FAIL  tests/borrow-request.test.ts > AC-1.2 同学生同设备重复提交被拒 > 已借出 状态下重复提交的结果符合规则 @ac AC-1.2
 FAIL  tests/borrow-request.test.ts > AC-1.2 同学生同设备重复提交被拒 > 已逾期（已借出且应还日早于查询日） 状态下重复提交的结果符合规则 @ac AC-1.2
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/borrow-request.test.ts:156:35
    154|
    155|         if (testCase.blocking) {
    156|           expect(result.exitCode).toBe(1);
       |                                   ^
    157|           expect(result.stderr.startsWith('CONFLICT:')).toBe(true);
    158|           expect(result.stderr).toContain('重复申请');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  4 failed | 4 passed (8)
   Start at  08:19:13
   Duration  1.55s (import 81%, transform 12%, tests 6%, worker 1%)
```
<!-- ev AC-1.2 red 2026-12-31T08:19:13+08:00 -->

### AC-1.2 同学生同设备重复提交被拒 · 绿

命令：`pnpm test`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/borrow-request-status.test.ts (8 tests) 4ms
 ✓ tests/unit/device-occupancy.test.ts (1 test) 3ms
 ✓ tests/borrow-request.test.ts (8 tests) 74ms

 Test Files  3 passed (3)
      Tests  17 passed (17)
   Start at  08:19:55
   Duration  1.51s (import 87%, tests 6%, transform 4%, worker 3%)
```
<!-- ev AC-1.2 green 2026-12-31T08:19:55+08:00 -->

## AC-1.2 变异证据

### 变异 · AC-1.2 查重只认“待审”

- 改了什么：`src/domain/borrow-request-status.ts` 的 `UNFINISHED_STATUSES` 临时从“待审、已通过、已借出、已逾期”缩成只包含“待审”。
- 预期：已通过、已借出、已逾期三类未结束申请会被错误放行，对应参数化用例变红；待审和三个结束状态保持原结果。

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-request.test.ts (8 tests | 3 failed) 81ms
   ✓ AC-1.1 提交申请成功 (1)
     ✓ 学生提交7天申请后生成待审记录，且设备仍可借 @ac AC-1.1 55ms
   ❯ AC-1.2 同学生同设备重复提交被拒 (7)
     ✓ 待审 状态下重复提交的结果符合规则 @ac AC-1.2 4ms
     × 已通过 状态下重复提交的结果符合规则 @ac AC-1.2 7ms
     × 已借出 状态下重复提交的结果符合规则 @ac AC-1.2 4ms
     × 已逾期（已借出且应还日早于查询日） 状态下重复提交的结果符合规则 @ac AC-1.2 3ms
     ✓ 已驳回 状态下重复提交的结果符合规则 @ac AC-1.2 3ms
     ✓ 已取消 状态下重复提交的结果符合规则 @ac AC-1.2 2ms
     ✓ 已归还 状态下重复提交的结果符合规则 @ac AC-1.2 2ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/borrow-request.test.ts > AC-1.2 同学生同设备重复提交被拒 > 已通过 状态下重复提交的结果符合规则 @ac AC-1.2
 FAIL  tests/borrow-request.test.ts > AC-1.2 同学生同设备重复提交被拒 > 已借出 状态下重复提交的结果符合规则 @ac AC-1.2
 FAIL  tests/borrow-request.test.ts > AC-1.2 同学生同设备重复提交被拒 > 已逾期（已借出且应还日早于查询日） 状态下重复提交的结果符合规则 @ac AC-1.2
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/borrow-request.test.ts:156:35
    154|
    155|         if (testCase.blocking) {
    156|           expect(result.exitCode).toBe(1);
       |                                   ^
    157|           expect(result.stderr.startsWith('CONFLICT:')).toBe(true);
    158|           expect(result.stderr).toContain('重复申请');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  3 failed | 5 passed (8)
   Start at  08:19:47
   Duration  1.52s (import 87%, tests 6%, transform 6%, worker 1%)
```
<!-- ev AC-1.2 mutation 2026-12-31T08:19:47+08:00 -->

- 已改回原集合；恢复后 `pnpm test`、`pnpm check`、`pnpm lint` 均通过。

## AC-1.3 红/绿证据

### AC-1.3 借期范围与格式校验 · 红

命令：`pnpm exec vitest run tests/borrow-request.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-request.test.ts (15 tests | 5 failed) 446ms
   ✓ AC-1.1 提交申请成功 (1)
   ✓ AC-1.2 同学生同设备重复提交被拒 (7)
   ❯ AC-1.3 借期范围与格式校验 (7)
     × 借期 15 被拒绝且不入库 @ac AC-1.3 7ms
     × 借期 0 被拒绝且不入库 @ac AC-1.3 2ms
     × 借期 -1 被拒绝且不入库 @ac AC-1.3 2ms
     × 借期 7.5 被拒绝且不入库 @ac AC-1.3 2ms
     × 借期 abc 被拒绝且不入库 @ac AC-1.3 3ms
     ✓ 借期 undefined 被拒绝且不入库 @ac AC-1.3 1ms
     ✓ 借期14天是合法上界，申请成功并入库 @ac AC-1.3 2ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 15 被拒绝且不入库 @ac AC-1.3
 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 0 被拒绝且不入库 @ac AC-1.3
 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 -1 被拒绝且不入库 @ac AC-1.3
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/borrow-request.test.ts:235:33
    233|         const requests = await context.listRequests();
    234|
    235|         expect(result.exitCode).toBe(testCase.exitCode);
       |                                 ^

 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 7.5 被拒绝且不入库 @ac AC-1.3
AssertionError: expected +0 to be 2 // Object.is equality

- Expected
+ Received

- 2
+ 0

 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 abc 被拒绝且不入库 @ac AC-1.3
QueryFailedError: SqliteError: no such column: NaN
 ❯ BetterSqlite3QueryRunner.query node_modules/.pnpm/typeorm@1.1.4_better-sqlite3@13.2.0/src/driver/better-sqlite3/BetterSqlite3QueryRunner.ts:184:19
 ❯ InsertQueryBuilder.execute node_modules/.pnpm/typeorm@1.1.4_better-sqlite3@13.2.0/src/query-builder/InsertQueryBuilder.ts:166:33
 ❯ EntityPersistExecutor.execute node_modules/.pnpm/typeorm@1.1.4_better-sqlite3@13.2.0/src/persistence/EntityPersistExecutor.ts:190:21
 ❯ runCli src/cli.ts:134:23

 Test Files  1 failed (1)
      Tests  5 failed | 10 passed (15)
   Start at  08:22:34
   Duration  12.70s (import 92%, tests 4%, transform 4%)
```
<!-- ev AC-1.3 red 2026-12-31T08:22:34+08:00 -->

### unit loan-days.test.ts · 红

命令：`pnpm exec vitest run tests/unit/loan-days.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/unit/loan-days.test.ts (0 test)

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/unit/loan-days.test.ts [ tests/unit/loan-days.test.ts ]
Error: Cannot find module '../../src/domain/loan-days' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/loan-days.test.ts
 ❯ tests/unit/loan-days.test.ts:2:1
      1| import { describe, expect, it } from 'vitest';
      2| import { parseLoanDays } from '../../src/domain/loan-days';
       | ^
      3| import { AppError } from '../../src/domain/errors';

 Test Files  1 failed (1)
      Tests  no tests
   Start at  08:23:03
   Duration  330ms (worker 98%, environment 2%)
```
<!-- ev unit loan-days.test.ts red 2026-12-31T08:23:03+08:00 -->

### unit loan-days.test.ts · 绿

命令：`pnpm test`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/loan-days.test.ts (10 tests) 5ms
 ✓ tests/unit/borrow-request-status.test.ts (8 tests) 3ms
 ✓ tests/unit/device-occupancy.test.ts (1 test) 2ms
 ✓ tests/borrow-request.test.ts (15 tests) 89ms

 Test Files  4 passed (4)
      Tests  34 passed (34)
   Start at  08:23:29
   Duration  1.57s (import 86%, tests 7%, transform 4%, worker 3%)
```
<!-- ev unit loan-days.test.ts green 2026-12-31T08:23:29+08:00 -->

### AC-1.3 借期范围与格式校验 · 绿

命令：`pnpm test`

```text
 Test Files  4 passed (4)
      Tests  34 passed (34)
```
<!-- ev AC-1.3 green 2026-12-31T08:23:29+08:00 -->

## AC-1.3 变异证据

### 变异 · AC-1.3 借期上限被改成 15 天

- 改了什么：`src/domain/loan-days.ts` 的 `MAX_LOAN_DAYS` 临时从 `14` 改成 `15`。
- 预期：15 天请求被错误放行；范围提示也会变成 `1–15`，导致 AC-1.3 失败。

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-request.test.ts (15 tests | 3 failed) 95ms
   ❯ AC-1.3 借期范围与格式校验 (7)
     × 借期 15 被拒绝且不入库 @ac AC-1.3 7ms
     × 借期 0 被拒绝且不入库 @ac AC-1.3 3ms
     × 借期 -1 被拒绝且不入库 @ac AC-1.3 2ms
     ✓ 借期 7.5 被拒绝且不入库 @ac AC-1.3 1ms
     ✓ 借期 abc 被拒绝且不入库 @ac AC-1.3 1ms
     ✓ 借期 undefined 被拒绝且不入库 @ac AC-1.3 1ms
     ✓ 借期14天是合法上界，申请成功并入库 @ac AC-1.3 2ms

 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 15 被拒绝且不入库 @ac AC-1.3
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 0 被拒绝且不入库 @ac AC-1.3
 FAIL  tests/borrow-request.test.ts > AC-1.3 借期范围与格式校验 > 借期 -1 被拒绝且不入库 @ac AC-1.3
AssertionError: expected 'OUT_OF_RANGE: 借期超出允许范围：必须为 1–15 天\n' to contain '1–14'

- Expected
+ Received

- 1–14
+ OUT_OF_RANGE: 借期超出允许范围：必须为 1–15 天
+

 Test Files  1 failed (1)
      Tests  3 failed | 12 passed (15)
   Start at  08:23:21
   Duration  1.53s (import 86%, tests 7%, transform 6%, worker 1%)
```
<!-- ev AC-1.3 mutation 2026-12-31T08:23:21+08:00 -->

- 已改回 `MAX_LOAN_DAYS = 14`；恢复后 `pnpm test`、`pnpm check`、`pnpm lint` 均通过。

## AC-6.1 / AC-6.2 红/绿证据

### AC-6.1、AC-6.2 设备可用性测试 · 红

命令：`pnpm exec vitest run tests/device-availability.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/device-availability.test.ts (5 tests | 5 failed) 69ms
   ❯ AC-6.1 标记设备不可用后不能提交新申请 (1)
     × 管理员停用D004后，学生提交被拒且不入库 @ac AC-6.1 54ms
   ❯ AC-6.2 有未结束申请时标记不可用被拒 (4)
     × 待审 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 4ms
     × 已通过 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 3ms
     × 已借出 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 3ms
     × 已逾期 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 3ms

 FAIL  tests/device-availability.test.ts > AC-6.1 ...
AssertionError: expected 2 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 2

 ❯ tests/device-availability.test.ts:40:32

 FAIL  tests/device-availability.test.ts > AC-6.2 ...
AssertionError: expected 2 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 2

 ❯ tests/device-availability.test.ts:142:34

 Test Files  1 failed (1)
      Tests  5 failed (5)
   Start at  08:24:42
   Duration  1.54s (import 85%, transform 9%, tests 5%, worker 1%)
```
<!-- ev AC-6.1 red 2026-12-31T08:24:42+08:00 -->
<!-- ev AC-6.2 red 2026-12-31T08:24:42+08:00 -->

### AC-6.1、AC-6.2 设备可用性测试 · 绿

命令：`pnpm exec vitest run tests/device-availability.test.ts`

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/device-availability.test.ts (5 tests) 74ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  08:25:11
   Duration  1.61s (import 80%, transform 14%, tests 5%, worker 1%)
```
<!-- ev AC-6.1 green 2026-12-31T08:25:11+08:00 -->
<!-- ev AC-6.2 green 2026-12-31T08:25:11+08:00 -->

本轮设备停用/启用属于仓储编排与状态更新；停用冲突判断复用已由 `borrow-request-status.test.ts` 覆盖的 `isUnfinishedBorrowRequest`，没有新增独立纯业务分支，因此不另写单元测试。

## AC-6.1 / AC-6.2 变异证据

### 变异 · AC-6.1 停用设备仍可提交

- 改了什么：`src/use-cases/borrow-request.ts` 临时把设备不可用判断从 `device.availability !== 'available'` 改成永远不成立的 `device.availability === 'never'`。
- 预期：D004 停用后学生提交会被错误放行，AC-6.1 变红。

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/device-availability.test.ts (5 tests | 1 failed) 75ms
   ❯ AC-6.1 标记设备不可用后不能提交新申请 (1)
     × 管理员停用D004后，学生提交被拒且不入库 @ac AC-6.1 59ms
   ✓ AC-6.2 有未结束申请时标记不可用被拒 (4)

 FAIL  tests/device-availability.test.ts > AC-6.1 ...
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/device-availability.test.ts:62:31

 Test Files  1 failed (1)
      Tests  1 failed | 4 passed (5)
   Start at  08:25:24
   Duration  1.50s (import 87%, transform 6%, tests 6%, worker 1%)
```
<!-- ev AC-6.1 mutation 2026-12-31T08:25:24+08:00 -->

### 变异 · AC-6.2 停用冲突只检查已通过/已借出

- 改了什么：`src/domain/borrow-request-status.ts` 的 `UNFINISHED_STATUSES` 临时缩成 `['已通过', '已借出']`，遗漏“待审”和“已逾期”。
- 预期：待审、已逾期两类停用请求被错误放行，对应参数化用例变红。

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/device-availability.test.ts (5 tests | 2 failed) 78ms
   ✓ AC-6.1 标记设备不可用后不能提交新申请 (1)
   ❯ AC-6.2 有未结束申请时标记不可用被拒 (4)
     × 待审 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 8ms
     ✓ 已通过 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 4ms
     ✓ 已借出 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 4ms
     × 已逾期 申请存在时停用D005被拒，设备和申请数据不变 @ac AC-6.2 3ms

 FAIL  tests/device-availability.test.ts > AC-6.2 ... > 待审 ...
 FAIL  tests/device-availability.test.ts > AC-6.2 ... > 已逾期 ...
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/device-availability.test.ts:142:34

 Test Files  1 failed (1)
      Tests  2 failed | 3 passed (5)
   Start at  08:25:33
   Duration  1.50s (import 88%, tests 6%, transform 5%, worker 1%)
```
<!-- ev AC-6.2 mutation 2026-12-31T08:25:33+08:00 -->

- 两处变异均已改回；恢复后 `pnpm test`、`pnpm check`、`pnpm lint` 全部通过：

```text
 Test Files  5 passed (5)
      Tests  39 passed (39)
   Start at  08:25:41
   Duration  1.97s (import 89%, tests 5%, transform 4%, worker 2%)
```
