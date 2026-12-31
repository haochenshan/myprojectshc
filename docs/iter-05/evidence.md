# iter-05 证据

### 本轮接缝

- **验收层接缝**：走真实 CLI 入口 `borrow lend`、`borrow return`，通过 `device show` 观察设备占用，通过测试夹具读取申请状态、借出日和应还日；抓取退出码、stdout/stderr、日期与状态变化。漏测并发借出/归还、非法状态流转和权限矩阵，这些按闸门 A2 留到后续轮次。
- **单元层接缝**：日期解析与“实际借出日 + 借期天数”的日期加法放在 `src/domain/loan-date.ts`，以 `YYYY-MM-DD` 字符串为输入输出，不依赖数据库；设备占用后缀由 `src/domain/device-occupancy.ts` 派生；归还资格由 `src/domain/borrow-request-status.ts` 的 `isReturnableBorrowRequest` 判断。以上逻辑均在实现前先补单元测试并看红。

### AC-3.1 登记借出并计算应还日期 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-return.test.ts (3 tests | 1 failed) 67ms
   ❯ AC-3.1 登记借出并计算应还日期 (3)
     × 已通过申请登记借出后变为已借出，应还日期为借出日加7天 @ac AC-3.1 58ms
     ✓ 不存在的日期 时借出被拒绝且申请保持已通过 @ac AC-3.1 4ms
     ✓ 日期格式错误 时借出被拒绝且申请保持已通过 @ac AC-3.1 4ms

 FAIL  tests/borrow-return.test.ts > AC-3.1 登记借出并计算应还日期 > 已通过申请登记借出后变为已借出，应还日期为借出日加7天 @ac AC-3.1
AssertionError: expected 2 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 2

 ❯ tests/borrow-return.test.ts:41:27
```
<!-- ev AC-3.1 red 2026-12-31T09:16 -->

### unit loan-date.test.ts · 红

```text
 FAIL  tests/unit/loan-date.test.ts [ tests/unit/loan-date.test.ts ]
Error: Cannot find module '../../src/domain/loan-date' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/loan-date.test.ts
 ❯ tests/unit/loan-date.test.ts:3:1

 Test Files  1 failed (1)
      Tests  no tests
   Start at  09:16:37
```
<!-- ev unit loan-date.test.ts red 2026-12-31T09:16 -->

### unit device-occupancy.test.ts · 红

```text
 ❯ tests/unit/device-occupancy.test.ts (4 tests | 2 failed) 6ms
   ✓ 待审申请不占用设备，无申请时为可借 @ac AC-1.1 1ms
   ✓ 已通过申请派生为待借出占用 @ac AC-2.1 0ms
   × 未逾期已借出申请派生为借出中占用 @ac AC-3.1 3ms
   × 已逾期申请派生为逾期占用 @ac AC-3.2 0ms

AssertionError: expected '占用中' to be '占用中（借出中）'
Expected: "占用中（借出中）"
Received: "占用中"

AssertionError: expected '占用中' to be '占用中（已逾期）'
Expected: "占用中（已逾期）"
Received: "占用中"

 Test Files  1 failed (1)
      Tests  2 failed | 2 passed (4)
   Start at  09:16:37
```
<!-- ev unit device-occupancy.test.ts red 2026-12-31T09:16 -->

### AC-3.1 登记借出并计算应还日期 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/device-occupancy.test.ts (4 tests) 3ms
 ✓ tests/unit/loan-date.test.ts (8 tests) 6ms
 ✓ tests/borrow-return.test.ts (3 tests) 66ms

 Test Files  3 passed (3)
      Tests  15 passed (15)
   Start at  09:17:10
```
<!-- ev AC-3.1 green 2026-12-31T09:17 -->

### unit loan-date.test.ts · 绿

```text
 ✓ tests/unit/loan-date.test.ts (8 tests) 6ms

 Test Files  1 passed (1)
      Tests  8 passed (8)
```
<!-- ev unit loan-date.test.ts green 2026-12-31T09:17 -->

### unit device-occupancy.test.ts · 绿

```text
 ✓ tests/unit/device-occupancy.test.ts (4 tests) 3ms

 Test Files  1 passed (1)
      Tests  4 passed (4)
```
<!-- ev unit device-occupancy.test.ts green 2026-12-31T09:17 -->

### AC-3.1 变异验证 · 红

- 改了什么：`src/use-cases/borrow-request.ts` 中应还日期计算临时从 `addLoanDays(borrowedAt, request.loanDays)` 改为少加 1 天。
- 预期：`2027-01-06` 断言失败，实际输出 `2027-01-05`。

```text
 FAIL  tests/borrow-return.test.ts > AC-3.1 登记借出并计算应还日期 > 已通过申请登记借出后变为已借出，应还日期为借出日加7天 @ac AC-3.1
AssertionError: expected '申请编号：R001\n设备编号：D001\n学生编号：S001\n借期：7…' to contain '2027-01-06'

- Expected
+ Received

- 2027-01-06
+ 申请编号：R001
+ 设备编号：D001
+ 学生编号：S001
+ 借期：7 天
+ 状态：已借出
+ 借出日期：2026-12-30
+ 应还日期：2027-01-05

 ❯ tests/borrow-return.test.ts:46:25
```
<!-- ev AC-3.1 mutation 2026-12-31T09:17 -->

