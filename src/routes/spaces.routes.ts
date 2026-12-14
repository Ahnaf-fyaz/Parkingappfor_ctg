import { Router } from 'express';
import {
  createSpace,
  deleteSpace,
  getCategoriesAndAreas,
  getMySpaces,
  getSpaceById,
  listSpaces,
  spaceImageUpload,
  updateSpace,
  uploadSpaceImage,
} from '../controllers/spaces.controller.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.get('/categories', getCategoriesAndAreas);
router.get('/my', requireAuth, requireRole('owner', 'admin'), getMySpaces);
router.post('/upload-image', requireAuth, requireRole('owner', 'admin'), spaceImageUpload.single('image'), uploadSpaceImage);
router.get('/', listSpaces);
router.get('/:id', getSpaceById);
router.post('/', requireAuth, requireRole('owner', 'admin'), createSpace);
router.put('/:id', requireAuth, requireRole('owner', 'admin'), updateSpace);
router.delete('/:id', requireAuth, requireRole('owner', 'admin'), deleteSpace);

export default router;
