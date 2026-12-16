#!/usr/bin/env python3
"""Build the static GitHub Pages site from Creations/<course> directories."""

from __future__ import annotations

import html
import json
import re
import shutil
from pathlib import Path
from urllib.parse import quote


ROOT = Path(__file__).resolve().parents[2]
CREATIONS_DIR = ROOT / "Creations"
SITE_DIR = ROOT / "_site"

RESOURCE_DIRS = [
    ("lectures", "Lecture", "Lectures"),
    ("labs", "Lab", "Labs"),
    ("exams", "Exam", "Exams"),
    ("RR", "Reading", "Readings"),
]


def extract_html_metadata(index_path: Path) -> tuple[str | None, str | None]:
    """Extract <title> and <meta name="description"> from a course index.html."""
    if not index_path.is_file():
        return None, None

    # Read only the head chunk so large single-file bundles are parsed quickly.
    head = index_path.read_text(encoding="utf-8", errors="ignore")[:8192]

    title_match = re.search(r"<title>(.*?)</title>", head, re.IGNORECASE | re.DOTALL)
    title = html.unescape(title_match.group(1)).strip() if title_match else None

    desc_match = re.search(
        r'<meta\s+name=["\']description["\']\s+content=["\'](.*?)["\']',
        head,
        re.IGNORECASE | re.DOTALL,
    )
    description = html.unescape(desc_match.group(1)).strip() if desc_match else None
    return title, description


def collect_course_stats(course_dir: Path) -> list[str]:
    """Count PDF resources in standard course subdirectories."""
    stats: list[str] = []
    for folder, singular, plural in RESOURCE_DIRS:
        sub = course_dir / folder
        if sub.is_dir():
            count = sum(1 for p in sub.iterdir() if p.is_file() and p.suffix.lower() == ".pdf")
            if count > 0:
                label = singular if count == 1 else plural
                stats.append(f"{count} {label}")
    return stats


def load_course_info(course_dir: Path) -> dict:
    """Build metadata for a single course folder in Creations/."""
    code = course_dir.name
    title, description = extract_html_metadata(course_dir / "index.html")

    meta_file = course_dir / "course.json"
    if meta_file.is_file():
        try:
            meta = json.loads(meta_file.read_text(encoding="utf-8"))
            title = meta.get("title") or title
            description = meta.get("description") or description
        except json.JSONDecodeError:
            pass

    return {
        "code": code,
        "title": title or code,
        "description": description or "Interactive study app and course resources.",
        "href": f"./{quote(code)}/",
        "stats": collect_course_stats(course_dir),
    }


