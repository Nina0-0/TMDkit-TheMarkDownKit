import ctypes
import http.server
import json
import mimetypes
import os
import re
import socket
import socketserver
import subprocess
import sys
import tempfile
import threading
import urllib.parse

PORT = 18420
HOST = "127.0.0.1"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_DIR = os.path.dirname(BASE_DIR)
CLIP_CACHE_DIR = os.path.join(tempfile.gettempdir(), "TMDkit-ClipCache")
CREATE_NO_WINDOW = 0x08000000 if os.name == "nt" else 0


def run_tk_dialog(code: str, env_extra: dict | None = None) -> dict:
    """在独立子进程中弹出原生 Windows HiDPI 文件/目录选择器，避免多线程 Tcl 冲突且绝不闪黑框。"""
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    if env_extra:
        env.update(env_extra)
    proc = subprocess.run(
        [sys.executable, "-c", code],
        capture_output=True,
        text=True,
        encoding="utf-8",
        env=env,
        creationflags=CREATE_NO_WINDOW,
    )
    out = (proc.stdout or "").strip()
    if not out:
        return {"ok": False, "error": (proc.stderr or "dialog failed").strip()}
    try:
        return json.loads(out)
    except json.JSONDecodeError:
        return {"ok": False, "error": out}


def pick_open_file() -> dict:
    script = r"""
import ctypes, json, os, tkinter as tk
from tkinter import filedialog
try:
    ctypes.windll.shcore.SetProcessDpiAwareness(1)
except Exception:
    pass
root = tk.Tk()
root.withdraw()
root.attributes("-topmost", True)
path = filedialog.askopenfilename(
    title="打开 Markdown 文档",
    filetypes=[("Markdown 文档", "*.md *.markdown *.txt"), ("所有文件", "*.*")]
)
root.destroy()
if not path:
    print(json.dumps({"ok": True, "canceled": True}, ensure_ascii=False))
else:
    norm = os.path.normpath(path)
    print(json.dumps({"ok": True, "canceled": False, "path": norm}, ensure_ascii=False))
"""
    res = run_tk_dialog(script)
    if not res.get("ok") or res.get("canceled"):
        return res
    path = res["path"]
    return read_local_file(path)


def pick_save_file(suggested_name: str) -> dict:
    script = r"""
import ctypes, json, os, tkinter as tk
from tkinter import filedialog
try:
    ctypes.windll.shcore.SetProcessDpiAwareness(1)
except Exception:
    pass
root = tk.Tk()
root.withdraw()
root.attributes("-topmost", True)
suggested = os.environ.get("TMD_SUGGESTED_NAME", "未命名文档.md")
path = filedialog.asksaveasfilename(
    title="保存 Markdown 文档",
    initialfile=suggested,
    defaultextension=".md",
    filetypes=[("Markdown 文档", "*.md"), ("文本文件", "*.txt"), ("所有文件", "*.*")]
)
root.destroy()
if not path:
    print(json.dumps({"ok": True, "canceled": True}, ensure_ascii=False))
else:
    norm = os.path.normpath(path)
    print(json.dumps({"ok": True, "canceled": False, "path": norm}, ensure_ascii=False))
"""
    return run_tk_dialog(script, {"TMD_SUGGESTED_NAME": suggested_name or "未命名文档.md"})


def pick_folder() -> dict:
    script = r"""
import ctypes, json, os, tkinter as tk
from tkinter import filedialog
try:
    ctypes.windll.shcore.SetProcessDpiAwareness(1)
except Exception:
    pass
root = tk.Tk()
root.withdraw()
root.attributes("-topmost", True)
path = filedialog.askdirectory(title="选择本地文档文件夹")
root.destroy()
if not path:
    print(json.dumps({"ok": True, "canceled": True}, ensure_ascii=False))
else:
    norm = os.path.normpath(path)
    print(json.dumps({"ok": True, "canceled": False, "folderPath": norm}, ensure_ascii=False))
"""
    res = run_tk_dialog(script)
    if not res.get("ok") or res.get("canceled"):
        return res
    return scan_local_folder(res["folderPath"])


