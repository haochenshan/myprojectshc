# iter-03 证据

### 本轮接缝

- **验收层接缝**：走真实 CLI 入口 `borrow approve`、`borrow reject`，并通过 `device show`、`borrow list-mine` 观察结果；抓取退出码、stdout/stderr、申请状态、驳回原因、借出/应还日期和设备派生占用。漏测数据库事务、并发审批竞态和角色权限矩阵，这些按闸门 A2 留到后续轮次。
- **单元层接缝**：复用 `src/domain/device-occupancy.ts` 的设备占用派生；AC-2.3 的审批冲突判断若抽成纯领域函数，将以“申请列表 + 查询日期”为输入，输出可通过或冲突申请，不 mock 数据库。该单元接缝在写 AC-2.3 单元测试前继续核对。

### AC-2.1 管理员审核通过 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-approval.test.ts (1 test | 1 failed) 59ms
   ❯ AC-2.1 管理员审核通过 (1)
     × 管理员通过待审申请后，申请变为已通过且设备进入待借出占用 @ac AC-2.1 58ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/borrow-approval.test.ts > AC-2.1 管理员审核通过 > 管理员通过待审申请后，申请变为已通过且设备进入待借出占用 @ac AC-2.1
AssertionError: expected 2 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 2

 ❯ tests/borrow-approval.test.ts:37:30
     35|     ]);
     36|
     37|     expect(approve.exitCode).toBe(0);
       |                              ^
     38|     expect(approve.stdout).toContain('R001');
     39|     expect(approve.stdout).toContain('D001');

 Test Files  1 failed (1)
      Tests  1 failed (1)
   Start at  08:53:49
   Duration  1.50s (import 89%, transform 6%, tests 5%, worker 1%)
```
<!-- ev AC-2.1 red 2026-12-31T08:53 -->

### unit device-occupancy.test.ts · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/unit/device-occupancy.test.ts (2 tests | 1 failed) 6ms
   ❯ 设备占用派生 (2)
     ✓ 待审申请不占用设备，无申请时为可借 @ac AC-1.1 1ms
     × 已通过申请派生为待借出占用 @ac AC-2.1 3ms

 FAIL  tests/unit/device-occupancy.test.ts > 设备占用派生 > 已通过申请派生为待借出占用 @ac AC-2.1
AssertionError: expected '占用中' to be '占用中（待借出）' // Object.is equality

Expected: "占用中（待借出）"
Received: "占用中"

 Test Files  1 failed (1)
      Tests  1 failed | 1 passed (2)
   Start at  08:54:12
```
<!-- ev unit device-occupancy.test.ts red 2026-12-31T08:54 -->

### AC-2.1 管理员审核通过 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/device-occupancy.test.ts (2 tests) 2ms
 ✓ tests/borrow-approval.test.ts (1 test) 57ms

 Test Files  2 passed (2)
      Tests  3 passed (3)
   Start at  08:54:41
   Duration  1.53s
```
<!-- ev AC-2.1 green 2026-12-31T08:54 -->

### unit device-occupancy.test.ts · 绿

```text
 ✓ tests/unit/device-occupancy.test.ts (2 tests) 2ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  08:54:41
```
<!-- ev unit device-occupancy.test.ts green 2026-12-31T08:54 -->

### AC-2.1 变异验证 · 红

- 改了什么：`src/use-cases/borrow-request.ts` 中审批通过后的状态更新临时从 `request.status = '已通过'` 改为 `request.status = '待审'`。
- 预期：AC-2.1 的 stdout 状态断言失败。

```text
 FAIL  tests/borrow-approval.test.ts > AC-2.1 管理员审核通过 > 管理员通过待审申请后，申请变为已通过且设备进入待借出占用 @ac AC-2.1
AssertionError: expected '申请编号：R001\n设备编号：D001\n学生编号：S001\n借期：7…' to contain '已通过'

- Expected
+ Received

- 已通过
+ 申请编号：R001
+ 设备编号：D001
+ 学生编号：S001
+ 借期：7 天
+ 状态：待审

 ❯ tests/borrow-approval.test.ts:40:28
