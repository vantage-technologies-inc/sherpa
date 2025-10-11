import { Sequelize } from 'sequelize';

// Initialize Sequelize with PostgreSQL
const sequelize = new Sequelize(
  process.env.DATABASE_URL || '',
  {
    dialect: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'sherpa_production',
    username: process.env.DB_USER || 'sherpa_user',
    password: process.env.DB_PASSWORD || '',
    
    // A2 Hosting specific settings
    dialectOptions: {
      ssl: process.env.DB_SSL === 'true' ? {
        require: true,
        rejectUnauthorized: false
      } : false
    },
    
    // Connection pool settings
    pool: {
      max: 20,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    
    // Logging
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    
    // Timezone
    timezone: '+00:00',
    
    // Define options
    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: true
    }
  }
);

// Test database connection
export async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established successfully.');
    return true;
  } catch (error) {
    console.error('❌ Unable to connect to database:', error);
    return false;
  }
}

// Close database connection
export async function closeConnection() {
  await sequelize.close();
  console.log('Database connection closed.');
}

export default sequelize;