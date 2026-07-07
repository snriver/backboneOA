-- CreateTable
CREATE TABLE "integration_configs" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "type" VARCHAR(16) NOT NULL DEFAULT 'sap',
    "base_url" VARCHAR(256) NOT NULL,
    "username" VARCHAR(128),
    "password" VARCHAR(256),
    "client_id" VARCHAR(16),
    "auth_type" VARCHAR(16) NOT NULL DEFAULT 'basic',
    "timeout" INTEGER NOT NULL DEFAULT 30000,
    "retry_count" INTEGER NOT NULL DEFAULT 3,
    "retry_delay" INTEGER NOT NULL DEFAULT 5000,
    "status" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_mappings" (
    "id" TEXT NOT NULL,
    "config_id" TEXT NOT NULL,
    "entity" VARCHAR(32) NOT NULL,
    "direction" VARCHAR(16) NOT NULL DEFAULT 'bidirectional',
    "fields_json" JSONB NOT NULL,
    "sync_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sync_frequency" VARCHAR(16) NOT NULL DEFAULT 'manual',
    "last_sync_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "data_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_logs" (
    "id" TEXT NOT NULL,
    "config_id" TEXT NOT NULL,
    "entity" VARCHAR(32) NOT NULL,
    "direction" VARCHAR(16) NOT NULL,
    "status" VARCHAR(16) NOT NULL DEFAULT 'pending',
    "record_count" INTEGER NOT NULL DEFAULT 0,
    "error_count" INTEGER NOT NULL DEFAULT 0,
    "error_detail" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "integration_configs_code_key" ON "integration_configs"("code");

-- CreateIndex
CREATE UNIQUE INDEX "data_mappings_config_id_entity_key" ON "data_mappings"("config_id", "entity");

-- CreateIndex
CREATE INDEX "sync_logs_config_id_entity_created_at_idx" ON "sync_logs"("config_id", "entity", "created_at");

-- AddForeignKey
ALTER TABLE "data_mappings" ADD CONSTRAINT "data_mappings_config_id_fkey" FOREIGN KEY ("config_id") REFERENCES "integration_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_logs" ADD CONSTRAINT "sync_logs_config_id_fkey" FOREIGN KEY ("config_id") REFERENCES "integration_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
