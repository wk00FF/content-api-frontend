# Content API — Frontend

Фронтенд для контент-платформы Content API: лента статей, страница статьи, вложенные комментарии, лайки, аутентификация по JWT, real-time обновления через WebSocket, редактор статей (BlockNote), обложки, аватары, профиль, поиск, админ-раздел.

Бэкенд — отдельный проект (FastAPI + PostgreSQL + Redis). Фронтенд общается с ним по REST и WebSocket.

## Возможности

- Регистрация и авторизация по JWT (access + refresh).
- Просмотр ленты статей и отдельной статьи.
- Создание, редактирование и удаление статей.
- Редактор статей на BlockNote с загрузкой обложки.
- Вложенные комментарии и ответы (дерево до 5 уровней).
- Лайки статей и комментариев.
- Профиль пользователя: имя, email, смена пароля, загрузка аватара.
- Административное управление категориями, тегами и пользователями.
- Поиск статей с debounce.
- Real-time обновления через WebSocket.

## Технологический стек

- Vite + React + TypeScript
- Tailwind CSS v4 + shadcn/ui (Radix)
- React Query — серверные данные
- Zustand — клиентское состояние
- Axios — HTTP-клиент
- BlockNote — редактор
- framer-motion — анимации модалок
- Vitest — тесты

## Архитектура

```mermaid
flowchart LR
    Frontend[React Frontend] -->|REST| ApiClient[Axios API client]
    ApiClient --> Backend[Backend REST API]
    Frontend -->|WebSocket| WsClient[WebSocket client]
    WsClient --> BackendWs[Backend WebSocket]
    ReactQuery[React Query] -.->|серверные данные, кеш, инвалидация| Frontend
    Zustand[Zustand] -.->|auth, модалки| Frontend
```

- React Query управляет серверными данными: кеширование, инвалидация, оптимистичные обновления.
- Zustand хранит состояние авторизации и стек модальных окон.
- Axios добавляет Bearer-токен и обновляет access token при 401.
- WebSocket получает события и синхронизирует кеш React Query.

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
    │   └── modal/               # ModalLayout, registry, *Modal
    ├── hooks/                   # useAuth, useArticles, useArticle, useLike, useAdmin, useTags, useDebounce, useArticleMutations
    ├── lib/                     # tokens, errors, comments, media, utils (cn)
    ├── pages/                   # Home, ArticlePage, ArticleEditorPage, Login, Register, admin/*
    ├── store/                   # auth, modal
    ├── types/                   # article, comment, pagination, auth, user
    └── ws/                      # client, useWs, handlers, types
```

## Быстрый запуск

### Требования

- Node.js 20+ (рекомендуется 20 LTS)
- npm 10+
- Docker (опционально)
- Запущенный бэкенд Content API

### Установка зависимостей

```bash
npm install
```

### Настройка окружения

```bash
copy .env.example .env
```

В `.env` указываются адреса бэкенда:

```
VITE_API_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000
```

Vite вшивает `VITE_*` на этапе сборки. После изменения `.env` — пересборка.

### Запуск dev-сервера

```bash
npm run dev
```

Приложение будет доступно на `http://localhost:5173`.

## Подключение Backend

### Локальная разработка

- Vite запускается на `localhost:5173`.
- Бэкенд доступен на `localhost:8000`.
- Используются `VITE_API_URL` и `VITE_WS_URL` из `.env`.

### Запуск frontend в Docker

```bash
docker compose up --build -d
docker compose ps
docker compose logs frontend
docker compose down
```

- Приложение доступно на `http://localhost:8080`.
- `Dockerfile` — multi-stage (node build → nginx runtime).
- `nginx.conf` — SPA fallback, прокси `/api/`, `/ws/`, `/uploads/` на `host.docker.internal:8000`, кэш статики.
- `docker-compose.yml` — только `frontend` (`8080:80`), `extra_hosts`.
- Контейнер frontend не запускает Backend, PostgreSQL или Redis. Бэкенд запускается отдельно на той же машине на порту 8000.

