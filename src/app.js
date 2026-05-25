require('dotenv').config();

const express = require('express');
const bcrypt = require('bcryptjs');
const { nanoid } = require('nanoid');
const pool = require('./db/pool');
const auth = require('./middleware/auth');
const validate = require('./middleware/validate');
const upload = require('./middleware/upload');
const errorHandler = require('./middleware/errorHandler');
const schemas = require('./validators/schemas');
const ClientError = require('./exceptions/ClientError');
const NotFoundError = require('./exceptions/NotFoundError');
const TokenManager = require('./utils/token');

const app = express();

app.use(express.json());
app.use('/uploads', express.static('uploads'));

const asyncHandler = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

const rowOr404 = (result, message) => {
  if (!result.rowCount) {
    throw new NotFoundError(message);
  }
  return result.rows[0];
};

const mapJob = (row) => ({
  id: row.id,
  title: row.title,
  company_id: row.company_id,
  category_id: row.category_id,
  description: row.description,
  location: row.location,
  type: row.type,
  salary_min: row.salary_min,
  salary_max: row.salary_max,
  is_open: row.is_open,
  created_at: row.created_at,
  updated_at: row.updated_at,
  company_name: row.company_name,
  category_name: row.category_name
});

const jobSelect = `
  SELECT jobs.*, companies.name AS company_name, categories.name AS category_name
  FROM jobs
  JOIN companies ON companies.id = jobs.company_id
  JOIN categories ON categories.id = jobs.category_id
`;

app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'OpenJob RESTful API V1'
  });
});

app.post('/users', validate(schemas.user), asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const id = `user-${nanoid(16)}`;
  const hashedPassword = await bcrypt.hash(password, 10);

  await pool.query(
    'INSERT INTO users (id, name, email, password) VALUES ($1, $2, $3, $4)',
    [id, name, email, hashedPassword]
  );

  res.status(201).json({
    status: 'success',
    message: 'User berhasil ditambahkan',
    data: { userId: id, id }
  });
}));

app.get('/users/:id', asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT id, name, email, created_at AS "createdAt", updated_at AS "updatedAt" FROM users WHERE id = $1',
    [req.params.id]
  );

  res.json({
    status: 'success',
    data: rowOr404(result, 'User tidak ditemukan')
  });
}));

app.post('/authentications', validate(schemas.login), asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query('SELECT id, password FROM users WHERE email = $1', [email]);
  if (!result.rowCount) {
    throw new ClientError('Email atau password salah', 401);
  }
  const user = result.rows[0];
  const match = await bcrypt.compare(password, user.password);

  if (!match) {
    throw new ClientError('Email atau password salah', 401);
  }

  const accessToken = TokenManager.generateAccessToken({ id: user.id });
  const refreshToken = TokenManager.generateRefreshToken({ id: user.id });
  await pool.query('INSERT INTO authentications (token) VALUES ($1)', [refreshToken]);

  res.status(200).json({
    status: 'success',
    message: 'Authentication berhasil ditambahkan',
    data: { accessToken, refreshToken }
  });
}));

app.put('/authentications', validate(schemas.refresh), asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const stored = await pool.query('SELECT token FROM authentications WHERE token = $1', [refreshToken]);

  if (!stored.rowCount) {
    throw new ClientError('Refresh token tidak ditemukan di database', 400);
  }

  const payload = TokenManager.verifyRefreshToken(refreshToken);
  const accessToken = TokenManager.generateAccessToken({ id: payload.id });

  res.json({
    status: 'success',
    message: 'Access token berhasil diperbarui',
    data: { accessToken }
  });
}));

app.delete('/authentications', auth, validate(schemas.refresh), asyncHandler(async (req, res) => {
  const result = await pool.query('DELETE FROM authentications WHERE token = $1', [req.body.refreshToken]);

  if (!result.rowCount) {
    throw new ClientError('Refresh token tidak ditemukan di database', 400);
  }

  res.json({
    status: 'success',
    message: 'Refresh token berhasil dihapus'
  });
}));

app.get('/companies', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM companies ORDER BY created_at DESC');
  res.json({ status: 'success', data: { companies: result.rows } });
}));

