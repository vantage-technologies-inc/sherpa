require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: console.log
});

async function createTables() {
  console.log('🚀 Starting Sherpa database migration...\n');

  try {
    // Test connection
    await sequelize.authenticate();
    console.log('✅ Connected to PostgreSQL database\n');

    // Create Users table
    console.log('Creating users table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255),
        avatar_url TEXT,
        phone VARCHAR(50),
        
        crm_platform VARCHAR(50),
        crm_user_id VARCHAR(255),
        crm_location_id VARCHAR(255),
        crm_company_id VARCHAR(255),
        
        role VARCHAR(50) DEFAULT 'team_member',
        permissions JSONB DEFAULT '{}',
        
        timezone VARCHAR(50) DEFAULT 'America/New_York',
        language VARCHAR(10) DEFAULT 'en',
        notification_preferences JSONB DEFAULT '{"email": true, "sms": false, "browser": true}',
        
        status VARCHAR(20) DEFAULT 'active',
        email_verified BOOLEAN DEFAULT false,
        
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        last_login_at TIMESTAMP,
        deleted_at TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_crm_user_id ON users(crm_user_id);
      CREATE INDEX IF NOT EXISTS idx_users_crm_location_id ON users(crm_location_id);
    `);
    console.log('✅ Users table created\n');

    // Create OAuth Tokens table
    console.log('Creating oauth_tokens table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS oauth_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        platform VARCHAR(50) NOT NULL,
        
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        expires_at TIMESTAMP NOT NULL,
        
        location_id VARCHAR(255),
        company_id VARCHAR(255),
        crm_user_id VARCHAR(255),
        
        scopes TEXT[],
        status VARCHAR(20) DEFAULT 'active',
        
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        last_refreshed_at TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_oauth_tokens_user_id ON oauth_tokens(user_id);
      CREATE INDEX IF NOT EXISTS idx_oauth_tokens_platform ON oauth_tokens(platform);
    `);
    console.log('✅ OAuth tokens table created\n');

    // Create Organizations table
    console.log('Creating organizations table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS organizations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(100) UNIQUE NOT NULL,
        
        crm_platform VARCHAR(50),
        crm_company_id VARCHAR(255),
        
        subscription_plan VARCHAR(50) DEFAULT 'free',
        subscription_status VARCHAR(20) DEFAULT 'active',
        
        settings JSONB DEFAULT '{}',
        
        logo_url TEXT,
        primary_color VARCHAR(7) DEFAULT '#0066CC',
        secondary_color VARCHAR(7) DEFAULT '#FF6B35',
        
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        deleted_at TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_organizations_slug ON organizations(slug);
    `);
    console.log('✅ Organizations table created\n');

    // Create Projects table
    console.log('Creating projects table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        
        name VARCHAR(255) NOT NULL,
        description TEXT,
        project_code VARCHAR(50) UNIQUE,
        
        crm_platform VARCHAR(50),
        crm_location_id VARCHAR(255),
        crm_opportunity_id VARCHAR(255),
        crm_contact_id VARCHAR(255),
        crm_workflow_id VARCHAR(255),
        
        status VARCHAR(20) DEFAULT 'planning',
        priority VARCHAR(20) DEFAULT 'medium',
        phase VARCHAR(100),
        progress_percentage INT DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
        
        start_date DATE,
        due_date DATE,
        completed_at TIMESTAMP,
        
        project_owner_id UUID REFERENCES users(id),
        created_by UUID REFERENCES users(id),
        team_members JSONB DEFAULT '[]',
        
        estimated_hours DECIMAL(10, 2),
        actual_hours DECIMAL(10, 2) DEFAULT 0,
        budget_amount DECIMAL(12, 2),
        budget_spent DECIMAL(12, 2) DEFAULT 0,
        
        tags TEXT[],
        visibility VARCHAR(20) DEFAULT 'team',
        auto_update_opportunity BOOLEAN DEFAULT true,
        workflow_trigger_enabled BOOLEAN DEFAULT true,
        client_portal_enabled BOOLEAN DEFAULT false,
        
        custom_fields JSONB DEFAULT '{}',
        
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        deleted_at TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_projects_org_id ON projects(organization_id);
      CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
      CREATE INDEX IF NOT EXISTS idx_projects_crm_opportunity_id ON projects(crm_opportunity_id);
    `);
    console.log('✅ Projects table created\n');

    // Create Tasks table
    console.log('Creating tasks table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
        
        title VARCHAR(500) NOT NULL,
        description TEXT,
        
        status VARCHAR(20) DEFAULT 'not_started',
        priority VARCHAR(20) DEFAULT 'medium',
        
        due_date TIMESTAMP,
        start_date TIMESTAMP,
        completed_at TIMESTAMP,
        
        assigned_to UUID REFERENCES users(id),
        created_by UUID REFERENCES users(id),
        
        crm_contact_id VARCHAR(255),
        crm_task_id VARCHAR(255),
        workflow_step_id VARCHAR(255),
        triggers_workflow BOOLEAN DEFAULT false,
        
        progress_percentage INT DEFAULT 0,
        
        parent_task_id UUID REFERENCES tasks(id),
        depends_on_task_ids UUID[],
        
        tags TEXT[],
        
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        deleted_at TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
      CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    `);
    console.log('✅ Tasks table created\n');

    // Create Activity Log table
    console.log('Creating activity_log table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS activity_log (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id),
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id UUID NOT NULL,
        project_id UUID REFERENCES projects(id),
        changes JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      );
      
      CREATE INDEX IF NOT EXISTS idx_activity_log_entity ON activity_log(entity_type, entity_id);
    `);
    console.log('✅ Activity log table created\n');

    // Create Webhook Events table
    console.log('Creating webhook_events table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS webhook_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        platform VARCHAR(50) NOT NULL,
        event_type VARCHAR(100) NOT NULL,
        event_id VARCHAR(255),
        payload JSONB NOT NULL,
        processed BOOLEAN DEFAULT false,
        processed_at TIMESTAMP,
        processing_error TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(platform, event_id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_webhook_events_processed ON webhook_events(processed);
    `);
    console.log('✅ Webhook events table created\n');

    // Create Sync Queue table
    console.log('Creating sync_queue table...');
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS sync_queue (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        platform VARCHAR(50) NOT NULL,
        location_id VARCHAR(255) NOT NULL,
        action VARCHAR(50) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id UUID NOT NULL,
        payload JSONB NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        attempts INT DEFAULT 0,
        max_attempts INT DEFAULT 3,
        last_error TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        completed_at TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue(status);
    `);
    console.log('✅ Sync queue table created\n');

    console.log('✅✅✅ All tables created successfully!\n');
    console.log('🎉 Sherpa database is ready!\n');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Run migration
createTables();