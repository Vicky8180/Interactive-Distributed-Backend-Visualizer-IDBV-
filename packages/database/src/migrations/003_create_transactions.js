/**
 * Create transactions table
 */
exports.up = function (knex) {
  return knex.schema.createTable('transactions', (table) => {
    table.increments('id').primary();
    table
      .integer('resource_id')
      .notNullable()
      .references('id')
      .inTable('resources')
      .onDelete('CASCADE');
    table.integer('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('type', 50).notNullable();
    table.string('status', 50).notNullable();
    table.text('metadata');
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.index('resource_id');
    table.index('user_id');
    table.index('status');
    table.index('created_at');
  });
};

/**
 * Drop transactions table
 */
exports.down = function (knex) {
  return knex.schema.dropTableIfExists('transactions');
};
