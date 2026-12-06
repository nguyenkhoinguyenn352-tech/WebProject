import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getGroups, postGroup, putGroup, deleteGroup } from '../controllers/groupController.js';

const router = express.Router();
router.use(requireAuth);
router.get('/', getGroups);
router.post('/', postGroup);
router.put('/:id', putGroup);
router.delete('/:id', deleteGroup);
export default router;
