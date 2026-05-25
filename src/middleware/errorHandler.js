const ClientError = require('../exceptions/ClientError');

const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (err instanceof ClientError || err.statusCode) {
    return res.status(err.statusCode || 400).json({
      status: 'failed',
      message: err.message
    });
  }

  if (err.code === '23505') {
    return res.status(400).json({
      status: 'failed',
      message: 'Data sudah tersedia'
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      status: 'failed',
      message: 'Relasi data tidak valid'
    });
  }

  return res.status(500).json({
    status: 'error',
    message: 'Terjadi kegagalan pada server'
  });
};

module.exports = errorHandler;
