"""Prepare the pinned, project-local APK build tools on Apple silicon."""
import hashlib
import os
import platform
import subprocess
import sys
import tarfile
import tempfile
import zipfile
from pathlib import Path

CACHE = Path.home() / "Library/Caches/android-arcade"
MAVEN = CACHE / "maven"
JAVA_HOME = CACHE / "jdk-17/Contents/Home"
JDK = "jdk-17.0.21.1+2"
JDK_URL = (
    "https://github.com/adoptium/temurin17-binaries/releases/download/"
    "jdk-17.0.21.1%2B2/OpenJDK17U-jdk_aarch64_mac_hotspot_17.0.21.1_2.tar.gz"
)
JDK_SHA = "2a88ccb044a8fb00957be93245da6357c11b55717511509d147cbcc5d93b2109"
GOOGLE = "https://dl.google.com/dl/android/maven2/com/android/tools/"
AAPT = "aapt2-8.6.1-11315950-osx.jar"
JARS = {
    GOOGLE + "build/aapt2/8.6.1-11315950/" + AAPT:
        "3efea26673d50fc3f2df69bb17f0cdc29967ce7b0865d208485292d1153a07e3",
    GOOGLE + "build/apksig/8.6.1/apksig-8.6.1.jar":
        "c070ed1394629d74641aa0906f60b2ffa1ee77e6366a1f93437f59717b1aeb89",
    GOOGLE + "r8/8.6.27/r8-8.6.27.jar":
        "9007144728d47b5f11338c9292d5b74899b6579ad9ddc6942d419e3600c3d6d7",
    "https://repo.maven.apache.org/maven2/org/robolectric/android-all/"
    "15-robolectric-12650502/android-all-15-robolectric-12650502.jar":
        "6c0670454f6fcee9f1b17aa393e81d71bf26e7e6ae7c5777ed3924b062191d5b",
}


def matches(path, digest):
    if not path.is_file():
        return False
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest() == digest


def fetch(url, target, digest):
    if matches(target, digest):
        return
    part = target.with_name(target.name + ".part")
    if part.is_symlink():
        raise SystemExit(f"下载路径是符号链接，已停止写入 {part}")
    if not matches(part, digest):
        print(f"下载 {target.name}，中断后重新运行本命令即可续传", flush=True)
        subprocess.run([
            "/usr/bin/curl", "-q", "-fsSL", "--proto", "=https",
            "--connect-timeout", "20", "--speed-limit", "1024", "--speed-time", "90",
            "--continue-at", "-", "--output", str(part), url,
        ], check=True)
    if not matches(part, digest):
        part.unlink()
        raise SystemExit(f"{target.name} 的 SHA-256 校验失败，已丢弃本次下载")
    part.replace(target)


def install_java():
    release = JAVA_HOME / "release"
    if (release.is_file() and f'JAVA_RUNTIME_VERSION="{JDK[4:]}"' in release.read_text()
            and all(os.access(JAVA_HOME / "bin" / name, os.X_OK)
                    for name in ("java", "javac", "keytool"))):
        return
    dest = CACHE / "jdk-17"
    if dest.exists() or dest.is_symlink():
        raise SystemExit(f"发现其他版本或不完整的 JDK，请先将 {dest} 移出缓存再重试")
    archive = CACHE / "jdk.tar.gz"
    fetch(JDK_URL, archive, JDK_SHA)
    with tempfile.TemporaryDirectory(dir=CACHE) as staging:
        with tarfile.open(archive, "r:gz") as bundle:
            bundle.extractall(staging, filter="data")
        (Path(staging) / JDK).rename(dest)


def main():
    if (platform.system(), platform.machine()) != ("Darwin", "arm64"):
        raise SystemExit("此脚本仅安装 macOS arm64 工具链")
    if sys.version_info < (3, 11) or not hasattr(tarfile, "data_filter"):
        raise SystemExit("请使用带 tarfile.data_filter 的 Python 3.11.4 或更新版本")
    MAVEN.mkdir(parents=True, exist_ok=True)
    install_java()
    for url, digest in JARS.items():
        fetch(url, MAVEN / url.rsplit("/", 1)[1], digest)
    # Extract only the executable from the verified archive.
    exe = MAVEN / "aapt2"
    with zipfile.ZipFile(MAVEN / AAPT) as package:
        binary = package.read("aapt2")
    if not matches(exe, hashlib.sha256(binary).hexdigest()) or not os.access(exe, os.X_OK):
        with tempfile.TemporaryDirectory(dir=MAVEN) as staging:
            tmp = Path(staging) / "aapt2"
            tmp.write_bytes(binary)
            tmp.chmod(0o755)
            tmp.replace(exe)
    subprocess.run([JAVA_HOME / "bin/javac", "-version"], check=True)
    subprocess.run([exe, "version"], check=True)
    print(f"Android Arcade 构建工具已就绪，缓存位于 {CACHE}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.CalledProcessError, tarfile.TarError, zipfile.BadZipFile) as error:
        sys.exit(f"构建工具准备失败，{error}")
