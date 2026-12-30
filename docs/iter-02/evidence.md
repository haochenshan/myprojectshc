# iter-02 证据记录

> 当前状态：闸门已签字；项目骨架与本轮实体已完成；验收测试尚未编写，因此还没有红/绿证据。
> 不许补造红或绿输出；下一步从 AC-1.1 的失败测试开始。

## 本轮接缝

1. `createDevice(input)`：设备建档入口，测试用它准备 `D001` 等前置数据；只通过业务入口造数，不直接写数据库。
2. `getDevice(assetCode)`：查询设备可用性与派生占用状态，用于断言“待审不占用设备”。
3. `submitBorrowRequest(input)`：学生提交借用申请的业务入口；验收测试主要调用它。
4. `listMyBorrowRequests(studentId)`：查询学生本人申请，用于 AC-1.1 的“我的申请”列表断言。
5. `setDeviceAvailability(input)`：管理员标记设备 `available/unavailable` 的业务入口，用于 AC-6.1、AC-6.2。
6. CLI 入口 `src/cli.ts`：后续至少补 1 条端到端冒烟测试；业务验收默认走上述用例入口。

## 造数边界

- 验收测试不得直接 `import src/infra/**`。
- 本轮已实现的状态可通过 `createDevice`、`submitBorrowRequest` 等真实业务入口准备。
- “已通过 / 已借出 / 已逾期”等后续轮次状态当前还没有对应业务入口；明天先确认测试夹具方案，可把直接造数放在 `tests/support/` 或 `tests/unit/`，不能让验收测试直接依赖 `src/infra`。

## 红证据

尚未开始。第一条测试为 `tests/borrow-request.test.ts` 中的 AC-1.1。

## 绿证据

尚未开始。

## 变异证据

尚未开始。
