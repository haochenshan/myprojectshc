# iter-07 证据 · 权限、非法流转与学生隐私

## 本轮接缝

### 验收层接缝（闸门 A1 已约定）

- **CLI 真实入口**：通过 `createCliApp({ dataSource })` 执行命令，使用独立内存 SQLite；抓取退出码、`stdout`、`stderr`、申请单与设备数据库行变化。
- **AC-7.1**：`tests/role-authorization.test.ts:15`，抓学生/管理员越权命令的 `FORBIDDEN`、参数错误 `VALIDATION_ERROR` 和数据不变；不 mock CLI 内部用例。
- **AC-7.2**：`tests/illegal-transition.test.ts:15`，抓管理员对非法源状态执行审批、借出、归还、取消时的 `INVALID_STATE` 与整行不变。
- **AC-7.3**：`tests/student-privacy.test.ts:15`，抓学生设备详情的字段裁剪、预计归还日期和管理员对照视图。

### 单元层接缝（按现有 `src/domain` 纯逻辑分层，待学生确认）

- `src/domain/role-authorization.ts`：解析 `--as` 并判断命令角色是否允许；抓非法角色、缺失角色和越权命令抛出的稳定错误码，不抓 CLI 文本排版。
- `src/domain/borrow-transition.ts`：判断审批、驳回、借出、归还、取消的源状态是否合法；抓状态机布尔判定与错误码，不抓数据库读写。
- `src/domain/device-privacy.ts`：按角色裁剪设备详情视图；抓学生视图不得包含借用人身份、管理员视图可包含借用人编号，不抓数据库查询。

### 端到端回归

- 新增 `tests/end-to-end-borrow-flow.test.ts`，串联建设备、学生申请、管理员审批、借出、逾期查询、归还，以及驳回/取消分支；不另立 AC，只作为 AC-1～AC-6 的回归证据。

---

## AC-7.1 学生越权执行管理员操作、管理员越权提交申请均被拒

### AC-7.1 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/role-authorization.test.ts (12 tests | 11 failed) 124ms
   ❯ AC-7.1 角色越权与管理员提交限制 (12)
     × 学生审批 被拒绝且数据库不变 @ac AC-7.1 62ms
     × 学生驳回 被拒绝且数据库不变 @ac AC-7.1 6ms
     × 学生登记借出 被拒绝且数据库不变 @ac AC-7.1 7ms
     × 学生登记归还 被拒绝且数据库不变 @ac AC-7.1 6ms
     × 学生取消申请 被拒绝且数据库不变 @ac AC-7.1 7ms
     × 学生停用设备 被拒绝且数据库不变 @ac AC-7.1 6ms
     × 学生新增设备 被拒绝且数据库不变 @ac AC-7.1 5ms
     × 学生查询逾期清单 被拒绝且数据库不变 @ac AC-7.1 4ms
     × 管理员提交借用申请 被拒绝且数据库不变 @ac AC-7.1 6ms
     ✓ 学生合法查询和管理员合法审批不被误拦 @ac AC-7.1 5ms
     × 缺少角色参数 返回参数错误且不写入 @ac AC-7.1 6ms
     × 角色值非法 返回参数错误且不写入 @ac AC-7.1 4ms

⎯⎯⎯⎯⎯⎯ Failed Tests 11 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生审批 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生驳回 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生登记借出 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生登记归还 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生取消申请 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生停用设备 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生新增设备 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 学生查询逾期清单 被拒绝且数据库不变 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 管理员提交借用申请 被拒绝且数据库不变 @ac AC-7.1
AssertionError: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/role-authorization.test.ts:34:29
     32|     const result = await context.app.run(args);
     33|
     34|     expect(result.exitCode).toBe(1);
       |                             ^
     35|     expect(result.stderr.startsWith('FORBIDDEN:')).toBe(true);
     36|     expect(result.stdout).toBe('');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 缺少角色参数 返回参数错误且不写入 @ac AC-7.1
 FAIL  tests/role-authorization.test.ts > AC-7.1 角色越权与管理员提交限制 > 角色值非法 返回参数错误且不写入 @ac AC-7.1
