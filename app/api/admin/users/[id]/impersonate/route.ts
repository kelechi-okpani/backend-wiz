import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { corsResponse } from "@/lib/cors";
import jwt from "jsonwebtoken";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(
  req: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await auth(req);

    // ✅ FIX: correct NextAuth structure
    if (!session || session.role !== "ADMIN") {
      return corsResponse({ error: "Forbidden" }, 403, req);
    }

    const { id } = await params;


    await connectDB();

    const user = await User.findById(id);

    if (!user) {
      return corsResponse({ error: "User not found" }, 404, req);
    }
    console.log("Impersonating user:", user);

    // ✅ sanitize user (never return raw mongoose doc)
    const safeUser = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    };

    // 🔥 IMPERSONATION TOKEN (correct model: subject + actor)
    const impersonationToken = jwt.sign(
      {
        // 👇 SUBJECT (who you are acting as)
        id: user._id.toString(),
        email: user.email,
        role: user.role,

        // 👇 ACTOR (who is doing the impersonation)
        impersonatedBy: session.id,
        isImpersonating: true,
      },
      process.env.AUTH_SECRET!,
      {
        expiresIn: "2h",
      }
    );

    return corsResponse(
      {
        token: impersonationToken,
        user: user,
      },
      200,
      req
    );
  } catch (error) {
    console.error("IMPERSONATE_USER_ERROR:", error);

    return corsResponse(
      { error: "Failed to impersonate user" },
      500,
      req
    );
  }
}
// import { NextRequest } from "next/server";
// import { auth } from "@/lib/auth";
// import { connectDB } from "@/lib/db";
// import { User } from "@/lib/models/User";
// import { corsResponse } from "@/lib/cors";
// import jwt from "jsonwebtoken";

// interface RouteParams {
//   params: Promise<{ id: string }>;
// }

// export async function POST(
//   req: NextRequest,
//   { params }: RouteParams
// ) {
//   try {
//     const session = await auth(req);

//     if (!session || session.role !== "ADMIN") {
//       return corsResponse({ error: "Forbidden" }, 403, req);
//     }

//     const { id } = await params;

//     await connectDB();

//     const user = await User.findById(id);

//     if (!user) {
//       return corsResponse({ error: "User not found" }, 404, req);
//     }

//     const safeUser = {
//       id: user._id.toString(),
//       email: user.email,
//       role: user.role,
//       firstName: user.firstName,
//       lastName: user.lastName,
//     };

//     const impersonationToken = jwt.sign(
//       {
//         sub: user._id.toString(),
//         email: user.email,
//         role: user.role,

//         impersonatedBy: session.id,
//         isImpersonating: true,
//       },
//       process.env.AUTH_SECRET!,
//       {
//         expiresIn: "2h",
//       }
//     );

//     return corsResponse(
//       {
//         token: impersonationToken,
//         user: safeUser,
//       },
//       200,
//       req
//     );
//   } catch (error) {
//     console.error("IMPERSONATE_USER_ERROR:", error);

//     return corsResponse(
//       { error: "Failed to impersonate user" },
//       500,
//       req
//     );
//   }
// }