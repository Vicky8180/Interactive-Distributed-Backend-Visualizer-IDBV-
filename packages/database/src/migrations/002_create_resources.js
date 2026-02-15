/**
 * Create resources table
 */
exports.up = function (knex) {
  return knex.schema.createTable('resources', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.text('data').notNullable();
    table.integer('version').defaultTo(0);
    table.boolean('processed').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at');
    table.timestamp('processed_at');

    table.index('user_id');
    table.index('processed');
    table.index('created_at');
  });
};

/**
 * Drop resources table
 */
exports.down = function (knex) {
  return knex.schema.dropTableIfExists('resources');
};
