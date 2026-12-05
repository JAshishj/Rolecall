import express from "express";
import { claimRole, releaseRole } from "../controllers/rolesController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validateRoleId } from "../middleware/validate.js";
import { verifyMember } from "../middleware/verifyMember.js";

export const rolesRouter = express.Router();

rolesRouter.post(
  "/:id/claim",
  validateRoleId,
  verifyMember,
  asyncHandler(claimRole),
);
rolesRouter.delete(
  "/:id/claim",
  validateRoleId,
  verifyMember,
  asyncHandler(releaseRole),
);