def scan_local_folder(folder_path: str) -> dict:
    norm_root = os.path.normpath(folder_path)
    if not os.path.isdir(norm_root):
        return {"ok": False, "error": "目录不存在"}
    files = []
    max_depth = 4
    root_sep_count = norm_root.rstrip("\\/").count(os.sep)
    for current_dir, dirnames, filenames in os.walk(norm_root):
        depth = current_dir.rstrip("\\/").count(os.sep) - root_sep_count
        dirnames[:] = [d for d in dirnames if not d.startswith(".") and d != "node_modules"]
        if depth >= max_depth:
            dirnames[:] = []
        for fn in filenames:
            if re.search(r"\.(md|markdown|txt)$", fn, re.IGNORECASE):
                full_p = os.path.normpath(os.path.join(current_dir, fn))
                rel_p = os.path.relpath(full_p, norm_root).replace("\\", "/")
                try:
                    mtime = int(os.path.getmtime(full_p) * 1000)
                    ctime = int(os.path.getctime(full_p) * 1000)
                except OSError:
                    mtime = 0
                    ctime = 0
                files.append({"path": full_p, "name": fn, "relativePath": rel_p, "mtime": mtime, "ctime": ctime})
    files.sort(key=lambda item: item["relativePath"].lower())
    return {
        "ok": True,
        "canceled": False,
        "folderPath": norm_root,
        "folderName": os.path.basename(norm_root) or norm_root,
        "files": files,
    }


def read_local_file(path: str) -> dict:
    norm = os.path.normpath(path)
    if not os.path.isfile(norm):
        return {"ok": False, "error": "文件不存在或已被移动"}
    for enc in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            with open(norm, "r", encoding=enc) as f:
                content = f.read()
            return {
                "ok": True,
                "canceled": False,
                "path": norm,
                "name": os.path.basename(norm),
                "content": content,
                "mtime": int(os.path.getmtime(norm) * 1000),
                "ctime": int(os.path.getctime(norm) * 1000),
            }
        except UnicodeDecodeError:
            continue
        except OSError as e:
            return {"ok": False, "error": str(e)}
    return {"ok": False, "error": "无法识别文件文本编码"}


def write_local_file(path: str, content: str) -> dict:
    norm = os.path.normpath(path)
    try:
        parent = os.path.dirname(norm)
        if parent and not os.path.exists(parent):
            os.makedirs(parent, exist_ok=True)
        with open(norm, "w", encoding="utf-8", newline="\n") as f:
            f.write(content)
        return {"ok": True, "path": norm, "name": os.path.basename(norm)}
    except OSError as e:
        return {"ok": False, "error": str(e)}


def copy_file_object_to_clipboard(path: str | None, name: str | None, content: str | None) -> dict:
    """将真实文件对象写入 Windows 系统剪贴板（CF_HDROP），可直接 Ctrl+V 发送给微信/网页/其他软件。"""
    target_path = None
    if path and os.path.isfile(path):
        target_path = os.path.normpath(path)
    else:
        os.makedirs(CLIP_CACHE_DIR, exist_ok=True)
        safe_name = re.sub(r'[<>:"/\\|?*]', "_", (name or "未命名文稿.md").strip()) or "未命名文稿.md"
        if not re.search(r"\.(md|markdown|txt)$", safe_name, re.IGNORECASE):
            safe_name += ".md"
        target_path = os.path.normpath(os.path.join(CLIP_CACHE_DIR, safe_name))
        with open(target_path, "w", encoding="utf-8", newline="\n") as f:
            f.write(content or "")

    ps_script = (
        "Add-Type -AssemblyName System.Windows.Forms; "
        "$col = New-Object System.Collections.Specialized.StringCollection; "
        "$col.Add($env:TMD_CLIP_PATH) | Out-Null; "
        "[System.Windows.Forms.Clipboard]::SetFileDropList($col)"
    )
    env = os.environ.copy()
    env["TMD_CLIP_PATH"] = target_path
    proc = subprocess.run(
        ["powershell", "-STA", "-NoProfile", "-Command", ps_script],
        capture_output=True,
        text=True,
        encoding="utf-8",
        env=env,
        creationflags=CREATE_NO_WINDOW,
    )
    if proc.returncode != 0:
        return {"ok": False, "error": (proc.stderr or "复制文件到剪贴板失败").strip()}
    return {"ok": True, "path": target_path, "name": os.path.basename(target_path)}