```
<!-- ev AC-2.1 mutation 2026-12-31T08:55 -->

恢复为 `已通过` 后重跑：

```text
 ✓ tests/unit/device-occupancy.test.ts (2 tests) 2ms
 ✓ tests/borrow-approval.test.ts (1 test) 61ms

 Test Files  2 passed (2)
      Tests  3 passed (3)
   Start at  08:55:01
```

### AC-2.2 管理员审核驳回 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-approval.test.ts (4 tests | 3 failed | 1 skipped) 69ms
   ↓ AC-2.1 管理员审核通过 (1)
     ↓ 管理员通过待审申请后，申请变为已通过且设备进入待借出占用 @ac AC-2.1
   ❯ AC-2.2 管理员审核驳回 (3)
     × 驳回原因保存后申请结束，学生可以重新申请同一设备 @ac AC-2.2 58ms
     × 缺少驳回原因 时命令失败且申请保持待审 @ac AC-2.2 7ms
     × 驳回原因只有空白 时命令失败且申请保持待审 @ac AC-2.2 4ms

 FAIL  tests/borrow-approval.test.ts > AC-2.2 管理员审核驳回 > 驳回原因保存后申请结束，学生可以重新申请同一设备 @ac AC-2.2
AssertionError: expected 2 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 2

 ❯ tests/borrow-approval.test.ts:103:29
    101|     ]);
    102|
    103|     expect(reject.exitCode).toBe(0);

 FAIL  tests/borrow-approval.test.ts > AC-2.2 管理员审核驳回 > 缺少驳回原因 时命令失败且申请保持待审 @ac AC-2.2
 FAIL  tests/borrow-approval.test.ts > AC-2.2 管理员审核驳回 > 驳回原因只有空白 时命令失败且申请保持待审 @ac AC-2.2
AssertionError: expected BorrowRequest{ id: 1, …(8) } to match object { id: 1, status: '待审', …(1) }
(7 matching properties omitted from actual)

- Expected
+ Received

- {
+ BorrowRequest {
    "id": 1,
-   "rejectReason": null,
    "status": "待审",
  }

 Test Files  1 failed (1)
      Tests  3 failed | 1 skipped (4)
   Start at  08:55:53
```
<!-- ev AC-2.2 red 2026-12-31T08:55 -->

### unit reject-reason.test.ts · 红

```text
 FAIL  tests/unit/reject-reason.test.ts [ tests/unit/reject-reason.test.ts ]
Error: Cannot find module '../../src/domain/reject-reason' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/reject-reason.test.ts
 ❯ tests/unit/reject-reason.test.ts:3:1

 Test Files  1 failed (1)
      Tests  no tests
   Start at  08:56:11
```
<!-- ev unit reject-reason.test.ts red 2026-12-31T08:56 -->

### AC-2.2 管理员审核驳回 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/reject-reason.test.ts (4 tests) 4ms
 ✓ tests/borrow-approval.test.ts (4 tests) 69ms

 Test Files  2 passed (2)
      Tests  8 passed (8)
   Start at  08:56:29
   Duration  1.59s
```
<!-- ev AC-2.2 green 2026-12-31T08:56 -->

### unit reject-reason.test.ts · 绿

```text
 ✓ tests/unit/reject-reason.test.ts (4 tests) 4ms

 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  08:56:29
```
<!-- ev unit reject-reason.test.ts green 2026-12-31T08:56 -->

### AC-2.2 变异验证 · 红

- 改了什么：`src/use-cases/borrow-request.ts` 中驳回保存临时改为 `request.rejectReason = null`，模拟“驳回原因未保存”。
- 预期：AC-2.2 主流程的 stdout 原因断言失败。

```text
 FAIL  tests/borrow-approval.test.ts > AC-2.2 管理员审核驳回 > 驳回原因保存后申请结束，学生可以重新申请同一设备 @ac AC-2.2
AssertionError: expected '申请编号：R001\n设备编号：D001\n学生编号：S001\n借期：7…' to contain '设备需要检修'

