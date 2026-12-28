# 测试与验收

## 离线验证

在本机仓库根目录使用 Node.js 22 或更高版本，不依赖第三方包。脚本加载完整内容脚本，模拟页面接口、时间和按钮事件。测试不会访问学校网站。

```powershell
node --check extension/assistant.js
node --test --test-name-pattern=回归 wakeup.test.cjs
node --test --test-name-pattern=防误点 wakeup.test.cjs
node --test wakeup.test.cjs
```

可通过环境变量 EVAL_SCRIPT 指定旧版 assistant.js 的路径做同套对照，测试结束后清除该变量。此次依据审查描述重新编写测试，没有使用原审查的附件。

| 版本 | 常规回归 | 防误点 | 合计 |
| --- | --- | --- | --- |
| 1.2.0 | 18/22 | 0/6 | 18/28 |
| 1.2.1 | 22/22 | 0/6 | 22/28 |
| 1.2.2 | 22/22 | 6/6 | 28/28 |

在 Windows 本机 Node.js 22 上验证。持续集成配置为推送或拉取请求触发，最新结果见 [自动测试记录](https://github.com/biyan51/fudan-eval-helper/actions)。

## 验收重点

1. 分数由 85 变为 60，无论换框或原框修改，均停止且不会点击确定。
2. 仅替换同文案按钮也要停止。按钮反复禁用时，首次观察到失效即停止。
3. 普通弹窗同时包含必填提示和提交询问时，错误优先。
4. 列表数量恰好减少一份，但返回过程中检测到提交失败，不打开下一份。
5. 保持确认框不变时，后台延迟唤醒仍按既有倒计时处理。等待满 15 秒尚不停止，超过 15 秒且问卷仍在时停止，不重复确认。

## 浏览器验证

在装有 Playwright、Edge 和 Chrome 的测试环境执行以下命令。脚本使用临时浏览器配置，并拦截页面请求返回模拟问卷。

```powershell
node tools/check-browser.cjs msedge
node tools/check-browser.cjs chrome
```

本版在 Windows 的 Edge 完整加载扩展和 Chrome 注入内容脚本各通过 8 个模拟场景。未验证真实后台冻结、macOS 或新版本在复旦网页上的表现。历史版本的线上记录不能替代本次验证。

## 发布包一致性

在本机仓库根目录使用 PowerShell 7 执行。逐个比较压缩包路径、数量与 SHA-256。商店包不含使用说明，手动安装包多一层目录并带说明。

```powershell
./tools/verify-zip.ps1 ../fudan-eval-v1.2.2-edge-store.zip extension -Store
./tools/verify-zip.ps1 ../fudan-eval-v1.2.2.zip extension 'fudan-eval/'
```
