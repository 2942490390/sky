# Sky

Sky 是一个基于 **uni-app + Vue 3 + Vite** 开发的多页面应用，包含主面板、坐标与跑图、传送、娱乐功能、指针链管理及运行时诊断等模块。项目主要面向 H5/App 的嵌入式运行环境，并通过 H5GG API 读取和修改运行时内存。

> [!WARNING]
> 仓库中的部分功能依赖 H5GG、游戏进程或特定内存偏移。当前偏移和特征值可能只适用于特定版本，无法保证在任意环境或游戏版本中正常运行。请仅在你有权控制或测试的环境中使用。

## 功能模块

- **主页**：展示轮播图、面板缩放、任务进度状态。
- **原地**：切图跑图、原地光翼、季节任务等入口。
- **实用**：坐标读取与修改、自动跑图、全局加速、无限能量/氧气、自燃、炸花、吸火、隐藏蜡烛、高度锁定。
- **娱乐**：角色、引擎、能力三组功能（大跳、发光、光翼/炸翼、能量盾、特征魔法、无翼、一飞冲天、隐身、发包、烟花、场景亮度、去风墙、离线等）。
- **传送**：环形地图导航、地点列表、任意门传送。
- **带人**：多人协作功能入口。
- **指针**：指针链搜索、模块过滤、本地标识管理、基准值校验、邻近规律扫描。
- **设置**：指针链配置的查看、编辑、导入、导出、保存、重置及开发监控入口。

## 技术栈

| 项目 | 使用内容 |
| --- | --- |
| 前端框架 | uni-app、Vue 3 |
| 构建工具 | Vite；项目包含 `@dcloudio/vite-plugin-uni` 配置 |
| 页面语言 | Vue SFC、JavaScript、HTML、CSS / SCSS |
| 调试工具 | vConsole（仅移动端开发环境动态加载） |
| 运行时接口 | H5GG 内存读写、uni-app 生命周期与平台 API |
| 代码规范 | ESLint 9（扁平配置）、eslint-plugin-vue、`.editorconfig` |

## 目录结构

