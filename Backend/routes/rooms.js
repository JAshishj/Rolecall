import express from "express";
import {
  createRoom,
  getRoom,
  joinRoom,
} from "../controllers/roomsController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validateJoin, validateRoomName } from "../middleware/validate.js";

export const roomsRouter = express.Router();

roomsRouter.post("/", validateRoomName, asyncHandler(createRoom));
roomsRouter.get("/:code", asyncHandler(getRoom));
roomsRouter.post("/:code/join", validateJoin, asyncHandler(joinRoom));
