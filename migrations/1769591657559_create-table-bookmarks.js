exports.up = (pgm) => {
  pgm.createTable('bookmarks', {
    id: { type: 'varchar(50)', primaryKey: true },
    user_id: { type: 'varchar(50)', notNull: true, references: '"users"', onDelete: 'cascade' },
    job_id: { type: 'varchar(50)', notNull: true, references: '"jobs"', onDelete: 'cascade' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.addConstraint('bookmarks', 'bookmarks_user_job_unique', 'UNIQUE(user_id, job_id)');
};

exports.down = (pgm) => {
  pgm.dropTable('bookmarks');
};
