# Content API — Frontend

Фронтенд для контент-платформы Content API: лента статей, страница статьи, вложенные комментарии (дерево до 5 уровней), лайки, аутентификация по JWT и real-time обновления через WebSocket.

Стек: Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui + React Query + Zustand + Axios.

Бэкенд — отдельный проект (FastAPI + PostgreSQL + Redis). Фронт самодостаточен и общается с бэком по REST и WebSocket.

## Требования

- Node.js 20+ (рекомендуется 20 LTS)
- npm 10+
- Docker (опционально, для запуска в контейнере)
- Запущенный бэкенд Content API (для полноценной работы)

## Быстрый старт (dev)

```bash
npm install
copy .env.example .env
npm run dev
```

Приложение будет доступно на `http://localhost:5173`.

Для dev-режима в `.env` должны быть указаны адреса бэкенда (`VITE_API_URL=http://localhost:8000/api/v1`, `VITE_WS_URL=ws://localhost:8000`), потому что Vite dev-сервер не проксирует запросы. Бэкенд должен быть запущен.

## Переменные окружения

Файл `.env` (локально) или `.env.example` (шаблон).

| Переменная | По умолчанию (в коде) | Описание |
|------------|------------------------|----------|
| `VITE_API_URL` | `/api/v1` | Базовый URL REST API. В dev — `http://localhost:8000/api/v1`. В Docker за nginx — не задаётся (относительный `/api/v1`, same-origin). |
| `VITE_WS_URL` | `ws://<window.location.host>` | Базовый URL WebSocket. В dev — `ws://localhost:8000`. В Docker — не задаётся (строится от текущего хоста). |

Vite вшивает `VITE_*` переменные на этапе сборки. После изменения `.env` нужна пересборка (`npm run build` или `docker compose up --build`).

## Запуск в Docker

Фронт собирается в отдельный контейнер: nginx раздаёт статику и проксирует `/api/` и `/ws/` на бэкенд.

```bash
docker compose up --build -d
docker compose ps
docker compose logs frontend
docker compose down
```

Приложение будет доступно на `http://localhost:8080`.

Как это работает:

- `Dockerfile` — multi-stage: стадия `build` (`node:20-alpine`, `npm ci` + `npm run build` → статика в `dist/`), стадия `runtime` (`nginx:alpine`, копирует `dist/` и `nginx.conf`).
- `nginx.conf`:
  - `location /` — SPA fallback (`try_files ... /index.html`);
  - `location /api/` — проксирует на `http://host.docker.internal:8000/api/`;
  - `location /ws/` — проксирует на `http://host.docker.internal:8000/ws/` с заголовками `Upgrade`/`Connection`;
  - статика (`js/css/png/svg/woff2`) кэшируется на 1 год.
- `docker-compose.yml` — только сервис `frontend` (`8080:80`), `extra_hosts: host.docker.internal:host-gateway`.

Контейнер фронта не содержит бэкенд, БД и Redis. Бэкенд должен быть запущен отдельно и доступен на хосте по порту `8000` (например, `docker compose up` в репозитории бэкенда). Для Linux `host.docker.internal` резолвится через `extra_hosts`.

## Структура проекта

```text
content-api-frontend/
├── .github/workflows/ci.yml     # CI (lint + build)
├── nginx.conf                   # Конфиг nginx (SPA fallback + прокси /api, /ws)
├── Dockerfile                   # Multi-stage сборка (node → nginx)
├── docker-compose.yml           # Отдельный контейнер frontend
├── .dockerignore
├── .env.example
├── index.html
├── package.json
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── vite.config.ts
├── components.json              # Конфиг shadcn/ui
├── TECHDEBT.md                  # Отложенные мелочи
└── src/
    ├── main.tsx                 # Точка входа
    ├── index.css                # Tailwind v4 + CSS-переменные shadcn
    ├── api/                     # HTTP-клиент и API-функции
    │   ├── client.ts            # axios-инстансы + JWT-интерцепторы
    │   ├── auth.ts              # login/register/refresh/getMe
    │   ├── articles.ts          # статьи + лайки + комментарии статьи
    │   └── comments.ts          # создание/reply/лайки комментариев
    ├── components/
    │   ├── ui/                  # shadcn-компоненты (button, input, card, ...)
    │   └── layout/              # Header, App
    ├── features/
    │   ├── articles/            # ArticleCard, LikeButton
    │   └── comments/            # CommentItem, CommentForm
    ├── hooks/                   # useAuth, useArticles, useArticle, useLike
    ├── lib/                     # tokens, errors, comments, utils (cn)
    ├── pages/                   # Home, ArticlePage, Login, Register
    ├── store/                   # zustand auth-стор
    ├── types/                   # TS-типы (article, comment, pagination, auth, user)
    └── ws/                      # WebSocket-клиент, хук, обработчики событий
```

## Архитектура

### Аутентификация

