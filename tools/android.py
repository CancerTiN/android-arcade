"""Build and verify one offline WebView game using the local development key."""
import os
import re
import secrets
import struct
import subprocess
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from .bootstrap import JAVA_HOME, MAVEN

BIN = JAVA_HOME / "bin"
AAPT = MAVEN / "aapt2"
FRAMEWORK = MAVEN / "android-all-15-robolectric-12650502.jar"
D8 = MAVEN / "r8-8.6.27.jar"
APKSIG = MAVEN / "apksig-8.6.1.jar"
SIGNER = Path(__file__).with_name("DevSign.java")
KEYS = Path.home() / ".android/android-arcade"


def doctor() -> list[str]:
    executables = [BIN / "java", BIN / "javac", BIN / "keytool", AAPT]
    missing = [p for p in executables if not p.is_file() or not os.access(p, os.X_OK)]
    missing += [p for p in (FRAMEWORK, D8, APKSIG, SIGNER) if not p.is_file()]
    return [str(p) for p in missing]


def _dev_key(game, previous):
    directory = KEYS / game
    if not directory.exists() and not directory.is_symlink():
        if previous.exists():
            raise RuntimeError(f"已有 APK 但缺少开发签名，请先恢复 {directory}")
        KEYS.mkdir(mode=0o700, parents=True, exist_ok=True)
        # Publish both files together. Renaming cannot replace a non-empty directory.
        with tempfile.TemporaryDirectory(dir=KEYS) as temp:
            stage = Path(temp)
            password = secrets.token_hex(32)
            (stage / "password").write_text(password, encoding="ascii")
            subprocess.run([
                BIN / "keytool", "-genkeypair", "-storetype", "PKCS12",
                "-keystore", stage / "dev.p12", "-storepass:env", "ARCADE_KEY_PASS",
                "-alias", "dev", "-keyalg", "RSA", "-keysize", "2048",
                "-validity", "10000", "-dname", "CN=Android Arcade Dev",
            ], check=True, env=dict(os.environ, ARCADE_KEY_PASS=password))
            for path in stage.iterdir():
                path.chmod(0o600)
            stage.rename(directory)
    key, password = directory / "dev.p12", directory / "password"
    if (directory.is_symlink() or any(p.is_symlink() or not p.is_file() for p in (key, password))
            or any(p.stat().st_mode & 0o077 for p in (directory, key, password))):
        raise RuntimeError(f"开发签名文件缺失、含符号链接或权限过宽，请检查 {directory}")
    return key, password.read_text(encoding="ascii").strip()


def _manifest(root, work, config):
    namespace = "{http://schemas.android.com/apk/res/android}"
    try:
        tree = ET.parse(root / "AndroidManifest.xml")
    except ET.ParseError as exc:
        raise RuntimeError(f"AndroidManifest.xml 格式错误，{exc}") from exc
    manifest = tree.getroot()
    if any(child.tag.startswith("uses-permission") for child in manifest):
        raise RuntimeError("离线开发包禁止声明权限")
    manifest.set("package", config["application_id"])
    manifest.set(namespace + "versionCode", str(config["version_code"]))
    manifest.set(namespace + "versionName", config["version_name"])
    for sdk in manifest.findall("uses-sdk"):
        manifest.remove(sdk)
    manifest.insert(0, ET.Element("uses-sdk", {
        namespace + "minSdkVersion": str(config["min_sdk"]),
        namespace + "targetSdkVersion": str(config["target_sdk"]),
    }))
    tree.write(work / "AndroidManifest.xml", encoding="utf-8")


