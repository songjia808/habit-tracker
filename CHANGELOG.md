# 变更记录

记录本项目的提交级变更，条目与 Git 提交信息一一对应（早期格式：`阶段N: 做了什么`；`edc61eb` 起改用 Conventional Commits：`feat:` / `style:` / `docs:` 等）。
更早的契约变更见 PRD 第 13 节。

---

## 2026-12-18

### feat: 支持用户自定义习惯分类

- **提交**：`（本次）`（7 个文件，含本 CHANGELOG）
- **改动**：
  - `supabase/schema.sql`：新增 `habit_categories` 表（`name` 限制 1–8 字、`color` 限定 `mint`/`sky`/`sand`/`lilac`/`rose`/`slate` 六个柔和色、`unique (user_id, name)`、`(user_id, created_at)` 索引），配四条 RLS 策略与 `authenticated` 表级 GRANT；`habits.category` 去掉「只能是五个预设值」的 check（`drop constraint if exists habits_category_check`），老数据仍存英文 id，不需要迁移。
  - `lib/categories.ts` 重写：预设五类（存英文 id）与自定义分类（直接存名称）统一为 `CategoryOption`；新增 `SWATCHES` 六色板、`swatchOf()`、`categoryOptions()`、`validateCategoryName()`（1–8 字、不与预设分类及其他自定义分类重名）。
  - 新增 `components/CategoryManager.tsx`：分类管理面板，行内改名 / 改色 / 保存 / 二次确认删除，新建时可选色板；删除前提示「删除后，该分类下的 N 个习惯会改为「其他」，习惯本身与打卡记录不受影响」。
  - `app/dashboard/page.tsx`：`load()` 改为三个并行查询，分类表缺失时静默回落为仅预设分类；分类筛选芯片按实际使用的分类动态生成（未定义的孤儿值也有兜底）；新增分类创建 / 改名 / 删除处理——改名后同步 `habits.category` 文字，删除时先把该分类下的习惯归 `other` 再删定义，不留无定义的分类文字；「管理分类 / 收起分类」入口放在芯片之后、`＋ 添加习惯` 之前。
  - `components/AddHabitForm.tsx`：分类下拉改为「预设分类」「我的分类」两个 `optgroup`，`HabitFormValues.category` 由 `CategoryId` 放宽为 `string`，编辑时若原值不在选项中仍保留一个兜底 option。
  - `components/HabitList.tsx`：卡片分类标签改用 `categoryOf(habit.category, categories)`，自定义分类显示自己的配色。
  - `tailwind.config.ts` 无需再改（上一轮已把 `./lib/**/*.{ts,tsx}` 加入 `content`），六色板与标签类都能被扫到。
- **原因**：五个预设分类不够用，用户希望自建「阅读」「理财」这类分类并按自己的语义筛选；同时要求预设行为与老数据完全不变，且不希望用户配出刺眼的颜色。
- **影响**：预设五类的存储值与配色一字未改；自定义分类直接以名称写入 `habits.category`；删除分类只影响分类文字，习惯本身、打卡记录、连续天数、完成率、热力图、徽章口径均不变。RLS 只新增了 `habit_categories` 的四条自有数据策略，`habits` / `check_ins` / `profiles` 的策略未放宽。
- **验证**：
  - 接口端到端（账号 A）：建分类「阅读」201 → 同名 409 `23505`（`habit_categories_user_name_unique`）→ 9 字名称 400 `23514`（`habit_categories_name_check`）→ 配色 `red` 400 `23514`（`habit_categories_color_check`）→ 习惯改该分类 200 → 改名后分类行与习惯记录同步 200 → 删除后习惯归 `other`，打卡总数前后都是 2 行、连续天数不变。
  - 权限边界：B 读 A 的分类返回 `[]`；B `DELETE` / `PATCH` A 的分类均命中 0 行（`return=representation` 返回 `[]`），A 复查分类仍在且名字未变；B 冒充 A 的 `user_id` 插入 403 `42501`。
  - 浏览器 UI（账号 A）：新建分类并选色 → 习惯选该分类后筛选芯片出现且计数正确 → 改名后芯片、卡片标签、下拉选项三者同步 → 删除后卡片归「其他」，补打卡圆圈与连续天数、完成率不变；造满 12 个后再点「添加分类」提示「最多 12 个自定义分类」，列表仍为 12 条。
  - 既有功能回归：`npm run build` 通过（10 个路由全部生成，`/dashboard` 9.45 kB）；登录 200、错误密码 400 `invalid_credentials`；习惯新增 201 / 编辑 200 / 删除 200（级联清打卡）；打卡 201、重复打卡 409 `23505`、取消打卡 200、补打卡 201；昵称保存 200；浏览器实测看板打卡与取消、分类筛选、热力图与徽章、历史页周/月/年三档与「回到今天」、账号设置页六项元素与返回看板。
  - 预览 `https://37q1xhecrcrhmb3mooi.traesite.cn`（`dep_6b24d4ff1e514ebf7ec587df`）已在线，产物含「管理分类」入口与分类面板文案；推送后由 Vercel 自动重建。
