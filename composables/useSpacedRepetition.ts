// composables/useSpacedRepetition.ts
import { ref } from "vue"
import type { InfoCard } from "~/data/infoCards"
import { updateCardWithSM2 } from "~/utils/spacedRepetition"

export type Rating = "KNOW" | "UNSURE" | "DONT_KNOW"

export type SM2 = {
  repetition: number
  interval: number
  easeFactor: number
  due: number
}

export type CardWithState = InfoCard & SM2

const MASTERED_REPETITIONS = 3
const ONE_DAY = 24 * 60 * 60 * 1000

const createNewCardState = (now: number): SM2 => ({
  repetition: 0,
  interval: 0,
  easeFactor: 2.5,
  due: now
})

export const useSpacedRepetition = () => {
  // id -> SM2 state
  const learningState = ref<Record<string, SM2>>({})

  // SANAL TARİH (UI'da gösterilecek, due hesaplarında kullanılacak)
  const virtualNow = ref<number>(Date.now())
  const itemLength = ref<number>(5)

  const setVirtualNow = (timeMs: number) => {
    virtualNow.value = timeMs
  }

  const advanceDay = (days = 1) => {
    virtualNow.value += days * ONE_DAY
  }

  const getInfoCards = (infoCards: InfoCard[]): CardWithState[] => {
    const now = virtualNow.value
    const slicedCards = infoCards.slice(0, itemLength.value);

    // Her kart için state oluştur
    const cardsWithState: CardWithState[] = slicedCards.map((card) => {
      const existing = learningState.value[card.id]
      const state = existing ?? createNewCardState(now)

      if (!existing) {
        learningState.value[card.id] = state
      }

      return {
        ...card,
        ...state,
      }
    })

    // Henüz MASTERED olmayan ve due tarihi gelmiş kartlar
    const dueCards = cardsWithState.filter(
      (card) =>
        card.repetition < MASTERED_REPETITIONS &&
        card.due <= now
    )

    if (!dueCards.length) {
      return []
    }

    // önce due, sonra repetition
    dueCards.sort((a, b) => {
      if (a.due !== b.due) {
        return a.due - b.due
      }
      return a.repetition - b.repetition
    })

    return dueCards
  }

  const handleAnswer = (card: CardWithState, rating: Rating) => {
    const now = virtualNow.value

    const prevState =
      learningState.value[card.id] ?? createNewCardState(now)

    const updatedState = updateCardWithSM2(
      { ...prevState, id: card.id },
      rating,
      now
    )

    learningState.value[card.id] = updatedState
  }

  const isAllLearned = (infoCards: InfoCard[]): boolean => {
    const now = virtualNow.value

    if (!infoCards.length) return false

    return infoCards.every((card) => {
      const state = learningState.value[card.id] ?? createNewCardState(now)
      return state.repetition >= MASTERED_REPETITIONS
    })
  }

  return {
    // state
    virtualNow,
    learningState,

    // zaman
    setVirtualNow,
    advanceDay,

    // API
    getInfoCards,
    handleAnswer,
    isAllLearned,
    itemLength
  }
}
