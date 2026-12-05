import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';

// Keep your existing env var names if they differ
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

// File is held in memory, so OCR can read it directly
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Only PDF, PNG, JPG or WEBP files are supported.'));
  },
});

// Store a copy on Cloudinary after OCR
export const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'rightknow', resource_type: 'auto' },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });

export { cloudinary };