- **已知限制**：12 个上限与「不与预设分类重名」只在前端校验，DB 只保证同一用户内自定义分类不重名；分类顺序固定按 `created_at`，不支持拖拽排序；未执行迁移的环境只显示预设分类且不提示。

### fix: 区分登录网络错误与凭据错误

- **提交**：`1751888`（2 个文件，+44 / -2）
- **改动**：`app/login/page.tsx` 新增 `signInErrorMessage()`，按错误类型分别提示——网络不可达（`AuthRetryableFetchError` / `Failed to fetch` / 超时）显示「连不上服务器，请检查手机网络后重试（可换 Wi-Fi 或流量再试）」；429 或 `over_request_rate_limit` 显示「尝试次数太频繁，请等几分钟再试」；`email_not_confirmed` 显示「邮箱还没有验证」；其余才显示「邮箱或密码不正确」。去空格重试分支也改用同一套判断。
- **原因**：用户在手机登录持续报「邮箱或密码不正确」，但用截图中的新密码直连 `/auth/v1/token?grant_type=password` 返回 200，旧密码返回 400 `invalid_credentials`，证明凭据正确、账号正常。原代码把网络失败与限流一并兜底成"密码错误"，掩盖了真实原因（用户手机网络到 `*.supabase.co` 不通）。
- **影响**：仅影响失败提示文案，成功路径与登录逻辑不变；不再把网络问题误报为密码问题。
- **验证**：`npm run build` 通过；预览 `dep_6b24ca1f87163c95160d78ba` 部署成功，产物 `page-bf7889584502d088.js` 含两条新文案；推送后由 Vercel 自动重建并验证产物含同文案。
- **已知限制**：用户手机网络无法访问 `*.supabase.co`（`/auth/v1/health` 不可达），本次只修正提示，不做代理层改造；手机端需换网络或自行代理才能登录。

### fix: 加固登录输入的移动端兼容性

- **提交**：`（本次）`（2 个文件，含本 CHANGELOG）
- **改动**：`app/login/page.tsx` 为邮箱与密码输入框关闭 iOS 自动大写、自动更正与拼写检查（`autoCapitalize="none"`、`autoCorrect="off"`、`spellCheck={false}`），邮箱补 `inputMode="email"`；登录失败且密码首尾存在空白字符时，自动用去空格版本重试一次，仍失败则提示「邮箱或密码不正确，密码首尾可能有空格，请删除后重新输入」。
- **原因**：用户反馈同一账号、同一密码在手机登录失败、电脑正常。用截图中的邮箱与密码直连 `/auth/v1/token?grant_type=password` 返回 200，证明服务端认可该凭据，问题出在手机端提交的字符串与屏幕显示不一致——最常见的是键盘/密码管理器留下的不可见首尾空格，以及明文态被 iOS 自动大写、智能标点替换符号。
- **影响**：正常输入的登录行为完全不变；邮箱本来就做了 `trim()`，此次只对密码做「失败后重试」而非默认去空格，避免改变合法含空格密码的语义。
- **验证**：`npm run build` 通过；接口层面复现确认服务端 200；预览 `dep_6b24c4277fba455a09feff1d` 部署成功；推送后由 Vercel 自动重建，构建产物中已含关闭自动大写/自动更正的处理。

### feat: 看板改版、新增打卡历史页与品牌文案调整