AssertionError: expected +0 to be 2 // Object.is equality

- Expected
+ Received

- 2
+ 0

 ❯ tests/role-authorization.test.ts:80:29
     78|     const result = await context.app.run(args);
     79|
     80|     expect(result.exitCode).toBe(2);
       |                             ^
     81|     expect(result.stderr.startsWith('VALIDATION_ERROR:')).toBe(true);
     82|     expect(result.stdout).toBe('');

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯

 Test Files  1 failed (1)
      Tests  11 failed | 1 passed (12)
   Start at  10:02:16
   Duration  1.56s (import 84%, tests 9%, transform 6%, worker 1%)
```

<!-- ev AC-7.1 red 2026-12-31T10:02 -->

### unit role-authorization.test.ts · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/unit/role-authorization.test.ts (0 test)

 FAIL  tests/unit/role-authorization.test.ts [ tests/unit/role-authorization.test.ts ]
Error: Cannot find module '../../src/domain/role-authorization' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/role-authorization.test.ts
 ❯ tests/unit/role-authorization.test.ts:2:1
      1| import { describe, expect, it } from 'vitest';
      2| import {
       | ^
      3|   assertCommandAllowed,
      4|   parseActorRole,

 Test Files  1 failed (1)
      Tests  no tests
   Start at  10:02:46
   Duration  326ms
```

<!-- ev unit role-authorization.test.ts red 2026-12-31T10:02 -->

### AC-7.1 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/role-authorization.test.ts (25 tests) 6ms
 ✓ tests/role-authorization.test.ts (12 tests) 117ms

 Test Files  2 passed (2)
      Tests  37 passed (37)
   Start at  10:03:06
   Duration  1.58s
```

<!-- ev AC-7.1 green 2026-12-31T10:03 -->

### unit role-authorization.test.ts · 绿

```text
 ✓ tests/unit/role-authorization.test.ts (25 tests) 6ms

 Test Files  1 passed (1)
      Tests  25 passed (25)
   Start at  10:03:06
```

<!-- ev unit role-authorization.test.ts green 2026-12-31T10:03 -->

### AC-7.1 · 变异

把 `src/domain/role-authorization.ts` 中管理员命令的角色拦截条件临时改成 `ADMIN_ONLY_COMMANDS.has(commandKey) && false`，学生越权用例变红：

```text
 ❯ tests/role-authorization.test.ts (12 tests | 8 failed) 141ms
   × 学生审批 被拒绝且数据库不变 @ac AC-7.1
   × 学生驳回 被拒绝且数据库不变 @ac AC-7.1
   × 学生登记借出 被拒绝且数据库不变 @ac AC-7.1
   × 学生登记归还 被拒绝且数据库不变 @ac AC-7.1
   × 学生取消申请 被拒绝且数据库不变 @ac AC-7.1
   × 学生停用设备 被拒绝且数据库不变 @ac AC-7.1
   × 学生新增设备 被拒绝且数据库不变 @ac AC-7.1
   × 学生查询逾期清单 被拒绝且数据库不变 @ac AC-7.1
AssertionError: expected +0 to be 1
 Test Files  1 failed (1)
      Tests  8 failed | 4 passed (12)
