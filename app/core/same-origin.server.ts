// React Router checks this for page actions, but not for routes without a component.
export function requireSameOrigin(request: Request) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    throw new Response("This form was sent from another site.", { status: 403 });
  }
}