- **提交**：见本条之后的 `feat` 提交（随本轮调整一并入库）
- **改动**：
  - 新增顶部导航 `components/TopNav.tsx`：品牌「习惯打卡」+ 看板 / 打卡历史 / 账号设置三个入口（当前页高亮）+ 退出登录；`app/layout.tsx` 站点标题同步为「习惯打卡」。
  - 新增 `app/history/page.tsx` 与 `components/PeriodPanel.tsx`、`lib/period.ts`：周/月/年三档周期切换、上一周期与回到今天、日历网格（周 7 格 / 月日期网 / 年 12 个月格，按次数分五档着色）、右侧「各习惯打卡次数（打卡 / 应打卡）」清单；周期口径复用 `completionRate`，仍是「只算已过去的部分」，未来不计。
  - 看板改为两栏（左 6.2 : 右 3.8）：左栏分类筛选胶囊与「＋ 添加习惯」同一行、习惯卡片（图标、名称、分类、`每周/每日 · 连续 N 天 · 本周 x% · 本月 y%`、今日打卡/编辑/删除、底部整行周点阵）；右栏 2×2 指标卡（今日完成、最长连续、本周完成率、总打卡，可点击跳打卡历史）、热力图、徽章（默认 4 枚，可展开 12 枚）。
  - 顶部横跨整页的统计条与大卡片式完成率被上述指标卡取代；`components/CompletionRates.tsx` 删除。
  - 可读性：正文不小于 13–15px、辅助文字不小于 12px，次要文字由浅灰绿改为更实的深色；热力图格子改为 `aspect-square w-full`，随栏宽铺满且不溢出。
  - 删除确认由原生 `window.confirm` 改为行内「确认删除 / 取消」，便于看清提示也便于截图。
- **原因**：原看板单列纵向堆叠过长、滚动费劲，统计条占满整页；周期日历与习惯操作混在一页，信息层级不清。用户确认按参考骨架重排，并把历史回看拆成独立页面。
- **影响**：打卡、补打卡（限最近两天）、分类筛选、连续天数、完成率、热力图、徽章、习惯增删改的口径与写入逻辑均未变；`/history` 为只读页，不提供写操作。
- **验证**：`npm run build` 通过；线上实测注册、登录与错误密码提示、找回密码、退出登录、习惯增删改、打卡与取消、补打卡、分类筛选、连续天数、周/月完成率、热力图、徽章展开、历史页三档切换与回到今天均正常；截图归档在 `作业截图/`（该目录不入库）。

### fix: 找回密码按错误类型给出具体提示

- **提交**：见本轮 `fix` 提交
- **改动**：`app/login/page.tsx` 唯一定位 `resetPasswordForEmail` 的失败原因：`email_address_invalid` → 「这个邮箱地址无效，请换一个常用邮箱」；`over_email_send_rate_limit` 或 HTTP 429 → 「发送太频繁了，请稍等一分钟再试」；其余仍为「发送失败，请稍后重试」。
- **原因**：回归时用 `@example.com` 测试账号申请重置，Supabase 返回 `email_address_invalid`，页面只显示笼统的「发送失败，请稍后重试」，无法判断是邮箱问题还是服务问题；另外内置邮件服务对同一邮箱有 60 秒限流，触发 429 时也需要明确提示。
- **影响**：仅影响提示文案，发送逻辑与模板链路不变。
- **验证**：`npm run build` 通过；接口直测确认 `@example.com` 返回 `email_address_invalid`、真实域名邮箱在限流期内返回 429，页面对应文案正确；用 `hwreg1218@gmail.com` 实测成功态显示「如果该邮箱已注册，重置链接已发送」+ 复制链接小提示。

## 2026-12-17

### style: 账号设置页统一柔和背景与玻璃卡片

- **提交**：`c124af3`（2 个文件，+39 / -34）
- **改动**：
  - `app/settings/page.tsx`：外壳换成与看板同款——`.habit-page-bg` + 固定 `.habit-page-photo` 照片背景层、`max-w-2xl` 容器（`px-4 pb-14 pt-8`）、渐变标题、胶囊形"返回看板"；"退出登录"改为淡玫瑰胶囊按钮。
  - `components/ProfileForm.tsx`：外层由 `neutral` 白卡改为 `.glass-card`；头像加白色描边圆环，上传按钮改胶囊，"头像需小于 2MB"提示改 emerald 淡色；登录邮箱单独放入白色胶囊行；昵称输入框与"保存昵称"主按钮换成 emerald / 渐变绿；错误与成功提示分别改 `rose-500` / `emerald-600`；加载态也改为玻璃卡片。
