import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { adminRouter } from "./routes/admin.js";
import { healthRouter } from "./routes/health.js";
import { rolesRouter } from "./routes/roles.js";
import { roomsRouter } from "./routes/rooms.js";

const app = express();

app.use(cors({ origin: env.origins }));
app.use(express.json());
app.use("/health", healthRouter);
app.use("/api/rooms", roomsRouter);
app.use("/api/roles", rolesRouter);
app.use("/api/admin/rooms/:code", adminRouter);

app.use(notFound);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`RoleCall API listening on http://localhost:${env.port}`);
});