def reveal_in_explorer(path: str) -> dict:
    norm = os.path.normpath(path)
    if not os.path.exists(norm):
        return {"ok": False, "error": "文件不存在或已被移动"}
    subprocess.Popen(
        ["explorer.exe", f"/select,{norm}"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return {"ok": True}


class WorkbenchHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def send_json(self, payload: dict, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path == "/api/ping":
            self.send_json({"ok": True, "app": "TMDkit"})
            return
        if parsed.path == "/api/readme":
            readme_path = os.path.join(REPO_DIR, "README.md")
            if os.path.isfile(readme_path):
                self.send_json(read_local_file(readme_path))
            else:
                self.send_json({"ok": False, "error": "README.md 不存在"}, status=404)
            return
        if parsed.path == "/api/local-image":
            params = urllib.parse.parse_qs(parsed.query)
            base_file = (params.get("base") or [""])[0]
            img_src = (params.get("src") or [""])[0]
            self.serve_local_image(base_file, img_src)
            return
        super().do_GET()

    def serve_local_image(self, base_file: str, img_src: str):
        if not img_src:
            self.send_error(404)
            return
        raw = urllib.parse.unquote(img_src).strip()
        if (
            (raw.startswith('"') and raw.endswith('"'))
            or (raw.startswith("'") and raw.endswith("'"))
            or (raw.startswith("<") and raw.endswith(">"))
        ):
            raw = raw[1:-1].strip()
        if raw.lower().startswith("file://"):
            parsed_uri = urllib.parse.urlsplit(raw)
            uri_path = urllib.parse.unquote(parsed_uri.path)
            if os.name == "nt" and re.match(r"^/[A-Za-z]:", uri_path):
                uri_path = uri_path[1:]
            raw = uri_path

        src_clean = raw.replace("/", os.sep)
        if os.path.isabs(src_clean):
            target = os.path.normpath(src_clean)
        elif base_file:
            base_dir = os.path.dirname(os.path.normpath(base_file))
            target = os.path.normpath(os.path.join(base_dir, src_clean))
        else:
            self.send_error(404)
            return

        allowed_exts = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".bmp", ".ico", ".avif"}
        ext = os.path.splitext(target)[1].lower()
        if ext not in allowed_exts or not os.path.isfile(target):
            self.send_error(404)
            return

        mime, _ = mimetypes.guess_type(target)
        if not mime:
            mime = "application/octet-stream"
        try:
            with open(target, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except OSError:
            self.send_error(404)

    def do_POST(self):
        data = self.read_json_body()
        if self.path == "/api/pick-file":
            self.send_json(pick_open_file())
        elif self.path == "/api/pick-folder":
            self.send_json(pick_folder())
        elif self.path == "/api/scan-folder":
            self.send_json(scan_local_folder(data.get("folderPath", "")))
        elif self.path == "/api/read-file":
            self.send_json(read_local_file(data.get("path", "")))
        elif self.path == "/api/write-file":
            self.send_json(write_local_file(data.get("path", ""), data.get("content", "")))
        elif self.path == "/api/save-as":
            pick = pick_save_file(data.get("suggestedName", "未命名文档.md"))
            if not pick.get("ok") or pick.get("canceled"):
                self.send_json(pick)
            else:
                self.send_json(write_local_file(pick["path"], data.get("content", "")))
        elif self.path == "/api/copy-file":
            self.send_json(
                copy_file_object_to_clipboard(
                    data.get("path"), data.get("name"), data.get("content")
                )
            )
        elif self.path == "/api/reveal-file":
            self.send_json(reveal_in_explorer(data.get("path", "")))
        else:
            self.send_json({"ok": False, "error": "未知接口"}, status=404)


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def is_server_running() -> bool:
    try:
        with socket.create_connection((HOST, PORT), timeout=0.35):
            return True
    except OSError:
        return False


def find_browser() -> str | None:
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for path in candidates:
        if os.path.exists(path):
            return path
    return None


def open_app_window():
    url = f"http://{HOST}:{PORT}/"
    browser = find_browser()
    if browser:
        try:
            subprocess.Popen(
                [browser, f"--app={url}", "--window-size=1280,840"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            return
        except OSError:
            pass
    import webbrowser
    webbrowser.open(url)


def main():
    no_open = "--no-open" in sys.argv
    if is_server_running():
        if not no_open:
            open_app_window()
        return

    server = ReusableTCPServer((HOST, PORT), WorkbenchHandler)
    if not no_open:
        threading.Timer(0.25, open_app_window).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