- **原因**：账号设置页仍是早期的白底 + `neutral` 灰卡，和看板、登录页的柔光照片调性不一致，从看板点"账号设置"会有明显断层。
- **影响**：纯样式改动。昵称、头像上传、"登录邮箱：xxx"、"保存昵称"、"返回看板"、"退出登录"的文案与逻辑一字未改，2MB 限制与错误文案保持原样；窄屏靠 `px-4`、`flex-wrap` 与 `max-w-2xl` 自适应，无固定宽度。
- **验证**：`npm run build` 通过（`/settings` 2.55 kB）；线上实测背景照片与半透明玻璃卡片生效，上传头像 / 头像需小于 2MB / 登录邮箱 / 昵称 / 保存昵称 / 返回看板 / 退出登录 七个元素齐全且排布不挤。

### fix: 收紧 check_ins 插入策略，禁止向他人习惯写入打卡

- **提交**：`52563d2`（1 个文件，+9 / -1）
- **改动**：`supabase/schema.sql` 的 `check_ins_insert_own` 由 `with check (auth.uid() = user_id)` 改为 `auth.uid() = user_id and exists (habit 属于本人)`，用子查询确保 `habit_id` 指向的习惯确实属于当前用户；其余九条策略未改。
- **原因**：交作业回归测试时发现，插入策略只校验了 `user_id`，没有校验 `habit_id` 归属。账号 B 用一个属于自己的 `user_id` 加上 A 的 `habit_id` 可以成功插入一条 `check_ins`（201）。B 看不到 A 的数据，但该行会占用 `(habit_id, check_date)` 唯一约束，导致 A 当天打卡被 409 挡掉。
- **影响**：正常打卡不受影响（前端只会插自己习惯的记录）；越权插入由"成功"变为 `403 42501`。属于只收紧、不放宽的改动，RLS 仍是十条策略、行级范围不变。
- **验证**：SQL 执行后接口实测——B 往 A 的习惯插入 → `403 42501 new row violates row-level security policy`；A 往自己的习惯插入 → 201，测试行随后删除，A 原有 4 条打卡记录不变。

### feat: 习惯支持分类与按分类筛选

- **提交**：`26e2bfc`（6 个文件，+185 / -22）
- **改动**：
  - `supabase/schema.sql`：`habits` 新增 `category text not null default 'other'` 与 `habits_category_check` 约束（`health` / `study` / `life` / `work` / `other`）；补充幂等的 `add column if not exists` 与约束重建，旧库重复执行也能升级；列级授权由 `update (name, frequency)` 扩到 `update (name, frequency, category)`，RLS 十条策略一条未动。
  - 新增 `lib/categories.ts`：五个预设分类（健康 / 学习 / 生活 / 工作 / 其他）及标签配色，`normalizeCategory()` 把缺失或异常值统一收敛到"其他"，`categoryOf()` 取分类元数据。
  - `components/AddHabitForm.tsx`：新建 / 编辑表单在"每日 / 每周"前新增分类下拉，提交值带上 `category`，创建成功后重置为"其他"。
  - `components/HabitList.tsx`：`HabitRow` 增加 `category`，卡片显示分类小标签；**同时按用户反馈把"今天已完成"与分类标签从名称同一行移到名称下方的信息行，并去掉已完成名称的删除线**，完成态改由"左侧实心对勾 + 淡绿卡片 + 标签"表达。
  - `app/dashboard/page.tsx`：读取习惯改为 `select("*")`（迁移前后都能打开页面），写入带上 `category`；新增分类筛选状态与计数，习惯列表上方渲染"全部 N / 分类 N"胶囊，选中分类计数归零时自动回到"全部"。
  - `tailwind.config.ts`：`content` 增加 `./lib/**/*.{ts,tsx}`，让 `lib/categories.ts` 里的标签配色类能被扫到。
