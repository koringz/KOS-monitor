# 贡献指南

## 开发流程

1. Fork 项目
2. 创建功能分支：`git checkout -b feature/your-feature`
3. 提交改动：`git commit -m 'feat: 添加某功能'`
4. 推送分支：`git push origin feature/your-feature`
5. 提交 Pull Request

## 提交信息规范

使用 [Conventional Commits](https://www.conventionalcommits.org/)：

| 前缀 | 含义 |
|------|------|
| feat | 新功能 |
| fix | 修复 bug |
| docs | 文档改动 |
| style | 格式调整（不影响代码逻辑） |
| refactor | 重构 |
| perf | 性能优化 |
| test | 测试相关 |
| chore | 构建/工具相关 |

示例：

feat: 支持多品种同时监控
fix: 修复心跳未发送导致连接断开
docs: 更新 API 文档中的 kt 值表


## 代码规范

### 后端

- 使用 CommonJS（`require` / `module.exports`）
- 每个文件只导出一个主要对象或函数
- 错误处理要完整，不要裸奔

### 前端

- 使用全局对象组织模块（`UI`、`Chart` 等）
- 不引入外部库，保持零依赖
- DOM 操作集中在 `ui.js`

### 注释

- 协议相关代码标注 QOS 文档章节
- 复杂逻辑说明"为什么"

## 测试

当前项目没有自动化测试。提交前请手动验证：

1. 启动服务，确认无报错
2. 打开浏览器，确认能收到数据
3. 测试价格提醒功能
4. 测试周期切换
5. 测试断线重连（关闭终端再重启，看前端是否自动恢复）

## 报告问题

提交 Issue 时请包含：

- Node.js 版本（`node -v`）
- 操作系统
- 完整的终端日志
- 浏览器 Console 的错误信息
- 复现步骤

## 目录结构约定

新增文件时遵循现有分层：

- 后端工具类 → `server/utils/`
- 后端模块 → `server/`
- 前端模块 → `public/js/`
- 文档 → `docs/`