def render_overview_html(courses: list[dict]) -> str:
    """Render the root index.html course selector page."""
    courses_json = json.dumps(courses, ensure_ascii=False)
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Study App — Courses</title>
    <meta name="description" content="Select a course to open its interactive study app and exam preparation resources." />
    <style>
      :root {{
        color-scheme: light dark;
        --bg: #f8fafc;
        --surface: #ffffff;
        --surface-hover: #f1f5f9;
        --border: #e2e8f0;
        --text: #0f172a;
        --muted: #475569;
        --accent: #2563eb;
        --accent-soft: rgba(37, 99, 235, 0.1);
        --pill-bg: #f1f5f9;
        --shadow: 0 1px 3px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04);
        --shadow-hover: 0 10px 25px -5px rgba(15, 23, 42, 0.1), 0 4px 10px -6px rgba(15, 23, 42, 0.06);
      }}

      @media (prefers-color-scheme: dark) {{
        :root {{
          --bg: #0b1120;
          --surface: #111827;
          --surface-hover: #1e293b;
          --border: #1f2937;
          --text: #f8fafc;
          --muted: #94a3b8;
          --accent: #60a5fa;
          --accent-soft: rgba(96, 165, 250, 0.15);
          --pill-bg: #1e293b;
          --shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
          --shadow-hover: 0 12px 28px -6px rgba(0, 0, 0, 0.55);
        }}
      }}

      * {{
        box-sizing: border-box;
      }}

      body {{
        margin: 0;
        min-height: 100vh;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: var(--bg);
        color: var(--text);
        line-height: 1.5;
      }}

      .container {{
        max-width: 1040px;
        margin: 0 auto;
        padding: 3rem 1.5rem 4rem;
      }}

      header {{
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1.25rem;
        margin-bottom: 2rem;
      }}

      .brand {{
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.8rem;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--accent);
        background: var(--accent-soft);
        padding: 0.3rem 0.7rem;
        border-radius: 999px;
        margin-bottom: 0.75rem;
      }}

      h1 {{
        margin: 0;
        font-size: clamp(1.75rem, 3vw, 2.25rem);
        font-weight: 700;
        letter-spacing: -0.02em;
      }}

      .subtitle {{
        margin: 0.4rem 0 0;
        color: var(--muted);
        font-size: 0.975rem;
      }}

      .search-wrap {{
        position: relative;
        min-width: 240px;
        flex: 0 1 300px;
      }}

      .search-input {{
        width: 100%;
        padding: 0.65rem 0.9rem 0.65rem 2.4rem;
        border-radius: 0.65rem;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        font-size: 0.925rem;
        outline: none;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }}

      .search-input:focus {{
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-soft);
      }}

      .search-icon {{
        position: absolute;
        left: 0.8rem;
        top: 50%;
        transform: translateY(-50%);
        color: var(--muted);
        pointer-events: none;
      }}

      .grid {{
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
        gap: 1.25rem;
      }}

      .card {{
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.35rem;
        border-radius: 0.9rem;
        border: 1px solid var(--border);
        background: var(--surface);
        box-shadow: var(--shadow);
        text-decoration: none;
        color: inherit;
        transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
      }}

      .card:hover {{
        transform: translateY(-2px);
        box-shadow: var(--shadow-hover);
        border-color: var(--accent);
      }}

      .card-top {{
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }}

      .course-code {{
        font-size: 1.2rem;
        font-weight: 700;
        letter-spacing: -0.01em;
      }}

      .arrow {{
        color: var(--muted);
        transition: transform 0.15s ease, color 0.15s ease;
      }}

      .card:hover .arrow {{
        transform: translateX(3px);
        color: var(--accent);
      }}

      .course-title {{
        margin: 0.35rem 0 0;
        font-size: 0.95rem;
        font-weight: 600;
      }}

      .course-desc {{
        margin: 0.4rem 0 0;
        font-size: 0.875rem;
        color: var(--muted);
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }}

      .stats {{
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
      }}

      .pill {{
        font-size: 0.75rem;
        font-weight: 500;
        color: var(--muted);
        background: var(--pill-bg);
        padding: 0.25rem 0.55rem;
        border-radius: 999px;
      }}

      .empty {{
        text-align: center;
        padding: 3rem 1rem;
        border: 1px dashed var(--border);
        border-radius: 0.9rem;
        color: var(--muted);
      }}
    </style>
  </head>
  <body>
    <main class="container">
      <header>
        <div>
          <div class="brand">Study App</div>
          <h1>Available Courses</h1>
          <p class="subtitle">Select a course to launch its interactive study environment.</p>
        </div>
        <div class="search-wrap">
          <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.3-4.3"></path>
          </svg>
          <input id="search" class="search-input" type="search" placeholder="Filter courses..." aria-label="Filter courses" />
        </div>
      </header>

      <section id="courses-grid" class="grid" aria-live="polite"></section>
      <div id="empty-state" class="empty" hidden>No matching courses found.</div>
    </main>

    <script>
      const COURSES = {courses_json};
      const grid = document.getElementById("courses-grid");
      const emptyState = document.getElementById("empty-state");
      const searchInput = document.getElementById("search");

      function render(items) {{
        grid.innerHTML = "";
        if (items.length === 0) {{
          emptyState.hidden = false;
          return;
        }}
        emptyState.hidden = true;

        for (const course of items) {{
          const card = document.createElement("a");
          card.className = "card";
          card.href = course.href;

          const top = document.createElement("div");

          const header = document.createElement("div");
          header.className = "card-top";

          const code = document.createElement("span");
          code.className = "course-code";
          code.textContent = course.code;

          const arrow = document.createElement("span");
          arrow.className = "arrow";
          arrow.textContent = "→";
          arrow.setAttribute("aria-hidden", "true");

          header.append(code, arrow);
          top.append(header);

          if (course.title && course.title !== course.code) {{
            const title = document.createElement("div");
            title.className = "course-title";
            title.textContent = course.title;
            top.append(title);
          }}

          const desc = document.createElement("p");
          desc.className = "course-desc";
          desc.textContent = course.description;
          top.append(desc);

          card.append(top);

          if (Array.isArray(course.stats) && course.stats.length > 0) {{
            const stats = document.createElement("div");
            stats.className = "stats";
            for (const stat of course.stats) {{
              const pill = document.createElement("span");
              pill.className = "pill";
              pill.textContent = stat;
              stats.append(pill);
            }}
            card.append(stats);
          }}

          grid.append(card);
        }}
      }}

      searchInput.addEventListener("input", (event) => {{
        const q = event.target.value.trim().toLowerCase();
        if (!q) {{
          render(COURSES);
          return;
        }}
        render(
          COURSES.filter(
            (c) =>
              c.code.toLowerCase().includes(q) ||
              (c.title && c.title.toLowerCase().includes(q)) ||
              (c.description && c.description.toLowerCase().includes(q))
          )
        );
      }});

      render(COURSES);
    </script>
  </body>
</html>
"""


def main() -> None:
    if SITE_DIR.exists():
        shutil.rmtree(SITE_DIR)
    SITE_DIR.mkdir(parents=True, exist_ok=True)
    (SITE_DIR / ".nojekyll").write_text("", encoding="utf-8")

    courses: list[dict] = []
    if CREATIONS_DIR.is_dir():
        course_dirs = sorted(
            (p for p in CREATIONS_DIR.iterdir() if p.is_dir() and not p.name.startswith(".")),
            key=lambda p: p.name.lower(),
        )
        for course_dir in course_dirs:
            dest = SITE_DIR / course_dir.name
            shutil.copytree(course_dir, dest)
            courses.append(load_course_info(course_dir))

    (SITE_DIR / "index.html").write_text(render_overview_html(courses), encoding="utf-8")
    print(f"Built GitHub Pages site in {SITE_DIR} with {len(courses)} course(s): {[c['code'] for c in courses]}")


if __name__ == "__main__":
    main()
