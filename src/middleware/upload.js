const path = require('path');
const multer = require('multer');
const { nanoid } = require('nanoid');

const storage = multer.diskStorage({
  destination: 'uploads',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${nanoid(8)}${path.extname(file.originalname)}`);
  }
});

module.exports = multer({ storage });