- **原因**：习惯一多就无法按类型回看，也没有筛选；此外用户反馈已完成习惯的名称被一条删除线划过、"今天已完成"标签紧贴名称右侧，看起来像文字被划掉或错位。
- **影响**：分类只作用于习惯列表的展示与筛选，连续天数、完成率、热力图、徽章口径不变；写入新增 `category` 列，需先执行迁移 SQL（用户已执行）；RLS 未放宽，`habits` 仍是只能改自己的行，且只能改 `name` / `frequency` / `category` 三列。
- **验证**：`npm run build` 通过（`/dashboard` 6.97 kB）；Supabase 真实接口实测——插入 `category=study` 返回 201、`update category=work` 成功（列级授权生效）、非法值 `invalid` 被 `400 23514 habits_category_check` 拒绝、改他人行影响 0 行、删除临时习惯恢复原状；线上实测筛选胶囊"全部 1 / 其他 1"、卡片分类标签、表单五项下拉齐全；已完成卡片名称 `text-decoration-line: none`，两个标签均落在名称下方第二行。窄屏未取得真实截图（浏览器工具固定 1920 视口），按代码核对筛选行与信息行均 `flex-wrap`。

### feat: 看板增加本周与本月完成率

- **提交**：`2b58a81`（4 个文件，+214 / -1）
- **改动**：
  - 新增 `lib/completion.ts`：纯函数 `weekPeriod()`（周一至周日）、`monthPeriod()`（当月 1 日至月末）、`elapsedEnd()`（取周期结束日与今天的较早者）、`daysBetween()`、`weeksBetween()`、`completionRate()`、`aggregateCompletion()`；只依赖 `lib/streak.ts` 的 `todayString` / `shiftDate` / `weekDates`，与连续天数、热力图同源。
  - 新增 `components/CompletionRates.tsx`：整体完成率卡片，本周 / 本月两行，每行"百分比 + 细进度条 + `2/4` 分数"；没有习惯时显示"还没有习惯，添加后开始统计"，应完成数为 0 时显示"— / 暂无"。
  - `components/HabitList.tsx`：`HabitRow` 增加 `rates`，习惯卡底部追加"本周 50% ▬ 2/4天 · 本月 12% ▬ 2/17天"；外层 `flex-wrap`，窄屏自动换行不挤压。
  - `app/dashboard/page.tsx`：计算本周 / 本月周期与每个习惯的两档完成率，并用 `aggregateCompletion()` 汇总出整体值。
- **原因**：看板此前只有"今日完成"和连续天数，看不出本周、本月整体坚持得怎么样，也看不出单个习惯的完成质量。
- **影响**：口径为——只统计已经过去的部分（今天算在内、未来不计）；每日习惯应完成数按已过去天数、每周习惯按已过去自然周数，已完成数一律来自 `check_ins`（补打卡同样计入）；整体完成率取 `done` 之和 ÷ `expected` 之和，而非各自百分比的算术平均。应完成数为 0 时 `percent` 返回 `null`，不会出现 NaN 或 0/0。未改库表、未新增依赖。
- **验证**：`npm run build` 通过（`/dashboard` 6.46 kB）；把 `lib/streak.ts` + `lib/completion.ts` 单独 `tsc` 编译后用 node 跑用例，覆盖每日习惯本周 2/4 → 50%、本月 2/17 → 12%、本周无打卡 0/4 → 0%、每周习惯本周 1/1 → 100%、每周习惯跨周 2/3 → 67%、周期全在未来 → `null`、空习惯列表 `aggregateCompletion([])` → `null`；线上实测整体卡与习惯卡数值一致（本周 50% 2/4、本月 12% 2/17），页面无 NaN。窄屏未取得真实截图（浏览器工具固定 1920 视口），按代码核对：整体行是固定宽度标签 + `flex-1` 进度条，习惯行 `flex-wrap`。

### feat: 看板增加打卡热力图与最近两天补打卡

