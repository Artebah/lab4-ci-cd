const { sequelize, Item } = require("./db");

async function migrate() {
  for (let attempt = 1; attempt <= 30; attempt++) {
    try {
      await sequelize.authenticate();
      break;
    } catch (error) {
      if (attempt === 30) throw error;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  await sequelize.transaction(async transaction => {
    await sequelize.query("SELECT pg_advisory_xact_lock(42004)", { transaction });
    await sequelize.query("CREATE TABLE IF NOT EXISTS schema_migrations (version integer PRIMARY KEY)", { transaction });
    const [applied] = await sequelize.query("SELECT version FROM schema_migrations WHERE version = 1", { transaction });
    if (applied.length) {
      console.log("Migration 001_create_items already applied");
      return;
    }
    await Item.sync({ transaction });
    await sequelize.query("INSERT INTO schema_migrations VALUES (1)", { transaction });
    console.log("Applied migration 001_create_items");
  });
}

migrate().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => sequelize.close());
