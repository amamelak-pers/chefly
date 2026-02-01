import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

// GET single recipe
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const recipe = await prisma.recipe.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          name: true,
          avatarUrl: true,
          isPublic: true,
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
      ratings: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!recipe) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  // Check if recipe is private and user is not the author
  const user = await getSession();
  if (!recipe.isPublic && recipe.authorId !== user?.id) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  // Calculate average rating
  const avgRating = await prisma.rating.aggregate({
    where: { recipeId: id },
    _avg: { score: true },
  });

  return NextResponse.json({
    recipe: {
      ...recipe,
      averageRating: avgRating._avg.score || 0,
    },
  });
}

// PUT update recipe
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recipe = await prisma.recipe.findUnique({
    where: { id },
  });

  if (!recipe) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  if (recipe.authorId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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

    // Delete existing related data
    await prisma.ingredient.deleteMany({ where: { recipeId: id } });
    await prisma.step.deleteMany({ where: { recipeId: id } });
    await prisma.media.deleteMany({ where: { recipeId: id } });

    const updatedRecipe = await prisma.recipe.update({
      where: { id },
      data: {
        title,
        description,
        servings,
        prepTime,
        cookTime,
        difficulty,
        isPublic,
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

    return NextResponse.json({ recipe: updatedRecipe });
  } catch (error) {
    console.error("Error updating recipe:", error);
    return NextResponse.json(
      { error: "Failed to update recipe" },
      { status: 500 }
    );
  }
}

// DELETE recipe
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await getSession();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recipe = await prisma.recipe.findUnique({
    where: { id },
  });

  if (!recipe) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }

  if (recipe.authorId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.recipe.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
