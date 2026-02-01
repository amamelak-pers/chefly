import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

// GET all recipes (public feed)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const userId = searchParams.get("userId");

  const skip = (page - 1) * limit;

  const where = userId
    ? { authorId: userId, isPublic: true }
    : { isPublic: true };

  const [recipes, total] = await Promise.all([
    prisma.recipe.findMany({
      where,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
          },
        },
        ingredients: {
          orderBy: { order: "asc" },
        },
        steps: {
          orderBy: { order: "asc" },
        },
        media: {
          orderBy: { order: "asc" },
        },
        _count: {
          select: { ratings: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.recipe.count({ where }),
  ]);

  // Calculate average rating for each recipe
  const recipesWithRatings = await Promise.all(
    recipes.map(async (recipe) => {
      const avgRating = await prisma.rating.aggregate({
        where: { recipeId: recipe.id },
        _avg: { score: true },
      });
      return {
        ...recipe,
        averageRating: avgRating._avg.score || 0,
      };
    })
  );

  return NextResponse.json({
    recipes: recipesWithRatings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

// POST create new recipe
export async function POST(request: NextRequest) {
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      title,
      description,
      servings,
      prepTime,
      cookTime,
      difficulty,
      isPublic,
      ingredients,
      steps,
      media,
    } = body;

    if (!title) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const recipe = await prisma.recipe.create({
      data: {
        title,
        description,
        servings: servings || 1,
        prepTime,
        cookTime,
        difficulty,
        isPublic: isPublic ?? true,
        authorId: user.id,
        ingredients: {
          create:
            ingredients?.map((ing: { name: string; amount: number; unit: string; notes?: string }, index: number) => ({
              name: ing.name,
              amount: ing.amount,
              unit: ing.unit,
              notes: ing.notes,
              order: index,
            })) || [],
        },
        steps: {
          create:
            steps?.map((step: { instruction: string; duration?: number }, index: number) => ({
              instruction: step.instruction,
              duration: step.duration,
              order: index,
            })) || [],
        },
        media: {
          create:
            media?.map((m: { url: string; type: string; caption?: string }, index: number) => ({
              url: m.url,
              type: m.type,
              caption: m.caption,
              order: index,
            })) || [],
        },
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
          },
        },
        ingredients: true,
        steps: true,
        media: true,
      },
    });

    return NextResponse.json({ recipe }, { status: 201 });
  } catch (error) {
    console.error("Error creating recipe:", error);
    return NextResponse.json(
      { error: "Failed to create recipe" },
      { status: 500 }
    );
  }
}
