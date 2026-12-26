import { index, route, type RouteConfig } from "@react-router/dev/routes";
import { plannedPages } from "./shell/navigation";

export default [
  index("routes/home.tsx"),
  ...Object.keys(plannedPages).map((path) =>
    route(path, "routes/coming-soon.tsx", { id: `coming-soon${path}` }),
  ),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
