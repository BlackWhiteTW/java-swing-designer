"""Check packaged editions with Python 3, without extracting VSIX content."""
import json
import re
import sys
import zipfile
from pathlib import Path

def verify(filename, enhanced):
    with zipfile.ZipFile(filename) as archive:
        paths = archive.namelist()
        assert not archive.testzip() and len(paths) == len(set(paths))
        files = {name[10:]: archive.read(name) for name in paths if name.startswith("extension/")}
        manifest = json.loads(files["package.json"])
        assert not manifest.get("dependencies") and not manifest.get("devDependencies")
        assert not manifest["contributes"].get("configuration")
        assert manifest["main"] == ("./enhanced/extension.js" if enhanced else "./src/extension.js")
        assert ("Enhanced" if enhanced else "Standard") in manifest["displayName"]
        assert all(not re.search(r"\.(jar|vec|gz|bin|onnx|mdb|accdb|class|sqlite)$|node_modules/", key, re.I) for key in paths)
        assert all(not re.search(r"(^/|\.\./)", key) for key in paths)
        assert {p for p in files if p.startswith("enhanced/")} == (
            {"enhanced/extension.js", "enhanced/engine.js"} if enhanced else set())
        assert {k.lower() for k in files} == {"package.json", *(p.lower() for p in manifest["files"])}
        for key, data in files.items():
            if not enhanced:
                assert not re.search(r"本機 AI|詞向量|fastText|\.vec\.gz|enhanced/|embedding|語意搜尋", data.decode(), re.I), key
            if key.endswith((".js",".html")):
                assert not re.search(rb"fetch\(|XMLHttpRequest|child_process|node:https?|new WebSocket", data), key
            if key.endswith(".html"):
                assert b"connect-src 'none'" in data and b"script-src 'nonce-" in data, key
        assert {"media/api.js","media/knowledge.js"}.issubset(files)
        print(Path(filename).name, manifest["displayName"], len(paths), "entries OK")
        return files, manifest

standard, a = verify(sys.argv[1], False)
enhanced, b = verify(sys.argv[2], True)
assert a["name"] == "java-swing-designer-standard" and b["name"] == "java-swing-designer-enhanced"
assert a["publisher"] == b["publisher"] == "BlackWhiteTW"
assert all(a[k] == b[k] for k in ("version", "contributes"))
assert all(standard[k] == enhanced[k] for k in standard if k not in ("readme.md", "package.json"))
print("Shared runtime files are identical. Only Enhanced includes local inference.")
