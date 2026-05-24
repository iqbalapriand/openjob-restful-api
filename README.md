# OpenJob RESTful API V1

RESTful API submission Dicoding menggunakan Express.js, PostgreSQL, JWT, Joi, dan node-pg-migrate.

## Setup

```bash
npm install
cp .env.example .env
npm run migrate:up
npm run start:dev
```

Sesuaikan nilai `.env` dengan database PostgreSQL lokal.

## Catatan

- Header protected route: `Authorization: Bearer <access_token>`.
- Upload dokumen memakai `multipart/form-data` dengan field `document`.
- Query pencarian job: `GET /jobs?title=backend&company-name=dicoding`.