app.get('/companies/:id', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM companies WHERE id = $1', [req.params.id]);
  res.json({ status: 'success', data: rowOr404(result, 'Company tidak ditemukan') });
}));

app.post('/companies', auth, validate(schemas.company), asyncHandler(async (req, res) => {
  const id = `company-${nanoid(16)}`;
  const { name, description, website, location } = req.body;
  await pool.query(
    'INSERT INTO companies (id, name, description, website, location) VALUES ($1, $2, $3, $4, $5)',
    [id, name, description, website, location]
  );
  res.status(201).json({ status: 'success', message: 'Company berhasil ditambahkan', data: { companyId: id, id } });
}));

app.put('/companies/:id', auth, validate(schemas.company), asyncHandler(async (req, res) => {
  const { name, description, website, location } = req.body;
  const result = await pool.query(
    'UPDATE companies SET name = $1, description = $2, website = $3, location = $4, updated_at = current_timestamp WHERE id = $5 RETURNING id',
    [name, description, website, location, req.params.id]
  );
  rowOr404(result, 'Company tidak ditemukan');
  res.json({ status: 'success', message: 'Company berhasil diperbarui' });
}));

app.delete('/companies/:id', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('DELETE FROM companies WHERE id = $1', [req.params.id]);
  rowOr404(result, 'Company tidak ditemukan');
  res.json({ status: 'success', message: 'Company berhasil dihapus' });
}));

app.get('/categories', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM categories ORDER BY name ASC');
  res.json({ status: 'success', data: { categories: result.rows } });
}));

app.get('/categories/:id', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM categories WHERE id = $1', [req.params.id]);
  res.json({ status: 'success', data: rowOr404(result, 'Category tidak ditemukan') });
}));

app.post('/categories', auth, validate(schemas.category), asyncHandler(async (req, res) => {
  const id = `category-${nanoid(16)}`;
  await pool.query('INSERT INTO categories (id, name) VALUES ($1, $2)', [id, req.body.name]);
  res.status(201).json({ status: 'success', message: 'Category berhasil ditambahkan', data: { categoryId: id, id } });
}));

app.put('/categories/:id', auth, validate(schemas.category), asyncHandler(async (req, res) => {
  const result = await pool.query(
    'UPDATE categories SET name = $1, updated_at = current_timestamp WHERE id = $2 RETURNING id',
    [req.body.name, req.params.id]
  );
  rowOr404(result, 'Category tidak ditemukan');
  res.json({ status: 'success', message: 'Category berhasil diperbarui' });
}));

app.delete('/categories/:id', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  rowOr404(result, 'Category tidak ditemukan');
  res.json({ status: 'success', message: 'Category berhasil dihapus' });
}));

app.get('/jobs', asyncHandler(async (req, res) => {
  const values = [];
  const filters = [];

  if (req.query.title) {
    values.push(`%${req.query.title}%`);
    filters.push(`jobs.title ILIKE $${values.length}`);
  }

  if (req.query['company-name']) {
    values.push(`%${req.query['company-name']}%`);
    filters.push(`companies.name ILIKE $${values.length}`);
  }

  const where = filters.length ? ` WHERE ${filters.join(' AND ')}` : '';
  const result = await pool.query(`${jobSelect}${where} ORDER BY jobs.created_at DESC`, values);
  res.json({ status: 'success', data: { jobs: result.rows.map(mapJob) } });
}));

app.get('/jobs/company/:companyId', asyncHandler(async (req, res) => {
  const result = await pool.query(`${jobSelect} WHERE jobs.company_id = $1 ORDER BY jobs.created_at DESC`, [req.params.companyId]);
  res.json({ status: 'success', data: { jobs: result.rows.map(mapJob) } });
}));

app.get('/jobs/category/:categoryId', asyncHandler(async (req, res) => {
  const result = await pool.query(`${jobSelect} WHERE jobs.category_id = $1 ORDER BY jobs.created_at DESC`, [req.params.categoryId]);
  res.json({ status: 'success', data: { jobs: result.rows.map(mapJob) } });
}));

app.get('/jobs/:id', asyncHandler(async (req, res) => {
  const result = await pool.query(`${jobSelect} WHERE jobs.id = $1`, [req.params.id]);
  res.json({ status: 'success', data: mapJob(rowOr404(result, 'Job tidak ditemukan')) });
}));

