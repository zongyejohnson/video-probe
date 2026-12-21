#!/usr/bin/env python3
"""
卷毛 · 视频探针：零依赖多平台无水印视频解析与下载脚本（基于 SnapAny OpenAPI）。
支持微信视频号、B站、小红书、抖音、快手及海外主流平台。
"""

import argparse
import getpass
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

SNAPANY_ENDPOINT = "https://api-cn.snapany.com/openapi/v1/extract/post"
DEFAULT_ENV_PATH = Path.home() / ".config" / "video-probe" / ".env"
URL_PATTERN = re.compile(r"https?://[^\s<>\"'（）()【】\[\]，。！？、]+")


def load_api_key() -> str:
    key = os.environ.get("SNAPANY_API_KEY", "").strip()
    if key:
        return key
    if DEFAULT_ENV_PATH.exists():
        for raw_line in DEFAULT_ENV_PATH.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "SNAPANY_API_KEY":
                cleaned = v.strip().strip('"').strip("'")
                if cleaned:
                    return cleaned
    raise RuntimeError(
        f"未找到 SNAPANY_API_KEY。请运行 `--configure` 配置，或写入 {DEFAULT_ENV_PATH}。"
    )


def save_api_key(key: str) -> None:
    cleaned = key.strip()
    if not re.match(r"^sk_snapany_[A-Za-z0-9_-]{8,}$", cleaned):
        raise ValueError("Key 格式不对，必须以 sk_snapany_ 开头。")
    DEFAULT_ENV_PATH.parent.mkdir(parents=True, exist_ok=True)
    os.chmod(DEFAULT_ENV_PATH.parent, 0o700)
    lines = []
    if DEFAULT_ENV_PATH.exists():
        lines = [
            l
            for l in DEFAULT_ENV_PATH.read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.strip().startswith("SNAPANY_API_KEY=")
        ]
    lines.append(f"SNAPANY_API_KEY={cleaned}")
    DEFAULT_ENV_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    os.chmod(DEFAULT_ENV_PATH, 0o600)


def extract_clean_url(raw_text: str) -> str:
    m = URL_PATTERN.search(raw_text or "")
    if not m:
        raise ValueError("未能从输入中识别出有效链接（需包含 http:// 或 https://）。")
    cleaned = m.group(0).rstrip(".,;:!?，。；：！？")
    parsed = urllib.parse.urlparse(cleaned)
    if "douyin.com" in (parsed.hostname or "").lower():
        qs = urllib.parse.parse_qs(parsed.query)
        modal_ids = qs.get("modal_id")
        if modal_ids and modal_ids[0].isdigit():
            return f"https://www.douyin.com/video/{modal_ids[0]}"
    return cleaned


def call_snapany(api_key: str, target_url: str) -> dict:
    req = urllib.request.Request(
        SNAPANY_ENDPOINT,
        data=json.dumps({"url": target_url}).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "video-probe-cli/2.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8", errors="replace"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"SnapAny 返回 HTTP {e.code}: {body[:300]}") from e


def sanitize_filename(name: str, ext: str = "mp4") -> str:
    safe = re.sub(r'[\\/:*?"<>|\r\n]+', "_", (name or "video")).strip()
    safe = re.sub(r"\s+", " ", safe)[:48].strip() or "video"
    return f"{safe}.{ext}"


