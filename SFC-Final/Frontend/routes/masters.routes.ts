import { Router, type Request } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import {
  ADMIN_ROLES,
  ALL_ROLES,
  requireRoles,
  VERIFIER_ROLES,
} from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as mastersService from '../services/masters.service';
import {
  createAreaSchema,
  createPlantSchema,
  createZoneSchema,
  idParamSchema,
  listAreasQuerySchema,
  updateAreaSchema,
  updatePlantSchema,
  updateUserSchema,
  updateZoneSchema,
} from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/lookups',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const lookups = await mastersService.getLookups();
    sendSuccess(res, lookups);
  })
);

// Plants
router.get(
  '/plants',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const items = await mastersService.listPlants();
    sendSuccess(res, items);
  })
);

router.post(
  '/plants',
  requireRoles(...ADMIN_ROLES),
  validate({ body: createPlantSchema }),
  asyncHandler(async (req, res) => {
    const created = await mastersService.createPlant(req.body);
    sendCreated(res, created);
  })
);

router.put(
  '/plants/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updatePlantSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updatePlant(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

router.patch(
  '/plants/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updatePlantSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updatePlant(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

// Zones
router.get(
  '/zones',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (req, res) => {
    const plantId =
      typeof req.query.plantId === 'string' ? req.query.plantId : undefined;
    const items = await mastersService.listZones(plantId);
    sendSuccess(res, items);
  })
);

router.post(
  '/zones',
  requireRoles(...ADMIN_ROLES),
  validate({ body: createZoneSchema }),
  asyncHandler(async (req, res) => {
    const created = await mastersService.createZone(req.body);
    sendCreated(res, created);
  })
);

router.put(
  '/zones/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateZoneSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updateZone(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

router.patch(
  '/zones/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateZoneSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updateZone(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

// Areas
router.get(
  '/areas',
  requireRoles(...ALL_ROLES),
  validate({ query: listAreasQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (req as Request & {
      validatedQuery?: { plantId?: string; zoneId?: string; activeOnly?: boolean };
    }).validatedQuery;
    const items = await mastersService.listAreas(q);
    sendSuccess(res, items);
  })
);

router.post(
  '/areas',
  requireRoles(...ADMIN_ROLES),
  validate({ body: createAreaSchema }),
  asyncHandler(async (req, res) => {
    const created = await mastersService.createArea(req.body);
    sendCreated(res, created);
  })
);

router.put(
  '/areas/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateAreaSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updateArea(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

router.patch(
  '/areas/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateAreaSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updateArea(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

// Users
router.get(
  '/users',
  requireRoles(...VERIFIER_ROLES),
  asyncHandler(async (_req, res) => {
    const items = await mastersService.listUsers();
    sendSuccess(res, items);
  })
);

router.put(
  '/users/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateUserSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updateUser(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

router.patch(
  '/users/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateUserSchema }),
  asyncHandler(async (req, res) => {
    const updated = await mastersService.updateUser(req.params.id, req.body);
    sendSuccess(res, updated);
  })
);

export default router;
