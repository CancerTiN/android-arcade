# Android Arcade

个人离线 Android 游戏集。每款游戏独立构建、安装、存档和升级。共用命令行工具，游戏代码和资源各自维护。

## 先玩一局

目前有一款游戏，[《夜巡小队》](games/nightwatch/README.md)。竖屏单指移动，自动射箭，拾取蓝晶后选择强化，第 70 秒迎战暮林之王。这个版本依据早期试玩版的玩法描述独立开发，原试玩包和源码没有导入。

```sh
./arcade run nightwatch
```

在 Mac 上打开 [本机试玩页](http://127.0.0.1:8765/)，用鼠标拖动，或按方向键、WASD 移动，Esc 暂停。按 Ctrl+C 关闭预览服务。浏览器和 Android 分开存档。

## 构建与检查

目前支持 Apple 芯片的 Mac。预览需要 Python 3.11+。自动准备 Android 工具需要 Python 3.11.4+ 和系统 curl。测试使用 Node.js 20+、Python Playwright 和已安装的 Google Chrome。

```sh
./arcade list
./arcade doctor
./arcade check nightwatch
./arcade build nightwatch
./arcade check nightwatch --apk
```

| 命令 | 检查内容和输出 |
| --- | --- |
| `list` | 读取各游戏的 `game.toml`，列出阶段、引擎、版本和包名，检测包名与预览端口冲突 |
| `doctor` | 检查本机工具并实际启动一个隔离的无头 Chrome |
| `check` | 跑逻辑测试、批量模拟与离线触控测试，截图写入 `out/<id>/` |
| `build` | 编译、签名、校验开发包，成功后替换 `out/nightwatch/nightwatch-dev.apk` |
| `check --apk` | 比对 APK 与当前资源，从 APK 读取页面、样式和脚本，在离线 Chrome 中跑到 Boss 战、结算和重新开局 |

换机后先安装 Python、Node.js 和 Chrome。缺少测试依赖或 Android 工具时，在项目根目录运行以下命令。首次准备需要联网，游戏运行全程使用本地资源。

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r tools/requirements-test.txt
python3 tools/bootstrap.py
./arcade doctor
```

首次构建在 `~/.android/android-arcade/<id>/` 生成独立开发密钥与密码。要保留升级能力，请一并保管该目录。工具缓存位于 `~/Library/Caches/android-arcade/`，可以通过上述准备命令重建。

## 手机上试玩

将构建好的 APK 传到手机，在 Android 的文件管理器中点开安装。若系统提示，请只对这次使用的安装来源临时授权。安装后桌面名称为「夜巡小队 · 开发版」。包名与早期试玩版不同，两者各自保存进度。

真机操作和验收项目见[游戏说明](games/nightwatch/README.md)。项目组织、工具取舍和增加第二款游戏的方法见[架构说明](docs/architecture.md)。
