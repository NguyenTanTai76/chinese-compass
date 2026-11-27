import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sm2ToFSRS, getDefaultFSRSCard } from "@/lib/fsrs";
import { NextResponse } from "next/server";

export async function POST() {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: reviews, error } = await supabase
    .from("CardReview")
    .select("id, user_id, vocab_word_id, ease_factor, interval, repetitions, due_at, last_reviewed, created_at")
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!reviews || reviews.length === 0) {
    return NextResponse.json({ success: true, migrated: 0, message: "No reviews to migrate" });
  }

  const fsrsData = reviews.map((review) => {
    const fsrsCard = sm2ToFSRS(
      review.ease_factor,
      review.interval,
      review.repetitions,
      review.due_at,
      review.last_reviewed
    );
    return {
      id: review.id,
      user_id: review.user_id,
      vocab_word_id: review.vocab_word_id,
      due: fsrsCard.due.toISOString(),
      stability: fsrsCard.stability,
      difficulty: fsrsCard.difficulty,
      elapsed_days: fsrsCard.elapsed_days,
      scheduled_days: fsrsCard.scheduled_days,
      reps: fsrsCard.reps,
      lapses: fsrsCard.lapses,
      state: fsrsCard.state,
      last_review: fsrsCard.last_review?.toISOString() ?? null,
      created_at: review.created_at,
    };
  });

  const { error: upsertError } = await supabase.from("FSRSCard").upsert(fsrsData, {
    onConflict: "user_id,vocab_word_id",
    ignoreDuplicates: false,
  });

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, migrated: fsrsData.length });
}