import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  // Visit tracking is anonymous by nature: it must reach its route without a session, and it
  // has no use for one. (It used to be sent to the login page for every visitor who was not
  // signed in, so only signed-in browsers were ever counted.)
  if (request.nextUrl.pathname === "/api/track") return NextResponse.next();
  return await updateSession(request);
}

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)","/" ,"/(api|trpc)(.*)"],
};