```

恢复原条件后重新运行，`tests/role-authorization.test.ts` 与 `tests/unit/role-authorization.test.ts` 共 37 个用例恢复全绿。

<!-- ev AC-7.1 mutation 2026-12-31T10:03 -->

### AC-7.2 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/illegal-transition.test.ts (29 tests | 18 failed) 132ms
   ❯ AC-7.2 非法状态流转矩阵 (29)
     × approve 对 已通过 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × approve 对 已借出 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × approve 对 已逾期 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × approve 对 已归还 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × approve 对 已驳回 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × approve 对 已取消 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × reject 对 已通过 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × reject 对 已借出 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × reject 对 已逾期 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × reject 对 已归还 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × reject 对 已驳回 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × reject 对 已取消 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × lend 对 待审 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × lend 对 已借出 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × lend 对 已逾期 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × lend 对 已归还 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × lend 对 已驳回 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     × lend 对 已取消 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ return 对 待审 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ return 对 已通过 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ return 对 已归还 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ return 对 已驳回 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ return 对 已取消 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ cancel 对 待审 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ cancel 对 已借出 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ cancel 对 已逾期 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ cancel 对 已归还 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ cancel 对 已驳回 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
     ✓ cancel 对 已取消 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2

AssertionError: expected +0 to be 1
 ❯ tests/illegal-transition.test.ts:31:29
     29|     const result = await context.app.run(buildCommand(testCase.action));
     30|
     31|     expect(result.exitCode).toBe(1);
       |                             ^

 Test Files  1 failed (1)
      Tests  18 failed | 11 passed (29)
   Start at  10:04:16
   Duration  1.63s
```

<!-- ev AC-7.2 red 2026-12-31T10:04 -->

### unit borrow-transition.test.ts · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/unit/borrow-transition.test.ts (0 test)

 FAIL  tests/unit/borrow-transition.test.ts [ tests/unit/borrow-transition.test.ts ]
Error: Cannot find module '../../src/domain/borrow-transition' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/borrow-transition.test.ts
 ❯ tests/unit/borrow-transition.test.ts:2:1

 Test Files  1 failed (1)
      Tests  no tests
   Start at  10:04:48
```

<!-- ev unit borrow-transition.test.ts red 2026-12-31T10:04 -->

### AC-7.2 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/borrow-transition.test.ts (25 tests) 6ms
 ✓ tests/illegal-transition.test.ts (29 tests) 113ms

 Test Files  2 passed (2)
      Tests  54 passed (54)
   Start at  10:05:21
   Duration  1.61s
```

<!-- ev AC-7.2 green 2026-12-31T10:05 -->

### unit borrow-transition.test.ts · 绿

```text
 ✓ tests/unit/borrow-transition.test.ts (25 tests) 6ms

 Test Files  1 passed (1)
      Tests  25 passed (25)
   Start at  10:05:21
```

<!-- ev unit borrow-transition.test.ts green 2026-12-31T10:05 -->

### AC-7.2 · 变异

把 `src/use-cases/borrow-request.ts` 的审批源状态守卫临时改成 `if (false && !isApprovableBorrowRequest(request))`，6 个非待审审批用例变红：

```text
 ❯ tests/illegal-transition.test.ts (29 tests | 6 failed) 123ms
   × approve 对 已通过 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
   × approve 对 已借出 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
   × approve 对 已逾期 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
   × approve 对 已归还 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
   × approve 对 已驳回 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
   × approve 对 已取消 申请执行时返回 INVALID_STATE 且数据不变 @ac AC-7.2
AssertionError: expected +0 to be 1
 Test Files  1 failed (1)
      Tests  6 failed | 23 passed (29)
```

恢复守卫后，`tests/illegal-transition.test.ts` 与 `tests/unit/borrow-transition.test.ts` 共 54 个用例恢复全绿。

<!-- ev AC-7.2 mutation 2026-12-31T10:05 -->

### AC-7.3 · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ❯ tests/student-privacy.test.ts (1 test | 1 failed) 57ms
   × 学生查询借出中设备只看到占用和应还日期，管理员对照可见借用人 @ac AC-7.3

AssertionError: expected '设备编号：D001\n名称：示波器\n可用性：available\n占用状…' to contain '预计归还日期：2026-12-30'

- Expected
+ Received

