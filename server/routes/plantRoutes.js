// Routes for solar plants and plant sub-resources
import { Router } from 'express';
import {
  getPlants,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
  getPlantMaintenanceLogs,
  getPlantAlerts,
} from '../controllers/plantController.js';

const router = Router();

router.get('/', getPlants);
router.get('/:id', getPlantById);
router.post('/', createPlant);
router.put('/:id', updatePlant);
router.delete('/:id', deletePlant);
router.get('/:id/maintenance-logs', getPlantMaintenanceLogs);
router.get('/:id/alerts', getPlantAlerts);

export default router;