- **提交**：`977c483`（4 个文件，+205 / -32）
- **改动**：
  - `lib/streak.ts`：新增纯函数 `heatmapDates()`，取 `weekDates()` 的周一作为最后一列，向前共 `weeks × 7` 天，并把晚于今天的日期标记为 `future` 占位；同时补充 `recentDates()`。
  - 新增 `components/CheckInHeatmap.tsx`：玻璃卡片内的 12 周 × 7 天热力图，4 档绿色深浅（0 / 1 / 2–3 / 4+），左轴只标"一 / 三 / 五 / 日"，底部"少 ▢▢▢ 多"图例，标题右侧显示"最近 12 周 · 有打卡 N 天"；容器用 `grid-flow-col` + `grid-rows-7`，外层 `overflow-x-auto`，格子 `h-3 w-3`（初版 2.5 在桌面上偏小，部署后放大一档），窄屏可横向滑动。
  - `components/HabitList.tsx`：`WeekDot` 增加 `date` 与 `canBackfill`；可补打卡的圆点渲染为虚线描边按钮（`title` / `aria-label` 为"补打卡 日期"），卡片下方给出"点虚线圆圈可补打卡（限最近 2 天）"提示。
  - `app/dashboard/page.tsx`：新增常量 `BACKFILL_DAYS = 2` 与 `backfillFloor`，点阵中算出 `canBackfill`（最近 2 天、不含今天、且当天无记录）；新增 `handleBackfill()` 写入 `check_ins`，函数内再次校验日期区间；新增 `heatmapDays` / `heatmapActiveDays` 汇总，并在习惯列表下方渲染热力图。
- **原因**：原看板只能看到"今天是否完成"和本周七天，回看不出哪天断过；漏打卡后也没有补救入口，连续天数会被动归零。
- **影响**：补打卡写入真实 `check_ins` 行，因此连续天数、本周点阵、统计、热力图共用同一口径（`calcStreak` + 读取时计算），不存在"补了却不连续"的错位；同日唯一约束 `(user_id, habit_id, check_date)` 照旧，重复写入返回 409 `23505`，前端静默忽略。指标仍未落库，未新增依赖，未改 `schema.sql`。
- **验证**：`npm run build` 通过（`/dashboard` 5.64 kB）；Supabase 真实接口实测——本人补打卡 insert 201、冒充他人 `user_id` insert 403 `42501 new row violates row-level security policy`、同日重复 insert 409 `23505`、按他人 `user_id` 条件删除影响 0 行、删除本人行成功、查询他人记录返回 `[]` 且本人可见行中非本人行数为 0，说明 RLS 与列级授权下补打卡只对本人可用；线上实测补打卡 2026-12-16 后连续天数 1 → 2、热力图"有打卡 1 天 → 2 天"、圆点变实心绿、顶部统计同步为 2；格子放大一档后重新部署，线上 CSS `bad87805278d7930.css` 已含 `.h-3` / `.w-3`。窄屏（375px）仍未取得真实截图（浏览器工具固定 1920 视口），按代码核对无固定宽度、网格容器可横向滚动。

### feat: 看板增加完成态、本周点阵与徽章进度

- **提交**：`（本次）`（6 个文件，+167 / -16）
- **改动**：
  - `components/HabitList.tsx`：今天已打卡的习惯，左侧图标改为实心绿底 + 白色对勾，名称加淡划线，并在名称旁挂"今天已完成"小标签；每张卡片底部新增"一 ~ 日"七天点阵，已打卡实心绿、今天加光圈高亮、未到日期虚线空心、过去未打卡浅灰。
  - `app/globals.css`：新增 `.glass-card-done`，为已完成卡片提供淡绿染色、绿色描边与绿色投影。
  - `lib/streak.ts`：新增纯函数 `weekDates()`，以周一为一周起点返回 7 个日期字符串，与"今天"同源（浏览器本地日期）。
  - `lib/achievements.ts`：新增纯函数 `badgeProgress()`，返回单枚徽章的 `current / target / percent / unlocked`。
  - `components/BadgeGrid.tsx`：12 枚徽章由全灰改为带进度，显示 `1/3` 这类进度文字与 4px 细进度条；已获得变彩色并标"已获得"，标题行改为"已获得 x / 12 枚徽章"。
  - `app/dashboard/page.tsx`：为每个习惯行组装 `week` 点阵数据（标签、是否打卡、是否今天、是否未来）。