app.post('/jobs', auth, validate(schemas.createJob), asyncHandler(async (req, res) => {
  const id = `job-${nanoid(16)}`;
  const {
    title,
    company_id,
    category_id,
    description,
    location_city,
    job_type,
    salary_min,
    salary_max,
    status
  } = req.body;

  const is_open = status !== undefined ? (status === 'open') : true;
  const type = job_type || 'full-time';
  const location = location_city || null;

  await pool.query(
    `INSERT INTO jobs
     (id, title, company_id, category_id, description, location, type, salary_min, salary_max, is_open)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [id, title, company_id, category_id, description, location, type, salary_min || null, salary_max || null, is_open]
  );

  res.status(201).json({ status: 'success', message: 'Job berhasil ditambahkan', data: { jobId: id, id } });
}));

app.put('/jobs/:id', auth, validate(schemas.updateJob), asyncHandler(async (req, res) => {
  const existingJob = await pool.query('SELECT * FROM jobs WHERE id = $1', [req.params.id]);
  if (!existingJob.rowCount) {
    throw new NotFoundError('Job tidak ditemukan');
  }
  const job = existingJob.rows[0];

  const title = req.body.title !== undefined ? req.body.title : job.title;
  const company_id = req.body.company_id !== undefined ? req.body.company_id : job.company_id;
  const category_id = req.body.category_id !== undefined ? req.body.category_id : job.category_id;
  const description = req.body.description !== undefined ? req.body.description : job.description;
  const location = req.body.location_city !== undefined ? req.body.location_city : job.location;
  const type = req.body.job_type !== undefined ? req.body.job_type : job.type;
  const salary_min = req.body.salary_min !== undefined ? req.body.salary_min : job.salary_min;
  const salary_max = req.body.salary_max !== undefined ? req.body.salary_max : job.salary_max;
  const is_open = req.body.status !== undefined ? (req.body.status === 'open') : job.is_open;

  const result = await pool.query(
    `UPDATE jobs SET title = $1, company_id = $2, category_id = $3, description = $4,
     location = $5, type = $6, salary_min = $7, salary_max = $8, is_open = $9,
     updated_at = current_timestamp WHERE id = $10 RETURNING id`,
    [title, company_id, category_id, description, location, type, salary_min, salary_max, is_open, req.params.id]
  );

  rowOr404(result, 'Job tidak ditemukan');
  res.json({ status: 'success', message: 'Job berhasil diperbarui' });
}));

app.delete('/jobs/:id', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('DELETE FROM jobs WHERE id = $1', [req.params.id]);
  rowOr404(result, 'Job tidak ditemukan');
  res.json({ status: 'success', message: 'Job berhasil dihapus' });
}));

app.get('/profile', auth, asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT id, name, email, created_at AS "createdAt", updated_at AS "updatedAt" FROM users WHERE id = $1',
    [req.auth.id]
  );
  const user = rowOr404(result, 'Profile tidak ditemukan');
  res.json({ status: 'success', data: { ...user, role: 'user' } });
}));

app.get('/profile/applications', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM applications WHERE user_id = $1 ORDER BY created_at DESC', [req.auth.id]);
  res.json({ status: 'success', data: { applications: result.rows } });
}));

app.get('/profile/bookmarks', auth, asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT bookmarks.*, jobs.title AS job_title
     FROM bookmarks JOIN jobs ON jobs.id = bookmarks.job_id
     WHERE bookmarks.user_id = $1 ORDER BY bookmarks.created_at DESC`,
    [req.auth.id]
  );
  res.json({ status: 'success', data: { bookmarks: result.rows } });
}));

app.post('/applications', auth, validate(schemas.application), asyncHandler(async (req, res) => {
  const id = `application-${nanoid(16)}`;
  const { job_id, cover_letter, status } = req.body;
  const applicationStatus = status || 'submitted';

  await pool.query(
    'INSERT INTO applications (id, user_id, job_id, status, cover_letter) VALUES ($1, $2, $3, $4, $5)',
    [id, req.auth.id, job_id, applicationStatus, cover_letter || null]
  );
  res.status(201).json({ status: 'success', message: 'Application berhasil ditambahkan', data: { applicationId: id, id } });
}));

