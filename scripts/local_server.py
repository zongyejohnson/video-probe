#!/usr/bin/env python3
"""
卷毛 · 视频探针 本地零依赖预览与中转服务。
- 静态托管仓库根目录（支持 ES Modules 与 PWA 资源）
- 提供 /api/proxy：
  - GET  ?url=... : 小红书标清直链解析（同线上腾讯云 SCF）
  - POST          : 无状态转发 SnapAny OpenAPI 视频解析请求
"""

import argparse
import functools
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SNAPANY_ENDPOINT = "https://api-cn.snapany.com/openapi/v1/extract/post"
XHS_UA = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
    "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
)
ALLOWED_XHS_HOSTS = ("xhslink.cn", "xhslink.com", "xiaohongshu.com")


def is_allowed_xhs_url(raw: str) -> bool:
    try:
        u = urllib.parse.urlparse(raw)
        if u.scheme not in ("http", "https"):
            return False
        host = u.hostname.lower() if u.hostname else ""
        return any(host == d or host.endswith(f".{d}") for d in ALLOWED_XHS_HOSTS)
    except Exception:
        return False


def extract_xhs_sd(html: str):
    title = ""
    t_match = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    if t_match:
        title = re.sub(r"\s*-\s*小红书\s*$", "", t_match.group(1)).strip()

    sd_raw = ""
    state_match = re.search(r"window\.__INITIAL_STATE__\s*=\s*(\{.*?\})\s*</script>", html, re.S)
    if state_match:
        try:
            state = json.loads(re.sub(r":\s*undefined\b", ": null", state_match.group(1)))
            note_data = (state.get("noteData") or {}).get("data", {}).get("noteData") or {}
            if not note_data and isinstance((state.get("note") or {}).get("noteDetailMap"), dict):
                first_note = next(iter(state["note"]["noteDetailMap"].values()), {})
                note_data = first_note.get("note") or {}
            if isinstance(note_data.get("title"), str) and note_data["title"].strip():
                title = note_data["title"].strip()
            stream = ((note_data.get("video") or {}).get("media") or {}).get("stream") or {}
            sd_raw = (stream.get("h264") or [{}])[0].get("masterUrl") or (stream.get("h265") or [{}])[0].get("masterUrl") or ""
        except Exception:
            pass

    if not sd_raw:
        m = re.search(r"https?:\\?/\\?/sns-video-[a-z0-9-]+\.xhscdn\.com/stream/[^\"'\\\s<>]+", html)
        if m:
            sd_raw = m.group(0)
    if not sd_raw:
        return None

    cleaned = sd_raw.replace("\\u002F", "/").replace("\\/", "/").strip()
    parsed = urllib.parse.urlparse(cleaned)
    if "/stream/" not in parsed.path:
        return None
    return {"sdUrl": f"https://sns-video-bd.xhscdn.com{parsed.path}", "title": title}


class ProbeHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status: int, payload: dict):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/proxy":
            qs = urllib.parse.parse_qs(parsed.query)
            target = (qs.get("url") or [""])[0].strip()
            if not target or not is_allowed_xhs_url(target):
                self._send_json(400, {"ok": False, "error": "仅支持小红书链接"})
                return
            try:
                req = urllib.request.Request(target, headers={"User-Agent": XHS_UA}, method="GET")
                with urllib.request.urlopen(req, timeout=12) as resp:
                    html = resp.read().decode("utf-8", errors="replace")
                res = extract_xhs_sd(html)
                if not res:
                    self._send_json(404, {"ok": False, "error": "未在页面中找到标清视频流"})
                    return
                self._send_json(200, {"ok": True, **res})
            except Exception as e:
                self._send_json(502, {"ok": False, "error": str(e)})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/proxy":
            self._send_json(404, {"ok": False, "error": "Not Found"})
            return

        auth = (self.headers.get("Authorization") or "").strip()
        if not re.match(r"^Bearer\s+sk_snapany_[A-Za-z0-9_-]{8,}$", auth):
            self._send_json(401, {"ok": False, "error": "请提供有效的 SnapAny API Key（以 sk_snapany_ 开头）"})
            return

        length = int(self.headers.get("Content-Length") or 0)
        raw_body = self.rfile.read(min(length, 65536))
        try:
            body = json.loads(raw_body.decode("utf-8"))
        except Exception:
            self._send_json(400, {"ok": False, "error": "请求体必须为 JSON"})
            return

        target_url = str(body.get("url") or "").strip()
        u = urllib.parse.urlparse(target_url)
        if u.scheme not in ("http", "https") or not u.netloc:
            self._send_json(400, {"ok": False, "error": "请提供有效的 http/https 视频链接"})
            return

        req = urllib.request.Request(
            SNAPANY_ENDPOINT,
            data=json.dumps({"url": target_url}).encode("utf-8"),
            headers={
                "Authorization": auth,
                "Content-Type": "application/json",
                "User-Agent": "video-probe-local/2.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="replace"))
                self._send_json(resp.status, data)
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            try:
                self._send_json(e.code, json.loads(err_body))
            except Exception:
                self._send_json(e.code, {"ok": False, "error": err_body[:200]})
        except Exception as e:
            self._send_json(502, {"ok": False, "error": f"连接解析服务失败: {e}"})


def main():
    parser = argparse.ArgumentParser(description="卷毛 · 视频探针 本地预览与代理服务")
    parser.add_argument("--host", default="127.0.0.1", help="监听地址（默认 127.0.0.1）")
    parser.add_argument("--port", type=int, default=8788, help="监听端口（默认 8788）")
    args = parser.parse_args()

    handler = functools.partial(ProbeHandler, directory=str(ROOT_DIR))
    server = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"卷毛 · 视频探针 本地服务已启动：http://{args.host}:{args.port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止。")


if __name__ == "__main__":
    main()
