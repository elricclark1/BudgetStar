"""
Nextcloud WebDAV integration service for BudgetStar.

Provides:
- Fernet symmetric encryption at rest for Nextcloud App Passwords
- SSRF-safe URL normalization & path traversal prevention
- WebDAV operations: test connection, ensure folder (MKCOL), list files (PROPFIND),
  upload file (PUT + oc:fileid lookup), and authenticated file download (GET)
"""

from __future__ import annotations

import ipaddress
import os
import posixpath
import re
import socket
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote, unquote, urlparse

import requests
from cryptography.fernet import Fernet, InvalidToken

MAX_UPLOAD_BYTES = 20 * 1024 * 1024  # 20 MB
MAX_DOWNLOAD_BYTES = 25 * 1024 * 1024  # 25 MB
DEFAULT_TIMEOUT = (8, 30)  # (connect, read) seconds
ENC_PREFIX = "enc::"

DAV_NS = "DAV:"
OC_NS = "http://owncloud.org/ns"
NC_NS = "http://nextcloud.org/ns"

PROPFIND_BODY = (
    '<?xml version="1.0" encoding="utf-8"?>'
    '<d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns" xmlns:nc="http://nextcloud.org/ns">'
    "<d:prop>"
    "<d:displayname/>"
    "<d:getcontentlength/>"
    "<d:getcontenttype/>"
    "<d:getlastmodified/>"
    "<d:resourcetype/>"
    "<oc:id/>"
    "<oc:fileid/>"
    "</d:prop>"
    "</d:propfind>"
)


