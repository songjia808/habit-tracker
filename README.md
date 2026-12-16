# 打卡系统（Habit Check-in）

基于 **Next.js 14 App Router + Tailwind CSS + Supabase** 的习惯打卡应用：邮箱注册登录、习惯增删改、每日打卡与取消、连续天数统计、等级 / 徽章 / 签到积分、昵称与头像设置。

线上地址：https://37q1xhecrcrhmb3mooi.traesite.cn

## 功能

- 邮箱注册 / 登录 / 登出，未登录访问看板自动跳转登录页
- 忘记密码与重置密码（Supabase Auth 邮件链接）
- 习惯新增、编辑（名称与频率）、删除（二次确认，打卡记录级联清除），最多 10 个
- 每日打卡与取消打卡，同日不重复
- 看板展示总打卡次数、今日完成情况、当前连续天数
- 等级（`floor(总次数 ÷ 10) + 1`，封顶 10 级）、12 枚徽章、签到积分，全部读取时计算，不落库
- 账号设置：修改昵称、上传头像（小于 2MB，存储于 avatar 私有桶）
- Supabase RLS 行级隔离，用户只能读写自己的数据

## 技术栈

| 依赖 | 版本 | 用途 |
|---|---|---|
| next | 14.x | 框架，App Router |
| react / react-dom | 18.x | 视图 |
| tailwindcss | 3.x | 样式 |
| @supabase/supabase-js | 2.x | 数据库与认证 |
| @supabase/ssr | 0.x | 服务端会话读取 |
| typescript | 5.x | 类型 |

不引入 ORM、状态管理库、数据请求库、表单 / 校验库、日期库、UI 组件库与测试框架。

## 本地运行

### 1. 准备 Supabase

在 Supabase 控制台新建项目，然后：

1. SQL Editor 中整体执行 `supabase/schema.sql`（建三张表、十条 RLS 策略、表级 GRANT、avatar 私有桶及策略）。
2. Authentication → URL Configuration：
   - Site URL 填你的访问地址（本地为 `http://localhost:3000`）
   - Redirect URLs 增加 `<你的地址>/reset-password`

### 2. 配置环境变量

在项目根目录创建 `.env.local`（该文件已在 `.gitignore` 中，不会入库），只含两个变量：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<你的项目>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<你的 anon / publishable key>
```

取值来自 Project Settings → API。**不要**在前端使用 `service_role` key。

### 3. 安装与启动

```bash
npm install
npm run dev
```

打开 http://localhost:3000 ，未登录会自动跳转到 `/login`。

生产模式：

```bash
npm run build
npm run start
```

## 目录结构

```
app/
  page.tsx               # 入口，按登录态跳转
  login/page.tsx         # 登录 / 注册 / 忘记密码
  reset-password/page.tsx
  dashboard/page.tsx     # 看板
  settings/page.tsx      # 账号设置：昵称、头像、退出登录
components/              # 习惯表单、列表、打卡按钮、统计、徽章、资料表单
lib/
  supabase/              # 浏览器端与服务端 Supabase 客户端
  streak.ts              # 连续天数计算（纯函数）
  achievements.ts        # 等级、徽章、积分计算（纯函数）
middleware.ts            # 未登录重定向
public/login-bg.jpg      # 登录页背景照片
supabase/schema.sql      # 建表、RLS、GRANT、avatar bucket 策略
```

## 计算口径

- **今天**：浏览器本地日期，`YYYY-MM-DD`
- **当前连续天数**：今天已打卡从今天起算，未打卡从昨天起算，向前逐日检查，缺一天即停止；今天与昨天都无记录时为 0
- **总打卡次数**：当前用户 `check_ins` 行数
- **等级**：`floor(总次数 ÷ 10) + 1`，封顶 10 级
- **徽章**：连续天数 3 / 7 / 14 / 30 / 60 / 100 / 200 / 365 各一枚，累计次数 10 / 50 / 100 / 300 各一枚，共 12 枚
- **签到积分**：恒等于总打卡次数

以上指标均在读取时计算，不写入数据库字段，不建缓存表。

## 提交规范

历史提交使用 `阶段N: 做了什么`，后续采用 Conventional Commits 风格（`feat:` / `fix:` / `docs:` / `style:` 等）。

提交级变更记录见 [CHANGELOG.md](./CHANGELOG.md)。
