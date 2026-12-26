#!/usr/bin/env python3
"""Generate posts/index.json, feed.xml (RSS 2.0), and sitemap.xml from posts/*.md.

Uses only Python 3 standard library modules so it runs anywhere with zero setup.
"""

from __future__ import annotations

import json
import math
import re
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "posts"
INDEX_PATH = POSTS_DIR / "index.json"
FEED_PATH = ROOT / "feed.xml"
SITEMAP_PATH = ROOT / "sitemap.xml"
SITE_URL = "https://prashant-nagare.netlify.app"


def parse_frontmatter(text: str) -> tuple[dict, str]:
    normalized = text.replace("\r\n", "\n")
    match = re.match(r"^---\n(.*?)\n---\n?(.*)$", normalized, flags=re.DOTALL)
    if not match:
        return {}, normalized

    raw_meta, body = match.group(1), match.group(2)
    meta: dict = {}
    for line in raw_meta.split("\n"):
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or ":" not in stripped:
            continue
        key, raw_val = stripped.split(":", 1)
        key = key.strip()
        val = raw_val.strip()

        if val.startswith("[") and val.endswith("]"):
            inner = val[1:-1].strip()
            meta[key] = [item.strip().strip('"').strip("'") for item in inner.split(",") if item.strip()]
        elif val.lower() in {"true", "false"}:
            meta[key] = val.lower() == "true"
        elif (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            meta[key] = val[1:-1]
        else:
            meta[key] = val
    return meta, body.strip()


def estimate_reading_time(body: str) -> int:
    # Strip fenced code block markers and count words
    cleaned = re.sub(r"```.*?```", " ", body, flags=re.DOTALL)
    code_words = len(re.findall(r"\w+", body)) - len(re.findall(r"\w+", cleaned))
    prose_words = len(re.findall(r"\w+", cleaned))
    effective_words = prose_words + int(code_words * 0.5)
    return max(1, math.ceil(effective_words / 200))


def parse_iso_date(date_str: str) -> datetime:
    try:
        return datetime.strptime(date_str, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.now(timezone.utc)


def build_rss(posts: list[dict]) -> str:
    items_xml = []
    for post in posts:
        link = f"{SITE_URL}/post.html?slug={escape(post['slug'])}"
        pub_date = format_datetime(parse_iso_date(post["date"]))
        items_xml.append(
            f"""    <item>
      <title>{escape(post['title'])}</title>
      <link>{link}</link>
      <guid isPermaLink="true">{link}</guid>
      <pubDate>{pub_date}</pubDate>
      <category>{escape(post['category'])}</category>
      <description>{escape(post['summary'])}</description>
    </item>"""
        )

    last_build = format_datetime(datetime.now(timezone.utc))
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Prashant Nagare — Security Writeups</title>
    <link>{SITE_URL}/blog.html</link>
    <description>Penetration Testing, Bug Bounty Hunting, AppSec, Vulnerability Management, and Security Automation notes by Prashant Nagare.</description>
    <language>en-us</language>
    <lastBuildDate>{last_build}</lastBuildDate>
    <atom:link href="{SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
{chr(10).join(items_xml)}
  </channel>
</rss>
"""


def build_sitemap(posts: list[dict]) -> str:
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    urls = [
        (f"{SITE_URL}/", today, "1.0"),
        (f"{SITE_URL}/blog.html", today, "0.9"),
    ]
    for post in posts:
        urls.append((f"{SITE_URL}/post.html?slug={escape(post['slug'])}", post["date"], "0.8"))

    url_nodes = [
        f"""  <url>
    <loc>{loc}</loc>
    <lastmod>{lastmod}</lastmod>
    <priority>{priority}</priority>
  </url>"""
        for loc, lastmod, priority in urls
    ]
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{chr(10).join(url_nodes)}
</urlset>
"""


def main() -> None:
    if not POSTS_DIR.exists():
        raise SystemExit(f"Posts directory not found: {POSTS_DIR}")

    posts: list[dict] = []
    for md_file in sorted(POSTS_DIR.glob("*.md")):
        raw = md_file.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw)
        if not meta.get("title"):
            print(f"Skipping {md_file.name}: missing 'title' in frontmatter")
            continue

        slug = md_file.stem
        reading_time = int(meta["readingTime"]) if str(meta.get("readingTime", "")).isdigit() else estimate_reading_time(body)
        posts.append(
            {
                "slug": slug,
                "title": str(meta["title"]),
                "date": str(meta.get("date", "2026-01-01")),
                "category": str(meta.get("category", "Research")),
                "tags": list(meta.get("tags", [])) if isinstance(meta.get("tags"), list) else [],
                "severity": str(meta.get("severity", "INFO")).upper(),
                "summary": str(meta.get("summary", "")),
                "featured": bool(meta.get("featured", False)),
                "readingTime": reading_time,
                "file": f"posts/{md_file.name}",
            }
        )

    posts.sort(key=lambda p: (p["date"], p["slug"]), reverse=True)

    INDEX_PATH.write_text(json.dumps(posts, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    FEED_PATH.write_text(build_rss(posts), encoding="utf-8")
    SITEMAP_PATH.write_text(build_sitemap(posts), encoding="utf-8")

    print(f"Built {len(posts)} post(s) -> {INDEX_PATH.relative_to(ROOT)}, {FEED_PATH.relative_to(ROOT)}, {SITEMAP_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
