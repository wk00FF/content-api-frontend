# Tech Debt — content-api-frontend

Мелочи, отложенные по ходу ревью. Не блокеры.

## Открытые

- [ ] `src/ws/client.ts`: относительный импорт `../lib/tokens` → `@/lib/tokens` (единообразие).
- [ ] `src/components/ui/sonner.tsx`: пропсы `richColors`/`position` (сейчас `AppToaster` уже с `richColors`, проверить, используется ли он; `Toaster` реэкспорт — можно упростить).
- [ ] `src/features/comments/CommentItem.tsx`: при `depth >= 5` дочерние replies рендерятся с тем же отступом (визуально не схлопывается). Бэк глубже 5 не отдаёт — не критично.
- [ ] `src/features/articles/LikeButton.tsx`: при `isLiked` иконка красная (`text-destructive`); можно добавить плавный transition/scale.
- [ ] Оптимизация бандла: чанк >500 kB (react-query + radix + router). Code-splitting / lazy-роуты — на будущее.
- [ ] Нет тестов (vitest) — на будущее.
- [ ] WS: `connect`/`close` не рефкаунтят подписчиков (закрытие соединения одним компонентом закроет всем). Сейчас одна подписка на канал — не выстреливает; при появлении второй — сделать рефкаунт.
- [ ] `window.confirm` в админке (удаление) — заменить на диалог (`AlertDialog`/свой) для «продуктовости».
- [ ] `AdminTabs` — вынесен в общий компонент, ок; при желании добавить `aria-current="page"` на активный таб.
- [ ] Редактор статей (создание/редактирование/удаление через фронт) — не реализован (на бэке есть).
- [ ] Профиль (имя/email, смена пароля) — не реализован (на бэке есть).
- [ ] Поиск по ленте (`search`) — не реализован (на бэке есть).
- [ ] Тёмная тема — была, убрана по решению заказчика; при возврате — восстановить `.dark`-переменные в `index.css` и переключатель.

## Закрыто

### Базовое (2.1–2.7)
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

### UI/админка (UI-1..UI-FIX-PRIMARY, ADMIN-1)
- Токены Tailwind v4: `@theme inline` через `hsl(var(--*))` — primary/цвета резолвятся.
- Кнопки: `destructive`, `size="icon"`, `active:scale`, hover/focus/disabled.
- `Card`: `border-border` без shadow по умолчанию.
- `Input`/`Textarea`: `border-border`, `transition-colors`, focus ring.
- `AdminTabs` — общий компонент, сегментированный контрол (активный — `bg-primary`).
- Кнопки-иконки в админке — `ghost`/`icon`, `hover:text-destructive` (удаление).
- Строки списков — `hover:bg-muted/40 transition-colors`.
- `ArticleCard` — `hover:-translate-y-0.5 hover:shadow-md hover:border-primary/40`, бейдж категории `bg-primary/10 text-primary`.
- `Header` — активная навигация `text-primary`, аватар `bg-primary/15 text-primary`.
- Анимации: `fade-in`/`slide-up` (`@keyframes` на верхнем уровне), `transition-*`, `animate-pulse` (скелетоны).
- Убраны `gradient-bg`/`gradient-text`/`glass`/`backdrop-blur` (остатки «украшательств»).
- Админ-раздел: категории/теги/пользователи (CRUD через фронт, доступ только `is_superuser`).


### Дальше по плану
- Редактор статей — создание/редактирование/удаление статьи через фронт (на бэке всё есть).
- Профиль — имя/email, смена пароля.
- Поиск по ленте (search в GET /articles/).
