"""检查系列单元内部链接与锚点是否都能解析到实际文件/标题。"""
import os
import re
import sys
from urllib.parse import urlparse, unquote

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SERIES = os.path.join(ROOT, "series")

ID_RE = re.compile(r'id="([^"]+)"')
HREF_RE = re.compile(r'href="([^"]+)"')
SRC_RE = re.compile(r'src="([^"]+)"')


def anchors_of(html_path):
    with open(html_path, encoding="utf-8") as fh:
        return set(ID_RE.findall(fh.read()))


problems = []
checked = 0

for dirpath, _dirs, files in os.walk(SERIES):
    for name in files:
        if not name.endswith(".html"):
            continue
        page = os.path.join(dirpath, name)
        rel = os.path.relpath(page, ROOT).replace("\\", "/")
        with open(page, encoding="utf-8") as fh:
            html = fh.read()

        for attr, regex in (("href", HREF_RE), ("src", SRC_RE)):
            for raw in regex.findall(html):
                if raw.startswith(("http://", "https://", "mailto:", "#", "data:")):
                    if raw.startswith("#"):
                        if raw[1:] not in anchors_of(page):
                            problems.append(f"{rel}: 同页锚点不存在 {raw}")
                    continue
                target = unquote(urlparse(raw).path)
                if not target:
                    continue
                if target.endswith("/"):
                    target += "index.html"
                resolved = os.path.normpath(os.path.join(os.path.dirname(page), target))
                checked += 1
                if not os.path.exists(resolved):
                    problems.append(f"{rel}: 目标不存在 {raw} -> {resolved}")
                    continue
                if raw.endswith(".html") or target.endswith("index.html"):
                    frag = urlparse(raw).fragment
                    if frag and resolved.endswith(".html"):
                        if frag not in anchors_of(resolved):
                            problems.append(f"{rel}: 跨页锚点不存在 {raw}")

print(f"检查了 {checked} 条内部链接")
if problems:
    print("发现问题：")
    for p in problems:
        print("  -", p)
    sys.exit(1)
print("全部通过")
