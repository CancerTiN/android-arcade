# 一套开发工具，多款独立游戏

每个目录对应一个可单独维护的应用。根目录负责发现游戏、检查环境和调度命令，手机上无需安装统一大厅。每款游戏自行管理界面方向、存档和 Android 生命周期。

## 从源码到安装包

1. `arcade` 从 `games/*/game.toml` 发现游戏。对指定游戏执行命令时只解析该游戏的配置，其他作品的依赖和维护状态不影响本次构建。
2. `nightwatch` 直接使用目录内的 HTML、CSS 和 JavaScript。`bellford` 声明 `asset_build = "npm"`，在预览、检查、打包前由 [build.mjs](../games/bellford/build.mjs) 把源文件、Three.js 和许可声明合成横屏版 `assets/index.html`。预览服务只监听本机环回地址，根目录限定为该游戏的 `assets/`。各游戏使用不同端口，使浏览器存储相互独立。
3. [夜巡小队的 Android 外壳](../games/nightwatch/src/MainActivity.java) 采用 [Android 本地内容加载方案](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content) 中的请求拦截方式，按固定 HTTPS 来源映射 APK 内资源。当前只接受单层 HTML、JS 和 CSS 文件，其他请求返回本地 404。增加图片、音频或子目录时，同步调整资源映射和离线测试。
4. [铃渡的 Android 外壳](../games/bellford/src/MainActivity.java) 在启用硬件加速的横屏 WebView 中加载包内单页，固定使用 `https://bellford.invalid/` 存放本机进度。外部请求被禁用。游戏经 WebMessagePort 发送触觉反馈和文件操作请求，存档读写由 Android 系统文件选择器授权。原生端限制文件大小、检查 JSON 结构，游戏端验证角色和任务字段、迁移旧档并确认覆盖。
5. [构建脚本](../tools/android.py) 在临时目录写入包名、版本与 SDK 声明，依次运行 AAPT2、javac、D8 和 apksig。校验包名、版本、SDK、入口类、空权限列表、资源与 DEX 内容、对齐及 v2/v3 签名，全部通过后原子替换输出文件。

两款游戏各有一个 Activity，都使用系统 WebView。本机没有完整 Android SDK，构建采用 [固定版本和文件校验值](../tools/bootstrap.py) 的 Temurin 17、Google Maven 的 AAPT2、D8、apksig 和 Robolectric Android 15 框架。框架仅在编译和资源链接时使用，不打入 APK。该框架包含平台内部 API，新增 Android 调用时要核对最低系统版本的公开 API，并在目标设备复核。引入原生依赖、多个构建变体或更复杂的资源处理时，再按该游戏需要引入 Android SDK 和 Gradle。

## 维护边界

- 开发密钥按游戏独立生成，开发包统一使用 `.dev` 后缀。正式自用版本需要独立的长期签名、备份恢复方案、稳定包名、版本递增和升级保档实测。当前工具没有正式发布命令。
- 新增 WebView 游戏时先按当前目录组织资源、入口和专属测试，独立填写 `game.toml`，运行 `./arcade list` 核对冲突。当前逻辑测试入口是 `tests/*.test.cjs` 或 `tests/*.test.js`，浏览器入口是 `tests/offline.py`。打包后用 `--apk` 比对并加载包内资源。两款游戏的文件访问需求不同，分别维护 Android 外壳。
- 如果新游戏需要 Godot 的场景和物理系统，保留独立原生工程和导出设置，给命令行增加相应处理。现有 WebView 的构建和测试不引入 Godot 依赖。
- 一款游戏升级工具链时，要保留其他游戏还在使用的版本和构建方法。正式定版再将源码版本、工具链版本、签名指纹、APK 校验值和真机记录一起归档。
