ALTER TABLE collections ADD COLUMN description TEXT NULL;

UPDATE collections SET description='' WHERE description IS NULL;

ALTER TABLE collections MODIFY description TEXT NOT NULL, DROP COLUMN position;