- **原因**：原看板只能靠按钮状态判断今天是否完成，扫一眼分不清"今天做了什么"；徽章区 12 枚全灰，没有"还差多少"的反馈，缺少继续坚持的动力。用户确认按此方案优化。
- **影响**：均为展示层增强，打卡写入、连续天数、等级与积分口径未变；指标仍全部在读取时计算，不落库。七天点阵用 `flex-1` 均分，桌面与窄屏都按列自适应。
- **验证**：`npm run build` 通过（`/dashboard` 4.8 kB，原 4.04 kB）；线上实测打卡后图标变实心绿、出现"今天已完成"标签、卡片淡绿染色，七天点阵完整且今天高亮，12 枚徽章均显示进度文字与细进度条；截图发现过去未打卡圆点偏淡，已将 `emerald-900/10` 提到 `/15` 后重新部署确认。窄屏未取得真实截图（浏览器工具固定 1920 视口），按代码核对无固定宽度。

### fix: 修复找回密码成功后状态残留并统一重置页样式

- **提交**：`c003900`（2 个文件，+360 / -71）
- **改动**：
  - `app/reset-password/page.tsx`：新增 `updated` 状态，渲染改为严格互斥的 `未校验 → updated → !hasSession → 表单` 三元链，成功后清空 `linkError` 并隐藏表单与"返回登录"，只保留绿色"密码已更新，请用新密码登录"与"去登录"；成功后 `history.replaceState` 清掉地址栏里的 `code`/token；把"已有会话"的判断提到 hash 错误参数之前，避免旧链接残留的 `#error=...` 被误判为失效；补齐到达形态（`?code=`、`#access_token&refresh_token`、`?token_hash`）；密码规则与登录页对齐（8 位以上、含字母与数字）；失败原因细分（新旧密码相同、长度不足、其他）；整体换成与登录页一致的柔和照片背景 + 玻璃卡片样式。
  - 新增 `app/auth/confirm/page.tsx`：用 `token_hash` 走 `verifyOtp`，不依赖发起请求浏览器的 PKCE 校验串，兼容跨设备与跨浏览器；同时回落 `?code=`。
- **原因**：旧页面只有"有无会话"一个判据，成功更新后 `signOut()` 让 `hasSession` 变 `false`，于是同时渲染出"密码已更新"和兜底的"重置链接无效或已过期"两条；且旧页面完全不解析 URL hash，Supabase 放在 hash 里的 `error_code`（如 `otp_expired`）被吞掉，所有失败都显示同一句笼统文案，掩盖了真实原因（PKCE 校验串丢失、链接已被消费、implicit 流程 token 未被识别）。
- **影响**：成功态与失败态互斥；配置无需改动——实测 Site URL 已是线上域名、Redirect URLs 已含 `/reset-password`（用未授权域名测试会回落 Site URL 可证）。
- **验证**：`npm run build` 通过；线上实测四种入口（无参数 / `#error_code=otp_expired` / `?code=bogus` / `?token_hash=bogus`）文案各自正确；登录后提交与原密码相同的密码得到"新密码不能与当前密码相同，请换一个"，提交新密码后仅显示成功态（无红字、无表单、无残留底部链接）；已登录时带 `#error=invalid` 访问不会被误判为失效。
- **已知限制（暂不处理）**：Supabase 控制台的 Reset Password 邮件模板 Source 当前无法修改，且未配置自有 SMTP，因此**未切换到 `token_hash` 方案**，线上仍走默认 `{{ .ConfirmationURL }}` + PKCE 链路——即"必须在申请重置的同一浏览器中打开链接"这一限制仍然存在；`/auth/confirm` 页面已就绪，等模板可改时把链接换成 `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password` 即可启用跨浏览器重置，无需再改代码。

### feat: 登录页改为友好打卡风格并支持记住我

- **提交**：`52288e2`（2 个文件，+213 / -90）
- **改动**：
  - `app/login/page.tsx` 重写视觉与交互：标题改为"欢迎回来，继续坚持你的习惯 ✅"（注册态"创建账号，从今天开始打卡"、找回态"找回密码，接着打卡"）；米白 `#fbfaf5` + 浅薄荷 + 淡蓝三层低饱和遮罩替代原来的纯白提亮层；主按钮改为柔和绿 `emerald-600`、`rounded-2xl`，文案"开始今天的打卡"；新增日历+对勾打卡图标、卡片四周三个漂浮对勾装饰、底部标语胶囊；新增"记住我"勾选与密码可见切换按钮；注册态新增密码规则三条对勾提示（至少 8 位 / 含字母 / 含数字），不满足时拦截提交并提示"密码需 8 位以上，且同时包含字母和数字"。
  - `lib/supabase/client.ts` 依据 `localStorage` 的 `habit:remember` 决定会话 Cookie 有效期：勾选为 30 天，取消勾选则使用会话级 Cookie（关闭浏览器即失效）。
