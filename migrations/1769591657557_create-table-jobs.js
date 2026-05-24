exports.up = (pgm) => {
  pgm.createTable('jobs', {
    id: { type: 'varchar(50)', primaryKey: true },
    title: { type: 'varchar(150)', notNull: true },
    company_id: {
      type: 'varchar(50)',
      notNull: true,
      references: '"companies"',
      onDelete: 'cascade'
    },
    category_id: {
      type: 'varchar(50)',
      notNull: true,
      references: '"categories"',
      onDelete: 'cascade'
    },
    description: { type: 'text', notNull: true },
    location: { type: 'varchar(120)' },
    type: { type: 'varchar(50)', default: 'full-time' },
    salary_min: { type: 'integer' },
    salary_max: { type: 'integer' },
    is_open: { type: 'boolean', notNull: true, default: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.createIndex('jobs', 'title');
  pgm.createIndex('jobs', 'company_id');
  pgm.createIndex('jobs', 'category_id');
};

exports.down = (pgm) => {
  pgm.dropTable('jobs');
};
