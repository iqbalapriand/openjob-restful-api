exports.up = (pgm) => {
  pgm.createTable('applications', {
    id: { type: 'varchar(50)', primaryKey: true },
    user_id: { type: 'varchar(50)', notNull: true, references: '"users"', onDelete: 'cascade' },
    job_id: { type: 'varchar(50)', notNull: true, references: '"jobs"', onDelete: 'cascade' },
    status: { type: 'varchar(50)', notNull: true, default: 'submitted' },
    cover_letter: { type: 'text' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.addConstraint('applications', 'applications_user_job_unique', 'UNIQUE(user_id, job_id)');
};

exports.down = (pgm) => {
  pgm.dropTable('applications');
};
