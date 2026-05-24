const ClientError = require('../exceptions/ClientError');

const validate = (schema) => (req, res, next) => {
  const validation = schema.validate(req.body, { abortEarly: false, stripUnknown: true });

  if (validation.error) {
    return next(new ClientError(validation.error.message, 400));
  }

  req.body = validation.value;
  return next();
};

module.exports = validate;
