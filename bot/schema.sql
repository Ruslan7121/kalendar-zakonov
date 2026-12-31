-- 15.11.2026: статистика пользователей бота и мини-приложения @kalendar_zakonov_bot.
-- Храним только хэш Telegram id (sha256 с солью из meta), без имен и логинов; время — секунды Unix.
CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  src TEXT NOT NULL DEFAULT 'app'
);
CREATE INDEX IF NOT EXISTS users_last ON users(last_seen);
CREATE INDEX IF NOT EXISTS users_first ON users(first_seen);
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
-- 21.11.2026: уведомления. Только у тех, кто сам включил их в приложении: chat_id (нужен, чтобы написать), метки и настройки. Отключил в приложении — строка удаляется.
CREATE TABLE IF NOT EXISTS subs (
  chat_id INTEGER PRIMARY KEY,
  tags TEXT NOT NULL,
  prefs TEXT NOT NULL,
  since INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sent (
  chat_id INTEGER NOT NULL,
  ev TEXT NOT NULL,
  ts INTEGER NOT NULL,
  PRIMARY KEY (chat_id, ev)
);
-- 03.12.2026: id сообщений личного чата (бот и команды пользователя): /start удаляет всё предыдущее. Бот создаёт таблицу и сам (IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS chat_msgs (
  chat_id INTEGER NOT NULL,
  msg_id INTEGER NOT NULL,
  ts INTEGER NOT NULL,
  PRIMARY KEY (chat_id, msg_id)
);
-- 03.12.2026: наборы «Моих интересов» (экран «⭐️ Мои интересы» в сводке): chat_id = id пользователя, sets — JSON [{w, t, c, on}] (до 10). Бот создаёт таблицу и сам (IF NOT EXISTS).
-- period (d/w/m), notify (1/0, утренние уведомления по наборам, по умолчанию 1) и last_notified (дата/месяц последней рассылки) добавляются лениво в worker (ALTER TABLE).
CREATE TABLE IF NOT EXISTS my_sets (
  chat_id INTEGER PRIMARY KEY,
  sets TEXT NOT NULL,
  updated INTEGER NOT NULL
);
-- 04.12.2026: идеи читателей. Здесь имя и ник нужны, чтобы владелец открыл профиль. Остальные таблицы по-прежнему без имен.
CREATE TABLE IF NOT EXISTS ideas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  text TEXT NOT NULL,
  uid INTEGER,
  username TEXT,
  name TEXT,
  src TEXT NOT NULL DEFAULT 'web'
);

-- Подмножество сайта с меткой ref=owner. Тот же хэш, без URL или параметров браузера.
CREATE TABLE IF NOT EXISTS owner_visits (
  uid TEXT PRIMARY KEY,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);

-- Проверенные посещения: отдельная история, предыдущие анонимные визиты не считаются подтвержденными.
-- first_net: соленый дневной псевдоним сети только для лимита новых устройств; удаляется после суток.
CREATE TABLE IF NOT EXISTS verified_visits (
  uid TEXT PRIMARY KEY,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  legacy INTEGER NOT NULL DEFAULT 0,
  first_net TEXT
);
CREATE INDEX IF NOT EXISTS verified_visits_first_net ON verified_visits(first_net);
CREATE INDEX IF NOT EXISTS verified_visits_last ON verified_visits(last_seen);
