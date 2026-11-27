import { NextResponse } from "next/server";
import { createSupabaseServerClient, ensureReviewProfile } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.reviews)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const reviews = body.reviews as Array<{
    hanzi: string;
    easeFactor: number;
    interval: number;
    repetitions: number;
    dueAt: string;
    lastReviewed: string;
    fsrs?: {
      due: string;
      stability: number;
      difficulty: number;
      elapsedDays: number;
      scheduledDays: number;
      reps: number;
      lapses: number;
      state: "new" | "learning" | "review" | "relearning";
      lastReview: string | null;
    };
  }>;

  if (reviews.length === 0) {
    return NextResponse.json({ success: true, synced: 0 });
  }

  const vocabWords = await supabase
    .from("VocabWord")
    .select("id, hanzi")
    .in("hanzi", reviews.map((r) => r.hanzi));

  const vocabMap = new Map((vocabWords.data ?? []).map((v) => [v.hanzi, v.id]));

  const cardReviewsToUpsert = reviews
    .map((r) => {
      const vocabWordId = vocabMap.get(r.hanzi);
      if (!vocabWordId) return null;
      return {
        user_id: user.id,
        vocab_word_id: vocabWordId,
        ease_factor: r.easeFactor,
        interval: r.interval,
        repetitions: r.repetitions,
        due_at: r.dueAt,
        last_reviewed: r.lastReviewed,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const fsrsCardsToUpsert = reviews
    .map((r) => {
      const vocabWordId = vocabMap.get(r.hanzi);
      if (!vocabWordId || !r.fsrs) return null;
      return {
        user_id: user.id,
        vocab_word_id: vocabWordId,
        due: r.fsrs.due,
        stability: r.fsrs.stability,
        difficulty: r.fsrs.difficulty,
        elapsed_days: r.fsrs.elapsedDays,
        scheduled_days: r.fsrs.scheduledDays,
        reps: r.fsrs.reps,
        lapses: r.fsrs.lapses,
        state: r.fsrs.state,
        last_review: r.fsrs.lastReview,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (cardReviewsToUpsert.length === 0 && fsrsCardsToUpsert.length === 0) {
    return NextResponse.json({ success: true, synced: 0 });
  }

  const { error: profileError } = await ensureReviewProfile(supabase, user);
  if (profileError) return NextResponse.json({ error: "Review profile unavailable" }, { status: 500 });

  if (cardReviewsToUpsert.length > 0) {
    const { error } = await supabase.from("CardReview").upsert(cardReviewsToUpsert, {
      onConflict: "user_id,vocab_word_id",
      ignoreDuplicates: false,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  if (fsrsCardsToUpsert.length > 0) {
    const { error } = await supabase.from("FSRSCard").upsert(fsrsCardsToUpsert, {
      onConflict: "user_id,vocab_word_id",
      ignoreDuplicates: false,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, synced: cardReviewsToUpsert.length + fsrsCardsToUpsert.length });
}