## Основные возможности

### Аутентификация

- JWT access + refresh в `localStorage`.
- `POST /auth/login` — form-data; `POST /auth/refresh` — JSON.
- `src/api/client.ts`: интерцепторы (Bearer, refresh на 401 с очередью, logout при неудаче; auth-эндпоинты не рекурсят).
- `store/auth.ts` — Zustand (`user`, `token`, `isAuthenticated`, `setAuth`, `logout`, `init`).
- Аноним читает; писать — нет.

### Статьи и редактор

- BlockNote (`@blocknote/react`, `@blocknote/shadcn`) — HTML-контент (`blocksToFullHTML`), тулбар статичный (`FormattingToolbar`), тема `light`.
- Форма статьи — 2 колонки: редактор слева, мета справа (заголовок, категория, теги, обложка, кнопки).
- Обложка: загрузка (`POST /articles/{id}/cover`), удаление, превью; `resolveMediaUrl` для относительных путей.

### Комментарии и лайки

- Дерево (`GET /articles/{id}/comments`), рекурсивный `CommentItem`, `depth >= 5` — отступ не растёт.
- Создание/ответ — через модалку `commentForm` (`CommentForm` с `embedded`).
- Автор — `comment.user?.name` (фолбэк `Пользователь #id` / `Аноним`).
- Лайки статей и комментариев — оптимистично (`onMutate`/`onError`/`onSettled`).

### Профиль и аватары

- `POST /users/me/avatar` (multipart), `UserAvatar` + `resolveMediaUrl`.
- `ProfileModal`: имя/email (`PUT /users/me`), смена пароля (`POST /users/me/password`), загрузка аватара.

### Административный раздел

- Управление категориями, тегами и пользователями.
- Удаление в админке — через `confirmDelete`.

### Поиск

- `Home`: поле поиска + `useDebounce` (350ms), `search` в `GET /articles/`; пустое состояние по `debouncedSearch`.

### WebSocket

- `/ws/articles` и `/ws/article/{id}` — публичные каналы (без токена).
- `/ws/users` — защищённый канал.
- Для `/ws/users` фронтенд получает одноразовый ticket через `POST /api/v1/auth/ws-ticket` и передаёт его в WebSocket URL как query-параметр `ticket`. JWT в query-параметрах не используется.
- `ws/client.ts`: соединение на path, reconnect (backoff 1s→30s), не переподключается на 1008, дедуп по `event_id`, рефкаунт подписчиков (закрытие только при 0).
- `useWsChannel`, `handlers.ts` (применение к кэшам, invalidate fallback).

## Управление состоянием

- React Query — серверные данные, кеширование и инвалидация.
- Zustand — состояние авторизации и модальных окон.
- Axios — HTTP-клиент, Bearer-токен и обновление access token.
- WebSocket — получение событий и синхронизация кеша.

## Тестирование и проверки

```bash
npm run lint
npm run build
npm run test
npm run test:coverage
```

- `npm run lint` — ESLint.
- `npm run build` — `tsc -b && vite build`.
- `npm run test` — Vitest (run).
- `npm run test:coverage` — Vitest + coverage.

Тесты покрывают чистые утилиты и часть компонентов/хуков (например, `ArticleCard`, `ArticleForm`, `CommentForm`, `ProfileModal`, `AdminRoute`, `Header`, `useArticleMutations`, `useLike`, `useAdmin`, `client`, `ws/client`, `ws/handlers`, `ws/types`). Компоненты и хуки покрыты частично.

CI (`.github/workflows/ci.yml`) — lint + build на push/PR в `main` и `master`. Тесты в CI не запускаются.

## Известные ограничения

- Тесты покрывают не все компоненты и хуки.
- Тёмная тема убрана; при возврате — восстановить.

## Связанный проект — Backend

https://github.com/wk00FF/content-api

## Автор

william — 2026.
