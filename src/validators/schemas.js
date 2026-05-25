const Joi = require('joi');

const id = Joi.string().max(50).required();

const createJob = Joi.object({
  title: Joi.string().min(1).max(150).required(),
  company_id: Joi.string().max(50).required(),
  category_id: Joi.string().max(50).required(),
  description: Joi.string().min(1).required(),
  job_type: Joi.string().max(50).allow('', null),
  experience_level: Joi.string().max(50).allow('', null),
  location_type: Joi.string().max(50).allow('', null),
  location_city: Joi.string().max(120).allow('', null),
  salary_min: Joi.number().integer().min(0).allow(null),
  salary_max: Joi.number().integer().min(0).allow(null),
  is_salary_visible: Joi.boolean().allow(null),
  status: Joi.string().valid('open', 'close').allow('', null)
});

const updateJob = Joi.object({
  title: Joi.string().min(1).max(150),
  company_id: Joi.string().max(50).allow('', null),
  category_id: Joi.string().max(50).allow('', null),
  description: Joi.string().min(1),
  job_type: Joi.string().max(50).allow('', null),
  experience_level: Joi.string().max(50).allow('', null),
  location_type: Joi.string().max(50).allow('', null),
  location_city: Joi.string().max(120).allow('', null),
  salary_min: Joi.number().integer().min(0).allow(null),
  salary_max: Joi.number().integer().min(0).allow(null),
  is_salary_visible: Joi.boolean().allow(null),
  status: Joi.string().valid('open', 'close').allow('', null)
});

module.exports = {
  user: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    email: Joi.string().email().max(100).required(),
    password: Joi.string().min(6).required(),
    role: Joi.string().valid('user', 'admin').allow('', null)
  }),
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),
  refresh: Joi.object({
    refreshToken: Joi.string().required()
  }),
  company: Joi.object({
    name: Joi.string().min(1).max(120).required(),
    description: Joi.string().allow('', null),
    website: Joi.string().uri().allow('', null),
    location: Joi.string().min(1).max(120).required()
  }),
  category: Joi.object({
    name: Joi.string().min(1).max(80).required()
  }),
  createJob,
  updateJob,
  job: createJob, // compatibility fallback
  application: Joi.object({
    job_id: Joi.string().max(50).required(),
    user_id: Joi.string().max(50).allow('', null),
    status: Joi.string().valid('pending', 'submitted', 'reviewed', 'accepted', 'rejected').allow('', null),
    cover_letter: Joi.string().allow('', null)
  }),
  applicationStatus: Joi.object({
    status: Joi.string().valid('submitted', 'reviewed', 'accepted', 'rejected').required()
  })
};
