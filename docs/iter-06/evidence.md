# iter-06 证据

### 本轮接缝

- **验收层接缝**：走真实 CLI 入口 `borrow list-overdue`、`borrow cancel`，通过 `device show` 观察设备占用，通过测试夹具读取申请状态、取消审计字段和日期；抓取退出码、stdout/stderr、数据库行变化。漏测完整角色权限矩阵、全部非法状态流转和并发取消，这些按闸门 A2 留到 iter-07。
- **单元层接缝**：逾期筛选放在 `src/domain/overdue-requests.ts` 的 `findOverdueBorrowRequests(requests, asOf)`，复用状态派生规则，只返回“已借出且 `dueDate < asOf`”的记录；取消原因解析和取消状态判断在实现前先补单元测试并看红。

### AC-4.1 逾期按日期派生判定 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/overdue-list.test.ts (1 test | 1 failed) 55ms
   ❯ AC-4.1 逾期按日期派生判定 (1)
     × 到期当天不逾期，次日逾期，已归还不列入，非法日期被拒绝 @ac AC-4.1 54ms

 FAIL  tests/overdue-list.test.ts > AC-4.1 逾期按日期派生判定 > 到期当天不逾期，次日逾期，已归还不列入，非法日期被拒绝 @ac AC-4.1
AssertionError: expected 2 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 2

 ❯ tests/overdue-list.test.ts:42:29
```
<!-- ev AC-4.1 red 2026-12-31T09:36 -->

### unit overdue-requests.test.ts · 红

```text
 FAIL  tests/unit/overdue-requests.test.ts [ tests/unit/overdue-requests.test.ts ]
Error: Cannot find module '../../src/domain/overdue-requests' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/overdue-requests.test.ts
 ❯ tests/unit/overdue-requests.test.ts:2:1

 Test Files  1 failed (1)
      Tests  no tests
   Start at  09:36:25
```
<!-- ev unit overdue-requests.test.ts red 2026-12-31T09:36 -->

### AC-4.1 逾期按日期派生判定 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/overdue-requests.test.ts (5 tests) 4ms
 ✓ tests/overdue-list.test.ts (1 test) 57ms

 Test Files  2 passed (2)
      Tests  6 passed (6)
   Start at  09:36:49
```
<!-- ev AC-4.1 green 2026-12-31T09:36 -->

### unit overdue-requests.test.ts · 绿

```text
 ✓ tests/unit/overdue-requests.test.ts (5 tests) 3ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
```
<!-- ev unit overdue-requests.test.ts green 2026-12-31T09:36 -->

### AC-4.1 变异验证 · 红

- 改了什么：`src/domain/borrow-request-status.ts` 的逾期日期比较临时从 `dueDate < asOf` 改为 `dueDate <= asOf`。
- 预期：`2026-12-30` 到期、查询日也是 `2026-12-30` 时错误包含 R001，到期当天边界断言变红。

```text
 ❯ tests/overdue-list.test.ts > AC-4.1 逾期按日期派生判定 > 到期当天不逾期，次日逾期，已归还不列入，非法日期被拒绝 @ac AC-4.1
AssertionError: expected '申请编号：R001\n设备编号：D001\n学生编号：S001\n借期：7…' not to contain 'R001'

- Expected
+ Received

- R001
+ 申请编号：R001
+ 设备编号：D001
+ 学生编号：S001
+ 借期：7 天
+ 状态：已逾期
+ 借出日期：2026-12-23
+ 应还日期：2026-12-30

 ❯ tests/overdue-list.test.ts:43:31
```
<!-- ev AC-4.1 mutation 2026-12-31T09:37 -->

恢复后重跑：

```text
 ✓ tests/unit/overdue-requests.test.ts (5 tests) 4ms
 ✓ tests/overdue-list.test.ts (1 test) 57ms

 Test Files  2 passed (2)
      Tests  6 passed (6)
```

### AC-5.1 管理员取消已通过申请 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-cancel.test.ts (5 tests | 5 failed) 74ms
   ❯ AC-5.1 管理员取消已通过申请 (5)
     × 已通过申请取消后变为已取消，记录审计信息并释放设备 @ac AC-5.1 56ms
     × 缺少原因 时取消被拒绝且申请保持已通过 @ac AC-5.1 7ms
     × 原因为空白 时取消被拒绝且申请保持已通过 @ac AC-5.1 4ms
     × 未逾期已借出 申请不能取消，必须走归还 @ac AC-5.1 3ms
     × 已逾期 申请不能取消，必须走归还 @ac AC-5.1 3ms

