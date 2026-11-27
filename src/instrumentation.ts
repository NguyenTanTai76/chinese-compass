import type { Instrumentation } from "next";
import { writeServiceLog } from "@/lib/service-log";

export const onRequestError: Instrumentation.onRequestError = async (_error, _request, context) => {
  await writeServiceLog("server-error", { scope: context.routeType });
};
