import { Router, type Request } from 'express';
import multer from 'multer';
import { asyncHandler } from '../lib/asyncHandler';
import { config } from '../lib/config';
import { ValidationError } from '../lib/errors';
import { sendCreated } from '../lib/response';
import { authenticate } from '../middleware/auth';
import { ALL_ROLES, requireRoles } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import { saveImageBuffer, type MediaModule } from '../storage/photoStorage';
import { uploadPhotoQuerySchema } from '../validators/ppsr.schema';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadBytes,
    files: 1,
  },
});

const router = Router();

router.use(authenticate);

router.post(
  '/photos',
  requireRoles(...ALL_ROLES),
  upload.single('file'),
  validate({ query: uploadPhotoQuerySchema }),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ValidationError('Multipart field "file" is required');
    }

    const q = (req as Request & { validatedQuery?: { module?: MediaModule } })
      .validatedQuery;
    const moduleName = q?.module ?? 'fives-audit';

    const stored = await saveImageBuffer({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      module: moduleName,
      originalName: req.file.originalname,
      uploadedByUserId: req.user?.isServiceAccount ? null : req.user?.id,
    });

    sendCreated(res, stored);
  })
);

export default router;
