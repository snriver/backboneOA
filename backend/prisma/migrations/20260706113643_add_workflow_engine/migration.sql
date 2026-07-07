-- CreateTable
CREATE TABLE "process_definitions" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "category" VARCHAR(32) NOT NULL DEFAULT 'OA',
    "description" VARCHAR(512),
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" INTEGER NOT NULL DEFAULT 1,
    "flow_json" JSONB NOT NULL,
    "form_template_id" TEXT,
    "created_by" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "process_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "process_instances" (
    "id" TEXT NOT NULL,
    "definition_id" TEXT NOT NULL,
    "title" VARCHAR(256) NOT NULL,
    "business_type" VARCHAR(32) NOT NULL,
    "business_id" VARCHAR(64),
    "flow_snapshot" JSONB NOT NULL,
    "form_data" JSONB,
    "status" VARCHAR(16) NOT NULL DEFAULT 'running',
    "current_node_ids" JSONB NOT NULL DEFAULT '[]',
    "applicant_id" TEXT NOT NULL,
    "applicant_name" VARCHAR(64),
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "process_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "process_tasks" (
    "id" TEXT NOT NULL,
    "instance_id" TEXT NOT NULL,
    "node_id" VARCHAR(64) NOT NULL,
    "node_name" VARCHAR(128),
    "assignee_id" TEXT NOT NULL,
    "assignee_name" VARCHAR(64),
    "status" VARCHAR(16) NOT NULL DEFAULT 'pending',
    "comment" VARCHAR(1024),
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "due_at" TIMESTAMP(3),
    "branch" VARCHAR(32),

    CONSTRAINT "process_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_templates" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "description" VARCHAR(512),
    "status" INTEGER NOT NULL DEFAULT 1,
    "fields_json" JSONB NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leave_requests" (
    "id" TEXT NOT NULL,
    "applicant_id" TEXT NOT NULL,
    "applicant_name" VARCHAR(64),
    "leave_type" VARCHAR(16) NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "days" DOUBLE PRECISION NOT NULL,
    "reason" VARCHAR(1024),
    "status" VARCHAR(16) NOT NULL DEFAULT 'pending',
    "instance_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leave_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expense_requests" (
    "id" TEXT NOT NULL,
    "applicant_id" TEXT NOT NULL,
    "applicant_name" VARCHAR(64),
    "expense_type" VARCHAR(32) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "description" VARCHAR(1024),
    "attachments" JSONB,
    "status" VARCHAR(16) NOT NULL DEFAULT 'pending',
    "instance_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expense_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "process_definitions_code_key" ON "process_definitions"("code");

-- CreateIndex
CREATE INDEX "process_instances_applicant_id_idx" ON "process_instances"("applicant_id");

-- CreateIndex
CREATE INDEX "process_instances_status_idx" ON "process_instances"("status");

-- CreateIndex
CREATE INDEX "process_instances_business_type_business_id_idx" ON "process_instances"("business_type", "business_id");

-- CreateIndex
CREATE INDEX "process_tasks_assignee_id_status_idx" ON "process_tasks"("assignee_id", "status");

-- CreateIndex
CREATE INDEX "process_tasks_instance_id_idx" ON "process_tasks"("instance_id");

-- CreateIndex
CREATE UNIQUE INDEX "form_templates_code_key" ON "form_templates"("code");

-- CreateIndex
CREATE INDEX "leave_requests_applicant_id_idx" ON "leave_requests"("applicant_id");

-- CreateIndex
CREATE INDEX "expense_requests_applicant_id_idx" ON "expense_requests"("applicant_id");

-- AddForeignKey
ALTER TABLE "process_definitions" ADD CONSTRAINT "process_definitions_form_template_id_fkey" FOREIGN KEY ("form_template_id") REFERENCES "form_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "process_instances" ADD CONSTRAINT "process_instances_definition_id_fkey" FOREIGN KEY ("definition_id") REFERENCES "process_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "process_tasks" ADD CONSTRAINT "process_tasks_instance_id_fkey" FOREIGN KEY ("instance_id") REFERENCES "process_instances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
