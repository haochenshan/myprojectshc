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
