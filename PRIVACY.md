# 隐私政策 / Privacy Policy

**生效日期 / Effective Date:** 2026-12-28  
**适用扩展 / Extension:** 复旦评教助手（非官方） / Fudan Eval Helper (Unofficial)

---

## 中文说明

本浏览器扩展严格遵循**本地运行、零数据收集**原则：

1. **仅在本地处理**。扩展在当前页面检查列表标记、控件选项、勾选状态和提示文字，临时保留确认框文字以识别变化。不保存到磁盘，不向开发者或第三方发送，不访问登录凭据。
2. **零联网上传与零第三方追踪**：扩展代码中不包含任何网络请求（`fetch` / `XMLHttpRequest` / `WebSocket`）、远程脚本、分析埋点或第三方 SDK。
3. **最小作用范围**：仅在复旦研究生课程评教路径（`https://yzsfwapp.fudan.edu.cn/gsapp/sys/wspjappfudan/*`）自动注入脚本，不申请额外浏览器权限，不访问任何其他网站。
4. **本地页面交互**：扩展仅通过模拟点击当前网页内的评教单选框与按钮辅助填写；网页自身的自动保存或提交请求完全由学校教务页面本身发起。
5. **代码透明可审计**：全部源代码均为未混淆的纯 JavaScript，已在开源仓库公开，采用 MIT 许可证。

---

## English Version

**Fudan Eval Helper (Unofficial)** operates **100% locally** and collects **zero user data**:

1. **Local processing**. The extension checks list markers, rating options, selection states and prompts in the current document. It temporarily holds the confirmation text to detect changes. It does not persist this information, send it to the developer or third parties, or access login credentials.
2. **No Network Requests or Tracking**: The extension makes zero outbound network requests (`fetch`, `XMLHttpRequest`, `WebSocket`), loads no remote code, and contains no analytics, telemetry, or third-party SDKs.
3. **Minimal Host Scope & Permissions**: The content script runs exclusively on `https://yzsfwapp.fudan.edu.cn/gsapp/sys/wspjappfudan/*`. It requests no additional browser permissions and cannot access any other websites.
4. **Local DOM Interaction Only**: All filling and button actions occur locally in the current document. Any saving or form submission is handled directly by the university web application itself.
5. **Open & Auditable Source**: The complete, unminified source code is publicly available under the MIT License for independent inspection.
