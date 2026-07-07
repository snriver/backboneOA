-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
