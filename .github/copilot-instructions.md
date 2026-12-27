# GitHub Copilot Instructions

Follow all rules in `AGENTS.md` at the repository root.

Before writing or modifying code:

- Check `roommate-app/AGENTS.md` for frontend changes (`roommate-app/`).
- Check `roommate-server/AGENTS.md` for backend changes (`roommate-server/`).
- Follow `docs/engineering/lld-playbook.md` for OOP, SOLID, DRY, identifier naming, and design checks.

Key hard rules:

- Use Tailwind CSS only with RoomMate semantic theme tokens (no custom CSS, no hardcoded hex colors).
- Do not modify `index.html` unless explicitly required.
- Do not edit files in `roommate-app/src/components/ui/`.
- Keep backend logic in `Routes -> Controller -> Service -> Repository` with no Prisma in controllers.
