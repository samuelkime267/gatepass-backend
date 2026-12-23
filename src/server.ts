import { app } from "@/app";
import { env } from "@/config";
import { logger } from "@/utilities/logger";

app.listen(env.PORT, "0.0.0.0", () => {
  logger.info({ port: env.PORT }, "Server started");
});
