/**
 * Create users table
 */
exports.up = function (knex) {
  return knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.string('name', 255).notNullable();
    table.string('email', 255).notNullable().unique();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.index('email');
  });
};

/**
 * Drop users table
 */
exports.down = function (knex) {
  return knex.schema.dropTableIfExists('users');
};
