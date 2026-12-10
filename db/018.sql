CREATE TABLE schedule_events (
 id CHAR(36) PRIMARY KEY,
 kind ENUM('extra','blocked') NOT NULL,
 day DATE NOT NULL,
 time VARCHAR(5) NOT NULL,
 recurrence ENUM('none','daily','weekdays','weekly') NOT NULL DEFAULT 'none',
 until_day DATE NULL,
 until_key DATE GENERATED ALWAYS AS (COALESCE(until_day, '9999-12-31')) STORED,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY schedule_event_rule (kind,day,time,recurrence,until_key),
 CHECK (until_day IS NULL OR until_day >= day),
 CHECK (recurrence <> 'none' OR until_day IS NULL),
 CHECK (time REGEXP '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR (kind='blocked' AND time='*'))
);