```text
.
├── App.vue                       # 应用生命周期、交互看门狗、手势/单击处理、滚动锁定
├── App.css                       # 全局应用样式
├── main.js                       # uni-app / Vue 入口及开发环境 vConsole 初始化
├── index.html                    # H5 模板入口
├── pages.json                    # 页面路由与平台导航配置
├── manifest.json                 # uni-app 应用、平台和打包配置
├── vite.config.js                # uni-app/Vite 插件、路径别名与资源输出配置
├── uni.scss                      # uni-app 全局样式变量入口
├── uni.promisify.adaptor.js      # uni-app Promise 化适配（Vue 2 入口兼容）
├── jsconfig.json                 # JavaScript / IDE 路径配置
├── eslint.config.mjs             # ESLint 扁平配置（LF 换行、无分号）
├── .editorconfig                 # 编辑器换行 / 缩进统一配置
├── .gitattributes                # Git 换行与文本属性配置
├── config/                       # ★ 参数中心：每个模块一个参数文件，改参数不动逻辑
│   ├── app.config.js             # 应用生命周期、toast / prompt 默认值、文件读取分片
│   ├── h5gg.config.js            # 主模块名、指针读写类型、环境兜底
│   ├── offsets.config.js         # 默认指针链（base + 偏移链）
│   ├── offsetsStore.config.js    # 偏移缓存 key 与 hash 常量
│   ├── functionLabels.config.js  # 功能 key 与界面显示名映射
│   ├── addressRegistry.config.js # 地址分组、地址元信息、能量盾/魔法动态条目
│   ├── features.config.js        # 历史全局常量备份（当前无模块引用，仅作参考保留）
│   ├── coord.config.js           # 坐标特征码、缓存偏移、轮询默认值
│   ├── autoRunPoints.config.js   # 自动跑图点位表
│   ├── energy.config.js          # 能量 / 氧气 / 烟花 / 全局加速参数
│   ├── wing.config.js            # 光翼 / 无翼 / 发光 / 炸翼 / 大跳参数
│   ├── burnBloom.config.js       # 自燃（含备用搜索链路、回退起点）/ 炸花（回退起点）/ 吸火（固定区间）/ 隐藏蜡烛参数
│   ├── warp.config.js            # 路牌、地图核心、任意门参数与特征码表
│   ├── map.config.js             # 地图名映射、别名、手写传送表、查找特征
│   ├── warpSpots.config.js       # 传送点数据表
│   ├── teleport.config.js        # 传送页环形节点与交互参数
│   ├── energyShield.config.js    # 能量盾特征、偏移、刷新间隔
│   ├── entertainment.config.js   # 娱乐功能循环/批写/即时写入参数
│   ├── scene.config.js           # 场景亮度搜索与循环参数
│   ├── magic.config.js           # 特征魔法搜索与槽位参数
│   ├── magicData.config.js       # 特征魔法物品数据表
│   ├── packetSender.config.js    # 神龛 / 全动作发包参数与动作清单
│   ├── lockHeight.config.js      # 高度锁定偏移与间隔
│   ├── inPlace.config.js         # 原地光翼写入参数、切图跑图等待节奏
│   ├── wingData.config.js        # 原地光翼数据表
│   ├── pointerImporter.config.js # 指针链文本格式与校验区间
│   ├── pointerSearch.config.js   # 指针链搜索页默认值与调度参数
│   ├── nearbyScan.config.js      # 邻近扫描器类型、批次与文案
│   ├── pageYuanDi.config.js      # 原地页路线与提示文案
│   ├── pageShiYong.config.js     # 实用页滑块范围、默认间隔与文案
│   ├── settings.config.js        # 设置页滚动、导入验证与文案
│   ├── devMonitor.config.js      # 开发监控页刷新间隔与文案
│   ├── yule.config.js            # 娱乐页滑块、默认值与提示文案
│   ├── navigation.config.js      # 导航项、主页、带人入口、娱乐分组
│   ├── windowLayout.config.js    # 窗口比例、设备型号表、重试延迟
│   └── runtime.config.js         # 版本检查、响应检测、交互看门狗、手势/单击、重载
├── common/
│   ├── core/                     # 基础设施
│   │   ├── h5gg.js               # H5GG 适配、主模块基址、指针解引用、安全写入、缓存清理
│   │   ├── addressRegistry.js    # 地址注册表（响应式分组、统计、批量刷新）
│   │   ├── offsetsStore.js       # 偏移加载、保存、导入导出、更新检测
│   │   ├── getPoint.js           # 当前偏移配置读取入口
│   │   ├── strReader.js          # 地图名 / 任意门字符串读取
│   │   ├── fileReader.js         # 按路径分片读取文件
│   │   └── fileStreamReader.js   # File 对象流式读取与提取
│   ├── memory/                   # 业务内存功能
│   │   ├── index.js              # 统一地址缓存清理入口
│   │   ├── energy.js             # 无限能量 / 氧气 / 烟花 / 全局加速
│   │   ├── wing.js               # 光翼 / 无翼 / 发光 / 炸翼 / 大跳
│   │   ├── burnBloom.js          # 自燃 / 炸花 / 吸火 / 隐藏蜡烛
│   │   ├── warp.js               # 传送 / 地图核心 / 任意门
│   │   ├── energyShield.js       # 能量盾（多人 × 三类开关）
│   │   ├── entertainment.js      # 娱乐功能通用循环与批写控制器
│   │   ├── scene.js              # 场景亮度
│   │   ├── magic.js              # 特征魔法
│   │   ├── packetSender.js       # 神龛 / 全动作发包
│   │   └── lockHeight.js         # 锁定高度
│   ├── coordinate/               # 坐标与地图点
│   │   ├── coordRunner.js        # 坐标定位、缓存、轮询、瞬移、自动跑图
│   │   └── mapPoint.js           # 地图点配置构建（rycs_id）
│   ├── pointer/                  # 指针链解析
│   │   └── pointerImporter.js    # 文本解析与稳定性验证
│   ├── in-place/                 # 原地功能
│   │   ├── inPlaceWing.js        # 原地光翼流程
│   │   └── autoRunMap.js         # 任意门切图跑图流程
│   ├── runtime/                  # 运行时保障
│   │   ├── windowLayout.js       # 窗口尺寸与方向布局
│   │   ├── useReload.js          # 防抖重载 Hook
│   │   ├── versionCheck.js       # 版本检查主线程
│   │   ├── responsiveChecker.js  # 页面响应检测
│   │   ├── interactionWatchdog.js# 交互命中看门狗
│   │   ├── gestureBlocker.js     # 手势拦截
│   │   └── tapOnly.js            # 只允许单击
│   └── test/
│       └── test-anydoor.js       # 任意门测试脚本
├── components/
│   ├── layout/NavBar.vue         # 左侧导航
│   ├── common/PromptDialog.vue   # 通用弹窗
│   ├── screens/                  # 各功能页面
│   │   ├── PageHome.vue          # 主页
│   │   ├── PageYuanDi.vue        # 原地
│   │   ├── PageShiYong.vue       # 实用
│   │   ├── PageYuLe.vue          # 娱乐
│   │   ├── PageChuanSong.vue     # 传送
│   │   ├── PageDaiRen.vue        # 带人
│   │   └── PageSettings.vue      # 设置
│   ├── pointer/
│   │   ├── PointerChainSearch.vue# 指针链搜索
│   │   └── NearbyScan.vue        # 邻近规律扫描器
│   ├── dev/PageDevMonitor.vue    # 地址注册表与实时值监控
│   └── yule/                     # 娱乐分组组件
│       ├── RoleGroup.vue
│       ├── EngineGroup.vue
│       ├── AbilityGroup.vue
│       └── base.css
├── pages/
│   └── index/index.vue           # 主界面容器和页面切换逻辑
├── utils/
│   ├── clipboard.js              # 剪贴板工具（多级兜底）
│   ├── toast.js                  # 自定义多行提示
│   └── usePrompt.js              # Promise 弹窗封装
├── static/
│   ├── 1.png ~ 5.png             # 首页轮播资源
│   ├── logo.png                  # 应用图标资源
│   ├── vconsole.min.js           # vConsole 本地资源
│   ├── version.worker.js         # 页面版本检查 Worker
│   ├── 桶.html                   # 独立特征码/内存地址查看工具页（指针搜索页“特征”入口）
│   └── 邻近扫描.html             # 独立邻近规律扫描工具页
├── unpackage/dist/build/web/     # HBuilderX 打包后的 H5 构建产物（含 assets / css / js / images / static）
├── README.md                     # 项目说明（本文件）
├── package.json                  # 仅声明 lint 脚本与 vconsole / ESLint 依赖
└── package-lock.json
```

