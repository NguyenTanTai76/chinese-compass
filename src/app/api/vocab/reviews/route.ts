import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ data: cardReviews, error: cardError }, { data: fsrsCards, error: fsrsError }] = await Promise.all([
    supabase
      .from("CardReview")
      .select(`
        id,
        user_id,
        vocab_word_id,
        ease_factor,
        interval,
        repetitions,
        due_at,
        last_reviewed,
        created_at,
        VocabWord:vocab_word_id (hanzi, pinyin, meaning_vi, hsk_level)
      `)
      .eq("user_id", user.id),
    supabase
      .from("FSRSCard")
      .select(`
        id,
        user_id,
        vocab_word_id,
        due,
        stability,
        difficulty,
        elapsed_days,
        scheduled_days,
        reps,
        lapses,
        state,
        last_review,
        created_at,
        VocabWord:vocab_word_id (hanzi, pinyin, meaning_vi, hsk_level)
      `)
      .eq("user_id", user.id),
  ]);

  if (cardError) {
    return NextResponse.json({ error: cardError.message }, { status: 500 });
  }

  const fsrsMap = new Map(
    (fsrsCards ?? []).map((item) => {
      const vocab = Array.isArray(item.VocabWord) ? item.VocabWord[0] : item.VocabWord;
      return [
        vocab?.hanzi ?? "",
        {
          due: item.due,
          stability: item.stability,
          difficulty: item.difficulty,
          elapsedDays: item.elapsed_days,
          scheduledDays: item.scheduled_days,
          reps: item.reps,
          lapses: item.lapses,
          state: item.state,
          lastReview: item.last_review,
        },
      ];
    })
  );

  const reviews = (cardReviews ?? []).map((item) => {
    const vocab = Array.isArray(item.VocabWord) ? item.VocabWord[0] : item.VocabWord;
    const hanzi = vocab?.hanzi ?? "";
    const fsrs = fsrsMap.get(hanzi);
    return {
      hanzi,
      pinyin: vocab?.pinyin ?? "",
      meaningVi: vocab?.meaning_vi ?? "",
      hskLevel: vocab?.hsk_level ?? 1,
      easeFactor: item.ease_factor,
      interval: item.interval,
      repetitions: item.repetitions,
      dueAt: item.due_at,
      lastReviewed: item.last_reviewed,
      fsrs,
    };
  });

  return NextResponse.json({ reviews });
}