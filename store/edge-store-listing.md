# Microsoft Edge 扩展商店上架材料包（v1.2.2）

本文件包含发布到 **Microsoft Edge Add-ons（微软合作伙伴中心 / Partner Center）** 所需的全部现成文案、隐私选项勾选清单、审核测试备注，以及匿名推送 GitHub 的参考命令。

---

## 一、发布前一步：先匿名推到 GitHub（拿到公开隐私政策链接）

建议先将本仓库推送到一个**非实名 GitHub 账号**下的公开仓库（例如 `fudan-eval-helper`），避免在提交历史中暴露真实姓名或学校邮箱：

```powershell
cd "<本仓库本地路径>/fudan-eval-helper"
git init -b main
git config user.name "biyan51"
git config user.email "317983084+biyan51@users.noreply.github.com"
git add .
git commit -m "chore: release v1.2.2"
git remote add origin https://github.com/biyan51/fudan-eval-helper.git
git push -u origin main
```

推上去之后，记录这两个公开链接（填商店后台要用）：
- **网站主页 / 开源仓库链接**：`https://github.com/biyan51/fudan-eval-helper`
- **隐私政策链接（Privacy Policy URL）**：`https://github.com/biyan51/fudan-eval-helper/blob/main/PRIVACY.md`

---

## 二、微软 Edge 扩展商店后台逐项填写清单

访问 **Microsoft Partner Center**（Edge 扩展个人开发者注册**免费**），新建扩展后按以下清单逐项上传/粘贴：

### 1. 上传扩展包（Packages）
- 上传文件：`outputs/fudan-eval-v1.2.2-edge-store.zip`
- 校验要点：压缩包**根目录**直接包含 `manifest.json`、`assistant.js`、`LICENSE` 、`_locales/` 与 `icons/`（无外层冗余文件夹，已打包验证）。

### 2. 属性与隐私（Properties & Privacy）
- **类别（Category）**：`Productivity`（效率）
- **隐私政策网址（Privacy Policy URL）**：填写上面 GitHub 的 `PRIVACY.md` 链接
- **网站链接（Website URL）**：填写你的 GitHub 仓库链接
- **数据收集声明（Data Collection）**：选择 **本扩展不收集任何用户数据（Does not collect user data）**

### 3. 商店视觉素材（Store Listings → Images）
全部文件已按微软官方像素规格生成在 `store/` 目录中：
- **扩展徽标（Logo，必填，300×300）**：`store/logo-300x300.png`
- **应用截图（Screenshots，推荐，1280×800）**：`store/screenshot-1280x800.png`
- **小型宣传磁贴（Small promotional tile，可选，440×280）**：`store/promo-tile-440x280.png`

---

## 三、商店列表文案（直接复制粘贴）

### 简体中文（zh-CN）

- **简短说明（Short description，≤ 132 字符）**：
  > 复旦研究生评教本地辅助扩展，支持两档随机预填、手动或倒计时自动提交、后台开关、暂停与剩余数量提示，零数据上传。

- **详细说明（Description）**：
  ```text
  复旦评教助手（非官方）是一款面向复旦大学研究生课程评教页面的开源本地辅助扩展（MIT 许可证，与学校无任何隶属关系），帮助减轻多门课程、多位授课教师逐题重复点击的负担。

  【核心功能】
  1. 自动识别六档评教单选题：可自选两个文字评分档次，相同档次固定填写，不同档次每道空题独立等概率随机选择。
  2. 保留人工修改：自动跳过已手动勾选的题目、禁用题与主观评语框，绝不覆盖你的真实判断。
  3. 手动 / 自动提交双模式：默认手动提交，逐份核对最安心；切换到自动提交时可选 3 秒、5 秒或 10 秒倒计时（默认 10 秒），点击首次“提交”弹出总分确认框后还会再停留 3 秒便于核对总分，需弹窗二次确认后启动，支持随时暂停、继续或停止。
  4. 可选后台运行：默认切换标签页自动暂停防误操作；按需勾选“允许后台运行”后可搭配独立未最小化窗口连续处理。
  5. 安全异常保护：实时显示当前列表可见的“未评教”剩余份数；遇网页报错、控件异常或列表变化不符预期时立即停止，绝不自动重试。

  【隐私与开源】
  - 100% 本地页面交互，零联网请求、零数据收集、不读取登录凭据。
  - 仅在 https://yzsfwapp.fudan.edu.cn/gsapp/sys/wspjappfudan/* 路径自动加载，无多余浏览器权限。
  - 完整未混淆源码已开源，欢迎审查与共建。

  【使用提醒】
  请按实际教学体验核对每份问卷后再提交；选项序号不代表分数（完全同意=100、基本同意=85、部分同意=60、基本不同意=30、完全不同意=0、说不清=50）。
  ```

