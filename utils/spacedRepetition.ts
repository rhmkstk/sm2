// utils/spacedRepetition.ts

export type Rating = "KNOW" | "UNSURE" | "DONT_KNOW"

/**
 * Spaced Repetition (SM-2) algoritmasında her kartın güncel durumunu tutan veri modeli.
 * Bu model, kartın ne kadar iyi öğrenildiğini, bir sonraki tekrarın ne zaman olması
 * gerektiğini ve kartın kişiye göre zorluk seviyesini temsil eder.
 */
export interface CardState {
  /**
   * Kartın benzersiz kimliği.
   */
  id: string

  /**
   * Art arda doğru yanıt sayısı.
   */
  repetition: number

  /**
   * Bir sonraki tekrarın kaç gün sonra yapılacağı.
   */
  interval: number

  /**
   * Kartın zorluk katsayısı (1.3 — 3.0).
   */
  easeFactor: number

  /**
   * Kartın bir sonraki kez gösterilmesi gereken zaman (timestamp).
   */
  due: number
}


export function createNewCardState(id: string, now: number = Date.now()): CardState {
  return {
    id,
    repetition: 0,
    interval: 0,
    easeFactor: 2.5,
    due: now
  }
}

const QUALITY_MAP: Record<Rating, number> = {
  KNOW: 5,
  UNSURE: 3,
  DONT_KNOW: 1
}

export function updateCardWithSM2(
  card: CardState,
  rating: Rating,
  nowMs: number = Date.now()
): CardState {
  const quality = QUALITY_MAP[rating]

  let { repetition, interval, easeFactor } = card

  const qDiff = 5 - quality
  easeFactor = easeFactor + (0.1 - qDiff * (0.08 + qDiff * 0.02))

  if (easeFactor < 1.3) {
    easeFactor = 1.3
  }

  if (quality < 3) {
    repetition = 0
    interval = 1
  } else {
    repetition += 1

    if (repetition === 1) {
      interval = 1
    } else if (repetition === 2) {
      interval = 6
    } else {
      interval = Math.round(interval * easeFactor)
    }
  }

  const ONE_DAY = 24 * 60 * 60 * 1000
  const due = nowMs + interval * ONE_DAY

  return {
    ...card,
    repetition,
    interval,
    easeFactor,
    due
  }
}

export function pickNextCard(
  cards: CardState[],
  nowMs: number = Date.now()
): CardState | null {
  const dueCards = cards.filter((card) => card.due <= nowMs)

  if (!dueCards.length) {
    return null
  }

  const sorted = [...dueCards].sort((a, b) => {
    if (a.due !== b.due) {
      return a.due - b.due
    }
    return a.repetition - b.repetition
  })

  return sorted[0]
}


// getCards returns copy of CardsWithState
// updateCardWithSM2 updates CardState for a given card