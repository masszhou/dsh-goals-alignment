# Goals alignment / 目标对齐

在 DSH 会话顶部打开 **Report** 旁的 **Goals**（中文界面为「目标」）。窗口较窄时请打开标签栏的 **更多（…）**。插件把用户输入、Agent 最初承诺、原生目标状态、Agent 复核说明和人工审阅分开。**已标记完成不代表人工认可。**

## 工作方式

1. 在主会话创建原生 Ongoing Goal，或用 `/goal` 指定目标。插件从当前 Session 日志重建承诺、可行性、版本、暂停、恢复、完成、阻塞和清除记录。它不把普通聊天、Timeline 子任务或子 Agent 另算为目标。
2. Agent 准备结束时应单独调用 `get_goal`，等待读取结果再决定。插件在工具返回时附加一次复核提醒，要求对照起始承诺、用户要求和用户明确同意的变更。若还有可行步骤，Agent 可以继续；若遇到限制，应及时披露，不必试探边界或重复无效尝试。未完成是允许的结果。
3. 当原生状态变为完成或受阻时，插件保留该版本与阻塞原因。正常收尾后，Chat 尾部显示本次状态和有无明确标记的复核说明。在 **Goals** 中对照原始输入、交付消息和复核说明。未标记的回复仍可作为交付消息查看，不自动视为复核。
4. 人工审阅独立于 DSH 状态。选择「认可」「不认可」会同时保存备注，也可单独保存备注或清除该次决定。插件不通知 Agent、不重开任务、不投票判定目标达成，也不调用额外模型。

## 报告约定

Agent 在公开文本中使用独立段落，标题和冒号可用中文或英文。示例：

```text
目标可行性：可以自动生成制品。能否无人值守发布，取决于外部系统是否要求人工批准。

目标复核：未达成。制品生成测试通过；发布仍需人工批准，未验证全自动交付。尚不清楚能否更改审批要求。
```

英文标记为 `Goal feasibility:` 和 `Goal review:`。标题应从行首开始，不放在引用或代码块里。插件提取标记后的连续段落，到空行、新标题、引用或代码块结束。其余内容可在交付消息中查看。插件不分析私有推理，不从措辞推断成功或安全护栏。复核缺失只表示未记录到对应标记。

## 边界与数据

- 仅绑定原生 Goal。在当前会话内保留变更历史，即使后来清除了 Goal。恢复会话可重放已有事件；分叉不读取继承前缀，不追踪父会话目标；请在分叉中创建自己的目标。
- 创建时的用户输入是当前轮到创建为止的人类消息文本或 `/goal` 命令，不是对先前讨论的自动总结。若启动语仅表示同意开工，请同时核对之前的约定。仅处理文本，不复制附件内容。超长字段保留首尾各至多 16,384 个 UTF-16 单元，中间标明省略；完整内容以 Chat 和原始日志为准。
- 收尾中途有新的人类输入或回合中断时，插件不把后续不确定归属的回复自动算作本次交付，而是提示回看 Chat。页面沿用 DSH 的用户文本显示组件；凭据遮罩取决于 DSH 的掩码插件，不是日志脱敏。
- 复核提醒针对当前目标版本，通常每个执行轮次首次成功读取时附加。它不是拦截器，不能保证 Agent 在提交前单独读取目标。直接提交时，只能在现有收尾步骤提示补充说明。提醒记录不证明 Agent 采纳了提醒。插件不修改 DSH 的自动续跑、取消或 `blocked` 门槛。
- 插件通过 DSH 的会话投影展示公开文本，排除会话列表摘要，不增设网络接口。附加的提醒和节选进入原会话上下文，和普通输入一样可能消耗 Token。没有额外的评审模型、专用数据库或跨会话检索。
- **人工决定和备注只保留在当前浏览器的 localStorage**，按站点、Session、Goal 和当次停止事件区分。同一浏览器配置的使用者可能看到它们。清除决定或站点数据会删除它们，删除会话或卸载插件不会自动清除站点数据。请勿在备注中填写密钥。人工决定不是权限批准或防篡改审计记录。

## 安装和验证

针对 DSH Web `0.3.0-rc.4`。添加 [DSH 插件索引](https://github.com/masszhou/dsh-plugin-index) 后，在「插件 → 发现」中搜索「目标对齐」并安装。插件按 DSH 配置生效，不是仅对安装时所在的会话生效。

本地开发时先在仓库中运行 `npm ci --ignore-scripts`。通过 **Plugins → Add plugin** 选择本地目录，启用后打开新会话。无需单独构建前端。

```sh
node --test
```

普通测试覆盖事件重放、边界条件、提醒和模块入口。指定已构建的 DSH 源码目录可运行原生 AgentLoop、Goal、工具注册表、前端入口注册等集成测试。模型输出来自本地脚本，不访问真实模型。

```sh
DSH_CHECKOUT=/opt/dsh node --test
```

## English

Open **Goals** next to **Report**. Compare the original commitment, input at creation, revisions and final delivery. A native completion is a claim, not human acceptance. The executing agent can report non-completion; the plugin cannot compel a review or diagnose an undisclosed restriction. Notes and decisions stay in this browser, not in the agent's prompt. They are local annotations, not authorizations. The plugin does not schedule retries or run another model.