class NextcloudError(Exception):
    """Raised for Nextcloud configuration, validation, auth, or WebDAV errors."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


# ---------------------------------------------------------------------------
# Encryption at rest for Nextcloud App Passwords
# ---------------------------------------------------------------------------

def _get_fernet_key_path() -> Path:
    custom = os.environ.get("BUDGETSTAR_NEXTCLOUD_KEY_FILE")
    if custom:
        return Path(custom)
    db_url = os.environ.get("DATABASE_URL", "")
    if db_url.startswith("sqlite:///"):
        db_file = Path(db_url.replace("sqlite:///", "", 1))
        parent = db_file.parent
        if parent.exists():
            return parent / ".nextcloud_fernet.key"
    data_dir = Path("/app/data")
    if data_dir.exists():
        return data_dir / ".nextcloud_fernet.key"
    return Path("/tmp/.budgetstar_nextcloud_fernet.key")


def _get_fernet() -> Fernet:
    env_key = (os.environ.get("BUDGETSTAR_NEXTCLOUD_KEY") or "").strip()
    if env_key:
        return Fernet(env_key.encode("utf-8"))

    key_path = _get_fernet_key_path()
    if key_path.exists():
        key_bytes = key_path.read_text(encoding="utf-8").strip().encode("utf-8")
        return Fernet(key_bytes)

    key_path.parent.mkdir(parents=True, exist_ok=True)
    new_key = Fernet.generate_key()
    fd = os.open(str(key_path), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "wb") as f:
        f.write(new_key)
    return Fernet(new_key)


def encrypt_token(plain_token: Optional[str]) -> Optional[str]:
    if not plain_token:
        return None
    if plain_token.startswith(ENC_PREFIX):
        return plain_token
    f = _get_fernet()
    token_enc = f.encrypt(plain_token.encode("utf-8")).decode("utf-8")
    return f"{ENC_PREFIX}{token_enc}"


def decrypt_token(stored_token: Optional[str]) -> Optional[str]:
    if not stored_token:
        return None
    if not stored_token.startswith(ENC_PREFIX):
        return stored_token
    f = _get_fernet()
    try:
        return f.decrypt(stored_token[len(ENC_PREFIX):].encode("utf-8")).decode("utf-8")
    except InvalidToken as exc:
        raise NextcloudError(
            "Saved Nextcloud App Password could not be decrypted. Please re-enter and save your App Password.",
            status_code=400,
        ) from exc


# ---------------------------------------------------------------------------
# URL & Path Validation
# ---------------------------------------------------------------------------

def normalize_nextcloud_url(raw_url: str) -> str:
    url = (raw_url or "").strip().rstrip("/")
    if not url:
        raise NextcloudError("Nextcloud server URL is required.", status_code=400)
    if not url.startswith(("http://", "https://")):
        url = f"https://{url}"

    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise NextcloudError("Invalid Nextcloud server URL.", status_code=400)

    host = parsed.hostname.lower().strip()
    if host in ("localhost", "0.0.0.0", "::1", "metadata.google.internal", "metadata"):
        raise NextcloudError("Loopback and cloud metadata hosts are not permitted for Nextcloud URLs.", status_code=400)

    hosted_mode = bool(os.environ.get("CLERK_JWKS_URL"))
    allow_private = os.environ.get("NEXTCLOUD_ALLOW_PRIVATE_IPS", "").strip().lower() in ("1", "true", "yes")
    allowed_hosts = {
        h.strip().lower()
        for h in os.environ.get("NEXTCLOUD_ALLOWED_HOSTS", "nextcloud.serpilas.com").split(",")
        if h.strip()
    }
    block_private_ips = hosted_mode and not allow_private and host not in allowed_hosts

    def _is_blocked_ip(ip_obj: ipaddress._BaseAddress) -> bool:
        if ip_obj.is_loopback or ip_obj.is_link_local or ip_obj.is_unspecified or ip_obj.is_multicast:
            return True
        if block_private_ips and (ip_obj.is_private or ip_obj.is_reserved or not ip_obj.is_global):
            return True
        return False

    # Check raw IP if supplied directly
    try:
        ip = ipaddress.ip_address(host)
        if _is_blocked_ip(ip):
            raise NextcloudError("That IP address range is not permitted for Nextcloud URLs.", status_code=400)
    except ValueError:
        # Hostname — verify resolved IPs don't point to blocked local/metadata/private addresses
        try:
            infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
            for info in infos:
                addr = info[4][0]
                ip_obj = ipaddress.ip_address(addr)
                if _is_blocked_ip(ip_obj):
                    raise NextcloudError("Nextcloud URL resolves to a blocked local/private address.", status_code=400)
        except socket.gaierror:
            # Allow DNS check to fail later with a friendlier network error during actual request
            pass

    # Strip accidental trailing /remote.php/... if the user pasted a WebDAV URL
    clean_path = parsed.path.rstrip("/")
    if "/remote.php" in clean_path:
        clean_path = clean_path.split("/remote.php", 1)[0]
    if clean_path.endswith("/apps/files"):
        clean_path = clean_path[: -len("/apps/files")]

    port_part = f":{parsed.port}" if parsed.port else ""
    return f"{parsed.scheme}://{parsed.hostname}{port_part}{clean_path}".rstrip("/")


def normalize_dav_path(raw_path: Optional[str], default: str = "/BudgetStar/Receipts") -> str:
    p = (raw_path or "").strip()
    if not p:
        p = default
    p = p.replace("\\", "/")
    if not p.startswith("/"):
        p = "/" + p
    # Reject path traversal explicitly
    parts = [seg for seg in p.split("/") if seg]
    if any(seg in (".", "..") for seg in parts):
        raise NextcloudError("Invalid Nextcloud path: '..' segments are not allowed.", status_code=400)
    if not parts:
        return "/"
    return "/" + "/".join(parts)


def sanitize_filename(filename: str) -> str:
    raw = os.path.basename((filename or "").replace("\\", "/")).strip()
    # Replace disallowed filesystem/URL characters with underscores
    cleaned = re.sub(r"[^A-Za-z0-9._ -]+", "_", raw).strip(" .")
    cleaned = re.sub(r"[\s_]+", "_", cleaned)
    if not cleaned:
        cleaned = "receipt_upload"
    if len(cleaned) > 140:
        stem, ext = posixpath.splitext(cleaned)
        cleaned = stem[: 140 - len(ext)] + ext
    return cleaned


def _encode_dav_segments(path: str) -> str:
    norm = normalize_dav_path(path, default="/")
    if norm == "/":
        return ""
    return "/" + "/".join(quote(seg, safe="") for seg in norm.lstrip("/").split("/"))


def build_dav_url(base_url: str, username: str, dav_path: str = "/") -> str:
    clean_base = base_url.rstrip("/")
    user_enc = quote(username.strip(), safe="")
    seg_enc = _encode_dav_segments(dav_path)
    return f"{clean_base}/remote.php/dav/files/{user_enc}{seg_enc}"


def build_web_file_url(base_url: str, dav_path: str, file_id: Optional[str] = None, is_dir: bool = False) -> str:
    clean_base = base_url.rstrip("/")
    if file_id and not is_dir:
        return f"{clean_base}/f/{quote(str(file_id), safe='')}"
    norm = normalize_dav_path(dav_path, default="/")
    target_dir = norm if is_dir else (posixpath.dirname(norm) or "/")
    return f"{clean_base}/apps/files/?dir={quote(target_dir, safe='/')}"


# ---------------------------------------------------------------------------
# WebDAV XML Parsing
# ---------------------------------------------------------------------------

def parse_propfind_xml(xml_text: str, base_url: str, username: str, requested_path: str) -> List[Dict[str, Any]]:
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        raise NextcloudError("Received unexpected XML response from Nextcloud WebDAV.", status_code=502) from exc

    req_norm = normalize_dav_path(requested_path, default="/").rstrip("/") or "/"
    dav_prefix_candidates = [
        f"/remote.php/dav/files/{username}/",
        f"/remote.php/dav/files/{username}",
    ]

    entries: List[Dict[str, Any]] = []
    for resp in root.findall(f"{{{DAV_NS}}}response"):
        href_el = resp.find(f"{{{DAV_NS}}}href")
        if href_el is None or not href_el.text:
            continue
        href_decoded = unquote(urlparse(href_el.text).path)

        # Extract path relative to the user's Nextcloud root
        rel_path = None
        lower_href = href_decoded.lower()
        for prefix in dav_prefix_candidates:
            idx = lower_href.find(prefix.lower())
            if idx != -1:
                rel_path = href_decoded[idx + len(prefix):]
                break
        if rel_path is None:
            continue
        rel_norm = "/" + rel_path.strip("/") if rel_path.strip("/") else "/"

        propstat = resp.find(f"{{{DAV_NS}}}propstat")
        if propstat is None:
            continue
        prop = propstat.find(f"{{{DAV_NS}}}prop")
        if prop is None:
            continue

        res_type = prop.find(f"{{{DAV_NS}}}resourcetype")
        is_dir = res_type is not None and res_type.find(f"{{{DAV_NS}}}collection") is not None

        display_el = prop.find(f"{{{DAV_NS}}}displayname")
        name = (display_el.text or "").strip() if display_el is not None else ""
        if not name:
            name = posixpath.basename(rel_norm.rstrip("/")) or "/"

        size_el = prop.find(f"{{{DAV_NS}}}getcontentlength")
        try:
            size = int(size_el.text) if (size_el is not None and size_el.text) else 0
        except ValueError:
            size = 0

        ctype_el = prop.find(f"{{{DAV_NS}}}getcontenttype")
        content_type = (ctype_el.text or "").strip() if ctype_el is not None else ("httpd/unix-directory" if is_dir else "application/octet-stream")

        lastmod_el = prop.find(f"{{{DAV_NS}}}getlastmodified")
        last_modified = (lastmod_el.text or "").strip() if lastmod_el is not None else ""

        fileid_el = prop.find(f"{{{OC_NS}}}fileid")
        file_id = (fileid_el.text or "").strip() if (fileid_el is not None and fileid_el.text) else None

        entries.append({
            "name": name,
            "path": rel_norm,
            "is_dir": is_dir,
            "size": size,
            "content_type": content_type,
            "last_modified": last_modified,
            "file_id": file_id,
            "url": build_web_file_url(base_url, rel_norm, file_id=file_id, is_dir=is_dir),
            "_is_self": rel_norm.rstrip("/") == req_norm.rstrip("/"),
        })

    return entries


# ---------------------------------------------------------------------------
# WebDAV Client Operations
# ---------------------------------------------------------------------------

def _handle_request_exception(exc: requests.RequestException) -> None:
    if isinstance(exc, requests.exceptions.SSLError):
        raise NextcloudError("SSL/TLS certificate verification failed when connecting to Nextcloud.", status_code=502) from exc
    if isinstance(exc, requests.exceptions.Timeout):
        raise NextcloudError("Connection to Nextcloud timed out. Verify your server is reachable.", status_code=504) from exc
    if isinstance(exc, requests.exceptions.ConnectionError):
        raise NextcloudError("Could not reach Nextcloud server. Check the URL and network connectivity.", status_code=502) from exc
    raise NextcloudError(f"Nextcloud request error: {exc}", status_code=502) from exc


def _raise_for_dav_status(resp: requests.Response, context: str = "Nextcloud request") -> None:
    if resp.status_code in (200, 201, 204, 207):
        return
    if resp.status_code == 401:
        raise NextcloudError(
            "Nextcloud authentication failed (401). Check your username and generate a Nextcloud App Password under Settings → Security.",
            status_code=401,
        )
    if resp.status_code == 403:
        raise NextcloudError(f"Nextcloud permission denied (403) during {context}.", status_code=403)
    if resp.status_code == 404:
        raise NextcloudError(f"Nextcloud path not found (404) during {context}.", status_code=404)
    if resp.status_code == 507:
        raise NextcloudError("Nextcloud storage quota exceeded (507).", status_code=507)
    raise NextcloudError(f"Nextcloud returned HTTP {resp.status_code} during {context}.", status_code=502)


def ensure_folder(base_url: str, username: str, token: str, folder_path: str) -> str:
    clean_url = normalize_nextcloud_url(base_url)
    norm_folder = normalize_dav_path(folder_path, default="/BudgetStar/Receipts")
    if norm_folder == "/":
        return "/"

    parts = norm_folder.lstrip("/").split("/")
    current = ""
    for part in parts:
        current += "/" + part
        dav_url = build_dav_url(clean_url, username, current)
        try:
            resp = requests.request("MKCOL", dav_url, auth=(username, token), timeout=DEFAULT_TIMEOUT)
        except requests.RequestException as exc:
            _handle_request_exception(exc)
        # 201 = created, 405 = already exists
        if resp.status_code in (200, 201, 204, 405):
            continue
        _raise_for_dav_status(resp, context=f"creating folder {current}")
    return norm_folder


def list_files(base_url: str, username: str, token: str, folder_path: str = "/") -> Dict[str, Any]:
    clean_url = normalize_nextcloud_url(base_url)
    norm_folder = normalize_dav_path(folder_path, default="/")
    dav_url = build_dav_url(clean_url, username, norm_folder)
    try:
        resp = requests.request(
            "PROPFIND",
            dav_url,
            auth=(username, token),
            headers={"Depth": "1", "Content-Type": "application/xml; charset=utf-8"},
            data=PROPFIND_BODY.encode("utf-8"),
            timeout=DEFAULT_TIMEOUT,
        )
    except requests.RequestException as exc:
        _handle_request_exception(exc)

    _raise_for_dav_status(resp, context=f"listing {norm_folder}")
    all_entries = parse_propfind_xml(resp.text, clean_url, username, norm_folder)
    children = [
        {k: v for k, v in e.items() if k != "_is_self"}
        for e in all_entries
        if not e.get("_is_self")
    ]
    # Directories first, then files, natural case-insensitive sort
    children.sort(key=lambda item: (0 if item["is_dir"] else 1, item["name"].lower()))

    parent = posixpath.dirname(norm_folder.rstrip("/")) if norm_folder != "/" else None
    if parent == "":
        parent = "/"

    return {
        "path": norm_folder,
        "parent": parent,
        "items": children,
        "count": len(children),
    }


def test_connection(
    base_url: str,
    username: str,
    token: str,
    receipts_folder: str = "/BudgetStar/Receipts",
    create_folder: bool = True,
) -> Dict[str, Any]:
    clean_url = normalize_nextcloud_url(base_url)
    if not (username or "").strip() or not (token or "").strip():
        raise NextcloudError("Nextcloud username and App Password are required.", status_code=400)

    # Best-effort server status check
    nc_version = None
    try:
        st = requests.get(f"{clean_url}/status.php", timeout=(5, 8))
        if st.status_code == 200:
            st_json = st.json()
            nc_version = st_json.get("versionstring") or st_json.get("version")
    except Exception:
        pass

    # Verify WebDAV auth against user root
    root_dav = build_dav_url(clean_url, username, "/")
    try:
        resp = requests.request(
            "PROPFIND",
            root_dav,
            auth=(username, token),
            headers={"Depth": "0", "Content-Type": "application/xml; charset=utf-8"},
            data=PROPFIND_BODY.encode("utf-8"),
            timeout=DEFAULT_TIMEOUT,
        )
    except requests.RequestException as exc:
        _handle_request_exception(exc)

    _raise_for_dav_status(resp, context="verifying Nextcloud credentials")

    norm_folder = normalize_dav_path(receipts_folder, default="/BudgetStar/Receipts")
    folder_ready = False
    file_count = 0
    if create_folder:
        ensure_folder(clean_url, username, token, norm_folder)
        listed = list_files(clean_url, username, token, norm_folder)
        folder_ready = True
        file_count = listed["count"]
    else:
        try:
            listed = list_files(clean_url, username, token, norm_folder)
            folder_ready = True
            file_count = listed["count"]
        except NextcloudError:
            folder_ready = False

    return {
        "ok": True,
        "url": clean_url,
        "username": username.strip(),
        "version": nc_version,
        "receipts_folder": norm_folder,
        "folder_ready": folder_ready,
        "file_count": file_count,
        "message": f"Connected to Nextcloud{f' {nc_version}' if nc_version else ''} as {username.strip()} ({norm_folder} ready).",
    }


def upload_file(
    base_url: str,
    username: str,
    token: str,
    folder_path: str,
    filename: str,
    content: bytes,
    content_type: str = "application/octet-stream",
) -> Dict[str, Any]:
    if len(content) > MAX_UPLOAD_BYTES:
        raise NextcloudError(
            f"File exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB Nextcloud upload limit.",
            status_code=413,
        )
    clean_url = normalize_nextcloud_url(base_url)
    norm_folder = ensure_folder(clean_url, username, token, folder_path)
    safe_name = sanitize_filename(filename)
    full_path = f"{norm_folder.rstrip('/')}/{safe_name}"
    dav_url = build_dav_url(clean_url, username, full_path)

    try:
        resp = requests.put(
            dav_url,
            auth=(username, token),
            headers={"Content-Type": content_type or "application/octet-stream"},
            data=content,
            timeout=DEFAULT_TIMEOUT,
        )
    except requests.RequestException as exc:
        _handle_request_exception(exc)

    _raise_for_dav_status(resp, context=f"uploading {safe_name}")

    # Fetch permanent oc:fileid via Depth: 0 PROPFIND for clickable /f/<id> URL
    file_id = None
    try:
        pf = requests.request(
            "PROPFIND",
            dav_url,
            auth=(username, token),
            headers={"Depth": "0", "Content-Type": "application/xml; charset=utf-8"},
            data=PROPFIND_BODY.encode("utf-8"),
            timeout=(5, 10),
        )
        if pf.status_code == 207:
            entries = parse_propfind_xml(pf.text, clean_url, username, full_path)
            if entries:
                file_id = entries[0].get("file_id")
    except Exception:
        pass

    return {
        "ok": True,
        "name": safe_name,
        "path": full_path,
        "size": len(content),
        "content_type": content_type or "application/octet-stream",
        "file_id": file_id,
        "url": build_web_file_url(clean_url, full_path, file_id=file_id, is_dir=False),
    }


def download_file(base_url: str, username: str, token: str, file_path: str) -> Tuple[bytes, str, str]:
    clean_url = normalize_nextcloud_url(base_url)
    norm_path = normalize_dav_path(file_path, default="/")
    if norm_path == "/":
        raise NextcloudError("A file path is required.", status_code=400)
    dav_url = build_dav_url(clean_url, username, norm_path)

    try:
        resp = requests.get(dav_url, auth=(username, token), timeout=DEFAULT_TIMEOUT, stream=True)
    except requests.RequestException as exc:
        _handle_request_exception(exc)

    _raise_for_dav_status(resp, context=f"downloading {norm_path}")

    chunks: List[bytes] = []
    total = 0
    for chunk in resp.iter_content(chunk_size=65536):
        if not chunk:
            continue
        total += len(chunk)
        if total > MAX_DOWNLOAD_BYTES:
            resp.close()
            raise NextcloudError("File exceeds the 25 MB preview/download limit.", status_code=413)
        chunks.append(chunk)

    content_type = resp.headers.get("Content-Type", "application/octet-stream").split(";")[0].strip()
    filename = posixpath.basename(norm_path)
    return b"".join(chunks), content_type, filename
