import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { errorResponse, handleApiError } from "@/lib/errors/ApiError";

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return errorResponse("Not authenticated.", 401, "UNAUTHORIZED");
    }

    return NextResponse.json({
      success: true,
      user: {
        userId: session.userId,
        name: session.name,
        email: session.email,
        role: session.role
      }
    });
  } catch (error) {
    return handleApiError(error, "/api/auth/me", "GET");
  }
}
