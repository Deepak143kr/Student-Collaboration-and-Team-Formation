require('../src/config/loadEnv');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runSQLFile(connection, filePath) {
  const absolutePath = path.join(__dirname, '..', filePath);
  console.log(`Executing ${filePath}...`);
  const sql = fs.readFileSync(absolutePath, 'utf8');
  await connection.query(sql);
  console.log(`Successfully executed ${filePath}`);
}

async function main() {
  console.log('Connecting to MySQL...');
  
  // Connect without specifying the database so we can CREATE it
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: process.env.MYSQL_PORT || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    multipleStatements: true, // IMPORTANT: allows running whole .sql files
  });

  try {
    await runSQLFile(connection, 'db/schema.sql');
    await runSQLFile(connection, 'db/seed_categories.sql');
    await runSQLFile(connection, 'db/seed_skills.sql');
    
    // Also run unify users migrate just in case
    await runSQLFile(connection, 'db/migrate_unify_users.sql');
    
    console.log('Database setup complete! You can now run the app.');
  } catch (err) {
    console.error('Failed to setup database:', err);
  } finally {
    await connection.end();
  }
}

main();
