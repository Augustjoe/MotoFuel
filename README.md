# MotoFuel / 骑迹油耗

MotoFuel 是一款专为摩托车设计的本地离线油耗记录 App。它不要求注册账号，不依赖业务服务器，使用“满箱法”计算真实油耗，并把车辆与加油记录保存在用户自己的手机中。

## 下载

| 平台 | 当前版本 | 状态 |
| --- | --- | --- |
| Android | v1.0.4 | [下载 APK](https://github.com/Augustjoe/MotoFuel/releases/download/v1.0.4/MotoFuel-v1.0.4-android.apk) |
| iOS | v1.0.4 工程 | [下载 iOS 工程源码](https://github.com/Augustjoe/MotoFuel/archive/refs/tags/v1.0.4.zip)；可安装 IPA 需要在 macOS/Xcode 中使用 Apple 开发者证书签名构建 |

> Android 当前提供经过真机验证的测试版 APK。安装时系统可能提示“未知来源应用”，请确认文件来自本仓库的 Releases 页面。

## 它能做什么

- 管理多辆摩托车，记录品牌、车型、油箱容量、燃油标号与初始里程
- 新增、编辑和删除加油记录，区分“加满”与“未加满”
- 使用相邻满箱记录计算区间油耗，避免把未加满记录错误地当作计算终点
- 查看最近油耗、长期加权平均油耗、每公里成本、月度费用与趋势统计
- 在 `L/100km` 与 `km/L` 之间切换显示单位
- 按全部、加满、未加满筛选历史记录
- 导出完整 JSON 备份，并从备份恢复全部车辆与加油数据
- 导出 CSV，通过 Excel 或其他表格软件继续分析

## 油耗计算方式

MotoFuel 使用常见的“满箱法”：第一次加满建立计算起点，下一次加满形成有效区间。两次满箱之间的未加满记录会计入总加油量，但不会单独生成错误的油耗结果。

```text
油耗（L/100km）= 区间累计加油量 ÷ 区间行驶里程 × 100
每公里成本      = 区间累计金额 ÷ 区间行驶里程
```

## 数据与隐私

- Android 与 iOS 原生版本使用 SQLite，将数据保存在 App 私有存储中
- 不需要账号、网络或云端数据库，不上传车辆和加油记录
- 浏览器开发模式使用 localStorage 作为本地预览回退
- 卸载 App 会删除其私有数据，建议定期在设置页导出 JSON 备份
- Android 自动云备份与设备迁移备份已关闭

## 技术栈

- Vue 3 + TypeScript + Vite
- Ionic Vue
- Capacitor 8（Android / iOS）
- `@capacitor-community/sqlite`
- Pinia + Vue Router

## 本地开发

```bash
npm install
npm run dev
```

类型检查、生产构建与原生工程同步：

```bash
npm run typecheck
npm run build
npm run cap:sync
```

### Android

需要 Android SDK 与 JDK 21：

```bash
android/gradlew -p android assembleDebug
```

APK 输出到 `android/app/build/outputs/apk/debug/app-debug.apk`。

### iOS

Capacitor 8 的 iOS 工程位于 `ios/`。需要 macOS、Xcode 26+ 和 Apple 签名环境：

```bash
npm run ios
```

请在 Xcode 中选择开发团队与签名方式，再连接真机测试或归档发布。Windows 环境不能生成可安装的签名 IPA。

## 文档与原型

- `docs/PRD.md`：详细产品需求文档
- `docs/DATA_RULES.md`：数据结构、计算规则与异常处理
- `docs/PROTOTYPE.md`：信息架构、页面说明和原型使用方法
- `prototype/index.html`：可点击的移动端低保真原型

## 当前状态

- Android v1.0.4 已通过真机安装及核心功能回归测试
- iOS 原生工程已生成并同步插件，等待在 macOS/Xcode 上完成签名、构建与真机验证
- 所有业务数据默认只保存在用户设备本地
