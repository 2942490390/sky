# Sky

Sky 是一个基于 **uni-app + Vue 3 + Vite** 开发的多页面应用，包含主面板、坐标与跑图、传送、娱乐功能、指针链管理及运行时诊断等模块。项目主要面向 H5/App 的嵌入式运行环境，并通过 H5GG API 读取和修改运行时内存。

> [!WARNING]
> 仓库中的部分功能依赖 H5GG、游戏进程或特定内存偏移。当前偏移和特征值可能只适用于特定版本，无法保证在任意环境或游戏版本中正常运行。请仅在你有权控制或测试的环境中使用。

## 功能模块

- **主页**：展示轮播图、面板缩放、运行状态和页面进度。
- **原地**：原地光翼、跳跃或高度等相关功能入口。
- **实用**：坐标读取与修改、自动跑图、速度、能量盾、冷却等工具。
- **娱乐**：角色、场景、引擎、能力及相关效果功能。
- **传送**：地图与传送点列表、任意门和传送相关逻辑。
- **带人**：多人或协作相关功能入口。
- **指针**：指针链搜索、邻近扫描、解析校验和本地标识管理。
- **设置**：偏移配置的查看、导入、导出、保存、重置及开发监控入口。

## 技术栈

| 项目 | 使用内容 |
| --- | --- |
| 前端框架 | uni-app、Vue 3 |
| 构建工具 | Vite；项目包含 `@dcloudio/vite-plugin-uni` 配置 |
| 页面语言 | Vue SFC、JavaScript、HTML、CSS / SCSS |
| 调试工具 | vConsole（仅移动端开发环境动态加载） |
| 运行时接口 | H5GG 内存读写、uni-app 生命周期与平台 API |

## 目录结构

```text
.
├── App.vue                  # 应用生命周期、窗口布局、交互看门狗与手势处理
├── App.css                  # 全局应用样式
├── main.js                  # uni-app / Vue 入口及开发环境 vConsole 初始化
├── pages.json               # 页面路由与平台导航配置
├── manifest.json            # uni-app 应用、平台和打包配置
├── vite.config.js           # uni-app/Vite 插件、路径别名与资源输出配置
├── uni.scss                 # uni-app 全局样式变量入口
├── jsconfig.json            # JavaScript / IDE 路径配置
├── common/
│   ├── h5gg.js              # H5GG 兼容入口、模块基址与指针解引用
│   ├── offsets.config.js    # 默认指针链与内存偏移
│   ├── offsetsStore.js      # 偏移的加载、保存、重置与导入导出
│   ├── functionLabels.js    # 功能键与界面显示名映射
│   ├── addressRegistry.js   # 地址、类型、分组、有效性与值监控
│   ├── pointerImporter.js   # 指针链文本解析与校验
│   ├── coordRunner.js       # 坐标读取、修改和自动跑图
│   ├── constants.js         # 业务常量与游戏版本相关参数
│   ├── features/            # 能量、炸花、光翼、传送等功能实现
│   ├── in-place/            # 原地光翼与相关数据
│   ├── map/                 # 地图和传送点数据
│   ├── str-tool/            # 字符串读取工具
│   └── test/                # 任意门等运行时测试脚本
├── components/
│   ├── NavBar.vue           # 左侧导航
│   ├── Page*.vue            # 主页、原地、实用、娱乐、传送、带人及设置页
│   ├── PointerChainSearch.vue
│   ├── PageDevMonitor.vue   # 地址注册表与实时值监控
│   ├── PromptDialog.vue
│   ├── utilComponent/       # 邻近扫描等辅助组件
│   └── yule/                # 娱乐功能的角色、引擎、能力分组组件
├── pages/
│   └── index/index.vue      # 主界面容器和页面切换逻辑
├── utils/
│   ├── clipboard.js         # 剪贴板工具
│   ├── toast.js             # 自定义提示
│   └── usePrompt.js         # Promise 弹窗封装
├── static/
│   ├── 1.png ~ 5.png        # 首页轮播资源
│   ├── logo.png             # 应用图标资源
│   └── version.worker.js    # 页面版本检查 Worker
└── package.json
```

## 核心流程

### 页面导航

`pages/index/index.vue` 作为唯一页面容器，通过 `NavBar.vue` 切换“主页、原地、实用、娱乐、传送、带人、指针、设置”页面。切换后会调用对应组件的 `activate()` / `deactivate()` 生命周期方法，以启动或停止轮询、搜索或其他后台任务。

### H5GG 地址解析

1. `offsetsStore.js` 加载默认配置或本地保存的指针链。
2. `h5gg.js` 定位名为 `Sky-iOS-Gold` 的主模块，或从模块列表中匹配该名称。
3. `getPtr()` 根据基址和偏移链逐级解引用，并通过 `addrjump()` 读取指针地址。
4. `addressRegistry.js` 记录地址元数据和实时值，供开发监控页查询。
5. 修改指针配置后，通过缓存清理机制重新加载地址，避免继续使用旧配置。

常见维护入口：

- 修改默认偏移：`common/offsets.config.js`
- 修改功能显示名：`common/functionLabels.js`
- 修改地址类型或分组：`common/addressRegistry.js`
- 修改地图或传送点：`common/map/warpSpots.js`
- 修改版本相关常量：`common/constants.js`

### 运行时交互处理

`App.vue` 在挂载时初始化窗口尺寸、版本检查、页面响应检测、交互看门狗、手势拦截和触摸点击处理。键盘弹出时会锁定滚动位置，失去焦点后恢复；页面响应异常时会触发页面刷新或整个页面重载。

## 环境要求与运行

推荐使用支持 uni-app Vue 3 工程的 HBuilderX 或等效 uni-app 工具链。

当前仓库的 `package.json` 仅声明了 `vconsole`：

```json
{
  "dependencies": {
    "vconsole": "^3.15.1"
  }
}
```

仓库目前**没有定义** `scripts`，因此：

- 不存在可直接确认的 `npm run dev` 命令；
- 不存在可直接确认的 `npm run build` 命令；
- 单独运行 `npm install` 不等于项目已具备完整 uni-app 构建环境；
- 普通浏览器无法验证依赖 H5GG 或特定模块基址的功能。

开发或构建前，需要在对应 uni-app 工具链中补齐 Vue 3、Vite 和 `@dcloudio/vite-plugin-uni` 等工程依赖，并确认或恢复构建脚本。可先安装已有依赖：

```bash
npm install
```

完整运行方式应以所使用的 HBuilderX/uni-app 工具链或工程化脚本为准。

## 开发注意事项

- H5GG 读写需要在实际运行环境中注入；在普通浏览器中应先确认兜底逻辑和 UI 渲染，不应据此判断内存功能可用。
- 游戏版本更新后，应重点检查 `offsets.config.js`、地址特征、常量、模块名和指针链有效性。
- 修改地址读写逻辑时，注意检查地址类型、缓存失效和各功能模块的 `clearFeatureCaches()` 路径。
- 页面切换时使用 `activate()` / `deactivate()` 管理定时器，避免离开页面后继续轮询。
- 提交前应确认没有把真实地址、私密运行环境信息或调试凭据写入仓库。

## 当前构建状态

仓库包含 uni-app 页面、Vite 配置和平台清单，但工程依赖和 npm scripts 不完整。若目标是恢复可执行构建，应补齐依赖与 scripts；若目标是作为 HBuilderX 工程维护，应在 HBuilderX 中按 uni-app Vue 3 模板重新关联运行与打包配置。
