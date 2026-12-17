"""백엔드 코드에서 mock 서버가 쓰는 admin 스키마를 추출한다.

DB·로그인 없이 동작하며 백엔드 저장소의 파일은 바꾸지 않는다. 백엔드 저장소의 app/ 에서 실행한다:

    uv run python <frontend>/packages/mock-server/scripts/dump_admin_schemas.py
"""

import json
import os
import pathlib
import sys

OUT_DIR = pathlib.Path(__file__).resolve().parent.parent / "src" / "generated"
ADMIN_PREFIX = "/v1/admin-api/"

# 로컬 envfile 을 읽지 않고(실제 DB·자격 증명 미사용) 더미 값으로 Django 를 띄운다.
os.environ |= {
    "DJANGO_SETTINGS_MODULE": "core.settings",
    "ENV_PATH": os.devnull,
    "DATABASE_ENGINE": "django.db.backends.sqlite3",
    "DATABASE_NAME": ":memory:",
    "CELERY_BROKER_URL": "memory://",
    "CELERY_RESULT_BACKEND": "cache+memory://",
    "LOG_LEVEL": "ERROR",
}
sys.path.insert(0, os.getcwd())

import django  # noqa: E402

django.setup()

from core.viewset.json_schema_viewset import JsonSchemaMixin  # noqa: E402
from django.urls import URLPattern, get_resolver  # noqa: E402
from drf_spectacular.generators import SchemaGenerator  # noqa: E402


def walk(patterns):
    for pattern in patterns:
        if isinstance(pattern, URLPattern):
            yield pattern
        else:
            yield from walk(pattern.url_patterns)


def skip_db_backed_choices() -> None:
    """DB 를 조회하는 callable choices(SocialApp provider)는 빈 목록으로 둔다."""
    from admin_api.filtersets import socialaccount

    socialaccount._social_app_provider_choices.__code__ = (lambda: []).__code__


def build_resources() -> dict:
    resources: dict = {}
    for pattern in walk(get_resolver().url_patterns):
        view_class = getattr(pattern.callback, "cls", None)
        actions = (getattr(pattern.callback, "actions", None) or {}).values()
        if not view_class or "response_json_schema" not in actions or not issubclass(view_class, JsonSchemaMixin):
            continue

        view = view_class(**pattern.callback.initkwargs)
        view.action, view.request, view.kwargs, view.format_kwarg = "response_json_schema", None, {}, None
        if not hasattr(view.get_serializer_class(), "Meta"):  # 모델 없는 뷰셋(알림 발송)은 화면에서 쓰지 않는다
            continue

        model = view_class.queryset.model
        json_schema = view.get_json_schema()
        json_schema["translation_fields"].sort()  # 백엔드가 set 에서 만들어 순서가 매번 달라진다
        resources[f"{model._meta.app_config.name.split('.')[0]}/{model._meta.model_name}"] = {
            "json_schema": json_schema,
            "meta_schema": getattr(model, "choices_meta_schema", None) or {},
        }
    return resources


def build_list_parameters() -> dict:
    """프론트 목록 필터가 /api/schema/v1/ 에서 읽는 부분(목록 GET 의 query 파라미터)만 남긴다."""
    schema = SchemaGenerator(api_version="v1").get_schema(request=None, public=True)
    return {
        path: {"get": {"parameters": parameters}}
        for path, item in schema["paths"].items()
        if path.startswith(ADMIN_PREFIX)
        and "{" not in path
        and (parameters := [p for p in item.get("get", {}).get("parameters", []) if p["in"] == "query"])
    }


def write(name: str, data: dict) -> None:
    text = json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True, default=str)
    (OUT_DIR / name).write_text(f"{text}\n", encoding="utf-8")
    print(f"{name}: {len(data)}개")


skip_db_backed_choices()
OUT_DIR.mkdir(parents=True, exist_ok=True)
write("admin-resources.json", build_resources())
write("openapi-list-paths.json", build_list_parameters())