恢复后重跑：

```text
 ✓ tests/unit/loan-date.test.ts (8 tests) 5ms
 ✓ tests/unit/device-occupancy.test.ts (4 tests) 4ms
 ✓ tests/borrow-return.test.ts (3 tests) 66ms

 Test Files  3 passed (3)
      Tests  15 passed (15)
```

### AC-3.2 登记归还成功 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/borrow-return.test.ts (5 tests | 2 failed | 3 skipped) 60ms
   ❯ AC-3.2 登记归还成功 (2)
     × 未逾期已借出 申请归还后变为已归还，设备恢复可借 @ac AC-3.2 55ms
     × 已逾期 申请归还后变为已归还，设备恢复可借 @ac AC-3.2 3ms

 FAIL  tests/borrow-return.test.ts > AC-3.2 登记归还成功 > 未逾期已借出 申请归还后变为已归还，设备恢复可借 @ac AC-3.2
AssertionError: expected 2 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 2

 ❯ tests/borrow-return.test.ts:150:33
```
<!-- ev AC-3.2 red 2026-12-31T09:18 -->

### unit borrow-request-status.test.ts · 红

```text
 FAIL  tests/unit/borrow-request-status.test.ts > 归还资格判断 (7)
TypeError: isReturnableBorrowRequest is not a function
 ❯ tests/unit/borrow-request-status.test.ts:43:14

 Test Files  1 failed (1)
      Tests  7 failed | 8 passed (15)
   Start at  09:18:45
```
<!-- ev unit borrow-request-status.test.ts red 2026-12-31T09:18 -->

### AC-3.2 登记归还成功 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/borrow-request-status.test.ts (15 tests) 4ms
 ✓ tests/borrow-return.test.ts (5 tests) 74ms

 Test Files  2 passed (2)
      Tests  20 passed (20)
   Start at  09:19:01
```
<!-- ev AC-3.2 green 2026-12-31T09:19 -->

### unit borrow-request-status.test.ts · 绿

```text
 ✓ tests/unit/borrow-request-status.test.ts (15 tests) 4ms

 Test Files  1 passed (1)
      Tests  15 passed (15)
```

### AC-3.2 变异验证 · 红

- 改了什么：`src/use-cases/borrow-request.ts` 中归还状态更新临时从 `已归还` 改为 `已借出`。
- 预期：未逾期和已逾期两条归还用例均在输出包含“已归还”处失败。

```text
 ❯ tests/borrow-return.test.ts > AC-3.2 登记归还成功 > 未逾期已借出 申请归还后变为已归还，设备恢复可借 @ac AC-3.2
AssertionError: expected '申请编号：R001\n设备编号：D001\n学生编号：S001\n借期：7…' to contain '已归还'

- Expected
+ Received

- 已归还
+ 申请编号：R001
+ 设备编号：D001
+ 学生编号：S001
+ 借期：7 天
+ 状态：已借出
+ 借出日期：2026-12-30
+ 应还日期：2027-01-06

 ❯ tests/borrow-return.test.ts:152:31

 ❯ tests/borrow-return.test.ts > AC-3.2 登记归还成功 > 已逾期 申请归还后变为已归还，设备恢复可借 @ac AC-3.2
AssertionError: expected '申请编号：R001\n设备编号：D001\n学生编号：S001\n借期：7…' to contain '已归还'

- Expected
+ Received

- 已归还
+ 申请编号：R001
+ 设备编号：D001
+ 学生编号：S001
+ 借期：7 天
+ 状态：已借出
+ 借出日期：2026-12-20
+ 应还日期：2026-12-27

 Test Files  1 failed (1)
      Tests  2 failed | 3 skipped (5)
   Start at  09:19:12
```
<!-- ev AC-3.2 mutation 2026-12-31T09:19 -->

恢复变异后执行全量测试：

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/loan-days.test.ts (10 tests) 5ms
 ✓ tests/unit/borrow-approval-conflict.test.ts (8 tests) 5ms
 ✓ tests/unit/loan-date.test.ts (8 tests) 6ms
 ✓ tests/unit/borrow-request-status.test.ts (15 tests) 5ms
 ✓ tests/unit/reject-reason.test.ts (4 tests) 5ms
 ✓ tests/unit/device-occupancy.test.ts (4 tests) 4ms
 ✓ tests/borrow-return.test.ts (5 tests) 93ms
 ✓ tests/borrow-request.test.ts (15 tests) 107ms
 ✓ tests/borrow-approval.test.ts (7 tests) 100ms
 ✓ tests/device-availability.test.ts (5 tests) 92ms

 Test Files  10 passed (10)
      Tests  81 passed (81)
   Start at  09:19:26
```

### 收尾静态检查与覆盖检查

```text
$ pnpm check
$ tsc --noEmit
```

```text
$ pnpm lint
$ tsc --noEmit --noUnusedLocals --noUnusedParameters
```

```text
第 5 轮 · AC 覆盖检查
AC        验收测试                                    结果
──────────────────────────────────────────────────────────────────
AC-3.1    tests/borrow-return.test.ts             ✓
AC-3.2    tests/borrow-return.test.ts             ✓

✓ 第 5 轮全过：2 条 AC 都有测试、红绿证据齐、本轮有变异记录
```
<!-- ev final checks 2026-12-31T09:20 -->