app.get('/applications', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM applications ORDER BY created_at DESC');
  res.json({ status: 'success', data: { applications: result.rows } });
}));

app.get('/applications/user/:userId', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM applications WHERE user_id = $1 ORDER BY created_at DESC', [req.params.userId]);
  res.json({ status: 'success', data: { applications: result.rows } });
}));

app.get('/applications/job/:jobId', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM applications WHERE job_id = $1 ORDER BY created_at DESC', [req.params.jobId]);
  res.json({ status: 'success', data: { applications: result.rows } });
}));

app.get('/applications/:id', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM applications WHERE id = $1', [req.params.id]);
  res.json({ status: 'success', data: rowOr404(result, 'Application tidak ditemukan') });
}));

app.put('/applications/:id', auth, validate(schemas.applicationStatus), asyncHandler(async (req, res) => {
  const result = await pool.query(
    'UPDATE applications SET status = $1, updated_at = current_timestamp WHERE id = $2 RETURNING id',
    [req.body.status, req.params.id]
  );
  rowOr404(result, 'Application tidak ditemukan');
  res.json({ status: 'success', message: 'Application berhasil diperbarui' });
}));

app.delete('/applications/:id', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('DELETE FROM applications WHERE id = $1', [req.params.id]);
  rowOr404(result, 'Application tidak ditemukan');
  res.json({ status: 'success', message: 'Application berhasil dihapus' });
}));

app.post('/jobs/:jobId/bookmark', auth, asyncHandler(async (req, res) => {
  const id = `bookmark-${nanoid(16)}`;
  await pool.query(
    'INSERT INTO bookmarks (id, user_id, job_id) VALUES ($1, $2, $3)',
    [id, req.auth.id, req.params.jobId]
  );
  res.status(201).json({ status: 'success', message: 'Bookmark berhasil ditambahkan', data: { bookmarkId: id, id } });
}));

app.get('/jobs/:jobId/bookmark/:id', auth, asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM bookmarks WHERE id = $1 AND job_id = $2',
    [req.params.id, req.params.jobId]
  );
  res.json({ status: 'success', data: rowOr404(result, 'Bookmark tidak ditemukan') });
}));

app.delete('/jobs/:jobId/bookmark', auth, asyncHandler(async (req, res) => {
  const result = await pool.query(
    'DELETE FROM bookmarks WHERE user_id = $1 AND job_id = $2',
    [req.auth.id, req.params.jobId]
  );
  rowOr404(result, 'Bookmark tidak ditemukan');
  res.json({ status: 'success', message: 'Bookmark berhasil dihapus' });
}));

app.get('/bookmarks', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM bookmarks WHERE user_id = $1 ORDER BY created_at DESC', [req.auth.id]);
  res.json({ status: 'success', data: { bookmarks: result.rows } });
}));

app.get('/documents', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM documents ORDER BY created_at DESC');
  res.json({ status: 'success', data: { documents: result.rows } });
}));

app.get('/documents/:id', asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM documents WHERE id = $1', [req.params.id]);
  res.json({ status: 'success', data: rowOr404(result, 'Document tidak ditemukan') });
}));

app.post('/documents', auth, upload.single('document'), asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ClientError('File document wajib diunggah');
  }

  const id = `document-${nanoid(16)}`;
  const url = `/uploads/${req.file.filename}`;

  await pool.query(
    'INSERT INTO documents (id, user_id, name, url, mime_type, size) VALUES ($1, $2, $3, $4, $5, $6)',
    [id, req.auth.id, req.file.originalname, url, req.file.mimetype, req.file.size]
  );

  res.status(201).json({
    status: 'success',
    message: 'Document berhasil ditambahkan',
    data: { documentId: id, id, url }
  });
}));

app.delete('/documents/:id', auth, asyncHandler(async (req, res) => {
  const result = await pool.query('DELETE FROM documents WHERE id = $1', [req.params.id]);
  rowOr404(result, 'Document tidak ditemukan');
  res.json({ status: 'success', message: 'Document berhasil dihapus' });
}));

app.use(errorHandler);

module.exports = app;
