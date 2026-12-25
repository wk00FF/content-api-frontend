# Tech Debt — content-api-frontend

Мелочи, отложенные по ходу ревью этапов. Не блокеры, но не забыть.

## 2.1 — Каркас фронта

- [ ] `src/components/layout/Header.tsx`: `user?.name[0]` → `user?.name?.[0]` (защита от undefined в рантайме).
- [ ] `src/components/layout/App.tsx`: импорт `./Header` → `@/components/layout/Header` (единообразие).
- [ ] `src/components/ui/sonner.tsx`: добавить пропсы (`richColors`, `position`) на полировке (этап 2.7).
- [ ] `index.html`: `<title>content-api-frontend</title>` → `Content API`.
- [ ] `tsconfig.app.json`: проверить, реально ли нужен `ignoreDeprecations: "6.0"` (костыль под baseUrl) — убрать, если не нужен.
- [ ] Страницы `Home/Login/Register` — заглушки без форм/onSubmit; переписать на этапе 2.3.
- [ ] Пустые папки `src/api/`, `src/features/`, `src/ws/` — наполнить на этапах 2.2–2.6.

