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
    tag = "COURSEWARE"

    meta_file = course_dir / "course.json"
    if meta_file.is_file():
        try:
            meta = json.loads(meta_file.read_text(encoding="utf-8"))
            title = meta.get("title") or title
            description = meta.get("description") or description
            tag = meta.get("tag") or tag
        except json.JSONDecodeError:
            pass

    return {
        "code": code,
        "tag": tag,
        "title": title or code,
        "description": description or "Interactive study app and course resources.",
        "href": f"./{quote(code)}/",
        "displayUrl": f"antohaev100.github.io/Study-App/{code}/",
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
    <title>Study App — Available Courses</title>
    <meta name="description" content="Select a course to open its interactive study app, lecture slides, labs, and past exam preparation." />
    <script>
      (function () {{
        try {{
          var saved = localStorage.getItem("study-app-theme");
          var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
          document.documentElement.dataset.theme = saved || (prefersDark ? "dark" : "light");
        }} catch (e) {{}}
      }})();
    </script>
    <style>
      :root {{
        color-scheme: light;
        --bg: #f8fafc;
        --surface: #ffffff;
        --surface-muted: #f1f5f9;
        --border: #e2e8f0;
        --border-hover: #cbd5e1;
        --text: #0f172a;
        --muted: #64748b;
        --desc: #475569;
        --accent: #2563eb;
        --accent-soft: rgba(37, 99, 235, 0.1);
        --pill-bg: #f1f5f9;
        --pill-text: #334155;
        --shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03);
        --shadow-hover: 0 14px 30px -10px rgba(15, 23, 42, 0.12), 0 4px 12px -4px rgba(15, 23, 42, 0.06);
        --glow-a: rgba(59, 130, 246, 0.10);
        --glow-b: rgba(245, 158, 11, 0.08);
      }}

      html[data-theme="dark"] {{
        color-scheme: dark;
        --bg: #0b1120;
        --surface: #111827;
        --surface-muted: #1e293b;
        --border: #1f2937;
        --border-hover: #334155;
        --text: #f8fafc;
        --muted: #94a3b8;
        --desc: #cbd5e1;
        --accent: #60a5fa;
        --accent-soft: rgba(96, 165, 250, 0.14);
        --pill-bg: #1e293b;
        --pill-text: #cbd5e1;
        --shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
        --shadow-hover: 0 16px 36px -10px rgba(0, 0, 0, 0.6);
        --glow-a: rgba(59, 130, 246, 0.12);
        --glow-b: rgba(245, 158, 11, 0.08);
      }}

      * {{
        box-sizing: border-box;
      }}

      body {{
        margin: 0;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background-color: var(--bg);
        background-image:
          radial-gradient(circle at 12% 14%, var(--glow-a), transparent 42%),
          radial-gradient(circle at 88% 22%, var(--glow-b), transparent 38%);
        color: var(--text);
        line-height: 1.55;
        transition: background-color 0.2s ease, color 0.2s ease;
      }}

      .topbar {{
        width: 100%;
        max-width: 1120px;
        margin: 0 auto;
        padding: 1.25rem 1.5rem 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }}

      .crumbs {{
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--text);
        min-width: 0;
      }}

      .crumbs a {{
        color: var(--muted);
        text-decoration: none;
        transition: color 0.15s ease;
      }}

      .crumbs a:hover {{
        color: var(--text);
      }}

      .dot {{
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #8b5cf6;
        flex-shrink: 0;
      }}

      .topbar-actions {{
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex-shrink: 0;
      }}

      .btn-ghost {{
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.45rem 0.8rem;
        border-radius: 0.65rem;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        font-size: 0.82rem;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
        box-shadow: var(--shadow);
        transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
      }}

      .btn-ghost:hover {{
        border-color: var(--border-hover);
        background: var(--surface-muted);
      }}

      .btn-icon {{
        padding: 0.45rem;
      }}

      .container {{
        flex: 1;
        width: 100%;
        max-width: 1120px;
        margin: 0 auto;
        padding: 2.75rem 1.5rem 3rem;
      }}

      header {{
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1.5rem;
        margin-bottom: 2.25rem;
      }}

      .brand {{
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--accent);
        background: var(--accent-soft);
        padding: 0.28rem 0.7rem;
        border-radius: 999px;
        margin-bottom: 0.8rem;
      }}

      h1 {{
        margin: 0;
        font-size: clamp(1.9rem, 3.6vw, 2.55rem);
        font-weight: 800;
        letter-spacing: -0.03em;
        line-height: 1.15;
      }}

      .subtitle {{
        margin: 0.55rem 0 0;
        color: var(--muted);
        font-size: 0.98rem;
        max-width: 56ch;
      }}

      .search-wrap {{
        position: relative;
        min-width: 240px;
        flex: 0 1 290px;
      }}

      .search-input {{
        width: 100%;
        padding: 0.65rem 0.95rem 0.65rem 2.45rem;
        border-radius: 0.7rem;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        font-size: 0.88rem;
        box-shadow: var(--shadow);
        outline: none;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }}

      .search-input:focus {{
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-soft);
      }}

      .search-icon {{
        position: absolute;
        left: 0.85rem;
        top: 50%;
        transform: translateY(-50%);
        color: var(--muted);
        pointer-events: none;
      }}

      .grid {{
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 1.35rem;
      }}

      .card {{
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 1.25rem;
        padding: 1.5rem;
        border-radius: 1rem;
        border: 1px solid var(--border);
        background: var(--surface);
        box-shadow: var(--shadow);
        text-decoration: none;
        color: inherit;
        transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
      }}

      .card:hover {{
        transform: translateY(-3px);
        box-shadow: var(--shadow-hover);
        border-color: var(--accent);
      }}

      .card-top {{
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 1rem;
      }}

      .card-badge-group {{
        display: flex;
        align-items: center;
        gap: 0.65rem;
        min-width: 0;
      }}

      .card-icon {{
        width: 2rem;
        height: 2rem;
        border-radius: 0.55rem;
        background: var(--accent-soft);
        color: var(--accent);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }}

      .card-tag {{
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }}

      .arrow {{
        color: var(--muted);
        font-size: 1rem;
        transition: transform 0.16s ease, color 0.16s ease;
        flex-shrink: 0;
      }}

      .card:hover .arrow {{
        transform: translateX(3px);
        color: var(--accent);
      }}

      .course-code {{
        font-size: 1.25rem;
        font-weight: 800;
        letter-spacing: -0.015em;
        margin: 0;
      }}

      .course-title {{
        margin: 0.25rem 0 0;
        font-size: 0.9rem;
        font-weight: 600;
        color: var(--text);
      }}

      .course-desc {{
        margin: 0.6rem 0 0;
        font-size: 0.86rem;
        color: var(--desc);
        line-height: 1.55;
      }}

      .card-footer {{
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }}

      .stats {{
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
      }}

      .pill {{
        font-size: 0.74rem;
        font-weight: 600;
        color: var(--pill-text);
        background: var(--pill-bg);
        padding: 0.25rem 0.6rem;
        border-radius: 999px;
      }}

      .card-url {{
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.72rem;
        color: var(--muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }}

      .empty {{
        text-align: center;
        padding: 3rem 1rem;
        border: 1px dashed var(--border);
        border-radius: 1rem;
        color: var(--muted);
      }}

      footer {{
        width: 100%;
        max-width: 1120px;
        margin: 0 auto;
        padding: 1.5rem 1.5rem 2.25rem;
        text-align: center;
        font-size: 0.82rem;
        color: var(--muted);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
      }}

      footer a {{
        color: var(--text);
        font-weight: 600;
        text-decoration: none;
      }}

      footer a:hover {{
        text-decoration: underline;
      }}

      @media (max-width: 640px) {{
        .container {{
          padding: 2rem 1rem 2.5rem;
        }}
        .topbar {{
          padding: 1rem 1rem 0;
        }}
        .search-wrap {{
          flex: 1 1 100%;
        }}
      }}
    </style>
  </head>
  <body>
    <nav class="topbar" aria-label="Site navigation">
      <div class="crumbs">
        <span class="dot" aria-hidden="true"></span>
        <a href="https://antohaev100.github.io/">antohaev100.github.io</a>
        <span style="color: var(--muted)">/</span>
        <span>Study-App</span>
      </div>
      <div class="topbar-actions">
        <a
          class="btn-ghost"
          href="https://github.com/antohaev100/Study-App"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
          </svg>
          <span>GitHub</span>
        </a>
        <button
          id="theme-toggle"
          type="button"
          class="btn-ghost btn-icon"
          title="Toggle light/dark theme"
          aria-label="Toggle light/dark theme"
        ></button>
      </div>
    </nav>

    <main class="container">
      <header>
        <div>
          <div class="brand">Study App · Courseware</div>
          <h1>Available Courses</h1>
          <p class="subtitle">Select a course below to launch its interactive study environment—featuring lecture slides, mind maps, topic guides, and past exam practice.</p>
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

    <footer>
      <span>Hosted on GitHub Pages</span>
      <span>·</span>
      <a href="https://github.com/antohaev100/Study-App" target="_blank" rel="noopener noreferrer">View Repository</a>
      <span>·</span>
      <a href="https://antohaev100.github.io/">All Projects</a>
    </footer>

    <script>
      const COURSES = {courses_json};
      const grid = document.getElementById("courses-grid");
      const emptyState = document.getElementById("empty-state");
      const searchInput = document.getElementById("search");
      const themeToggle = document.getElementById("theme-toggle");

      const MOON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
      const SUN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
      const BOOK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';

      function syncThemeIcon() {{
        const isDark = document.documentElement.dataset.theme === "dark";
        themeToggle.innerHTML = isDark ? SUN_SVG : MOON_SVG;
        themeToggle.title = isDark ? "Switch to light theme" : "Switch to dark theme";
      }}

      themeToggle.addEventListener("click", () => {{
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        try {{
          localStorage.setItem("study-app-theme", next);
        }} catch (e) {{}}
        syncThemeIcon();
      }});
      syncThemeIcon();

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

          const body = document.createElement("div");

          const top = document.createElement("div");
          top.className = "card-top";

          const badgeGroup = document.createElement("div");
          badgeGroup.className = "card-badge-group";

          const icon = document.createElement("span");
          icon.className = "card-icon";
          icon.innerHTML = BOOK_SVG;

          const tag = document.createElement("span");
          tag.className = "card-tag";
          tag.textContent = `${{course.tag || "COURSEWARE"}} · ${{course.code}}`;

          badgeGroup.append(icon, tag);

          const arrow = document.createElement("span");
          arrow.className = "arrow";
          arrow.textContent = "→";
          arrow.setAttribute("aria-hidden", "true");

          top.append(badgeGroup, arrow);
          body.append(top);

          const code = document.createElement("h2");
          code.className = "course-code";
          code.textContent = course.code;
          body.append(code);

          if (course.title && course.title !== course.code) {{
            const title = document.createElement("div");
            title.className = "course-title";
            title.textContent = course.title;
            body.append(title);
          }}

          const desc = document.createElement("p");
          desc.className = "course-desc";
          desc.textContent = course.description;
          body.append(desc);

          card.append(body);

          const footer = document.createElement("div");
          footer.className = "card-footer";

          if (Array.isArray(course.stats) && course.stats.length > 0) {{
            const stats = document.createElement("div");
            stats.className = "stats";
            for (const stat of course.stats) {{
              const pill = document.createElement("span");
              pill.className = "pill";
              pill.textContent = stat;
              stats.append(pill);
            }}
            footer.append(stats);
          }}

          const urlEl = document.createElement("div");
          urlEl.className = "card-url";
          urlEl.textContent = course.displayUrl || course.href;
          footer.append(urlEl);

          card.append(footer);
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
