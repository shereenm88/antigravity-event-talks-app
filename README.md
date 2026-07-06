# BigQuery Release Notes Hub 🚀

A modern, responsive, and visually stunning web application built using Python Flask, vanilla HTML5, CSS3, and JavaScript. It dynamically fetches Google Cloud's official BigQuery Release Notes RSS/Atom feed, parses individual updates, and enables sharing single or multiple combined updates directly to X (Twitter).

## Features
- **Live Feed Syncing:** Dynamically fetches and parses the BigQuery release notes Atom feed (`docs.cloud.google.com/feeds/bigquery-release-notes.xml`).
- **Granular Update Breakdown:** Splits entries containing multiple changes into distinct update cards.
- **Categorization Pill Tags:** Color-coded labels for *Features*, *Changes*, *Warnings (Deprecations)*, and *General Updates*.
- **Search & Filters:** Search through updates in real-time or filter by category tag.
- **Visual Analytics:** Summary stats displaying the count of features, changes, and warnings found in the feed.
- **X (Twitter) Integration:**
  - **Single Update Tweet:** Instantly formats a single card's text and URL for sharing.
  - **Combined Update Drawer:** Check multiple cards to draft a combined roundup tweet automatically.
  - **Preview & Composer Modal:** A custom glassmorphic preview composer replicating X's layout, featuring character counters and circular progress limits (max 280 characters).
- **Responsive Premium Interface:** Tailored dark mode with neon glows, glassmorphic layout, skeleton screen loaders, and interactive transitions.

## Project Structure
```text
bigquery-release-notes-app/
├── app.py                  # Python Flask server (fetches & parses RSS feed)
├── templates/
│   └── index.html          # HTML5 layout template
├── static/
│   ├── css/
│   │   └── style.css       # Visual styles & glassmorphic properties
│   └── js/
│       └── app.js          # Client-side state, event handlers, & modal controls
└── venv/                   # Python virtual environment (with Flask installed)
```

## Running the Application

1. **Navigate to the project directory:**
   ```bash
   cd /Users/shereenmoussa/.gemini/antigravity-cli/scratch/bigquery-release-notes-app
   ```

2. **Start the Flask server:**
   ```bash
   ./venv/bin/python3 app.py
   ```

3. **Access the application:**
   Open your browser and navigate to `http://localhost:5000`.
