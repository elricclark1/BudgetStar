"""Unit & API tests for Nextcloud WebDAV integration (v2.5.3b)."""

import os
import sys
import tempfile
from unittest.mock import MagicMock, patch

# Configure isolated temp DB and key file BEFORE importing app modules
_tmp_dir = tempfile.mkdtemp(prefix="budgetstar_nc_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_tmp_dir, 'test_nc.db')}"
os.environ["BUDGETSTAR_NEXTCLOUD_KEY_FILE"] = os.path.join(_tmp_dir, ".test_nc.key")
os.environ.pop("CLERK_JWKS_URL", None)

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import asyncio  # noqa: E402
import io  # noqa: E402
from starlette.datastructures import Headers, UploadFile  # noqa: E402
import database  # noqa: E402
import main  # noqa: E402
import schemas  # noqa: E402
from services import nextcloud as nc  # noqa: E402


SAMPLE_PROPFIND_XML = """<?xml version="1.0"?>
<d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns" xmlns:nc="http://nextcloud.org/ns">
  <d:response>
    <d:href>/remote.php/dav/files/elric/BudgetStar/Receipts/</d:href>
    <d:propstat>
      <d:prop>
        <d:resourcetype><d:collection/></d:resourcetype>
        <oc:fileid>100</oc:fileid>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/remote.php/dav/files/elric/BudgetStar/Receipts/Backups/</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>Backups</d:displayname>
        <d:resourcetype><d:collection/></d:resourcetype>
        <d:getlastmodified>Fri, 05 Dec 2026 12:00:00 GMT</d:getlastmodified>
        <oc:fileid>101</oc:fileid>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
  <d:response>
    <d:href>/remote.php/dav/files/elric/BudgetStar/Receipts/2026-12-05_charger%20receipt.jpg</d:href>
    <d:propstat>
      <d:prop>
        <d:displayname>2026-12-05_charger receipt.jpg</d:displayname>
        <d:getcontentlength>45210</d:getcontentlength>
        <d:getcontenttype>image/jpeg</d:getcontenttype>
        <d:getlastmodified>Fri, 05 Dec 2026 12:05:00 GMT</d:getlastmodified>
        <d:resourcetype/>
        <oc:fileid>98765</oc:fileid>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
</d:multistatus>
"""


def test_encryption_roundtrip():
    secret = "abcde-12345-fghij-67890"
    enc = nc.encrypt_token(secret)
    assert enc.startswith("enc::"), "Encrypted token must have enc:: prefix"
    assert secret not in enc, "Plaintext secret must not appear in ciphertext"
    assert nc.decrypt_token(enc) == secret
    assert nc.encrypt_token(enc) == enc, "Double-encrypt should be idempotent"


def test_url_and_path_validation():
    assert nc.normalize_nextcloud_url("https://nextcloud.serpilas.com/") == "https://nextcloud.serpilas.com"
    assert nc.normalize_nextcloud_url("https://nextcloud.serpilas.com/remote.php/dav/files/elric/") == "https://nextcloud.serpilas.com"

    # SSRF / loopback / metadata blocks
    for bad in [
        "http://127.0.0.1:8080",
        "http://localhost/nextcloud",
        "http://169.254.169.254/latest/meta-data",
        "http://0.0.0.0:8000",
    ]:
        try:
            nc.normalize_nextcloud_url(bad)
            raise AssertionError(f"Expected NextcloudError for {bad}")
        except nc.NextcloudError:
            pass

    # Path traversal block
    assert nc.normalize_dav_path("BudgetStar/Receipts/") == "/BudgetStar/Receipts"
    try:
        nc.normalize_dav_path("/BudgetStar/../../etc/passwd")
        raise AssertionError("Expected NextcloudError for path traversal")
    except nc.NextcloudError:
        pass

    assert nc.sanitize_filename("../../my receipt (1).jpg") == "my_receipt_1_.jpg"


def test_propfind_xml_parsing():
    entries = nc.parse_propfind_xml(
        SAMPLE_PROPFIND_XML,
        "https://nextcloud.serpilas.com",
        "elric",
        "/BudgetStar/Receipts",
    )
    children = [e for e in entries if not e["_is_self"]]
    assert len(children) == 2
    folder = next(e for e in children if e["is_dir"])
    file_item = next(e for e in children if not e["is_dir"])
    assert folder["path"] == "/BudgetStar/Receipts/Backups"
    assert file_item["name"] == "2026-12-05_charger receipt.jpg"
    assert file_item["path"] == "/BudgetStar/Receipts/2026-12-05_charger receipt.jpg"
    assert file_item["size"] == 45210
    assert file_item["file_id"] == "98765"
    assert file_item["url"] == "https://nextcloud.serpilas.com/f/98765"


def test_nextcloud_api_endpoints_and_isolation():
    db = database.SessionLocal()
    try:
        uid = "user_nc_test_1"
        uid_other = "user_nc_test_2"

        # 1. Initially unconfigured
        body = main.get_nextcloud_config(user_id=uid, db=db)
        assert body["configured"] is False
        assert body["has_token"] is False

        # 2. Save config -> token encrypted, never returned
        cfg = main.update_nextcloud_config(
            schemas.NextcloudConfigUpdate(
                url="https://nextcloud.serpilas.com/",
                username="elric",
                token="super-secret-app-pw",
                receipts_folder="/BudgetStar/Receipts",
            ),
            user_id=uid,
            db=db,
        )
        assert cfg["configured"] is True
        assert cfg["has_token"] is True
        assert "token" not in cfg
        assert "super-secret-app-pw" not in str(cfg)

        # User isolation: another user does NOT see uid's config
        other_cfg = main.get_nextcloud_config(user_id=uid_other, db=db)
        assert other_cfg["configured"] is False
        assert other_cfg["has_token"] is False

        # 3. Updating folder without passing token preserves saved encrypted token
        cfg2 = main.update_nextcloud_config(
            schemas.NextcloudConfigUpdate(
                url="https://nextcloud.serpilas.com",
                username="elric",
                receipts_folder="/Receipts",
            ),
            user_id=uid,
            db=db,
        )
        assert cfg2["has_token"] is True
        assert cfg2["receipts_folder"] == "/Receipts"

        # 4. Mock WebDAV test, list, upload, preview, backup
        with patch("services.nextcloud.requests.request") as mock_req, \
             patch("services.nextcloud.requests.put") as mock_put, \
             patch("services.nextcloud.requests.get") as mock_get:

            def fake_request(method, url, **kwargs):
                resp = MagicMock()
                if method == "MKCOL":
                    resp.status_code = 405  # already exists
                    resp.text = ""
                elif method == "PROPFIND":
                    resp.status_code = 207
                    resp.text = SAMPLE_PROPFIND_XML
                else:
                    resp.status_code = 200
                    resp.text = ""
                return resp

            def fake_put(url, **kwargs):
                resp = MagicMock()
                resp.status_code = 201
                resp.text = ""
                return resp

            def fake_get(url, **kwargs):
                resp = MagicMock()
                if url.endswith("/status.php"):
                    resp.status_code = 200
                    resp.json.return_value = {"versionstring": "33.0.10"}
                else:
                    resp.status_code = 200
                    resp.headers = {"Content-Type": "image/jpeg"}
                    resp.iter_content.return_value = [b"\xff\xd8\xffFAKEJPEG"]
                return resp

            mock_req.side_effect = fake_request
            mock_put.side_effect = fake_put
            mock_get.side_effect = fake_get

            # Test connection
            tr = main.test_nextcloud_connection(
                schemas.NextcloudTestRequest(create_folder=True),
                user_id=uid,
                db=db,
            )
            assert tr["ok"] is True
            assert tr["version"] == "33.0.10"

            # List files
            lr = main.list_nextcloud_files(path="/BudgetStar/Receipts", user_id=uid, db=db)
            assert lr["count"] == 2
            assert lr["items"][0]["is_dir"] is True  # folders sorted first

            # Upload receipt
            up_file = UploadFile(
                file=io.BytesIO(b"\xff\xd8\xffJPEGDATA"),
                filename="receipt.jpg",
                headers=Headers({"content-type": "image/jpeg"}),
            )
            up = asyncio.run(
                main.upload_to_nextcloud(
                    file=up_file,
                    folder=None,
                    prefix="2026-12-05_charger",
                    user_id=uid,
                    db=db,
                )
            )
            assert up["ok"] is True
            assert up["name"] == "2026-12-05_charger_receipt.jpg"
            assert up["path"] == "/Receipts/2026-12-05_charger_receipt.jpg"

            # Preview image inline
            pr = main.preview_nextcloud_file(
                path="/Receipts/2026-12-05_charger_receipt.jpg",
                download=False,
                user_id=uid,
                db=db,
            )
            assert pr.status_code == 200
            assert pr.body == b"\xff\xd8\xffFAKEJPEG"
            assert "inline" in pr.headers.get("content-disposition", "")
            assert pr.headers.get("x-content-type-options") == "nosniff"

            # Backup to Nextcloud
            br = main.backup_database_to_nextcloud(user_id=uid, db=db)
            assert br["ok"] is True
            assert br["path"].startswith("/Receipts/Backups/budgetstar-backup-")

        # 5. Disconnect clears config
        dr = main.disconnect_nextcloud_config(user_id=uid, db=db)
        assert dr["configured"] is False
        assert dr["has_token"] is False
    finally:
        db.close()


if __name__ == "__main__":
    test_encryption_roundtrip()
    test_url_and_path_validation()
    test_propfind_xml_parsing()
    test_nextcloud_api_endpoints_and_isolation()
    print("ALL NEXTCLOUD TESTS PASSED SUCCESSFULLY!")
