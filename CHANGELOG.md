# 变更记录

记录本项目的提交级变更，条目与 Git 提交信息一一对应（格式：`阶段N: 做了什么`）。
更早的契约变更见 PRD 第 13 节。

---

## 2026-12-16

### 阶段七: 增加 standalone 输出以支持发布部署

- **提交**：`18bbf47`（1 个文件，+3 / -1）
- **改动**：`next.config.mjs` 增加 `output: "standalone"`。
- **原因**：工作区预览网关不放行非注册端口（返回 `dynamic target port not allowed`），本地服务无法通过预览地址访问，改为部署到公网。FunctionWeb 运行时只保留构建产物目录，standalone 产物自带 `server.js` 与最小化依赖，无需把整份 `node_modules` 复制进产物。
- **影响**：本地 `npm run dev` / `npm run build` 行为不变；部署包体积明显减小。
- **验证**：部署 `dep_6b222c916b8010b0350c6328` 终态成功；`https://37q1xhecrcrhmb3mooi.traesite.cn/login` 返回 200，`/` 与 `/dashboard` 正确 307 到登录页。

### 阶段二: 忽略编辑器配置目录 .trae

- **提交**：`1936100`（1 个文件，+2）
- **改动**：`.gitignore` 增加 `.trae/`。
- **原因**：`.trae/` 是本机编辑器产物（MCP 配置、会话附件、工具 schema 缓存），不属于项目源码，长期以未跟踪状态挂在 `git status` 中，违反"工作区必须干净"的提交前置要求。
- **影响**：仅影响 Git 跟踪范围，运行行为无变化。
- **验证**：`git check-ignore -v .trae` 命中 `.gitignore:18`；`git status --short` 无输出。

### 阶段二: 补齐三张表的表级 GRANT，修复 42501 权限拒绝

- **提交**：`059b3f5`（1 个文件，+6）
- **改动**：`supabase/schema.sql` 增加 `grant usage on schema public`、`habits` 的 select/insert/delete、(name, frequency) 列级 update，`check_ins` 的 select/insert/delete，`profiles` 的 select/insert/update。
- **原因**：端到端实测时，`authenticated` 角色对三张表的所有读写均返回 `42501 permission denied`。RLS 策略本身正确，缺的是表级 GRANT——PostgREST 在进入 RLS 判定之前就被权限系统拒绝，所以表现为"策略写好了却查不到任何数据"。
- **影响**：RLS 策略仍为十条，未放宽任何行级权限；`habits` 仍只允许修改 `name` 与 `frequency` 两列。
- **验证**：注册/登录、习惯增删改、打卡与同日重复（409 `23505`）、取消打卡、双账号隔离（越权更新返回 0 行、越权插入 403）、删除习惯级联清除打卡记录，全部通过。

### 阶段一至九: 打卡系统全栈实现

- **提交**：`9b734fe`（27 个文件，+3745）
- **改动**：
  - 页面：`app/page.tsx`（入口分流）、`app/login`、`app/reset-password`、`app/dashboard`、`app/settings`；
  - 组件：`AddHabitForm`、`HabitList`、`CheckButton`、`Stats`、`BadgeGrid`、`ProfileForm`；
  - 逻辑：`lib/supabase/client.ts`、`lib/supabase/server.ts`、`lib/streak.ts`（连续天数纯函数）、`lib/achievements.ts`（等级、12 枚徽章、积分）；
  - 鉴权：`middleware.ts` 只做未登录重定向；
  - 数据库：`supabase/schema.sql`（habits / check_ins / profiles 三张表、十条 RLS、avatar 私有桶策略）；
  - 配置：Next.js 14 + Tailwind + TypeScript 脚手架文件、`.gitignore`、`.env.local` 模板。
- **原因**：项目目录初始只有 PRD，需要从零按冻结契约实现 F-01～F-18 全部功能点。
- **影响**：建立项目基线。
- **验证**：`npm run build` 通过（类型检查无错）；本地 dev 全路由状态正确；数据库层与浏览器 UI 全流程实测通过（连续天数三种口径、徽章点亮、头像上传与 2MB 拦截、双账号隔离等）。

---

## 备注

- `.env.local` 始终在忽略列表中，未入库；仅含 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY`，前端不使用 `service_role`。
- 线上站点：`https://37q1xhecrcrhmb3mooi.traesite.cn`（所有人可见）。