- **原因**：原登录页只有"登录"标题与白底表单，气质偏工具化，与"习惯打卡"的产品调性不符；同时缺少记住我、密码可见切换与注册密码约束。
- **影响**：登录、注册、找回密码三条链路与既有错误文案（"邮箱或密码不正确""请先登录"等）保持不变；未新增依赖；`habit:remember` 默认视为开启，老用户行为不变。
- **验证**：`npm run build` 通过；线上截图确认标题、打卡图标、记住我、眼睛按钮、绿色主按钮、注册链接与密码三条规则均正常显示，卡片居中、配色柔和；线上 HTML 已确认含新版结构，部署 `dep_6b232e8b5bd287a52cfb2969` 终态成功。

---

## 2026-12-16

### style: 习惯列表与表单统一玻璃卡片风格

- **提交**：`f3106da`（4 个文件，+30 / -23）
- **改动**：`HabitList`、`AddHabitForm`、`CheckButton`、`Stats` 由 `border-neutral-200 bg-white` 一类实心白卡改为 `.glass-card` 毛玻璃卡片；习惯项左侧增加首字渐变头像块，文字色统一为 `emerald` 系；空状态与错误态同步换色。
- **原因**：看板加了照片背景后，组件里残留的 `neutral` 灰白配色在柔光照片上显得发灰、与背景脱节，需要统一到同一套玻璃质感与绿色调。
- **影响**：纯样式改动，交互、文案与数据结构不变。
- **验证**：`npm run build` 通过；线上看板截图确认卡片悬浮、头像块、空状态文案均正常。

### style: 我的习惯页改用柔光照片背景并增强卡片可读性

- **提交**：`a95b78d`（4 个文件，+108 / -54）
- **改动**：新增 `public/dashboard-bg.jpg`（1600×900、JPEG 80、53 KB，奶油白桌面 + 多肉与散景的柔光照片，已裁掉生成水印）；`app/globals.css` 用 `.habit-page-photo` 取代原 `.habit-page-dots` 点阵纹理，照片上叠加 42% → 26% → 50% 的奶白渐变遮罩，`.glass-card` 底色由 82% 提到 86% 白；`app/dashboard/page.tsx` 把背景层改为 `fixed` 铺满；`BadgeGrid` 未点亮徽章文字不透明度由 30% 提到 45%。
- **原因**：看板原来是渐变 + 点阵，观感偏"后台系统"，与登录页刚改好的照片背景调性不一致；用户要求加背景图并保持柔和美观。
- **影响**：背景固定不随内容滚动；内容仍由半透明卡片承载，统计、习惯名、按钮、徽章文字对比度满足阅读要求。
- **验证**：`npm run build` 通过；本地独立产物实测 `/login`、`/dashboard-bg.jpg`、CSS 均 200；桌面截图确认照片可见且文字清晰；窄屏（375）未能取得真实截图（浏览器工具仅支持固定 1920 视口），已按代码核对响应式断点无固定宽度。

### feat: 新增 README 项目说明

- **提交**：`edc61eb`（1 个文件，+103）
- **改动**：新增 `README.md`，含项目简介、功能清单、技术栈与版本、Supabase 准备步骤（执行 `schema.sql`、配置 Site URL 与 Redirect URLs）、环境变量说明、本地启动命令、目录结构、计算口径（今天/连续天数/等级/徽章/积分）、提交规范。
- **原因**：项目此前只有 PRD 与代码，没有面向使用者的入口文档，接手者不知道如何配置 Supabase 与启动。
- **影响**：仅新增文档，运行行为不变；文档中的口径与 `lib/streak.ts`、`lib/achievements.ts` 实现保持一致。
- **验证**：内容与代码逐项核对；`git status` 干净。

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
