import { createRequestHandler, RouterContextProvider } from "react-router";
import { configContext, readConfig } from "~/core/config.server";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request, env) {
    const context = new RouterContextProvider();
    context.set(configContext, readConfig({ ...env }));
    const response = await requestHandler(request, context);
    const secured = new Response(response.body, response);
    secured.headers.set("X-Content-Type-Options", "nosniff");
    secured.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    secured.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    return secured;
  },
} satisfies ExportedHandler<Env>;
