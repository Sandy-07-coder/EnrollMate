# Contributing to EnrollMate

Welcome! First time making a Pull Request? You're in the right place. Every contribution helps Saveetha students plan their semester better.

---

## Ways You Can Help

- **Course Data** — Report missing courses or department credit rules *(no coding needed!)*
- **Design** — UI polish, dark mode fixes, or mobile layout tweaks
- **Ideas & Bugs** — Report bugs or suggest features on [GitHub Issues](https://github.com/Sandy-07-Coder/EnrollMate/issues)
- **Code** — Frontend (React) or backend (Node/Express) improvements

---

## Make Your First Pull Request

1. **Fork the repo**  
   Click **Fork** at the top right of [EnrollMate on GitHub](https://github.com/Sandy-07-Coder/EnrollMate).

2. **Clone your fork**
   ```bash
   git clone https://github.com/<your-username>/EnrollMate.git
   cd EnrollMate
   ```

3. **Create a new branch**
   ```bash
   git checkout -b fix/short-description
   ```
   *(Examples: `fix/search-overlap`, `feat/add-eee-rules`, `docs/readme-typo`)*

4. **Make your change**  
   Check these if helpful:
   - UI styles & colors → [design-system.md](design-system.md)
   - Codebase & business rules → [.agent/skills/enrollmate-context/SKILL.md](.agent/skills/enrollmate-context/SKILL.md)

5. **Test your change**
   ```bash
   # Frontend
   cd frontend
   npm install
   npm run build
   ```
   *(If you edited `backend/`, make sure the server starts cleanly with `npm run dev`.)*

6. **Commit & push**
   ```bash
   git add .
   git commit -m "Describe what you changed"
   git push origin fix/short-description
   ```

7. **Open a Pull Request**  
   Visit your fork on GitHub and click **Compare & pull request**. Write 1–2 lines about what you changed (add a screenshot for UI changes).

---

## Quick Ground Rules

- **Never commit** `.env` files, API keys, or real student personal data.
- Keep each PR focused on **one small change** so it's easy to review.
- **No coding needed?** Just open an issue for bugs, ideas, or missing courses.
- **Stuck?** Comment on the issue and ask — we're happy to help!