- **搜索关键字（Search terms，最多 7 个）**：
  `复旦`, `评教`, `课程评价`, `研究生`, `问卷助手`, `Fudan`, `自动预填`

### 英文参考译文（当前包仅声明简体中文）

- **Short description**:
  > Unofficial local helper for Fudan University graduate course evaluation forms. Supports two-tier pre-filling, manual or countdown submit, and zero data collection.

- **Description**:
  ```text
  Fudan Eval Helper (Unofficial) is an open-source, 100% local browser extension (MIT License; not affiliated with Fudan University) that streamlines repetitive clicks on Fudan University's graduate course evaluation web pages.

  Key Features:
  - Flexible Two-Tier Pre-filling: Pick any two rating labels (identical for fixed rating, or two different labels chosen at random per unanswered 6-option question). Never overwrites already answered items, disabled inputs, or comment fields.
  - Safe Manual Default & Optional Countdown Mode: Defaults to manual submission so users review every form first. Optional auto-submit requires an explicit confirmation prompt, provides a selectable 3s / 5s / 10s countdown (default 10s), lingers an extra 3 seconds on the total-score confirmation dialog so users can review the score, and supports Pause, Resume, and Stop at any time.
  - Background Toggle (Off by Default): Automatically pauses when switching tabs by default; users can opt in to background execution when desired.
  - Strict Safety Guards: Stops immediately without retrying if an error dialog appears, a button cannot be uniquely verified, or the pending item count changes unexpectedly.

  Privacy & Permissions:
  - Zero network requests, zero telemetry, zero credential access, and zero data collection.
  - Scoped strictly to https://yzsfwapp.fudan.edu.cn/gsapp/sys/wspjappfudan/* with no extra browser permissions.
  - Fully open-source and unminified.
  ```

- **Search terms**:
  `Fudan`, `course evaluation`, `form helper`, `graduate`, `productivity`, `open source`

---

## 四、审核测试备注（Notes for Certification，强烈建议中英双语粘贴！）

在 Partner Center 提交审核时的 **Notes for certification** 框里粘贴以下内容：

```text
Thank you for reviewing Fudan Eval Helper (Unofficial).

1. Campus Intranet Authentication Scope:
This extension only activates on Fudan University's internal graduate course evaluation portal (https://yzsfwapp.fudan.edu.cn/gsapp/sys/wspjappfudan/*), which requires an active personal university student account (campus SSO) to log in. Because sharing personal university credentials violates institutional policy, a live test account cannot be provided.

2. Clean, Unminified Open-Source Code & Minimal Permissions:
- Manifest V3 with zero extra permissions (`permissions` is empty; only a single restricted `content_scripts` match).
- Zero network calls (`fetch`/`XHR`/`WebSocket`), zero remote code, and zero data collection.
- The entire runtime logic is a single readable, unminified file (`assistant.js`, ~300 lines), also publicly auditable on GitHub: https://github.com/biyan51/fudan-eval-helper

3. Safe User-Controlled Design:
- Default mode is Manual Submit (`手动提交`): the extension only assists with pre-filling unanswered 6-option radio buttons after the user clicks "Start", and the user reviews and submits manually.
- Auto-submit mode (`自动提交`) is strictly opt-in, displays an explicit `window.confirm` warning before starting, counts down visibly (3s/5s/10s, default 10s), pauses automatically when switching tabs by default, and stops without retrying if it detects a changed confirmation prompt, a disabled confirmation button or a recognized submission error.

4. How to Verify Locally Without Campus Login:
You can verify the UI and complete workflow using any local HTML mock or intercepted response served under the matching path `https://yzsfwapp.fudan.edu.cn/gsapp/sys/wspjappfudan/demo` containing 6-option radio groups labeled 完全同意 / 基本同意 / 部分同意 / 基本不同意 / 完全不同意 / 说不清 and a submit button labeled 提交.
```
