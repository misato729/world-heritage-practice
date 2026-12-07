-- CreateTable
CREATE TABLE "service_updates" (
    "id" SERIAL NOT NULL,
    "published_on" DATE NOT NULL,
    "content" TEXT NOT NULL,
    "lock_version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "service_updates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "service_updates_published_on_id_idx" ON "service_updates"("published_on", "id");


ALTER TABLE "service_updates"
    ADD CONSTRAINT "service_updates_content_check" CHECK (char_length(content) BETWEEN 1 AND 2000 AND content ~ '[^[:space:]]'),
    ADD CONSTRAINT "service_updates_version_check" CHECK (lock_version >= 0),
    ADD CONSTRAINT "service_updates_date_check" CHECK (published_on BETWEEN DATE '0001-01-01' AND DATE '9999-12-31');

INSERT INTO "service_updates" ("published_on", "content") VALUES
    ('2026-11-29', '2級の模擬試験11〜20を改訂しました。'),
    ('2026-12-01', '1級の模擬試験16〜20を公開しました。'),
    ('2026-12-04', '準1級の模擬試験11〜20を公開しました。');
