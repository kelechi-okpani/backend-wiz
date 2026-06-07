import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { InvestmentPlan } from "@/lib/models/InvestmentPlan";
import { corsOptionsResponse, corsResponse } from "@/lib/cors";

export async function OPTIONS(request: NextRequest) {
  return corsOptionsResponse(request.headers.get("origin"));
}

/**
 * GET SINGLE PLAN
 */
export async function GET(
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

    const plan = await InvestmentPlan.findById(id).lean();

    if (!plan) {
      return corsResponse(
        { error: "Investment plan not found" },
        404,
        req
      );
    }

    return corsResponse(plan, 200, req);
  } catch (error: any) {
    console.error("GET_PLAN_ERROR:", error);

    return corsResponse(
      {
        error: error.message || "Failed to retrieve investment plan",
      },
      500,
      req
    );
  }
}

/**
 * UPDATE PLAN
 */
export async function PUT(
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

    const body = await req.json();

    const {
      name,
      minAmount,
      maxAmount,
      roiPercentage,
      durationDays,
      category,
      description,
      imageUrl,
      isActive,
    } = body;

    const existingPlan = await InvestmentPlan.findById(id);

    if (!existingPlan) {
      return corsResponse(
        { error: "Investment plan not found" },
        404,
        req
      );
    }

    if (
      minAmount !== undefined &&
      maxAmount !== undefined &&
      Number(maxAmount) < Number(minAmount)
    ) {
      return corsResponse(
        {
          error:
            "Maximum investment cap cannot sit below the minimum entry floor",
        },
        400,
        req
      );
    }

    if (name) {
      const duplicate = await InvestmentPlan.findOne({
        _id: { $ne: id },
        name: {
          $regex: `^${name.trim()}$`,
          $options: "i",
        },
      });

      if (duplicate) {
        return corsResponse(
          {
            error:
              "Another investment package with this name already exists",
          },
          400,
          req
        );
      }
    }

    const updatedPlan = await InvestmentPlan.findByIdAndUpdate(
      id,
      {
        ...(name !== undefined && {
          name: name.trim(),
        }),

        ...(minAmount !== undefined && {
          minAmount: Number(minAmount),
        }),

        ...(maxAmount !== undefined && {
          maxAmount: Number(maxAmount),
        }),

        ...(roiPercentage !== undefined && {
          roiPercentage: Number(roiPercentage),
        }),

        ...(durationDays !== undefined && {
          durationDays: Number(durationDays),
        }),

        ...(category !== undefined && {
          category,
        }),

        ...(description !== undefined && {
          description: description.trim(),
        }),

        ...(imageUrl !== undefined && {
          imageUrl:
            imageUrl.trim() ||
            "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=60",
        }),

        ...(isActive !== undefined && {
          isActive,
        }),
      },
      {
        new: true,
        runValidators: true,
      }
    );

    return corsResponse(
      {
        success: true,
        message: "Investment plan updated successfully",
        plan: updatedPlan,
      },
      200,
      req
    );
  } catch (error: any) {
    console.error("UPDATE_PLAN_ERROR:", error);

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(
        (err: any) => err.message
      );

      return corsResponse(
        {
          error: messages.join(", "),
        },
        400,
        req
      );
    }

    return corsResponse(
      {
        error: error.message || "Failed to update plan",
      },
      500,
      req
    );
  }
}

/**
 * DELETE PLAN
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

    const plan = await InvestmentPlan.findById(id);

    if (!plan) {
      return corsResponse(
        { error: "Investment plan not found" },
        404,
        req
      );
    }

    await InvestmentPlan.findByIdAndDelete(id);

    return corsResponse(
      {
        success: true,
        message: "Investment plan deleted successfully",
      },
      200,
      req
    );
  } catch (error: any) {
    console.error("DELETE_PLAN_ERROR:", error);

    return corsResponse(
      {
        error: error.message || "Failed to delete plan",
      },
      500,
      req
    );
  }
}