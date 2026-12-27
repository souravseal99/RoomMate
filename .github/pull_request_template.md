## 🚀 Summary

<!-- 1-2 concise sentences summarizing what this PR accomplishes and why -->

Closes #<!-- Link issue, e.g. Closes #42 -->

---

### 📂 Scope of Change

<!-- Check the primary area(s) this PR touches -->

- [ ] 🎨 **Frontend** (`roommate-app`)
- [ ] ⚙️ **Backend** (`roommate-server`)
- [ ] 🐳 **Docker / CI / Environment**
- [ ] 📝 **Documentation**

---

### 📸 Visual Changes (if applicable)

<!-- Add before/after screenshots or a short GIF for any UI/UX changes -->

|       Before       |       After        |
| :----------------: | :----------------: |
| _Screenshot / N/A_ | _Screenshot / N/A_ |

---

### 🧱 Engineering & LLD Checklist

<!-- Follow AGENTS.md and docs/engineering/lld-playbook.md -->

- [ ] Code follows OOP, SOLID (single responsibility), and DRY (reused existing helpers/components)
- [ ] Identifier names are clear and follow project naming conventions
- [ ] **Backend (if changed):** Strict `Routes -> Controller -> Service -> Repo` layering, no Prisma in controllers, `authorizeHousehold` on household routes, `openapi.yaml` updated
- [ ] **Frontend (if changed):** Tailwind CSS only with semantic theme tokens (no custom CSS, no raw hex colors), `src/components/ui/` untouched, `index.html` untouched unless required

---

### 🧪 Verification & Quality Checks

<!-- Confirm local checks have passed before requesting review -->

- [ ] Target branch is set to **`develop`** (not `main`)
- [ ] PR title & commit messages follow the project convention: `<keyword>: (<branch-name>) <description>`
- [ ] All pre-commit quality checks pass (`npm run lint`, `npm run type-check`, `npm test`)
- [ ] Tested locally on browser / Postman
