import express from "express";
import {
  createRole,
  createWorkshop,
  deleteRole,
  deleteWorkshop,
  getAdminRoom,
} from "../controllers/adminController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import {
  validateRoleBody,
  validateRoleIds,
  validateWorkshopId,
  validateWorkshopTitle,
} from "../middleware/validate.js";
import { verifyAdmin } from "../middleware/verifyAdmin.js";

export const adminRouter = express.Router({ mergeParams: true });

adminRouter.use(verifyAdmin);

adminRouter.get("/", asyncHandler(getAdminRoom));
adminRouter.post(
  "/workshops",
  validateWorkshopTitle,
  asyncHandler(createWorkshop),
);
adminRouter.post(
  "/workshops/:workshopId/roles",
  validateWorkshopId,
  validateRoleBody,
  asyncHandler(createRole),
);
adminRouter.delete(
  "/workshops/:workshopId/roles/:roleId",
  validateRoleIds,
  asyncHandler(deleteRole),
);
adminRouter.delete(
  "/workshops/:workshopId",
  validateWorkshopId,
  asyncHandler(deleteWorkshop),
);
