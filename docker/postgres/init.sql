-- SmartHub OAHR — PostgreSQL initialization
-- Creates the database if it doesn't exist (handled by POSTGRES_DB env var)
-- Add any extensions or initial schemas here

-- Enable useful extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Set default timezone
SET timezone = 'Asia/Shanghai';
