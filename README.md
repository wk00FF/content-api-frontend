# Content API — Frontend

Фронтенд для контент-платформы Content API: лента статей, страница статьи, вложенные комментарии (дерево до 5 уровней), лайки, аутентификация по JWT, real-time обновления через WebSocket, редактор статей (BlockNote), обложки, аватары, профиль, поиск, админ-раздел.

Стек: Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui + React Query + Zustand + Axios + BlockNote + framer-motion + Radix Dialog.

Бэкенд — отдельный проект (FastAPI + PostgreSQL + Redis). Фронт самодостаточен и общается с бэком по REST и WebSocket.

## Требования

- Node.js 20+ (рекомендуется 20 LTS)
- npm 10+
- Docker (опционально)
- Запущенный бэкенд Content API

## Быстрый старт (dev)

```bash
npm install
copy .env.example .env
npm run dev
```

Приложение будет доступно на `http://localhost:5173`.

В dev в `.env` — адреса бэкенда (`VITE_API_URL=http://localhost:8000/api/v1`, `VITE_WS_URL=ws://localhost:8000`). Бэкенд должен быть запущен.

## Переменные окружения

| Переменная | По умолчанию (в коде) | Описание |
|------------|------------------------|----------|
| `VITE_API_URL` | `/api/v1` | Базовый URL REST API. В dev — `http://localhost:8000/api/v1`. В Docker за nginx — не задаётся (относительный `/api/v1`). |
| `VITE_WS_URL` | `ws://<window.location.host>` | Базовый URL WebSocket. В dev — `ws://localhost:8000`. В Docker — от текущего хоста. |

Vite вшивает `VITE_*` на этапе сборки. После изменения `.env` — пересборка.

## Запуск в Docker

```bash
docker compose up --build -d
docker compose ps
docker compose logs frontend
docker compose down
```

Приложение будет доступно на `http://localhost:8080`.

- `Dockerfile` — multi-stage (node build → nginx runtime).
- `nginx.conf` — SPA fallback, прокси `/api/`, `/ws/`, `/uploads/` на `host.docker.internal:8000`, кэш статики.
- `docker-compose.yml` — только `frontend` (`8080:80`), `extra_hosts`.

Контейнер фронта не содержит бэкенд/БД/Redis. Бэкенд запущен отдельно на хосте:8000.

## Структура проекта

```text
content-api-frontend/
├── .github/workflows/ci.yml     # CI (lint + build + test)
├── nginx.conf
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── index.html
├── package.json
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── vite.config.ts               # Vite + Vitest config
├── components.json
├── TECHDEBT.md
└── src/
    ├── main.tsx
    ├── index.css
    ├── api/                     # client, auth, articles, comments, categories, tags, users
    ├── components/ui/           # shadcn + dialog, textarea, user-avatar, skeleton, sonner
    ├── components/layout/       # Header, App, ModalHost, AdminRoute, AdminTabs
    ├── features/
    │   ├── articles/            # ArticleCard, ArticleForm, LikeButton
    │   ├── comments/            # CommentItem, CommentForm
    │   └── modal/               # ModalLayout, registry, *Modal (ArticleForm, Login, Register, CommentForm, ConfirmDelete, CategoryForm, TagForm, Profile)
    ├── hooks/                   # useAuth, useArticles, useArticle, useLike, useAdmin, useTags, useDebounce, useArticleMutations
    ├── lib/                     # tokens, errors, comments, media, utils (cn)
    ├── pages/                   # Home, ArticlePage, ArticleEditorPage, Login, Register, admin/*
    ├── store/                   # auth, modal
    ├── types/                   # article, comment, pagination, auth, user
    └── ws/                      # client, useWs, handlers, types
```

## Архитектура

### Аутентификация

- JWT access+refresh в `localStorage`.
- `POST /auth/login` — form-data; `POST /auth/refresh` — JSON.
- `src/api/client.ts`: интерцепторы (Bearer, refresh на 401 с очередью, logout при неудаче; auth-эндпоинты не рекурсят).
- `store/auth.ts` — zustand (`user`, `token`, `isAuthenticated`, `setAuth`, `logout`, `init`).
- Аноним читает; писать — нет.

### Данные (React Query)

- `['articles', params]`, `['article', id]`, `['article-comments', id]`.
- Лайки — оптимистично (`onMutate`/`onError`/`onSettled`).

### Редактор статей

- BlockNote (`@blocknote/react`, `@blocknote/shadcn`) — HTML-контент (`blocksToFullHTML`), тулбар статичный (`FormattingToolbar`), тема `light`.
- Форма статьи — 2 колонки: редактор слева, мета справа (заголовок, категория, теги, обложка, кнопки).
- Обложка: загрузка (`POST /articles/{id}/cover`), удаление, превью; `resolveMediaUrl` для относительных путей.

### Комментарии

- Дерево (`GET /articles/{id}/comments`), рекурсивный `CommentItem`, `depth >= 5` — отступ не растёт.
- Создание/ответ — через модалку `commentForm` (`CommentForm` с `embedded`).
- Автор — `comment.user?.name` (фолбэк `Пользователь #id` / `Аноним`).

### Аватары/профиль

- `POST /users/me/avatar` (multipart), `UserAvatar` + `resolveMediaUrl`.
- `ProfileModal`: имя/email (`PUT /users/me`), смена пароля (`POST /users/me/password`), загрузка аватара.

### Модалки

- База: Radix Dialog + framer-motion, стек (`store/modal.ts`: `push/pop`), `ModalHost` (`Dialog open={stack.length > 0}`, `AnimatePresence`, сброс `pointer-events`/`aria-hidden` на `body` при пустом стеке), `ModalLayout` (overlay, offset/scale по depth, `[X]`, `max-h-[90vh]`, скролл).
- Реестр `features/modal/registry.tsx`: articleForm, login, register, commentForm, confirmDelete, categoryForm, tagForm, profile.
- Удаление в админке — через `confirmDelete`.

## WebSocket

- `/ws/articles`, `/ws/article/{id}` (read-only), токен в query.
- `ws/client.ts`: соединение на path, reconnect (backoff 1s→30s), не переподключается на 1008, дедуп по `event_id`, рефкаунт подписчиков (закрытие только при 0).
- `useWsChannel`, `handlers.ts` (применение к кэшам, invalidate fallback).

## Поиск

- `Home`: поле поиска + `useDebounce` (350ms), `search` в `GET /articles/`; пустое состояние по `debouncedSearch`.

## Скрипты

| Скрипт | Описание |
|--------|----------|
| `npm run dev` | Dev-сервер Vite (`5173`) |
| `npm run build` | `tsc -b && vite build` |
| `npm run preview` | Предпросмотр |
| `npm run lint` | ESLint |
| `npm run test` | Vitest (run) |
| `npm run test:watch` | Vitest (watch) |
| `npm run test:coverage` | Vitest + coverage |

## Сборка и проверки

```bash
npm run lint
npm run build
npm run test
```

CI (`.github/workflows/ci.yml`) — lint + build + test на push/PR в `main`.

## Известные ограничения / техдолг

См. `TECHDEBT.md`. Коротко:
- Тесты — только на чистые утилиты; нет тестов на компоненты/хуки.
- `ws/client.ts` — относительный импорт токенов (косметика).
- Тёмная тема убрана; при возврате — восстановить.
- `LikeButton` — можно добавить transition/scale.
- `AdminTabs` — `aria-current`.

## Автор

william — 2026.