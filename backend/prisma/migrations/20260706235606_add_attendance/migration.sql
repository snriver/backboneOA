-- CreateTable
CREATE TABLE "shifts" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(64) NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "start_time" VARCHAR(8) NOT NULL,
    "end_time" VARCHAR(8) NOT NULL,
    "grace_minutes" INTEGER NOT NULL DEFAULT 0,
    "color" VARCHAR(16),
    "status" INTEGER NOT NULL DEFAULT 1,
    "description" VARCHAR(256),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shift_schedules" (
    "id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "shift_id" TEXT NOT NULL,
    "schedule_date" DATE NOT NULL,
    "status" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shift_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_records" (
    "id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "employee_no" VARCHAR(32),
    "employee_name" VARCHAR(64),
    "record_date" DATE NOT NULL,
    "shift_id" TEXT,
    "check_in" TIMESTAMP(3),
    "check_out" TIMESTAMP(3),
    "status" VARCHAR(16) NOT NULL DEFAULT 'normal',
    "late_minutes" INTEGER NOT NULL DEFAULT 0,
    "work_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "source" VARCHAR(16) NOT NULL DEFAULT 'manual',
    "device_id" VARCHAR(64),
    "device_name" VARCHAR(64),
    "location" VARCHAR(256),
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "remark" VARCHAR(512),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_devices" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "device_code" VARCHAR(64) NOT NULL,
    "device_type" VARCHAR(32) NOT NULL,
    "ip_address" VARCHAR(45),
    "port" INTEGER,
    "endpoint" VARCHAR(256),
    "auth_token" VARCHAR(512),
    "status" INTEGER NOT NULL DEFAULT 1,
    "last_sync_at" TIMESTAMP(3),
    "sync_config" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_devices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shifts_code_key" ON "shifts"("code");

-- CreateIndex
CREATE INDEX "shift_schedules_schedule_date_idx" ON "shift_schedules"("schedule_date");

-- CreateIndex
CREATE UNIQUE INDEX "shift_schedules_employee_id_schedule_date_key" ON "shift_schedules"("employee_id", "schedule_date");

-- CreateIndex
CREATE INDEX "attendance_records_employee_id_record_date_idx" ON "attendance_records"("employee_id", "record_date");

-- CreateIndex
CREATE INDEX "attendance_records_record_date_idx" ON "attendance_records"("record_date");

-- CreateIndex
CREATE INDEX "attendance_records_status_idx" ON "attendance_records"("status");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_devices_device_code_key" ON "attendance_devices"("device_code");

-- AddForeignKey
ALTER TABLE "shift_schedules" ADD CONSTRAINT "shift_schedules_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_schedules" ADD CONSTRAINT "shift_schedules_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