FAIL  tests/borrow-cancel.test.ts > AC-5.1 管理员取消已通过申请 > 已通过申请取消后变为已取消，记录审计信息并释放设备 @ac AC-5.1
AssertionError: expected 2 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 2

 ❯ tests/borrow-cancel.test.ts:39:32
```
<!-- ev AC-5.1 red 2026-12-31T09:37 -->

### unit cancel-reason.test.ts · 红

```text
 FAIL  tests/unit/cancel-reason.test.ts [ tests/unit/cancel-reason.test.ts ]
Error: Cannot find module '../../src/domain/cancel-reason' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/cancel-reason.test.ts
 ❯ tests/unit/cancel-reason.test.ts:3:1

 Test Files  1 failed (1)
      Tests  no tests
   Start at  09:37:56
```
<!-- ev unit cancel-reason.test.ts red 2026-12-31T09:37 -->

### unit borrow-cancellation.test.ts · 红

```text
 FAIL  tests/unit/borrow-cancellation.test.ts [ tests/unit/borrow-cancellation.test.ts ]
Error: Cannot find module '../../src/domain/borrow-cancellation' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/borrow-cancellation.test.ts
 ❯ tests/unit/borrow-cancellation.test.ts:2:1

 Test Files  1 failed (1)
      Tests  no tests
   Start at  09:37:56
```
<!-- ev unit borrow-cancellation.test.ts red 2026-12-31T09:37 -->

### AC-5.1 管理员取消已通过申请 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/borrow-cancellation.test.ts (7 tests) 3ms
 ✓ tests/unit/cancel-reason.test.ts (4 tests) 3ms
 ✓ tests/borrow-cancel.test.ts (5 tests) 73ms

 Test Files  3 passed (3)
      Tests  16 passed (16)
   Start at  09:38:23
```
<!-- ev AC-5.1 green 2026-12-31T09:38 -->

### unit cancel-reason.test.ts · 绿

```text
 ✓ tests/unit/cancel-reason.test.ts (4 tests) 3ms

 Test Files  1 passed (1)
      Tests  4 passed (4)
```
<!-- ev unit cancel-reason.test.ts green 2026-12-31T09:38 -->

### unit borrow-cancellation.test.ts · 绿

```text
 ✓ tests/unit/borrow-cancellation.test.ts (7 tests) 3ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
```
<!-- ev unit borrow-cancellation.test.ts green 2026-12-31T09:38 -->

### AC-5.1 变异验证 · 红

- 改了什么：`src/domain/borrow-cancellation.ts` 的 `isCancellableBorrowRequest` 临时改为对所有状态返回 `true`。
- 预期：未逾期已借出和已逾期两条取消边界用例错误放行，退出码从 1 变成 0。

```text
 ❯ tests/borrow-cancel.test.ts > AC-5.1 管理员取消已通过申请 > 未逾期已借出 申请不能取消，必须走归还 @ac AC-5.1
 ❯ tests/borrow-cancel.test.ts > AC-5.1 管理员取消已通过申请 > 已逾期 申请不能取消，必须走归还 @ac AC-5.1
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/borrow-cancel.test.ts:142:29

 Test Files  1 failed (1)
      Tests  2 failed | 3 passed (5)
   Start at  09:38:32
```
<!-- ev AC-5.1 mutation 2026-12-31T09:38 -->

恢复后重跑：

```text
 ✓ tests/unit/borrow-cancellation.test.ts (7 tests) 3ms
 ✓ tests/unit/cancel-reason.test.ts (4 tests) 3ms
 ✓ tests/borrow-cancel.test.ts (5 tests) 73ms

 Test Files  3 passed (3)
      Tests  16 passed (16)
```

### 收尾静态检查与覆盖检查

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 Test Files  15 passed (15)
      Tests  103 passed (103)
   Start at  09:39:50
```

```text
$ pnpm check
$ tsc --noEmit
```

```text
$ pnpm lint
$ tsc --noEmit --noUnusedLocals --noUnusedParameters
```

```text
第 6 轮 · AC 覆盖检查
AC        验收测试                                    结果
──────────────────────────────────────────────────────────────────
AC-4.1    tests/overdue-list.test.ts              ✓
AC-5.1    tests/borrow-cancel.test.ts             ✓

✓ 第 6 轮全过：2 条 AC 都有测试、红绿证据齐、本轮有变异记录
```
<!-- ev final checks 2026-12-31T09:40 -->
