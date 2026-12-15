// Routes for plant assets
import { Router } from 'express';
import {
  getPlantAssets,
  createAsset,
  updateAsset,
  deleteAsset,
} from '../controllers/assetController.js';

const router = Router();

router.get('/plants/:id/assets', getPlantAssets);
router.post('/plants/:id/assets', createAsset);
router.put('/assets/:id', updateAsset);
router.delete('/assets/:id', deleteAsset);

export default router;