- Expected
+ Received

- 设备需要检修
+ 申请编号：R001
+ 设备编号：D001
+ 学生编号：S001
+ 借期：7 天
+ 状态：已驳回

 ❯ tests/borrow-approval.test.ts:106:27
```
<!-- ev AC-2.2 mutation 2026-12-31T08:56 -->

恢复为 `request.rejectReason = reason` 后重跑：

```text
 ✓ tests/unit/reject-reason.test.ts (4 tests) 4ms
 ✓ tests/borrow-approval.test.ts (4 tests) 71ms

 Test Files  2 passed (2)
      Tests  8 passed (8)
   Start at  08:56:46
```

### AC-2.3 审批时设备被占用 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-approval.test.ts (7 tests | 3 failed | 4 skipped) 69ms
   ❯ AC-2.3 审批时设备被占用 (3)
     × 已通过 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3 59ms
     × 已借出 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3 5ms
     × 已逾期 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3 4ms

 FAIL  tests/borrow-approval.test.ts > AC-2.3 审批时设备被占用 > 已通过 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/borrow-approval.test.ts:259:34
    257|         ]);
    258|
    259|         expect(approve.exitCode).toBe(1);

 Test Files  1 failed (1)
      Tests  3 failed | 4 skipped (7)
   Start at  08:57:34
```
<!-- ev AC-2.3 red 2026-12-31T08:57 -->

### unit borrow-approval-conflict.test.ts · 红

```text
 FAIL  tests/unit/borrow-approval-conflict.test.ts [ tests/unit/borrow-approval-conflict.test.ts ]
Error: Cannot find module '../../src/domain/borrow-approval' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/borrow-approval-conflict.test.ts
 ❯ tests/unit/borrow-approval-conflict.test.ts:2:1

 Test Files  1 failed (1)
      Tests  no tests
   Start at  08:57:51
```
<!-- ev unit borrow-approval-conflict.test.ts red 2026-12-31T08:57 -->

### AC-2.3 审批时设备被占用 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/borrow-approval-conflict.test.ts (8 tests) 4ms
 ✓ tests/borrow-approval.test.ts (7 tests) 82ms

 Test Files  2 passed (2)
      Tests  15 passed (15)
   Start at  08:58:08
   Duration  1.59s
```
<!-- ev AC-2.3 green 2026-12-31T08:58 -->

### unit borrow-approval-conflict.test.ts · 绿

```text
 ✓ tests/unit/borrow-approval-conflict.test.ts (8 tests) 4ms

 Test Files  1 passed (1)
      Tests  8 passed (8)
   Start at  08:58:08
```
<!-- ev unit borrow-approval-conflict.test.ts green 2026-12-31T08:58 -->

### AC-2.3 变异验证 · 红

- 改了什么：`src/domain/borrow-approval.ts` 的占用状态集合临时从 `已通过 / 已借出 / 已逾期` 缩小为只保留 `已通过`。
- 预期：“已借出”和“已逾期”两个参数化用例因审批被错误放行而变红，“已通过”用例仍通过。

```text
 ❯ AC-2.3 审批时设备被占用 (3)
   ✓ 已通过 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3 59ms
   × 已借出 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3 10ms
   × 已逾期 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3 5ms

 FAIL  tests/borrow-approval.test.ts > AC-2.3 审批时设备被占用 > 已借出 申请占用设备时审批失败，R001保持待审且数据不变 @ac AC-2.3
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/borrow-approval.test.ts:259:34

 Test Files  1 failed (1)
      Tests  2 failed | 1 passed | 4 skipped (7)
   Start at  08:58:19
```
<!-- ev AC-2.3 mutation 2026-12-31T08:58 -->

恢复完整状态集合后，全量检查结果：

```text
 Test Files  8 passed (8)
      Tests  59 passed (59)

$ tsc --noEmit
$ tsc --noEmit --noUnusedLocals --noUnusedParameters

✓ 第 3 轮全过：3 条 AC 都有测试、红绿证据齐、本轮有变异记录
```
