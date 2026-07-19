# MotoFuel / 骑迹油耗

一款面向摩托车用户的本地离线油耗记录 App。无需注册或登录，使用“满箱法”计算油耗，并将车辆与加油记录保存在手机私有存储中。

## 已实现功能

- 创建摩托车档案，记录品牌、车型、油箱容量、燃油标号和初始里程
- 新增、编辑、删除加油记录，支持满箱与非满箱记录
- 根据相邻满箱区间计算 `L/100km`、长期加权平均油耗和每公里成本
- 首页概览、记录列表与详情、趋势统计和月度费用
- 油耗单位切换
- JSON 本地备份与恢复、CSV 导出分享
- Android 原生 SQLite 存储；浏览器开发环境使用 localStorage 作为预览回退

## 技术栈

- Vue 3 + TypeScript + Vite
- Ionic Vue
- Capacitor 8
- `@capacitor-community/sqlite`
- Pinia + Vue Router

## 本地开发

```bash
npm install
npm run dev
```

类型检查与生产构建：

```bash
npm run typecheck
npm run build
```

同步 Android 工程：

```bash
npm run cap:sync
```

生成调试 APK（需配置 Android SDK 与 JDK 21）：

```bash
android/gradlew -p android assembleDebug
```

APK 输出位置为 `android/app/build/outputs/apk/debug/app-debug.apk`。

## 数据与隐私

- 数据库位于 Android 应用私有目录，其他普通 App 无法直接访问
- App 不依赖业务服务器，不上传车辆和加油记录
- Android 自动云备份与设备迁移备份已关闭
- 卸载 App 会删除本地业务数据，请先在设置页导出 JSON 备份

## 文档与原型

- `docs/PRD.md`：详细产品需求文档
- `docs/DATA_RULES.md`：数据结构、计算规则与异常处理
- `docs/PROTOTYPE.md`：信息架构、页面说明和原型使用方法
- `prototype/index.html`：可点击的移动端低保真原型

## 当前状态

MVP 已完成 Android 真机安装验证：应用可冷启动，SQLite 数据库能够初始化、建表并读取车辆数据。
