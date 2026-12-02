import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|manifest\\.webmanifest|sw\\.js|[^?]*\\.(?:html?|svg|gif|txt|jpg|png|webp|bmp|ico|wasm|js|css|xml|map|webmanifest|json)(?:$|\\?)).*)",
  ],
};
