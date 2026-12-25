import { env } from "./src/config/env";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { prisma } from "./prismaClient";
import { errorHandler, notFoundHandler } from "./src/middleware/errorHandler";
import authRoutes from "./src/modules/auth/Auth.routes";
import childrenRoutes from "./src/modules/children/Children.routes";
import growthRoutes from "./src/modules/growthRecords/growthRecords.routes";
import immunisationRoutes from "./src/modules/immunisations/immunisations.routes";

const app = express();

if (env.trustProxy) app.set("trust proxy", env.trustProxy);
app.use(helmet());
if (env.corsOrigins.length > 0) app.use(cors({ origin: env.corsOrigins }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use("/api", authRoutes);
app.use("/api", childrenRoutes);
app.use("/api", growthRoutes);
app.use("/api", immunisationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (!env.isTest) {
  const server = app.listen(env.port, () =>
    console.log(`Server listening on PORT ${env.port}`),
  );

  const shutdown = () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

export default app;