- JWT: access + refresh хранятся в `localStorage`.
- `POST /auth/login` — form-data (`username=email`, `password`), не JSON.
- `POST /auth/refresh` — JSON `{ refresh_token }`.
- `src/api/client.ts`:
  - request-интерцептор добавляет `Authorization: Bearer <access>`;
  - response-интерцептор на 401: один refresh (с очередью для параллельных запросов), повтор исходного запроса; при неудаче — `clearTokens()` + событие `auth:logout` (стор разлогинивает);
  - auth-эндпоинты (`/auth/login`, `/auth/refresh`, `/auth/register`) не попадают под refresh (защита от рекурсии).
- `src/store/auth.ts` (zustand): `user`, `token`, `isAuthenticated`, `setAuth`, `logout`, `init` (восстановление сессии при старте через `getMe`).
- Аноним читает всё; писать (комментарии, лайки) не может — формы скрыты, показывается приглашение войти.

### Данные (React Query)

- `['articles', params]` — лента статей (пагинация, сортировка).
- `['article', id]` — статья.
- `['article-comments', id]` — дерево комментариев.
- Лайки: оптимистичное обновление кэша (`onMutate`), откат при ошибке (`onError`), инвалидация (`onSettled`). Для статей обновляются и `['article', id]`, и все `['articles']`.

### Комментарии

- Дерево: `GET /articles/{id}/comments` возвращает корни с `replies`.
- `CommentItem` рендерит рекурсивно (`ml-4 border-l pl-4`), глубина ограничена визуально (бэк: `max_depth=5`, при ответе на depth 5 — схлопывание).
- Создание: корневой — `POST /comments/ { text, article_id }`, ответ — `POST /comments/{id}/reply { text }`.
- Автор комментария: `comment.user?.name` (бэк отдаёт вложенный `user: { id, name }`), фолбэк — `Пользователь #id` / `Аноним`.

## WebSocket

- Каналы (read-only, клиент только слушает):
  - `/ws/articles` — события статей (`article_created/updated/deleted`) и лайки статей (`like_added/removed`);
  - `/ws/article/{id}` — комментарии статьи (`comment_created/updated/deleted`) и лайки статей/комментариев.
- Токен: `?token=<access>` в query (опционален для публичных каналов).
- Формат сообщения: `{ type, data, event_id, ts }`.
- `src/ws/client.ts`:
  - отдельное соединение на путь (Map);
  - reconnect с exponential backoff (1s → 2s → ... → max 30s), сброс при open;
  - не переподключается при коде `1008` (policy violation);
  - дедупликация по `event_id` (Set + вытеснение, 500 последних).
- `src/ws/useWs.ts` — хук `useWsChannel(path, onMessage)`: подписка при монтировании, отписка/закрытие при размонтировании; `onMessage` хранится в ref.
- `src/ws/handlers.ts` — применение событий к кэшам React Query:
  - `applyArticleListEvent` — лента (`created` вставка, `updated` замена, `deleted` удаление, `like_*` счётчик);
  - `applyArticleEvent` — страница статьи;
  - `applyCommentEvent` — дерево комментариев (вставка по `parent_id`, обновление/удаление рекурсивно, лайки по `target_id`);
  - при неуверенности (не нашли родителя/коммент) — `invalidateQueries` (fallback).

WS-события — нотификации, не замена REST. После события можно применить payload локально (как сейчас) или перезапросить REST. Лайт-payload не содержит «богатых» полей (`user`, `category`, `tags`, вложенный `user` комментария) — они появятся после инвалидации/перезапроса.

## Взаимодействие с бэкендом

Контракты (базовый URL `http://localhost:8000/api/v1` в dev, `/api/v1` в Docker):

- Auth: `POST /auth/register` (JSON), `POST /auth/login` (form-data), `POST /auth/refresh` (JSON).
- Статьи: `GET /articles/` (limit/offset/фильтры/сортировка), `GET/POST/PUT/DELETE /articles/{id}`, `GET /articles/{id}/comments`, `POST/DELETE /articles/{id}/like`.
- Комментарии: `POST /comments/`, `POST /comments/{id}/reply`, `PUT/DELETE /comments/{id}`, `POST/DELETE /comments/{id}/like`.
- Пользователи: `GET/PUT /users/me`, `POST /users/me/password`.

Полная документация бэкенда — Swagger: `http://localhost:8000/docs`.

## Скрипты

| Скрипт | Описание |
|--------|----------|
| `npm run dev` | Dev-сервер Vite (`http://localhost:5173`) |
| `npm run build` | `tsc -b && vite build` — тайпчек + продакшн-сборка |
| `npm run preview` | Предпросмотр собранной статики |
| `npm run lint` | ESLint (flat config) |

## Сборка и проверки

```bash
npm run lint
npm run build
```

Обе команды должны быть зелёными. CI (`.github/workflows/ci.yml`) гоняет их на каждый push/PR в `main`.

## Известные ограничения / техдолг

См. `TECHDEBT.md`. Коротко:

- Нет автотестов (vitest) — на будущее.
- Бандл >500 kB — code-splitting/lazy-роуты на будущее.
- WS-соединения без рефкаунта подписчиков (сейчас одна подписка на канал).
- При `depth >= 5` визуальный отступ не схлопывается (бэк глубже 5 не отдаёт).

## Автор

william — 2026.