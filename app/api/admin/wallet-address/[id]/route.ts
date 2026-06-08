import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { AdminWalletAddress } from "@/lib/models/WalletAddress";
import { corsOptionsResponse, corsResponse } from "@/lib/cors";

export async function OPTIONS(request: NextRequest) {
  return corsOptionsResponse(request.headers.get("origin"));
}

/**
 * DELETE WALLET ADDRESS
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth(req);

    if (!session || session.role !== "ADMIN") {
      return corsResponse(
        { error: "Forbidden: Administrative access required" },
        403,
        req
      );
    }

    await connectDB();

    const { id } = await params;

    const wallet = await AdminWalletAddress.findById(id);

    if (!wallet) {
      return corsResponse(
        { error: "Wallet address not found" },
        404,
        req
      );
    }

    await AdminWalletAddress.findByIdAndDelete(id);

    return corsResponse(
      {
        success: true,
        message: "Wallet address deleted successfully",
      },
      200,
      req
    );
  } catch (error: any) {
    console.error("ADMIN_DELETE_WALLET_ERROR:", error);

    return corsResponse(
      {
        error: error.message || "Failed to delete wallet address",
      },
      500,
      req
    );
  }
}