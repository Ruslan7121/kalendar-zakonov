# Календарь законов

**Знать, что меняется в законах, когда и кого это коснётся.**

[Открыть приложение](https://ruslan7121.github.io/kalendar-zakonov/) · [Открыть в Telegram](https://t.me/kalendar_zakonov_bot) · [English overview](#english-overview)

Бесплатный независимый общественно полезный проект. Работает на телефоне и компьютере, без обязательной регистрации.

## English overview

**Law Calendar (Календарь законов)** is a free, independent civic-tech web application and Telegram Mini App that makes Russian legislative and government information accessible to everyone.

Official information is scattered across legislative tracking systems, voting databases, government websites and lengthy PDFs. Law Calendar brings these sources together in a single mobile-friendly experience. It helps people answer four practical questions: what was proposed, how it was voted on, when a law takes effect, and whom it affects.

### What makes it different

- A calendar of laws already in force and upcoming effective dates, not simply a list of published acts.
- Parliamentary voting outcomes by reading, with visual breakdowns of votes across factions and a timeline of the bill's progress.
- Government decisions and official news alongside legislation.
- Plain-language summaries, impact explanations and, where the source supports it, before-and-after comparisons.
- Search across the archive, personalized interest filters, shareable cards and calendar reminders.

The distinctive feature is this combination: the legislative process, voting transparency and practical impact in one free interface built for ordinary citizens rather than legal specialists. The product is not an official government service and does not provide individualized legal advice.

### Built with AI, maintained with engineering discipline

The project is independently led by a technical manager without a professional software engineering background. Codex and other AI tools help with coding, review, debugging, data processing, test development and maintenance. The owner directs product decisions and verifies the result.

React, TypeScript and Python power the application; GitHub Actions automate data collection, validation, testing and deployment to GitHub Pages. Chrome and WebKit regression tests protect the mobile experience. An AI-assisted editorial workflow summarizes official documents, checks factual details against primary sources and flags missing or unverified information rather than inventing it.

The goal is to make trustworthy legislative information easier to understand and to build a maintainable civic-tech platform with transparent source links and a reproducible data pipeline.

[Live application](https://ruslan7121.github.io/kalendar-zakonov/) · [Telegram Mini App](https://t.me/kalendar_zakonov_bot) · [Source repository](https://github.com/Ruslan7121/kalendar-zakonov) · [Technical quality](docs/QUALITY.md)

## О проекте

«Календарь законов» создан для людей, которым важно понимать, какие решения принимают органы власти и как эти решения связаны с их повседневной жизнью.

Сегодня для этого приходится следить за несколькими официальными ресурсами: искать законопроект, выяснять результаты чтений и голосований, читать объёмные документы и отдельно проверять дату вступления закона в силу. Проект объединяет эту информацию в одной понятной системе.

**Особенность проекта** — не отдельная база документов и не новостной агрегатор, а связь между законодательным процессом, результатом голосования, датой вступления в силу и реальными изменениями для человека. Информация подаётся простым языком с прямыми ссылками на первоисточники.

![Вступают в силу на компьютере](docs/img/current/desktop-laws.png)

## Что можно делать в приложении

| Раздел | Возможности |
|---|---|
| **Вступают в силу** | Следить за уже действующими и будущими законами по календарю дат, изучать изменения и добавлять события в личный календарь. |
| **Пленарные заседания** | Смотреть повестку, результаты чтений и голосований, распределение голосов по фракциям и путь законопроекта. Выбирать день, неделю, месяц или год. |
| **Работа госорганов** | Изучать документы Президента, Правительства, Совета Федерации, Банка России и профильных ведомств за выбранный период. |
| **Новости** | Читать официальные новости органов власти с переходом к источнику. |

Поиск по тексту, номеру законопроекта и меткам помогает находить нужное в архиве. В разделах законов и голосований можно сохранять наборы интересов, например «Семьи с детьми» или «Предприниматели», и сочетать категории «Для кого», «Тема», «Что меняется». Карточками можно делиться по прямой ссылке.

В карточках есть короткий заголовок, «Суть», «Кого коснётся», сведения о голосовании или документе, а при наличии подтверждённых данных — сравнение «Было / Стало» и путь закона. Законопроект не выдаётся за вступивший в силу закон.

Сайт адаптирован для телефонов, поддерживает светлую и тёмную темы. Пользоваться приложением можно и в Telegram.

### Экраны приложения

Снимки опубликованной версии от 12 декабря 2026 года.

| Раздел | Телефон | Компьютер |
|---|---|---|
| Вступают в силу | [Лента](docs/img/current/phone-laws.png) | [Лента](docs/img/current/desktop-laws.png) |
| Пленарные заседания | [Голосования](docs/img/current/phone-sessions.png) | [Голосования](docs/img/current/desktop-sessions.png) |
| Работа госорганов | [Карта органов](docs/img/current/phone-agencies.png) | [Карта органов](docs/img/current/desktop-agencies.png) |
| Новости | [Лента](docs/img/current/phone-news.png) | [Лента](docs/img/current/desktop-news.png) |

## Достоверность информации

- Используются официальные источники, включая подлинные тексты законов и документы органов власти.
- При подготовке карточек проверяются даты, суммы, номера статей, условия и исключения; при необходимости распознаются сканы официальных документов.
- Если сведений недостаточно, они не додумываются. Неподтверждённые данные остаются на проверке.
- Автоматический сбор сверяется с первоисточниками; результаты проверок и ошибки учитываются при последующих обновлениях.

Проект независимый, не является официальным государственным ресурсом и не заменяет индивидуальную юридическую консультацию.

## Как устроен проект

Проект разработан и развивается самостоятельно с помощью Codex и других ИИ-инструментов. Автор определяет цели, дизайн и продуктовые решения, а ИИ помогает реализовывать функции, писать и проверять код, автоматизировать сбор и контролировать качество данных.

```
Официальные источники → сбор (Python) → исходный архив → JSON → React / TypeScript
                               ↑              ↑                   ↓
                         GitHub Actions   редактура с ИИ     GitHub Pages
```

1. **Сбор данных.** GitHub Actions запускает скрипты по расписанию: результаты голосований, законопроекты, документы органов и новости.
2. **Редактура.** ИИ-агент готовит понятные описания по официальным текстам и пояснительным запискам согласно [правилам проекта](AGENTS.md).
3. **Проверка.** Схема данных, типизация, стиль кода, функциональные и браузерные тесты (Chrome и WebKit). Нарушения критических проверок блокируют публикацию; неподготовленные тексты не подменяются догадками.
4. **Публикация.** Сборка размещается на GitHub Pages штатным конвейером. Данные разделены на индекс и месячные архивы, чтобы не загружать всё сразу на телефоне.

### Структура репозитория

| Путь | Назначение |
|---|---|
| `src/` | React-интерфейс, компоненты, исходный архив `data.ts` и его объединение |
| `data/` | Производные JSON-данные: `core.json`, `index.json`, месячные архивы |
| `web/` | Сборка, загрузка данных, новости, статические страницы, RSS и ICS |
| `pipeline/` | Сбор, проверка, преобразование, публикация и вспомогательные инструменты |
| `extracts/` | Выжимки и распознанные тексты официальных документов |
| `tests/` | Тесты Python, JavaScript и браузерные сценарии |
| `bot/` | Telegram-бот, уведомления и статистика (Cloudflare Worker и D1) |
| `docs/` | Документация и материалы проекта |

Ветка `main` содержит исходники; `gh-pages` — опубликованную сборку и формируется только штатным скриптом.

## Запуск локально

Нужны Node.js 22+ и Python 3.10+. Для сборщиков данных также требуются `curl`, `pdftotext` и зависимости из `requirements.txt`.

```bash
npm ci
npm run build
npm run serve
```

Приложение откроется по адресу http://localhost:8000.

```bash
npm run typecheck
npm run check:style
npm test
```

Для работы со сборщиками и публикацией см. [описание конвейера](docs/PIPELINE.md).

## Документация

| Файл | Содержание |
|---|---|
| [FEATURES.md](docs/FEATURES.md) | Возможности приложения, поиск, фильтры и примеры |
| [QUALITY.md](docs/QUALITY.md) | Контроль качества, тестирование, публикация |
| [PIPELINE.md](docs/PIPELINE.md) | Конвейер данных и сборка |
| [AGENTS.md](AGENTS.md) | Инструкции для ИИ-агентов |
| [BOT_PROMPT.md](docs/BOT_PROMPT.md) | Правила редакторской работы |
| [ACCESS.md](docs/ACCESS.md) | Доступ к официальным источникам |
| [REFACTORING.md](docs/REFACTORING.md) | История архитектурных изменений |
| [STATUS.md](docs/STATUS.md) | Состояние наполнения (формируется скриптом) |
| [UI_STABILITY.md](docs/UI_STABILITY.md) | Стабильность интерфейса и мобильные тесты |
| [TOKENS.md](docs/TOKENS.md) | Экономия ресурсов ИИ |
| [BOT.md](docs/BOT.md) | Telegram-бот и уведомления |
| [ANALYTICS.md](docs/ANALYTICS.md) | Правила учёта посещаемости |
| [CHANGELOG.md](docs/CHANGELOG.md) | Журнал изменений |

## Первоисточники

[СОЗД](https://sozd.duma.gov.ru) · [Голосования Госдумы](http://vote.duma.gov.ru) · [Госдума](http://duma.gov.ru) · [Совет Федерации](http://council.gov.ru) · [Правительство](http://government.ru) · [Президент](http://kremlin.ru) · [Официальное опубликование](http://publication.pravo.gov.ru) · [Банк России](https://www.cbr.ru) · [Минфин](https://minfin.gov.ru) · [Минтруд](https://mintrud.gov.ru) · [Минюст](https://minjust.gov.ru)
