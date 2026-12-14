import { createRoute } from "@tanstack/react-router";
import { z } from "zod";

import { authRoute } from "../auth";

export const usersRoute = createRoute({
  getParentRoute: () => authRoute,
  path: "/users",
  validateSearch: z.object({
    page: z.coerce.number().int().positive().catch(1),
    pageSize: z.coerce.number().int().positive().catch(25),
    searchTerm: z.string().optional(),
  }),
}).lazy(() => import("./users.lazy").then((d) => d.Route));
