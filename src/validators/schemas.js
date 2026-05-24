const Joi = require('joi');

const id = Joi.string().max(50).required();

module.exports = {
  user: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    email: Joi.string().email().max(100).required(),
    password: Joi.string().min(6).required()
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
    location: Joi.string().max(120).allow('', null)
  }),
  category: Joi.object({
    name: Joi.string().min(1).max(80).required()
  }),
  job: Joi.object({
    title: Joi.string().min(1).max(150).required(),
    companyId: id,
    categoryId: id,
    description: Joi.string().min(1).required(),
    location: Joi.string().max(120).allow('', null),
    type: Joi.string().max(50).allow('', null),
    salaryMin: Joi.number().integer().min(0).allow(null),
    salaryMax: Joi.number().integer().min(0).allow(null),
    isOpen: Joi.boolean()
  }),
  application: Joi.object({
    jobId: id,
    coverLetter: Joi.string().allow('', null)
  }),
  applicationStatus: Joi.object({
    status: Joi.string().valid('submitted', 'reviewed', 'accepted', 'rejected').required()
  })
};
