# Study App

A universal, interactive **Course Study & Exam Preparation App** built with React, TypeScript, Tailwind CSS, KaTeX, Markmap, and PDF.js. Designed to bundle into a portable single-file web application (`dist/index.html`) alongside course PDFs, and automatically publish multi-course study portals to GitHub Pages.

🔗 **Live Course Portal:** [antohaev100.github.io/Study-App](https://antohaev100.github.io/Study-App/)

---

## Views & Features

### 1. Course Topic Guide
A structured, 3-tier progressive curriculum blueprint with real-time search, exam-session filtering, a Quick Cram Sheet, and a persistent revision checklist.

![Course Topic Guide](img/Course_Topic_Guide.png)

---

### 2. Lecture View
Browse lecture slides side-by-side with per-slide **Recommended Reading** insights, hands-on **Lab** connections, and related **Exam Q&As**. Includes an inline PDF.js canvas viewer (mobile-friendly with touch-swipe and zoom) and one-click clipboard export for AI study sessions.

![Lecture View](img/Lecture_View.png)

---

### 3. Mind Maps
Interactive, pan-and-zoom concept maps generated directly from Markdown files using `markmap-lib` and `markmap-view`, with node folding, expand/reset controls, and a collapsible toolbar.

![Mind Maps](img/Mind_Maps.png)

---

### 4. Exam Practice Mode
Practice real past exam questions in sequential **Browse** mode or shuffled **Study Mode** with per-question and session timers, persistent per-question notes (`localStorage`), KaTeX math rendering, abbreviation guides, and clickable PDF page citations.

![Exam Practice Mode](img/Exam_Practice_Mode.png)

---

## Repository Structure

```text
├── Code/                  # React + Vite + TypeScript source code
├── Creations/             # Built course bundles hosted on GitHub Pages (e.g. Creations/DVAD23/)
├── Data_Creation/         # Prompts and JSON templates for generating course study data
├── img/                   # README screenshots
└── .github/
    ├── scripts/           # GitHub Pages site builder (generates course overview + copies Creations/*)
    └── workflows/         # GitHub Actions static deployment workflow
```

---

## Local Development & Building

All application source code lives in `Code/`:

```bash
cd Code
npm install
npm run dev      # Start local Vite dev server (port 3000)
```

To type-check and build a production bundle:

```bash
cd Code
npm run lint     # tsc --noEmit
npm run build    # Produces single-file dist/index.html + lectures/, labs/, exams/, RR/
```

---

## Publishing Courses to GitHub Pages

Every folder placed under `Creations/<COURSE_CODE>/` (containing its built `index.html` and resource folders such as `lectures/`, `labs/`, `exams/`, `RR/`) is automatically published by `.github/workflows/static.yml`:

- **Course Overview:** `https://antohaev100.github.io/Study-App/`
- **Course App:** `https://antohaev100.github.io/Study-App/<COURSE_CODE>/`

You can optionally include a `course.json` inside `Creations/<COURSE_CODE>/` to customize its overview card:

```json
{
  "title": "Course Name",
  "description": "Short summary shown on the course selector card.",
  "tag": "COURSEWARE"
}
```
