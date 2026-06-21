/*
  # Создание таблицы секретов

  1. Новые таблицы
    - `secrets`
      - `id` (uuid, первичный ключ) - уникальный идентификатор секрета
      - `name` (text) - название секрета
      - `value` (text) - значение секрета (зашифровано)
      - `description` (text, опционально) - описание секрета
      - `category` (text, опционально) - категория для группировки секретов
      - `created_at` (timestamptz) - время создания
      - `updated_at` (timestamptz) - время последнего обновления
      - `user_id` (uuid) - владелец секрета

  2. Безопасность
    - Включение RLS для таблицы `secrets`
    - Политика для просмотра только своих секретов
    - Политика для создания секретов
    - Политика для обновления только своих секретов
    - Политика для удаления только своих секретов

  3. Важные заметки
    - Все секреты привязаны к пользователю через user_id
    - RLS гарантирует, что пользователи могут видеть только свои секреты
    - Автоматическое обновление updated_at при изменении записи
*/

CREATE TABLE IF NOT EXISTS secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  value text NOT NULL,
  description text DEFAULT '',
  category text DEFAULT 'general',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid NOT NULL
);

ALTER TABLE secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own secrets"
  ON secrets FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own secrets"
  ON secrets FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own secrets"
  ON secrets FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own secrets"
  ON secrets FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_secrets_user_id ON secrets(user_id);
CREATE INDEX IF NOT EXISTS idx_secrets_category ON secrets(category);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_secrets_updated_at'
  ) THEN
    CREATE TRIGGER update_secrets_updated_at
      BEFORE UPDATE ON secrets
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;