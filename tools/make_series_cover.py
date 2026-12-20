"""生成系列的分享卡片图（og:image）。

1200x630，深色底，用系列自身的视觉语言（青色 + 琥珀色双环），
右侧画一对相切的双环，左侧是系列名与说明，底部一行七期主题标签。

这张图只用作 og:image（微信、抖音、Twitter 等的链接预览卡片），
页面本身不用它——页面上系列首页的标题与双环标记是活的 HTML。

新增或更新期数时，要改三处：
  1) 左上小字里的期数；
  2) 底部 topics 列表（每期一个主题标签，按期序）；
  3) 页面上 series/ai-native-software/index.html 里的 kicker 与 meta description。
改完直接 python -I tools/make_series_cover.py 重新生成 series/ai-native-software/cover.png。
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "series", "ai-native-software", "cover.png")

W, H = 1200, 630
BG = (13, 15, 18)
SURFACE = (18, 21, 26)
TEXT = (241, 242, 244)
TEXT2 = (164, 171, 183)
TEXT3 = (129, 137, 149)
ACCENT = (183, 200, 242)
AMBER = (214, 164, 65)

REG = "C:/Windows/Fonts/msyh.ttc"
BOLD = "C:/Windows/Fonts/msyhbd.ttc"


def font(path, size, index=0):
    return ImageFont.truetype(path, size, index=index)


def spaced(draw, xy, text, fnt, fill, spacing=0):
    """逐字绘制，实现字间距（中文标题里混排拉丁字符时更稳）。"""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += draw.textlength(ch, font=fnt) + spacing
    return x


def main():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # 背景：左上角一团极淡的青色辉光，右侧一枚暖色辉光，避免大面积死黑
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-260, -340, 620, 420], fill=70)
    gd.ellipse([820, 120, 1420, 720], fill=34)
    glow = glow.filter(ImageFilter.GaussianBlur(190))
    img = Image.composite(Image.new("RGB", (W, H), (26, 34, 48)), img, glow)
    d = ImageDraw.Draw(img)

    # ── 右侧双环：运行闭环与演进闭环相切 ──────────────────────────
    r = 100
    ax, ay = 962, 296
    bx, by = 1064, 296
    d.ellipse([ax - r, ay - r, ax + r, ay + r], outline=(50, 62, 82), width=3)
    d.ellipse([bx - r, by - r, bx + r, by + r], outline=(46, 72, 102), width=3)
    # 两环各挑一段高亮弧：一段青、一段琥珀
    d.arc([ax - r, ay - r, ax + r, ay + r], start=176, end=268, fill=ACCENT, width=5)
    d.arc([bx - r, by - r, bx + r, by + r], start=4, end=96, fill=AMBER, width=5)
    # 环上流动的粒子
    for cx0, cy0, rad, ang, col, rr in (
            (ax, ay, r, 200, ACCENT, 5), (ax, ay, r, 250, ACCENT, 3),
            (bx, by, r, 30, AMBER, 5), (bx, by, r, 80, AMBER, 3),
            (ax, ay, r, 132, (86, 104, 138), 4)):
        a = math.radians(ang)
        x, y = cx0 + rad * math.cos(a), cy0 + rad * math.sin(a)
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col)
    d.text((ax - 26, ay - 15), "运行", font=font(REG, 21), fill=TEXT2)
    d.text((bx - 26, by - 15), "演进", font=font(REG, 21), fill=TEXT2)

    # ── 左侧：系列名 ───────────────────────────────────────────────
    d.text((90, 76), "FSIO'S CODE MATRIX", font=font(REG, 19), fill=TEXT3)
    d.text((90, 108), "系列 · 7 期", font=font(REG, 19), fill=TEXT3)

    f_title = font(BOLD, 62)
    x = 90
    x = spaced(d, (x, 178), "AI 原生软件", f_title, TEXT, 2)
    x = spaced(d, (x, 178), "：", f_title, TEXT3, 2)
    spaced(d, (x, 178), "架构与演进", f_title, ACCENT, 2)

    d.rectangle([90, 284, 208, 289], fill=ACCENT)

    d.text((90, 326), "从业务本体与可控性，到动态编排、", font=font(REG, 27), fill=TEXT2)
    d.text((90, 368), "能力演进与企业智能层。", font=font(REG, 27), fill=TEXT2)

    # ── 底部：七期主题，串成一条线 ────────────────────────────────
    d.line([(90, 486), (1110, 486)], fill=(30, 36, 46), width=2)
    topics = ["架构总论", "知识与语义", "安全与治理",
              "执行编排", "交互形态", "能力演进", "智能层"]
    f_topic = font(REG, 20)
    f_num = font(REG, 20)
    x = 90
    for i, t in enumerate(topics, 1):
        num = "%02d" % i
        d.text((x, 516), num, font=f_num, fill=ACCENT)
        x += d.textlength(num, font=f_num) + 10
        d.text((x, 516), t, font=f_topic, fill=TEXT2)
        x += d.textlength(t, font=f_topic) + 30

    d.text((90, 572), "www.diginfo.me/series/ai-native-software/", font=font(REG, 18), fill=TEXT3)

    img.save(OUT, optimize=True)
    print("written", OUT, img.size)


if __name__ == "__main__":
    main()
