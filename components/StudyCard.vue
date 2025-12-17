<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { infoCards } from "~/data/infoCards"
import {
  useSpacedRepetition,
  type Rating,
  type CardWithState
} from "~/composables/useSpacedRepetition"

const {
  virtualNow,
  setVirtualNow,
  advanceDay,
  getInfoCards,
  handleAnswer,
  isAllLearned,
  itemLength
} = useSpacedRepetition()

// SSR farkı için: client'ta sanal zamanı set et
onMounted(() => {
  setVirtualNow(Date.now())
  startSession()
})

const sessionCards = ref<CardWithState[]>([])
const activeIndex = ref(0)

const hasSession = computed(() => sessionCards.value.length > 0)
const activeCard = computed<CardWithState | null>(() => {
  if (!hasSession.value) return null
  return sessionCards.value[activeIndex.value] ?? null
})

const sessionCount = computed(() => sessionCards.value.length)

const isSessionFinished = computed(
  () => hasSession.value && activeIndex.value >= sessionCards.value.length
)

const allLearned = computed(() => isAllLearned(infoCards))

function startSession() {
  const cards = getInfoCards(infoCards)
  sessionCards.value = cards
  activeIndex.value = 0
}

function onAnswer(rating: Rating) {
  if (!activeCard.value) return

  handleAnswer(activeCard.value, rating)
  activeIndex.value += 1
}

watch(itemLength, () => {
  startSession()
})
</script>

<template>
  <div class="min-h-screen flex flex-col bg-slate-950 text-slate-50">
    <!-- Üst başlık -->
    <header class="px-4 py-4 border-b border-slate-800">
      <h1 class="text-lg font-semibold">Spaced Repetition Test</h1>
      <p class="text-xs text-slate-400 mt-1">
        İngilizce kelime kartları · Sanal tarih ile SM-2
      </p>

      <div class="mt-2 text-[11px] text-slate-500 flex flex-col gap-1 sm:flex-row sm:gap-4">
        <span>
          Sanal tarih:
          {{ new Date(virtualNow).toLocaleDateString() }}
        </span>
        <span v-if="hasSession">
          Kart:
          {{ Math.min(activeIndex + 1, sessionCount) }}/
          <select v-model="itemLength">
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="15">15</option>
            <option value="20">20</option>
            <option value="30">30</option>
            <option value="40">40</option>
          </select>
        </span>
        <span v-else>
          Bugün için henüz oturum başlamadı.
        </span>
      </div>
    </header>

    <!-- İçerik -->
    <main class="flex-1 flex flex-col items-center justify-center px-4 pb-28 pt-6">
      <!-- TÜM KARTLAR ÖĞRENİLMİŞSE -->
      <div v-if="allLearned" class="text-center space-y-3">
        <p class="text-2xl font-semibold mb-1">Tebrikler 🎉</p>
        <p class="text-sm text-slate-400">
          Tüm kartları öğrendin. Sanal tarihte hangi güne gidersen git yeni çalışılacak kart yok.
        </p>
      </div>

      <!-- Oturum bitmişse veya henüz başlamamışsa (ve tüm kartlar öğrenilmemişse) -->
      <div
        v-else-if="isSessionFinished || !activeCard"
        class="text-center space-y-3 max-w-1/2 mx-auto"
      >
        <p class="text-xl font-semibold mb-1">
          Bugünkü öğrenmeni tamamladın 🎉
        </p>
        <p class="text-sm text-slate-400 mt-2">
          Bir sonraki öğrenmeye başlamak için sanal günü ilerletebilirsin.
          Kartların due tarihleri bu sanal tarihe göre hesaplanıyor.
        </p>

        <button
          type="button"
          class="px-4 py-2 rounded-xl mt-4 bg-sky-500/10 text-sky-300 text-sm font-medium border border-sky-500/40 hover:bg-sky-500/20 transition"
          @click="
            () => {
              advanceDay(1)
              startSession()
            }
          "
        >
          Bir sonraki güne geç
        </button>
      </div>

      <!-- Aktif kart varsa -->
      <div
        v-else
        class="w-full max-w-md space-y-4"
      >
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div class="flex justify-between items-center mb-2">
            <span class="text-[10px] uppercase tracking-wide text-slate-500">
              Card #{{ activeCard.id }}
            </span>

            <span class="text-[10px] text-slate-500">
              rep: {{ activeCard.repetition }}
              · int: {{ activeCard.interval }}
              · EF: {{ activeCard.easeFactor.toFixed(2) }}
            </span>
          </div>

          <p class="text-2xl font-bold mb-4">
            {{ activeCard.front }}
          </p>

          <details class="mt-1">
            <summary class="text-sm text-sky-400 cursor-pointer">
              Türkçesini göster
            </summary>
            <p class="mt-2 text-base text-slate-100 border-t border-slate-800 pt-3">
              {{ activeCard.back }}
            </p>
          </details>
        </div>
      </div>
    </main>

    <!-- Alt bar: 3 cevap butonu -->
    <footer
      class="fixed bottom-0 left-0 right-0 border-t border-slate-800 bg-slate-950/95 backdrop-blur-sm"
    >
      <div class="max-w-md mx-auto px-4 py-3 flex gap-2">
        <button
          type="button"
          class="flex-1 py-2 rounded-xl bg-rose-500/10 text-rose-300 text-sm font-medium border border-rose-500/40 hover:bg-rose-500/20 transition"
          @click="onAnswer('DONT_KNOW')"
          :disabled="!activeCard"
        >
          Bilmiyorum
        </button>

        <button
          type="button"
          class="flex-1 py-2 rounded-xl bg-amber-500/10 text-amber-300 text-sm font-medium border border-amber-500/40 hover:bg-amber-500/20 transition"
          @click="onAnswer('UNSURE')"
          :disabled="!activeCard"
        >
          Emin Değilim
        </button>

        <button
          type="button"
          class="flex-1 py-2 rounded-xl bg-emerald-500/10 text-emerald-300 text-sm font-medium border border-emerald-500/40 hover:bg-emerald-500/20 transition"
          @click="onAnswer('KNOW')"
          :disabled="!activeCard"
        >
          Biliyorum
        </button>
      </div>
    </footer>
  </div>
</template>