def list_variants(payload: dict) -> list:
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    medias = data.get("medias") or []
    items = []
    for media in medias:
        if not isinstance(media, dict):
            continue
        mtype = str(media.get("media_type") or media.get("type") or "video").lower()
        variants = media.get("variants") or []
        if mtype == "video" and isinstance(variants, list) and variants:
            for v in variants:
                u = v.get("resource_url") or v.get("url") or media.get("resource_url")
                if u:
                    items.append({
                        "type": "video",
                        "label": str(v.get("quality_label") or v.get("label") or v.get("quality") or "default"),
                        "quality": int(v.get("quality") or 0),
                        "url": u,
                        "ext": v.get("video_ext") or v.get("ext") or "mp4",
                        "headers": v.get("headers") or media.get("headers") or {},
                    })
        else:
            u = media.get("resource_url") or media.get("url")
            if u:
                items.append({
                    "type": mtype,
                    "label": "default",
                    "quality": 9999 if mtype == "video" else 0,
                    "url": u,
                    "ext": "mp3" if mtype == "audio" else ("jpg" if mtype in ("image", "photo") else "mp4"),
                    "headers": media.get("headers") or {},
                })
    return items


def download_file(url: str, dest: Path, extra_headers: dict = None) -> int:
    hdrs = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"}
    if isinstance(extra_headers, dict):
        for k, v in extra_headers.items():
            if v is not None:
                hdrs[str(k)] = str(v)
    req = urllib.request.Request(url, headers=hdrs, method="GET")
    total = 0
    dest.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(req, timeout=60) as resp, open(dest, "wb") as f:
        while True:
            chunk = resp.read(1024 * 256)
            if not chunk:
                break
            f.write(chunk)
            total += len(chunk)
    return total


def main() -> int:
    parser = argparse.ArgumentParser(description="卷毛 · 视频探针 无水印视频下载脚本")
    parser.add_argument("input", nargs="?", help="视频分享链接或混合口令")
    parser.add_argument("--configure", action="store_true", help="隐藏输入并保存 SNAPANY_API_KEY")
    parser.add_argument("--info", action="store_true", help="仅解析并打印可用画质信息，不下载文件")
    parser.add_argument("--quality", default="", help="指定画质关键字（如 720p / 1080p / Normal / Original）")
    parser.add_argument("--out", default=".", help="下载保存目录（默认当前目录）")
    args = parser.parse_args()

    if args.configure:
        key = getpass.getpass("请输入 SnapAny Key（sk_snapany_ 开头，输入时不可见）：")
        try:
            save_api_key(key)
            print(f"已安全保存到 {DEFAULT_ENV_PATH}")
            return 0
        except Exception as e:
            print(f"保存失败：{e}", file=sys.stderr)
            return 1

    if not args.input:
        parser.print_help()
        return 1

    try:
        api_key = load_api_key()
        clean_url = extract_clean_url(args.input)
        res = call_snapany(api_key, clean_url)
    except Exception as e:
        print(f"错误：{e}", file=sys.stderr)
        return 1

    data = res.get("data") if isinstance(res.get("data"), dict) else res
    title = (data.get("title") or "").strip() or (data.get("text") or "").splitlines()[0].strip() if (data.get("title") or data.get("text")) else "video"
    items = list_variants(res)
    video_items = sorted([x for x in items if x["type"] == "video"], key=lambda x: x["quality"], reverse=True)

    print(f"标题：{title}")
    print(f"平台：{data.get('site', '未知')}")
    for i, it in enumerate(items, 1):
        print(f"  [{i}] {it['type']} | {it['label']} | .{it['ext']}")

    if args.info:
        return 0

    out_dir = Path(args.out).expanduser().resolve()
    if video_items:
        chosen = video_items[0]
        if args.quality:
            q_low = args.quality.lower()
            for v in video_items:
                if q_low in v["label"].lower():
                    chosen = v
                    break
        dest = out_dir / sanitize_filename(title, chosen["ext"])
        size = download_file(chosen["url"], dest, chosen.get("headers"))
        print(f"已下载：{dest}（{size / 1024 / 1024:.2f} MB）")
    else:
        img_items = [x for x in items if x["type"] in ("image", "photo")]
        for idx, img in enumerate(img_items, 1):
            dest = out_dir / sanitize_filename(f"{title}_{idx}", img["ext"])
            download_file(img["url"], dest, img.get("headers"))
            print(f"已保存图片：{dest}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