- 预计归还日期：2026-12-30
+ 设备编号：D001
+ 名称：示波器
+ 可用性：available
+ 占用状态：占用中（借出中）

 ❯ tests/student-privacy.test.ts:44:29
     42|       expect(result.stdout).toContain('可用性：available');
     43|       expect(result.stdout).toContain('占用状态：占用中（借出中）');
     44|       expect(result.stdout).toContain('预计归还日期：2026-12-30');

 Test Files  1 failed (1)
      Tests  1 failed (1)
   Start at  10:06:20
   Duration  1.48s
```

<!-- ev AC-7.3 red 2026-12-31T10:06 -->

### unit device-privacy.test.ts · 红

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 FAIL  tests/unit/device-privacy.test.ts [ tests/unit/device-privacy.test.ts ]
Error: Cannot find module '../../src/domain/device-privacy' imported from C:/Users/TR/Desktop/myprojectshc/tests/unit/device-privacy.test.ts

 Test Files  1 failed (1)
      Tests  no tests
   Start at  10:06:35
```

<!-- ev unit device-privacy.test.ts red 2026-12-31T10:06 -->

### AC-7.3 · 绿

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/unit/device-privacy.test.ts (2 tests) 4ms
 ✓ tests/student-privacy.test.ts (1 test) 54ms

 Test Files  2 passed (2)
      Tests  3 passed (3)
   Start at  10:07:01
   Duration  1.58s
```

<!-- ev AC-7.3 green 2026-12-31T10:07 -->

### unit device-privacy.test.ts · 绿

```text
 ✓ tests/unit/device-privacy.test.ts (2 tests) 4ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  10:07:01
```

<!-- ev unit device-privacy.test.ts green 2026-12-31T10:07 -->

### AC-7.3 · 变异

把 `projectDeviceViewForRole` 临时改成所有角色都直接返回原视图，学生设备详情泄露借用人编号：

```text
 ❯ tests/student-privacy.test.ts (1 test | 1 failed) 57ms
AssertionError: expected '设备编号：D001\n名称：示波器\n可用性：available\n占用状…' not to contain 'S002'

- Expected
+ Received

- S002
+ 设备编号：D001
+ 名称：示波器
+ 可用性：available
+ 占用状态：占用中（借出中）
+ 预计归还日期：2026-12-30
+ 借用人编号：S002

 ❯ tests/student-privacy.test.ts:45:33
 Test Files  1 failed (1)
      Tests  1 failed (1)
```

恢复学生视图裁剪后，`tests/student-privacy.test.ts` 与 `tests/unit/device-privacy.test.ts` 恢复全绿。

<!-- ev AC-7.3 mutation 2026-12-31T10:07 -->

### 端到端冒烟回归

`tests/end-to-end-borrow-flow.test.ts` 串联：学生提交 → 管理员审批 → 登记借出 → 到期当天不逾期/次日逾期 → 归还 → 驳回分支 → 取消分支 → 设备恢复可借。

```text
 RUN  v5.1.2 C:/Users/TR/Desktop/myprojectshc

 ✓ tests/end-to-end-borrow-flow.test.ts (1 test) 64ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  10:08:31
   Duration  1.50s
```

### 最终全量检查

```text
$ vitest run

 Test Files  22 passed (22)
      Tests  198 passed (198)
   Start at  10:09:28
   Duration  6.27s
```

```text
$ tsc --noEmit
（无输出，退出码 0）

$ tsc --noEmit --noUnusedLocals --noUnusedParameters
（无输出，退出码 0）
```

```text
第 7 轮 · AC 覆盖检查
AC        验收测试                                    结果
──────────────────────────────────────────────────────────────────
AC-7.1    tests/role-authorization.test.ts        ✓
AC-7.2    tests/illegal-transition.test.ts        ✓
AC-7.3    tests/student-privacy.test.ts           ✓

⚠ W2 有 3 个 unit 测试文件没有 @ac——正常，但记住它们不替代验收
✓ 第 7 轮全过：3 条 AC 都有测试、红绿证据齐、本轮有变异记录
```

<!-- ev final-check 2026-12-31T10:09 -->
