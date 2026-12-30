# Android Arcade

个人离线 Android 游戏集。每款游戏独立构建、安装、存档和升级。共用命令行工具，游戏代码和资源各自维护。

## 先玩一局

| 游戏 | 玩法 | 本机预览 |
| --- | --- | --- |
| [夜巡小队](games/nightwatch/README.md) | 竖屏生存。单指移动，自动射箭，捡蓝晶升级，第 70 秒迎战暮林之王。依据早期试玩版的玩法描述独立开发。 | [8765](http://127.0.0.1:8765/) |
| [铃渡 · 雾岭归风](games/bellford/README.md) | 横屏 3D 冒险。左手移动，右手战斗，探索八张地图，试用九个职业，或去百戏坊下棋、打台球。由原版源码迁入。 | [8766](http://127.0.0.1:8766/) |

在项目根目录执行对应游戏的命令，然后用 Chrome 打开表里的地址。按 Ctrl+C 关闭预览服务。

```sh
./arcade run nightwatch
```

```sh
npm ci --prefix games/bellford   # 新检出或更新依赖后执行一次
./arcade run bellford
```

在 Mac 上可用鼠标操作屏幕按钮，或按方向键、WASD 移动，Esc 暂停。浏览器和 Android 各自存档。《铃渡》支持导出 JSON 文件在两端转移旅程。

## 设计笔记

[12 组自制游戏实测](docs/astra-game-study.md)记录了职业教学、追击提示和支线探索等玩法的对照过程。想看这些设计在《铃渡》里怎么用，可以从[3.2 试玩路线](games/bellford/README.md#32-试玩路线)开始。

## 构建与检查

目前支持 Apple 芯片的 Mac。预览需要 Python 3.11+。自动准备 Android 工具需要 Python 3.11.4+ 和系统 curl。测试使用 Node.js 20+、Python Playwright 和已安装的 Google Chrome。

```sh
./arcade list
./arcade doctor
./arcade check nightwatch
./arcade build nightwatch
./arcade check nightwatch --apk
./arcade check bellford
./arcade build bellford
./arcade check bellford --apk
```

| 命令 | 检查内容和输出 |
| --- | --- |
| `list` | 读取各游戏的 `game.toml`，列出阶段、引擎、版本和包名，检测包名与预览端口冲突 |
| `doctor` | 检查本机工具并实际启动一个隔离的无头 Chrome |
| `check` | 跑各游戏的逻辑测试与离线触控测试，截图写入 `out/<id>/` |
| `build` | 编译、签名、校验开发包，成功后替换 `out/<id>/<id>-dev.apk` |
| `check --apk` | 比对 APK 与当前资源，用包内资源在断网 Chrome 运行。《夜巡小队》覆盖首领战和结算，《铃渡》覆盖双指战斗、主线首个任务、职业试用和存档 |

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

将构建好的 APK 传到手机，在 Android 的文件管理器中点开安装。若系统提示，请只对这次使用的安装来源临时授权。《夜巡小队》和《铃渡》使用不同包名和签名，可以同时安装。桌面名称带「开发版」。同一游戏后续升级请沿用开发密钥。若系统报告签名冲突，请保留原应用和数据。

具体操作和真机复核项目见[夜巡小队说明](games/nightwatch/README.md)和[铃渡说明](games/bellford/README.md)。项目组织、工具取舍和增加新游戏的方法见[架构说明](docs/architecture.md)。
