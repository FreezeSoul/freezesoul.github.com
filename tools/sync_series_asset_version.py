"""重算系列单元的 assetVersion 并同步到所有页面。

规则：assetVersion = sha256(style.css)[:6] + sha256(site.js)[:6]
（与媒体工作区导出工具的算法一致，改过 CSS/JS 后必须跟着变，
否则浏览器会继续用旧缓存。）

用法：python -I tools/sync_series_asset_version.py
"""
import hashlib
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS = os.path.join(ROOT, "series", "assets")
SERIES = os.path.join(ROOT, "series")


def asset_version():
    def head6(name):
        with open(os.path.join(ASSETS, name), "rb") as fh:
            return hashlib.sha256(fh.read()).hexdigest()[:6]
    return head6("style.css") + head6("site.js")


def pages():
    for dirpath, _dirs, files in os.walk(SERIES):
        for name in files:
            if name.endswith(".html"):
                yield os.path.join(dirpath, name)


def main():
    target = asset_version()
    pattern = re.compile(r"assetVersion\":\"([a-f0-9]+)\"")

    current = set()
    for path in pages():
        with open(path, encoding="utf-8") as fh:
            html = fh.read()
        found = pattern.findall(html)
        if found:
            current.update(found)

    if not current:
        print("找不到 assetVersion 字段", file=sys.stderr)
        return 1
    if len(current) > 1:
        print("各页面版本号不一致：", current, file=sys.stderr)
        return 1

    old = current.pop()
    if old == target:
        print(f"assetVersion 已是最新：{target}")
        return 0

    for path in pages():
        with open(path, encoding="utf-8") as fh:
            html = fh.read()
        if old not in html:
            continue
        with open(path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(html.replace(old, target))
        print("  更新", os.path.relpath(path, ROOT).replace("\\", "/"))

    print(f"assetVersion: {old} -> {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