def _verify(apk, config, root, work):
    package = config["application_id"]
    identity = (f"package: name='{package}' versionCode='{config['version_code']}' "
                f"versionName='{config['version_name']}'")
    info = subprocess.check_output([AAPT, "dump", "badging", apk], text=True)
    launch = re.search(r"^launchable-activity: name='([^']+)'", info, re.M)
    if (not info.startswith(identity)
            or f"minSdkVersion:'{config['min_sdk']}'" not in info.splitlines()
            or f"targetSdkVersion:'{config['target_sdk']}'" not in info.splitlines()):
        raise RuntimeError("安装包的包名、版本或 SDK 与 game.toml 不符")
    if not launch or not (work / "classes" / (launch[1].replace(".", "/") + ".class")).is_file():
        raise RuntimeError("启动 Activity 与编译出的类不匹配")
    permissions = subprocess.check_output([AAPT, "dump", "permissions", apk], text=True)
    if permissions.strip() != f"package: {package}":
        raise RuntimeError(f"安装包声明了额外权限，{permissions}")
    with zipfile.ZipFile(apk) as archive, apk.open("rb") as stream:
        entries = set(archive.namelist())
        assets = {p.relative_to(root).as_posix() for p in (root / "assets").rglob("*")
                  if p.is_file() and not p.name.startswith(".")}
        required = {"AndroidManifest.xml", "resources.arsc", "classes.dex", "assets/index.html"}
        if (not required <= entries or archive.testzip()
                or {e for e in entries if e.startswith("assets/")} != assets
                or archive.getinfo("resources.arsc").compress_type != zipfile.ZIP_STORED):
            raise RuntimeError("APK 缺失必要文件、资源有误或 ZIP 损坏")
        for name in assets | {"classes.dex"}:
            original = (work / name) if name == "classes.dex" else root / name
            if archive.read(name) != original.read_bytes():
                raise RuntimeError(f"APK 文件内容与本次构建不符，{name}")
        # ZIP local header: 26 fixed bytes, then the filename and extra-field lengths.
        for entry in archive.infolist():
            if entry.compress_type == zipfile.ZIP_STORED:
                stream.seek(entry.header_offset + 26)
                lengths = struct.unpack("<HH", stream.read(4))
                if (stream.tell() + sum(lengths)) % 4:
                    raise RuntimeError(f"APK 资源没有按 4 字节对齐，{entry.filename}")
    print(f"{identity}，无权限，DEX 和 {len(assets)} 份游戏文件校验通过")


def build(root: Path, meta: dict, out: Path) -> Path:
    """Publish a validated APK atomically, preserving the previous build on error."""
    if missing := doctor():
        raise RuntimeError(f"请先运行 python3 tools/bootstrap.py，缺少 {', '.join(missing)}")
    game, config = meta["id"], meta["android"]
    if not re.fullmatch(r"[a-z][a-z0-9_-]*", game):
        raise RuntimeError(f"游戏 ID 无效，{game}")
    result = out / f"{game}-dev.apk"
    with tempfile.TemporaryDirectory(dir=out) as temp:
        work = Path(temp)
        classes = work / "classes"
        unsigned, signed = work / "unsigned.apk", work / "signed.apk"
        _manifest(root, work, config)
        subprocess.run([AAPT, "compile", "--dir", root / "res", "-o", work / "res.zip"], check=True)
        subprocess.run([AAPT, "link", "-o", unsigned, "-I", FRAMEWORK, "--manifest",
                        work / "AndroidManifest.xml", "-A", root / "assets", work / "res.zip"], check=True)
        subprocess.run([BIN / "javac", "--release", "8", "-encoding", "UTF-8", "-cp", FRAMEWORK,
                        "-d", classes, *sorted((root / "src").rglob("*.java"))], check=True)
        subprocess.run([BIN / "java", "-cp", D8, "com.android.tools.r8.D8", "--lib", FRAMEWORK,
                        "--min-api", str(config["min_sdk"]), "--output", work,
                        *sorted(classes.rglob("*.class"))], check=True)
        with zipfile.ZipFile(unsigned, "a", zipfile.ZIP_DEFLATED) as apk:
            apk.write(work / "classes.dex", "classes.dex")
        key, password = _dev_key(game, result)
        subprocess.run([BIN / "java", "-cp", APKSIG, SIGNER, key, "dev", unsigned, signed],
                       check=True, env=dict(os.environ, ARCADE_KEY_PASS=password))
        _verify(signed, config, root, work)
        signed.replace(result)
    return result
