# Tech Debt — content-api-frontend

Мелочи, отложенные по ходу ревью. Не блокеры.

## Открытые

- [ ] `src/ws/client.ts`: относительный импорт `../lib/tokens` → `@/lib/tokens` (единообразие).
- [ ] `src/components/ui/sonner.tsx`: добавить пропсы (`richColors`, `position`) при желании.
- [ ] `src/features/comments/CommentForm.tsx`: `textarea` стилизована вручную — можно перевести на shadcn `Textarea`.
- [ ] `src/features/comments/CommentItem.tsx`: при `depth >= 5` дочерние replies рендерятся с тем же отступом `ml-4` (визуально не схлопывается). Бэк глубже 5 не отдаёт — не критично, но на будущее.
- [ ] `src/index.css`: `scroll-behavior: smooth` висит на `body`, логичнее на `html`.
- [ ] Оптимизация бандла: чанк >500 kB (react-query + radix + router). Code-splitting / lazy-роуты — на будущее.
- [ ] `src/features/articles/LikeButton.tsx`: при `isLiked` иконка красная (`text-destructive`) — ок; можно добавить плавный transition.
- [ ] Нет тестов (vitest) — на будущее.
- [ ] WS: `connect`/`close` не рефкаунтят подписчиков (закрытие соединения одним компонентом закроет всем). Сейчас одна подписка на канал — не выстреливает; при появлении второй — сделать рефкаунт.

## Закрыто в 2.7

- prose/prose-sm убраны, типографика через space-y/leading-relaxed.
- border-input → border-border в разделителях.
- `<a href>` для внутренних ссылок → `<Link>`.
- Скелетоны вместо "Загрузка...", пустые состояния.
- `getApiErrorMessage` в Home/ArticlePage вместо error.message.
- `App.tsx`: `./Header` → `@/components/layout/Header`.
- `Header`: `user?.name?.[0]`.
- `index.html`: lang="ru", title "Content API".
- Относительные дефолты API/WS URL для same-origin за nginx.
- Dockerfile/nginx/compose для отдельного фронт-контейнера.