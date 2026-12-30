# Tech Debt — content-api-frontend

Мелочи, отложенные по ходу ревью. Не блокеры.

## Открытые

- [ ] `src/ws/client.ts`: относительный импорт `../lib/tokens` → `@/lib/tokens` (единообразие).
- [ ] `src/components/ui/sonner.tsx`: `AppToaster` с `richColors`/`position` — проверить, используется ли он (сейчас реэкспорт `Toaster`), при желании упростить.
- [ ] `src/features/articles/LikeButton.tsx`: при `isLiked` иконка красная (`text-destructive`); можно добавить плавный transition/scale.
- [ ] `AdminTabs`: добавить `aria-current="page"` на активный таб (доступность).
- [ ] Тесты: покрыты только чистые утилиты (`resolveMediaUrl`, `countComments`, `getApiErrorMessage`). Нет тестов на хуки/компоненты (нужен jsdom + @testing-library/react) и на API-клиент/WS-обработчики.
- [ ] `ArticleForm` (альтернативный вариант — 1 колонка с аккордеоном) — пробовали, вернулись к 2 колонкам; при желании можно вернуться к аккордеону.
- [ ] Тёмная тема — была, убрана по решению заказчика; при возврате — восстановить `.dark`-переменные в `index.css` и переключатель.
- [ ] `index.css`: `scroll-behavior: smooth` — проверить, что на `html` (а не `body`).
- [ ] `CommentItem`: при `depth >= 5` отступ схлопывается (сделано), но `border-l-2` всё ещё есть — при желании убрать и линию.
- [ ] `ArticleForm` — `ALLOWED_COVER_TYPES` без gif (бэк не принимает); если бэк добавит gif — вернуть.
- [ ] `ProfileModal` — после смены пароля старые токены не инвалидируются (зависит от бэка); при необходимости — релогин/обновление токенов.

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

### UI/админка
- Токены Tailwind v4: `@theme inline` через `hsl(var(--*))` — primary/цвета резолвятся.
- Кнопки: `destructive`, `size="icon"`, `active:scale`, hover/focus/disabled.
- `Card`: `border-border` без shadow по умолчанию.
- `Input`/`Textarea`: `border-border`, `transition-colors`, focus ring.
- `AdminTabs` — общий компонент, сегментированный контрол (активный — `bg-primary`).
- Кнопки-иконки в админке — `ghost`/`icon`, `hover:text-destructive` (удаление).
- Строки списков — `hover:bg-muted/40 transition-colors`.
- `ArticleCard` — `hover:-translate-y-0.5 hover:shadow-md hover:border-primary/40`, бейдж категории `bg-primary/10 text-primary`.
- `Header` — активная навигация `text-primary`, аватар `bg-primary/15 text-primary`.
- Анимации: `fade-in`/`slide-up`, `transition-*`, `animate-pulse` (скелетоны).
- Убраны `gradient-bg`/`gradient-text`/`glass`/`backdrop-blur`.
- Админ-раздел: категории/теги/пользователи (CRUD через фронт, доступ `is_superuser`).

### Функционал
- Редактор статей: создание/редактирование/удаление (модалки, BlockNote HTML, категория/теги/обложка).
- Профиль: имя/email, смена пароля, аватар (загрузка).
- Поиск по ленте (`search`, debounce).
- Обложки статей: загрузка/удаление, показ в ленте/статье/форме (`resolveMediaUrl`).
- Аватары: загрузка в профиле, показ через `UserAvatar`/`resolveMediaUrl`.
- Модалки: база (Radix Dialog + framer-motion, стек, `ModalLayout`, `ModalHost`, registry), анимации, [X], подтверждения удаления, формы (статья/логин/регистрация/комментарий/категория/тег/профиль).
- Удаление в админке — через `confirmDelete` (модалка), не `window.confirm`.
- `CommentForm` в модалке — `embedded` (без вложенной Card).
- GIF убран из допустимых типов обложки (бэк не принимает).
- Пустое состояние поиска — по `debouncedSearch`.
- Мобильная кнопка «Написать статью» — primary (как десктоп).
- `ProfileModal`: email с иконкой `Mail`.
- `ThemeToggle` — удалён (тёмная тема убрана).

### Техническое
- WS рефкаунт подписчиков (`subscribers`), закрытие только при 0.
- `CommentItem` при `depth >= 5` — отступ не растёт.
- Code-splitting: lazy-роуты + `Suspense` fallback.
- Vitest настроен (`npm run test`), тесты на `resolveMediaUrl`/`countComments`/`getApiErrorMessage`.
- Fix: после закрытия модалки страница кликабельна (`Dialog open={stack.length > 0}`, сброс `pointer-events`/`aria-hidden` на `body`).
- `resolveMediaUrl` — общий хелпер для аватаров и обложек.
- `useDebounce`, `getApiErrorMessage`, `countComments`.