<h1 align="center">
  <img src="docs/media/arcade.svg" alt="Android Arcade" width="100%">
</h1>

<p align="center">
  <strong>竖屏守一夜，横屏闯雾岭。</strong><br>
  Android 单机游戏 · 断网可玩 · 独立存档
</p>
<p align="center">
  <a href="#本机试玩">试玩</a>　·　<a href="#装到手机">安装</a>　·　<a href="#设计手记">设计手记</a>　·　<a href="#开发与测试">开发</a>
</p>

<p align="center">
  <a href="games/nightwatch/README.md"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/nightwatch.png"><img src="docs/media/nightwatch.webp" width="19.6%" alt="夜巡小队，巡夜人横移躲开暮林之王的扇形弹"></picture></a>&nbsp;<a href="games/bellford/README.md"><img src="docs/media/bellford.webp" width="78.4%" alt="铃渡村的广场和通往东坡花野的木桥"></a>
  <br>
  <sub><a href="games/nightwatch/README.md">夜巡小队</a> ／ <a href="games/bellford/README.md">铃渡 · 雾岭归风</a> · 离线浏览器实录</sub>
</p>

## 本机试玩

用 Python 3.11+ 和 Chrome 就能玩《夜巡小队》。《铃渡》还需要 Node.js 20+、npm 和 WebGL 2。以下命令都在仓库根目录执行。

<details>
<summary>第一次来？先把项目克隆到本机</summary>

```sh
git clone https://github.com/CancerTiN/android-arcade.git
cd android-arcade
```

</details>

### [夜巡小队](games/nightwatch/README.md)　<sub>竖屏生存 · 0.1.0 原型</sub>

拖动巡夜人，弓箭会自动射向附近的敌人。沿路捡蓝晶，升级时从三项强化里选一项。**第 70 秒，暮林之王登场。** 它亮出预警线后，留给你一秒钟横移。躲开七发扇形弹，打倒它，天就亮了。

```sh
./arcade run nightwatch
```

打开 [127.0.0.1:8765](http://127.0.0.1:8765/)，点「出发夜巡」。按住鼠标拖动，松手停步。

### [铃渡 · 雾岭归风](games/bellford/README.md)　<sub>横屏冒险 · 3.2.0</sub>

村里的风铃失了声。穿过东坡花野，去雾岭古庭挑战守岭兽。沿途有八张地图可探索，九个职业都能先试再转。想歇脚时，替小满找找散落的三封驿信，或去渡口钓鱼。**连钓三尾后，留心第四竿的浮标。**

```sh
npm ci --prefix games/bellford
./arcade run bellford
```

打开 [127.0.0.1:8766](http://127.0.0.1:8766/)，点「启程」。想先学一招，试试[法师的碎冰练习](games/bellford/README.md#32-试玩路线)。下次启动直接运行第二行，依赖更新后再执行 `npm ci`。

两款游戏都支持 <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> 或方向键移动，<kbd>Esc</kbd> 暂停。在终端按 <kbd>Ctrl</kbd> + <kbd>C</kbd> 停止预览。

## 装到手机

两款游戏可以同时安装，首次启动就能断网玩。手机需要 **Android 8.0 或更高版本**。《铃渡》还需要 OpenGL ES 3 和支持 WebGL 2 的系统 WebView。

目前需要自行构建开发版 APK。构建工具支持 Apple 芯片的 Mac，需要 Python 3.11.4+ 和系统自带的 curl。首次准备工具和依赖时需要联网。《铃渡》另需 Node.js 20+ 和 npm。

```sh
python3 tools/bootstrap.py

# 夜巡小队
./arcade build nightwatch

# 铃渡
npm ci --prefix games/bellford
./arcade build bellford
```

将生成的 APK 复制到手机，点开安装。两款游戏的桌面名称都带「开发版」。

- **夜巡小队**　`out/nightwatch/nightwatch-dev.apk`
- **铃渡**　`out/bellford/bellford-dev.apk`

**想接着电脑上的进度玩？** 浏览器和手机各自存档。《铃渡》可以从菜单导出 JSON，在另一端的标题页导入。《夜巡小队》会在本机自动保存当前一局。

<details>
<summary>升级前，怎样保留签名和存档？</summary>

首次构建会为每款游戏生成独立的开发密钥和密码。请备份 `~/.android/android-arcade/<id>/`，换电脑构建时沿用这份密钥。工具缓存 `~/Library/Caches/android-arcade/` 可以重新生成。

安装新版时直接覆盖旧版。遇到签名冲突，保留原应用和数据，先核对开发密钥。卸载或清除应用数据会丢失本机进度。

</details>

## 设计手记

<p align="center">
  <img src="docs/media/shatter.webp" width="50.64%" alt="法师练习碎冰，演武场记录了 481 点伤害和一次碎冰">&nbsp;<img src="docs/media/flood.webp" width="46.8%" alt="渡口旧影里，小满在洪水淹没栈桥前招呼船上的人">
</p>

**雪棱和引雷，换个顺序能差多少伤害？** 同一名法师面对四只露团，两招间隔半秒，先冰后雷打出 481 点，先雷后冰只有 403 点。差的 78 点来自碎冰。我们把这组对照做成了演武场里的「练碎冰」。先跟着提示出招，再点「自己试试」，看能否在冰化前的四秒内接上引雷。

**洪水那夜，船上到底有几个人？** 打开「小地图 → 驿信 → 渡口旧影」，按住「摇铃回望」看当年的栈桥，松手回到今天。等你读到船娘的信，再回来数数蓑衣和船票。

[12 组自制游戏实测](docs/astra-game-study.md) · [复测脚本](docs/research/gameplay-probes.mjs) · [职业设计](games/bellford/References.md)

## 开发与测试

每款游戏都有独立的包名、预览端口和存档空间。共用命令入口是 [`arcade`](arcade)，新增游戏和构建流程见[架构说明](docs/architecture.md)。

<details>
<summary>准备测试环境，检查工具是否就绪</summary>

先装好 Node.js 20+、Google Chrome 和上面的构建工具，再为 Python 安装 Playwright。

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r tools/requirements-test.txt
./arcade list
./arcade doctor
```

</details>

<details>
<summary>跑游戏逻辑、离线触控和包内资源检查</summary>

```sh
./arcade check nightwatch
./arcade check bellford

# 构建 APK 后再执行
./arcade check nightwatch --apk
./arcade check bellford --apk
```

`check` 运行逻辑测试和离线浏览器测试，截图放在 `out/<id>/`。`--apk` 会先比对包内资源和当前构建，再用 APK 里的页面复测。《夜巡小队》会打到首领战、结算和重开，《铃渡》会检查双指施法、职业试用、驿信、小游戏和存档恢复。

要复现设计手记的战斗对照，在根目录执行 `node docs/research/gameplay-probes.mjs`。脚本只在内存里创建测试角色。

</details>

两款游戏均已通过离线浏览器和 APK 检查。真机触控、后台恢复和覆盖升级还没有实测，具体步骤见[夜巡小队](games/nightwatch/README.md#真机验收)和[铃渡](games/bellford/README.md#在项目根目录构建-android-版)。