## 架构设计

### 参数中心（config/）

所有可调参数（特征码、内存偏移、搜索区间、写入值、类型、循环/重试间隔、滑块范围、默认值、提示文案、静态数据表）都集中在根目录 `config/` 下，按模块拆分为独立文件并具名导出：

```js
// config/energy.config.js
export const ENERGY_LOOP_CONFIG = Object.freeze({
  defaultValue: 99,
  intervalMs: 100,
  writeType: 'F32'
})
```

业务模块只读取配置，不内嵌魔法数字：

```js
// common/memory/energy.js
import { ENERGY_LOOP_CONFIG } from '../../config/energy.config.js'

export async function energyLoop(checked, num = ENERGY_LOOP_CONFIG.defaultValue) {
  // 函数内部实现保持不变
}
```

**维护原则**：以后游戏更新或想调整数值/节奏/文案时，只需修改 `config/` 下对应文件，不需要改动 `common/` 或 `components/` 中的函数内部实现。

### 模块依赖关系

```text
components / pages / utils
        │  仅依赖 config/* 与 common/* 的公开 API
        ▼
common/memory/* ──► common/core/h5gg.js ──► common/core/offsetsStore.js ──► config/offsets.config.js
        │                   │
        │                   ├──► common/core/addressRegistry.js ──► config/addressRegistry.config.js
        │                   ├──► common/core/strReader.js
        │                   └──► common/coordinate/coordRunner.js ──► config/autoRunPoints.config.js
        ├──► common/coordinate/mapPoint.js ──► config/map.config.js + config/warpSpots.config.js
        ├──► common/core/addressRegistry.js
        └──► config/*.config.js

common/in-place/* ──► common/memory/{warp,burnBloom}.js + common/core/h5gg.js
common/runtime/*  ──► config/runtime.config.js / windowLayout.config.js（各文件相互独立，仅 useReload 依赖 core/h5gg）
common/pointer/*  ──► config/pointerImporter.config.js（无副作用，可单测）
```

- `common/core/h5gg.js` 继续 `export *` 转发 `memory/{energy,burnBloom,wing,warp}.js`，保持既有对外 API 不变。
- `config/offsets.config.js` 是默认指针链；本地缓存优先级高于默认配置。
- `common/core/addressRegistry.js` 在基础元信息之上自动补充能量盾 8 人 × 3 类与魔法 9 槽 × 3 类条目。

### 页面导航

`pages/index/index.vue` 作为唯一页面容器，通过 `components/layout/NavBar.vue` 切换“主页、原地、实用、娱乐、传送、带人、指针、设置”页面。切换后会调用对应组件的 `activate()` / `deactivate()` 生命周期方法，以启动或停止坐标轮询、搜索或其他后台任务。

### H5GG 地址解析

1. `offsetsStore.js` 加载默认配置（`config/offsets.config.js`）或本地保存的指针链。
2. `h5gg.js` 定位名为 `Sky-iOS-Gold` 的主模块，或从模块列表中匹配该名称。
3. `getPtr()` 根据基址和偏移链逐级解引用，并通过 `addrjump()` 读取指针地址。
4. `addressRegistry.js` 记录地址元数据和实时值，供开发监控页查询。
5. 修改指针配置后，通过缓存清理机制重新加载地址，避免继续使用旧配置。

### 运行时交互处理

`App.vue` 在挂载时初始化窗口尺寸、版本检查、页面响应检测、交互看门狗、手势拦截和触摸点击处理。键盘弹出时会锁定滚动位置，失去焦点后恢复；页面响应异常时会触发页面重载或整页刷新。相关阈值与延迟位于 `config/app.config.js` 与 `config/runtime.config.js`。

