exports.up = (pgm) => {
  pgm.createTable('documents', {
    id: { type: 'varchar(50)', primaryKey: true },
    user_id: { type: 'varchar(50)', references: '"users"', onDelete: 'set null' },
    name: { type: 'varchar(180)', notNull: true },
    url: { type: 'text', notNull: true },
    mime_type: { type: 'varchar(100)' },
    size: { type: 'integer' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
};

exports.down = (pgm) => {
  pgm.dropTable('documents');
};