## 参数调整速查表

| 想修改的内容 | 对应配置文件 |
| --- | --- |
| 默认指针链（base / 偏移链） | `config/offsets.config.js` |
| 能量 / 氧气 / 烟花 / 加速的特征值、偏移、间隔 | `config/energy.config.js` |
| 光翼 / 无翼 / 发光 / 炸翼 / 大跳 | `config/wing.config.js` |
| 自燃 / 炸花 / 吸火区间 / 隐藏蜡烛 | `config/burnBloom.config.js` |
| 传送路牌 / 地图核心 / 任意门结构体 | `config/warp.config.js` |
| 地图名称、别名、传送点数据 | `config/map.config.js`、`config/warpSpots.config.js` |
| 能量盾偏移、人数、刷新间隔 | `config/energyShield.config.js` |
| 娱乐循环/批写功能开关值与节奏 | `config/entertainment.config.js` |
| 场景亮度、特征魔法、魔法物品表 | `config/scene.config.js`、`config/magic.config.js`、`config/magicData.config.js` |
| 发包结构偏移、动作清单、冷却 | `config/packetSender.config.js` |
| 坐标特征码、缓存偏移、轮询间隔、跑图点位 | `config/coord.config.js`、`config/autoRunPoints.config.js` |
| 原地光翼数据与切图跑图等待节奏 | `config/inPlace.config.js`、`config/wingData.config.js` |
| 各页面滑块范围、默认值、提示文案 | `config/page*.config.js`、`config/yule.config.js`、`config/navigation.config.js` |
| 窗口布局、版本检查、响应检测、手势 | `config/windowLayout.config.js`、`config/runtime.config.js`、`config/app.config.js` |

## 代码规范与校验

仓库已配置 ESLint 扁平配置（`eslint.config.mjs`）和 `.editorconfig`：

- 换行统一为 **LF**（`linebreak-style: unix`）；
- 语句末尾 **不写分号**（`semi: never`）；
- 启用 `@eslint/js` 推荐规则与 `eslint-plugin-vue` 基础规则；
- 捕获到的异常参数允许省略使用（`caughtErrors: 'none'`），其余未使用变量会报错；
- 所有 JS / Vue 源码使用完整 JSDoc 注释说明模块、参数与返回值。

安装依赖与校验命令：

```bash
npm install
npm run lint        # 校验，要求 0 error 0 warning
npm run lint:fix    # 自动修复（如多余分号、换行风格）
```

## 环境要求与运行

推荐使用 **HBuilderX** 打开并运行本工程（uni-app Vue 3 项目，编译器版本 3）。

- 本仓库是一个 **HBuilderX 工程**：`package.json` 只包含 `lint` / `lint:fix` 脚本以及 `vconsole`、ESLint 相关依赖，**不包含** `dev` / `build` 脚本，也未在本地声明 Vue 3、Vite、`@dcloudio/vite-plugin-uni` 等构建依赖（由 HBuilderX 内置的 uni-app Vue 3 编译器提供）。
- 源码编写、运行与打包均通过 HBuilderX 完成：
  - 运行：HBuilderX → 运行 → 运行到浏览器 / 运行到手机或模拟器（H5 端）。
  - 打包：HBuilderX → 发行 → 网站-H5 手机版，构建产物输出到 `unpackage/dist/build/web/`。
- 普通浏览器无法验证依赖 H5GG、游戏进程或特定模块基址的内存功能，只能验证页面渲染与兜底逻辑。

## 开发注意事项

- H5GG 读写需要在实际运行环境中注入；在普通浏览器中应先确认兜底逻辑和 UI 渲染，不应据此判断内存功能可用。
- 游戏版本更新后，应重点检查 `config/offsets.config.js`、各模块 `config/*.config.js` 中的特征值、偏移、常量和模块名。
- 修改地址读写逻辑时，注意检查地址类型、缓存失效和各功能模块的 `clearFeatureCaches()` 路径（`common/memory/index.js`）。
- 页面切换时使用 `activate()` / `deactivate()` 管理定时器，避免离开页面后继续轮询。
- 提交前应确认没有把真实地址、私密运行环境信息或调试凭据写入仓库。

## 构建与打包

- 仓库已包含一份通过 HBuilderX 生成的最新 H5 构建产物：`unpackage/dist/build/web/`（入口 `index.html`，脚本、样式与资源分别位于 `assets/`、`js/`、`css/`、`images/`、`static/`）。
- 每次修改源码或 `config/` 后，需要在 HBuilderX 中重新发行 H5，再提交更新后的 `unpackage/dist/build/web/` 目录，保证仓库中的产物与源码一致。
- `npm run lint` 校验的源码范围已忽略 `unpackage/**`、`static/**`、`node_modules/**`。
