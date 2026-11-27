<template>
  <div
    class="meadow-scene hammer-cursor relative h-full w-full overflow-hidden flex flex-col items-center justify-center px-3 py-3 sm:px-6 sm:py-5 select-none">
    <!-- 遠景草坡裝飾 -->
    <div class="meadow-hill" aria-hidden="true"></div>

    <!-- 誤打 Staff 畫面邊緣柔紅閃光提示（無螢幕震動） -->
    <div v-if="staffFlashKey > 0 && isStaffFlashing" :key="staffFlashKey"
      class="animate-staff-vignette pointer-events-none fixed inset-0 z-50 shadow-[inset_0_0_96px_rgba(232,83,83,0.62)] border-[6px] border-[#e85353]/55"
      aria-hidden="true"></div>

    <!-- 主遊戲容器 -->
    <div class="relative z-10 w-full max-w-[540px] h-full max-h-[820px] flex flex-col justify-between">
      <!-- 頂部手繪木牌 HUD -->
      <header class="storybook-wood rounded-3xl px-4 py-2.5 sm:px-6 sm:py-3 shrink-0">
        <div class="grid grid-cols-3 items-center gap-2">
          <!-- 分數 -->
          <div class="flex flex-col items-start">
            <span class="text-[11px] sm:text-xs font-bold tracking-wide text-[#7c4a21]">分數</span>
            <span class="font-display text-2xl sm:text-3xl font-bold leading-none tabular-nums transition-colors"
              :class="score < 0 ? 'text-[#c92a2a]' : 'text-[#4a2c16]'">
              {{ score }}
            </span>
          </div>

          <!-- 英文主標題 -->
          <div class="text-center">
            <h1
              class="font-display text-base sm:text-xl font-bold leading-tight text-[#4a2c16] drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
              Whack A<br class="sm:hidden" />
              Momiji
            </h1>
          </div>

          <!-- 剩餘時間 -->
          <div class="flex flex-col items-end">
            <div class="flex items-center gap-1.5">
              <span v-if="isRushPhase"
                class="rounded-full bg-[#e85353] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none animate-rush-pulse">
                最後衝刺！
              </span>
              <span class="text-[11px] sm:text-xs font-bold tracking-wide text-[#7c4a21]">
                剩餘時間
              </span>
            </div>
            <span class="font-display text-2xl sm:text-3xl font-bold leading-none tabular-nums transition-colors"
              :class="isRushPhase ? 'text-[#c92a2a] animate-rush-pulse' : 'text-[#4a2c16]'">
              {{ countdownDisplay }}s
            </span>
          </div>
        </div>

        <!-- 平滑草地時間進度條 -->
        <div class="mt-2 h-2.5 w-full rounded-full bg-[#fffaf0]/85 border-2 border-[#4a2c16] overflow-hidden">
          <div class="h-full rounded-full transition-[background-color] duration-200"
            :class="isRushPhase ? 'bg-gradient-to-r from-[#ff8787] to-[#e85353]' : 'bg-gradient-to-r from-[#9be16d] to-[#539e31]'"
            :style="{ width: `${timeProgress}%` }"></div>
        </div>
      </header>

      <!-- 固定預留高度的 Combo 徽章列（避免版面跳動） -->
      <div class="h-9 sm:h-10 flex items-center justify-center shrink-0 my-1">
        <div v-if="gameState === 'playing' && combo >= 2" :key="combo"
          class="animate-combo-bounce inline-flex items-center gap-2 rounded-full bg-[#fffaf0] border-[2.5px] border-[#4a2c16] px-3.5 py-0.5 shadow-[0_3px_0_#4a2c16]">
          <span class="text-xs sm:text-sm font-black text-[#d9480f]">
            {{ combo }} 連擊！
          </span>
          <span v-if="comboMultiplier > 1"
            class="rounded-full bg-[#f5b82e] border border-[#4a2c16] px-2 py-0.5 text-[11px] font-black text-[#4a2c16] leading-none">
            ×{{ comboMultiplier }}
          </span>
        </div>
      </div>

      <!-- 九宮格遊戲盤面 -->
      <div ref="boardRef"
        class="relative my-auto grid grid-cols-3 gap-2.5 sm:gap-4 w-full touch-action-manipulation select-none">
        <!-- 擊中星星／暈眩粒子特效層 -->
        <div v-for="spark in hitSparks" :key="spark.id" class="animate-spark-burst pointer-events-none absolute z-50"
          :style="{
            left: `${spark.x}px`,
            top: `${spark.y}px`,
            '--tx': `${spark.tx}px`,
            '--ty': `${spark.ty}px`,
            '--rot': `${spark.rot}deg`,
          }" aria-hidden="true">
          <svg v-if="spark.kind === 'star'" class="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_1px_0_#4a2c16]"
            viewBox="0 0 24 24" fill="#ffd43b" stroke="#4a2c16" stroke-width="2" stroke-linejoin="round">
            <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
          </svg>
          <svg v-else class="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-[0_1px_0_#4a2c16]" viewBox="0 0 24 24" fill="none"
            stroke="#e85353" stroke-width="3.5" stroke-linecap="round">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </div>

        <!-- 飄浮分數與手繪擬聲字層 -->
        <div v-for="msg in floatingMessages" :key="msg.id"
          class="animate-float-up-fade pointer-events-none absolute z-50 flex flex-col items-center text-center whitespace-nowrap"
          :style="{ left: `${msg.x}px`, top: `${msg.y}px` }" aria-hidden="true">
          <span class="text-sm sm:text-base font-black tracking-wide drop-shadow-[0_2px_0_#fffaf0]"
            :class="msg.isPenalty ? 'text-[#c92a2a]' : msg.isBonus ? 'text-[#d97706]' : 'text-[#2b8a3e]'"
            style="-webkit-text-stroke: 3px #fffaf0; paint-order: stroke fill;">
            {{ msg.callout }}
          </span>
          <span class="font-display text-base sm:text-lg font-bold leading-none mt-0.5"
            :class="msg.isPenalty ? 'text-[#e85353]' : 'text-[#4a2c16]'"
            style="-webkit-text-stroke: 3px #fffaf0; paint-order: stroke fill;">
            {{ msg.deltaText }}
          </span>
        </div>

        <!-- 9 個手繪洞口 -->
        <div v-for="(hole, index) in holes" :key="index" class="aspect-square relative"
          :class="{ 'z-20': index > 2, 'z-30': index > 5 }" @pointerdown.prevent="whack(index, $event)">
          <!-- 洞穴後層背景 -->
          <div class="z-0 absolute inset-x-0 bottom-0 pointer-events-none">
            <img :src="burrowBgSrc" alt="" draggable="false" class="w-full h-auto block" />
          </div>

          <!-- 洞穴內裁切區域（讓角色由洞底整隻滑出且下緣自然藏進土堆後） -->
          <div class="z-10 absolute inset-x-[6%] bottom-[8%] top-[-8%] overflow-hidden pointer-events-none">
            <div :ref="(el) => setHoleEl(el, index)"
              class="w-full h-full flex items-end justify-center will-change-transform"
              :class="hole.hitReady && !hole.whacked ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'">
              <div :ref="(el) => setSquashEl(el, index)"
                class="w-full h-full flex items-end justify-center origin-bottom">
                <img v-if="hole.role === 'momiji'" :src="hole.whacked ? momijiWhackSrc : momijiSrc" alt="Momiji"
                  draggable="false" class="w-[92%] h-[92%] object-contain object-bottom block select-none" />
                <img v-else-if="hole.role === 'neru'" :src="hole.whacked ? neruWhackSrc : neruSrc" alt="Neru"
                  draggable="false" class="w-[92%] h-[92%] object-contain object-bottom block select-none" />
                <img v-else :src="hole.whacked ? staffWhackSrc : staffSrc" alt="Staff" draggable="false"
                  class="w-[94%] h-[94%] object-contain object-bottom scale-[1.1] origin-bottom block select-none" />
              </div>
            </div>
          </div>

          <!-- 洞穴前層土堆遮罩 -->
          <div class="z-20 absolute inset-x-0 bottom-0 pointer-events-none">
            <img :src="burrowSrc" alt="" draggable="false" class="w-full h-auto block" />
          </div>
        </div>
      </div>

      <!-- 底部保留呼吸間距 -->
      <div class="h-2 sm:h-4 shrink-0"></div>
    </div>

    <!-- 極簡開始畫面覆蓋層 -->
    <div v-if="gameState === 'idle'"
      class="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#4a2c16]/30 backdrop-blur-[2px]">
      <div class="storybook-paper rounded-[28px] w-full max-w-[360px] px-7 py-8 text-center">
        <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#4a2c16] tracking-tight">
          Whack A Momiji
        </h2>

        <p v-if="highScore > 0" class="mt-3 text-sm font-bold text-[#8c5a2b]">
          最高紀錄：{{ highScore }} 分
        </p>

        <button type="button"
          class="storybook-btn mt-7 w-full rounded-2xl bg-[#f5b82e] py-3.5 px-6 text-lg font-black text-[#4a2c16] cursor-pointer"
          @click="startGame">
          開始遊戲
        </button>

        <button type="button"
          class="storybook-btn mt-3 w-full rounded-2xl bg-[#fff3d6] py-2.5 px-5 text-sm font-black text-[#5c361a] cursor-pointer flex items-center justify-center gap-2"
          @click="showTitleBook = true">
          <span>稱號收集冊</span>
          <span
            class="rounded-full bg-[#fbe0ad] border-[1.5px] border-[#4a2c16] px-2 py-0.5 font-display text-xs font-bold text-[#4a2c16] tabular-nums">
            {{ unlockedTitleIds.length }} / {{ TITLE_CATALOG.length }}
          </span>
        </button>
      </div>
    </div>

    <!-- 完整結算成績單覆蓋層 -->
    <div v-if="gameState === 'finished'"
      class="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#4a2c16]/35 backdrop-blur-[2px]">
      <div class="storybook-paper rounded-[28px] w-full max-w-[400px] px-6 py-6 sm:px-7 sm:py-7 text-center">
        <div class="flex items-center justify-center gap-2">
          <h2 class="text-xl sm:text-2xl font-black text-[#4a2c16]">時間到！成績結算</h2>
          <span v-if="isNewRecord"
            class="rounded-full bg-[#f5b82e] border-2 border-[#4a2c16] px-2.5 py-0.5 text-xs font-black text-[#4a2c16] shadow-[0_2px_0_#4a2c16]">
            新紀錄！
          </span>
        </div>

        <!-- 最終分數與趣味稱號 -->
        <div class="mt-4 rounded-2xl bg-[#fff3d6] border-2 border-[#4a2c16] px-4 py-3.5">
          <div class="text-xs font-bold text-[#8c5a2b]">最終分數</div>
          <div class="font-display text-4xl sm:text-5xl font-bold tabular-nums mt-0.5 transition-colors"
            :class="score < 0 ? 'text-[#c92a2a]' : 'text-[#4a2c16]'">
            {{ score }}
          </div>
          <div class="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
            <div
              class="inline-block rounded-full border-2 border-[#4a2c16] px-3 py-0.5 text-xs sm:text-sm font-black transition-colors"
              :class="score < 0 ? 'bg-[#e5c7e8] text-[#59235c]' : 'bg-[#9be16d] text-[#2b5816]'">
              {{ currentTitle.name }}
            </div>
            <span v-if="isNewTitle"
              class="rounded-full bg-[#ffd43b] border-2 border-[#4a2c16] px-2 py-0.5 text-[11px] font-black text-[#4a2c16] shadow-[0_2px_0_#4a2c16]">
              新稱號！
            </span>
          </div>
          <div class="mt-2 text-xs font-bold text-[#7c4a21]">
            歷史最高：{{ highScore }} 分
          </div>
        </div>

        <!-- 4 格角色與連擊統計 -->
        <div class="mt-4 grid grid-cols-2 gap-2.5 text-left">
          <div class="flex items-center gap-2.5 rounded-2xl bg-white/80 border-2 border-[#4a2c16] px-3 py-2">
            <img :src="momijiSrc" alt="Momiji" class="w-9 h-9 object-contain shrink-0" draggable="false" />
            <div>
              <div class="text-[11px] font-bold text-[#7c4a21]">Momiji</div>
              <div class="font-display text-lg font-bold text-[#4a2c16] leading-tight tabular-nums">
                {{ stats.momijiHits }} 次
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2.5 rounded-2xl bg-white/80 border-2 border-[#4a2c16] px-3 py-2">
            <img :src="neruSrc" alt="Neru" class="w-9 h-9 object-contain shrink-0" draggable="false" />
            <div>
              <div class="text-[11px] font-bold text-[#7c4a21]">Neru</div>
              <div class="font-display text-lg font-bold text-[#4a2c16] leading-tight tabular-nums">
                {{ stats.neruHits }} 次
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2.5 rounded-2xl bg-white/80 border-2 border-[#4a2c16] px-3 py-2">
            <img :src="staffSrc" alt="Staff" class="w-9 h-9 object-contain shrink-0" draggable="false" />
            <div>
              <div class="text-[11px] font-bold text-[#c92a2a]">誤打 Staff</div>
              <div class="font-display text-lg font-bold text-[#c92a2a] leading-tight tabular-nums">
                {{ stats.staffHits }} 次
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2.5 rounded-2xl bg-white/80 border-2 border-[#4a2c16] px-3 py-2">
            <div
              class="w-9 h-9 rounded-xl bg-[#ffe066] border-2 border-[#4a2c16] flex items-center justify-center font-display text-sm font-bold text-[#4a2c16] shrink-0">
              MAX
            </div>
            <div>
              <div class="text-[11px] font-bold text-[#7c4a21]">最大連擊</div>
              <div class="font-display text-lg font-bold text-[#4a2c16] leading-tight tabular-nums">
                {{ stats.maxCombo }} 連擊
              </div>
            </div>
          </div>
        </div>

        <button type="button" :disabled="isCoolingDown"
          class="storybook-btn mt-5 w-full rounded-2xl py-3.5 px-6 text-lg font-black text-[#4a2c16]"
          :class="isCoolingDown ? 'bg-[#e6d5b8] opacity-65 cursor-not-allowed' : 'bg-[#f5b82e] cursor-pointer'"
          @click="startGame">
          {{ isCoolingDown ? '結算中…' : '再玩一次' }}
        </button>

        <button type="button"
          class="storybook-btn mt-2.5 w-full rounded-2xl bg-[#fff3d6] py-2.5 px-5 text-sm font-black text-[#5c361a] cursor-pointer flex items-center justify-center gap-2"
          @click="showTitleBook = true">
          <span>稱號收集冊</span>
          <span
            class="rounded-full bg-[#fbe0ad] border-[1.5px] border-[#4a2c16] px-2 py-0.5 font-display text-xs font-bold text-[#4a2c16] tabular-nums">
            {{ unlockedTitleIds.length }} / {{ TITLE_CATALOG.length }}
          </span>
          <span v-if="isNewTitle"
            class="rounded-full bg-[#ffd43b] border border-[#4a2c16] px-1.5 py-0.5 text-[10px] font-black text-[#4a2c16] leading-none">
            NEW
          </span>
        </button>
      </div>
    </div>

    <!-- 稱號收集冊彈窗 -->
    <div v-if="showTitleBook"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4a2c16]/45 backdrop-blur-[2px]"
      role="dialog" aria-modal="true" aria-labelledby="title-book-heading"
      @click.self="showTitleBook = false">
      <div class="storybook-paper rounded-[28px] w-full max-w-[420px] max-h-[85dvh] flex flex-col overflow-hidden">
        <!-- 彈窗頂部 -->
        <div class="px-5 pt-5 pb-3.5 sm:px-6 border-b-2 border-[#4a2c16]/15 shrink-0">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h3 id="title-book-heading" class="text-lg sm:text-xl font-black text-[#4a2c16]">
                稱號收集冊
              </h3>
              <span v-if="isAllTitlesUnlocked"
                class="rounded-full bg-[#f5b82e] border-2 border-[#4a2c16] px-2.5 py-0.5 text-[11px] font-black text-[#4a2c16] shadow-[0_2px_0_#4a2c16]">
                全制霸！
              </span>
            </div>
            <button type="button"
              class="rounded-full bg-[#fff3d6] border-2 border-[#4a2c16] px-2.5 py-1 text-xs font-black text-[#4a2c16] hover:bg-[#fbe0ad] cursor-pointer"
              @click="showTitleBook = false">
              關閉
            </button>
          </div>

          <div class="mt-2.5 flex items-center justify-between text-xs font-bold text-[#7c4a21]">
            <span>收集進度</span>
            <span class="font-display text-sm text-[#4a2c16] tabular-nums">
              {{ unlockedTitleIds.length }} / {{ TITLE_CATALOG.length }}
            </span>
          </div>
          <div class="mt-1.5 h-2.5 w-full rounded-full bg-[#fff3d6] border-2 border-[#4a2c16] overflow-hidden">
            <div
              class="h-full rounded-full bg-gradient-to-r from-[#ffd43b] to-[#9be16d] transition-[width] duration-300"
              :style="{ width: `${titleBookProgress}%` }"></div>
          </div>
        </div>

        <!-- 稱號清單（可捲動） -->
        <div class="p-4 sm:px-6 overflow-y-auto space-y-2.5">
          <div v-for="entry in TITLE_CATALOG" :key="entry.id"
            class="rounded-2xl border-2 px-3.5 py-2.5 transition-colors"
            :class="unlockedTitleSet.has(entry.id)
              ? entry.isNegative
                ? 'bg-[#f4e4f6] border-[#4a2c16] shadow-[0_3px_0_#4a2c16]'
                : 'bg-[#fff3d6] border-[#4a2c16] shadow-[0_3px_0_#4a2c16]'
              : 'bg-[#f3ece0]/85 border-[#4a2c16]/35 opacity-80'">
            <div class="flex items-start justify-between gap-2.5">
              <div class="flex items-start gap-2.5 min-w-0">
                <!-- 星等／彩蛋／鎖定徽章 -->
                <span
                  class="mt-0.5 shrink-0 rounded-xl border-2 px-2 py-0.5 text-[11px] font-black leading-tight"
                  :class="unlockedTitleSet.has(entry.id)
                    ? entry.isNegative
                      ? 'bg-[#e5c7e8] border-[#4a2c16] text-[#59235c]'
                      : 'bg-[#9be16d] border-[#4a2c16] text-[#2b5816]'
                    : 'bg-[#e6ddd0] border-[#4a2c16]/40 text-[#7c6a58]'">
                  {{ unlockedTitleSet.has(entry.id) ? entry.badgeText : '未解鎖' }}
                </span>

                <div class="min-w-0">
                  <div class="text-sm sm:text-base font-black leading-snug break-words"
                    :class="unlockedTitleSet.has(entry.id)
                      ? entry.isNegative
                        ? 'text-[#59235c]'
                        : 'text-[#4a2c16]'
                      : 'text-[#7c6a58]'">
                    {{ unlockedTitleSet.has(entry.id) ? entry.name : '？？？' }}
                  </div>
                  <div class="mt-0.5 text-xs font-bold"
                    :class="unlockedTitleSet.has(entry.id) ? 'text-[#7c4a21]' : 'text-[#8c7a67]'">
                    條件：{{ entry.conditionText }}
                  </div>
                </div>
              </div>

              <!-- 狀態標籤 -->
              <span v-if="unlockedTitleSet.has(entry.id)"
                class="shrink-0 rounded-full border-[1.5px] border-[#4a2c16] px-2 py-0.5 text-[10px] font-black"
                :class="lastEarnedTitleId === entry.id && gameState === 'finished'
                  ? 'bg-[#ffd43b] text-[#4a2c16]'
                  : 'bg-white/85 text-[#5c361a]'">
                {{ lastEarnedTitleId === entry.id && gameState === 'finished' ? '本局獲得' : '已獲得' }}
              </span>
              <span v-else class="shrink-0 text-sm text-[#8c7a67]" aria-label="尚未解鎖">
                🔒
              </span>
            </div>
          </div>
        </div>

        <!-- 彈窗底部 -->
        <div class="px-5 pb-4 pt-2 sm:px-6 border-t-2 border-[#4a2c16]/15 shrink-0">
          <button type="button"
            class="storybook-btn w-full rounded-2xl bg-[#f5b82e] py-2.5 px-5 text-sm font-black text-[#4a2c16] cursor-pointer"
            @click="showTitleBook = false">
            關閉
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, type ComponentPublicInstance } from 'vue';
import { gsap } from 'gsap';
import burrowBgAsset from '../assets/img/burrow-bg.png';
import burrowAsset from '../assets/img/burrow.png';
import momijiAsset from '../assets/img/momiji.png';
import momijiWhackAsset from '../assets/img/momiji-whack.png';
import neruAsset from '../assets/img/neru.png';
import neruWhackAsset from '../assets/img/neru-whack.png';
import staffAsset from '../assets/img/staff.png';
import staffWhackAsset from '../assets/img/staff-whack.png';

type RoleName = 'momiji' | 'neru' | 'staff';
type HoleState = 'idle' | 'rising' | 'up' | 'hiding' | 'whacked';
type GameState = 'idle' | 'playing' | 'finished';
type TitleId =
  | 'human-chaser'
  | 'strawberry-whacker'
  | 'focused-mallet'
  | 'ninjutsu-jonin'
  | 'legendary-mallet'
  | 'caltrop-master';

interface TitleDefinition {
  id: TitleId;
  name: string;
  conditionText: string;
  badgeText: string;
  isNegative: boolean;
  matches: (score: number) => boolean;
}

interface RoleConfig {
  name: RoleName;
  baseScore: number;
  isPenalty: boolean;
}

interface HoleItem {
  state: HoleState;
  hitReady: boolean;
  role: RoleName;
  whacked: boolean;
  cooldownUntil: number;
}

interface GameStats {
  momijiHits: number;
  neruHits: number;
  staffHits: number;
  maxCombo: number;
}

interface FloatingMessage {
  id: number;
  x: number;
  y: number;
  callout: string;
  deltaText: string;
  isPenalty: boolean;
  isBonus: boolean;
}

interface HitSpark {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  rot: number;
  kind: 'star' | 'cross';
}

interface PhaseConfig {
  maxConcurrent: number;
  spawnIntervalMs: [number, number];
  riseSec: number;
  stayMs: [number, number];
  hideSec: number;
  weights: Record<RoleName, number>;
}

type AssetImport = string | { src: string };

const resolveAssetSrc = (asset: AssetImport): string =>
  typeof asset === 'string' ? asset : asset.src;

const burrowBgSrc = resolveAssetSrc(burrowBgAsset);
const burrowSrc = resolveAssetSrc(burrowAsset);
const momijiSrc = resolveAssetSrc(momijiAsset);
const momijiWhackSrc = resolveAssetSrc(momijiWhackAsset);
const neruSrc = resolveAssetSrc(neruAsset);
const neruWhackSrc = resolveAssetSrc(neruWhackAsset);
const staffSrc = resolveAssetSrc(staffAsset);
const staffWhackSrc = resolveAssetSrc(staffWhackAsset);

const HIGH_SCORE_STORAGE_KEY = 'whack-a-momiji-high-score';
const UNLOCKED_TITLES_STORAGE_KEY = 'whack-a-momiji-unlocked-titles';
const GAME_DURATION_MS = 30_000;
const HOLE_COUNT = 9;
const MAX_CONCURRENT_STAFF = 2;
const REPLAY_COOLDOWN_MS = 1500;

const TITLE_CATALOG: TitleDefinition[] = [
  {
    id: 'human-chaser',
    name: '追不到飛鼠的人類',
    conditionText: '0 ～ 1,499 分',
    badgeText: '★1',
    isNegative: false,
    matches: (s) => s >= 0 && s < 1500,
  },
  {
    id: 'strawberry-whacker',
    name: '草莓園敲鼠沐集中',
    conditionText: '1,500 ～ 3,499 分',
    badgeText: '★2',
    isNegative: false,
    matches: (s) => s >= 1500 && s < 3500,
  },
  {
    id: 'focused-mallet',
    name: '沐不轉睛的神槌手',
    conditionText: '3,500 ～ 5,999 分',
    badgeText: '★3',
    isNegative: false,
    matches: (s) => s >= 3500 && s < 6000,
  },
  {
    id: 'ninjutsu-jonin',
    name: '看穿忍術的敲鼠上忍',
    conditionText: '6,000 ～ 8,999 分',
    badgeText: '★4',
    isNegative: false,
    matches: (s) => s >= 6000 && s < 9000,
  },
  {
    id: 'legendary-mallet',
    name: '沐瞪口呆的傳說神槌',
    conditionText: '9,000 分以上',
    badgeText: '★5',
    isNegative: false,
    matches: (s) => s >= 9000,
  },
  {
    id: 'caltrop-master',
    name: '採菱角大師',
    conditionText: '低於 0 分（負分）',
    badgeText: '彩蛋',
    isNegative: true,
    matches: (s) => s < 0,
  },
];

const VALID_TITLE_IDS = new Set<TitleId>(TITLE_CATALOG.map((t) => t.id));

const getTitleByScore = (value: number): TitleDefinition =>
  TITLE_CATALOG.find((entry) => entry.matches(value)) ?? TITLE_CATALOG[0];

const ROLE_CONFIG: Record<RoleName, RoleConfig> = {
  momiji: { name: 'momiji', baseScore: 100, isPenalty: false },
  neru: { name: 'neru', baseScore: 209, isPenalty: false },
  staff: { name: 'staff', baseScore: -209, isPenalty: true },
};

const MOMIJI_CALLOUTS = ['咚！', '敲中！', '好棒！'];
const NERU_CALLOUTS = ['太棒了！', '大加分！'];
const STAFF_CALLOUTS = ['哎呀！', '打錯了！'];

const randomInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const randomChoice = <T>(items: T[]): T => items[randomInt(0, items.length - 1)];

const getPhaseConfig = (remainingSec: number): PhaseConfig => {
  if (remainingSec > 20) {
    return {
      maxConcurrent: 2,
      spawnIntervalMs: [620, 900],
      riseSec: 0.3,
      stayMs: [1050, 1400],
      hideSec: 0.25,
      weights: { momiji: 70, neru: 15, staff: 15 },
    };
  }
  if (remainingSec > 10) {
    return {
      maxConcurrent: 3,
      spawnIntervalMs: [420, 660],
      riseSec: 0.24,
      stayMs: [760, 1080],
      hideSec: 0.21,
      weights: { momiji: 60, neru: 20, staff: 20 },
    };
  }
  return {
    maxConcurrent: 4,
    spawnIntervalMs: [280, 480],
    riseSec: 0.19,
    stayMs: [540, 820],
    hideSec: 0.18,
    weights: { momiji: 55, neru: 23, staff: 22 },
  };
};

const pickWeightedRole = (weights: Record<RoleName, number>, allowStaff: boolean): RoleName => {
  const effectiveStaffWeight = allowStaff ? weights.staff : 0;
  const total = weights.momiji + weights.neru + effectiveStaffWeight;
  let roll = Math.random() * total;
  if (roll < weights.momiji) return 'momiji';
  roll -= weights.momiji;
  if (roll < weights.neru) return 'neru';
  return allowStaff ? 'staff' : 'momiji';
};

const getComboMultiplier = (comboCount: number): number => {
  if (comboCount >= 15) return 2.5;
  if (comboCount >= 10) return 2;
  if (comboCount >= 5) return 1.5;
  return 1;
};

const loadHighScore = (): number => {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
};

const saveHighScore = (value: number) => {
  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(value));
  } catch {
    // 忽略隱私模式或儲存空間受限錯誤
  }
};

const loadUnlockedTitles = (): TitleId[] => {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_TITLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique = new Set<TitleId>();
    for (const item of parsed) {
      if (typeof item === 'string' && VALID_TITLE_IDS.has(item as TitleId)) {
        unique.add(item as TitleId);
      }
    }
    return Array.from(unique);
  } catch {
    return [];
  }
};

const saveUnlockedTitles = (ids: TitleId[]) => {
  try {
    window.localStorage.setItem(UNLOCKED_TITLES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // 忽略隱私模式或儲存空間受限錯誤
  }
};

const gameState = ref<GameState>('idle');
const score = ref(0);
const highScore = ref(0);
const isNewRecord = ref(false);
const unlockedTitleIds = ref<TitleId[]>([]);
const isNewTitle = ref(false);
const lastEarnedTitleId = ref<TitleId | null>(null);
const showTitleBook = ref(false);
const isCoolingDown = ref(false);
const remainingMs = ref(GAME_DURATION_MS);
const combo = ref(0);
const stats = ref<GameStats>({
  momijiHits: 0,
  neruHits: 0,
  staffHits: 0,
  maxCombo: 0,
});

const isStaffFlashing = ref(false);
const staffFlashKey = ref(0);

const floatingMessages = ref<FloatingMessage[]>([]);
const hitSparks = ref<HitSpark[]>([]);
let effectSeq = 0;

const countdownDisplay = computed(() => (remainingMs.value / 1000).toFixed(1));
const timeProgress = computed(() =>
  Math.max(0, Math.min(100, (remainingMs.value / GAME_DURATION_MS) * 100))
);
const isRushPhase = computed(
  () => gameState.value === 'playing' && remainingMs.value > 0 && remainingMs.value <= 10_000
);
const comboMultiplier = computed(() => getComboMultiplier(combo.value));

const currentTitle = computed(() => getTitleByScore(score.value));
const unlockedTitleSet = computed(() => new Set<TitleId>(unlockedTitleIds.value));
const titleBookProgress = computed(() =>
  Math.round((unlockedTitleIds.value.length / TITLE_CATALOG.length) * 100)
);
const isAllTitlesUnlocked = computed(
  () => unlockedTitleIds.value.length >= TITLE_CATALOG.length
);

const holes = ref<HoleItem[]>(
  Array.from({ length: HOLE_COUNT }, () => ({
    state: 'idle',
    hitReady: false,
    role: 'momiji',
    whacked: false,
    cooldownUntil: 0,
  }))
);

const boardRef = ref<HTMLElement | null>(null);
const holeEls = ref<(HTMLElement | null)[]>(Array.from({ length: HOLE_COUNT }, () => null));
const squashEls = ref<(HTMLElement | null)[]>(Array.from({ length: HOLE_COUNT }, () => null));

const setHoleEl = (el: Element | ComponentPublicInstance | null, index: number) => {
  holeEls.value[index] = el instanceof HTMLElement ? el : null;
};

const setSquashEl = (el: Element | ComponentPublicInstance | null, index: number) => {
  squashEls.value[index] = el instanceof HTMLElement ? el : null;
};

let rafId: number | null = null;
let gameEndAt = 0;
let spawnerTimeoutId: ReturnType<typeof setTimeout> | null = null;
const activeTimeouts = new Set<ReturnType<typeof setTimeout>>();
const holeStayTimeouts: (ReturnType<typeof setTimeout> | null)[] = Array.from(
  { length: HOLE_COUNT },
  () => null
);

const trackTimeout = (fn: () => void, ms: number): ReturnType<typeof setTimeout> => {
  const id = setTimeout(() => {
    activeTimeouts.delete(id);
    fn();
  }, ms);
  activeTimeouts.add(id);
  return id;
};

const clearHoleStayTimeout = (index: number) => {
  const id = holeStayTimeouts[index];
  if (id !== null) {
    clearTimeout(id);
    activeTimeouts.delete(id);
    holeStayTimeouts[index] = null;
  }
};

const clearAllTimers = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (spawnerTimeoutId !== null) {
    clearTimeout(spawnerTimeoutId);
    spawnerTimeoutId = null;
  }
  holeStayTimeouts.forEach((_, idx) => clearHoleStayTimeout(idx));
  activeTimeouts.forEach((id) => clearTimeout(id));
  activeTimeouts.clear();
};

const killAllHoleTweens = () => {
  holeEls.value.forEach((el) => {
    if (el) gsap.killTweensOf(el);
  });
  squashEls.value.forEach((el) => {
    if (el) gsap.killTweensOf(el);
  });
};

const resetHolesImmediate = () => {
  holes.value.forEach((hole, index) => {
    hole.state = 'idle';
    hole.hitReady = false;
    hole.whacked = false;
    hole.role = 'momiji';
    hole.cooldownUntil = 0;

    const holeEl = holeEls.value[index];
    if (holeEl) {
      gsap.set(holeEl, { yPercent: 108, force3D: true });
    }
    const squashEl = squashEls.value[index];
    if (squashEl) {
      gsap.set(squashEl, { scaleX: 1, scaleY: 1, x: 0, y: 0 });
    }
  });
};

const triggerStaffFlash = () => {
  staffFlashKey.value += 1;
  isStaffFlashing.value = true;
  trackTimeout(() => {
    isStaffFlashing.value = false;
  }, 390);
};

const spawnHitEffects = (
  index: number,
  event: PointerEvent | undefined,
  callout: string,
  deltaText: string,
  isPenalty: boolean,
  isBonus: boolean
) => {
  const boardEl = boardRef.value;
  if (!boardEl) return;

  const boardRect = boardEl.getBoundingClientRect();
  let x = 0;
  let y = 0;

  if (event && event.clientX > 0 && event.clientY > 0) {
    x = event.clientX - boardRect.left;
    y = event.clientY - boardRect.top;
  } else {
    const holeEl = holeEls.value[index]?.parentElement;
    if (holeEl) {
      const holeRect = holeEl.getBoundingClientRect();
      x = holeRect.left + holeRect.width / 2 - boardRect.left;
      y = holeRect.top + holeRect.height * 0.45 - boardRect.top;
    } else {
      x = boardRect.width / 2;
      y = boardRect.height / 2;
    }
  }

  const msgId = ++effectSeq;
  floatingMessages.value.push({
    id: msgId,
    x,
    y: Math.max(24, y - 16),
    callout,
    deltaText,
    isPenalty,
    isBonus,
  });

  trackTimeout(() => {
    floatingMessages.value = floatingMessages.value.filter((m) => m.id !== msgId);
  }, 850);

  const sparkCount = isPenalty ? 5 : 6;
  const createdIds: number[] = [];
  for (let i = 0; i < sparkCount; i++) {
    const sparkId = ++effectSeq;
    createdIds.push(sparkId);
    const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() * 0.45 - 0.22);
    const distance = randomInt(32, 56);
    hitSparks.value.push({
      id: sparkId,
      x,
      y,
      tx: Math.round(Math.cos(angle) * distance),
      ty: Math.round(Math.sin(angle) * distance),
      rot: randomInt(-120, 120),
      kind: isPenalty ? 'cross' : 'star',
    });
  }

  trackTimeout(() => {
    const removeSet = new Set(createdIds);
    hitSparks.value = hitSparks.value.filter((s) => !removeSet.has(s.id));
  }, 500);
};

const hideHole = (index: number, durationSec: number) => {
  const hole = holes.value[index];
  const holeEl = holeEls.value[index];
  const squashEl = squashEls.value[index];
  if (!hole || !holeEl) return;

  hole.state = 'hiding';
  gsap.killTweensOf(holeEl);
  gsap.to(holeEl, {
    yPercent: 108,
    duration: durationSec,
    ease: 'power2.in',
    force3D: true,
    onUpdate: () => {
      if (Number(gsap.getProperty(holeEl, 'yPercent')) >= 75) {
        hole.hitReady = false;
      }
    },
    onComplete: () => {
      hole.hitReady = false;
      hole.whacked = false;
      hole.state = 'idle';
      hole.cooldownUntil = performance.now() + 260;
      if (squashEl) {
        gsap.killTweensOf(squashEl);
        gsap.set(squashEl, { scaleX: 1, scaleY: 1, x: 0, y: 0 });
      }
    },
  });
};

const popHole = (index: number, phase: PhaseConfig) => {
  const hole = holes.value[index];
  const holeEl = holeEls.value[index];
  const squashEl = squashEls.value[index];
  if (!hole || !holeEl || hole.state !== 'idle') return;

  const activeStaffCount = holes.value.filter(
    (h) => h.state !== 'idle' && h.role === 'staff'
  ).length;

  hole.role = pickWeightedRole(phase.weights, activeStaffCount < MAX_CONCURRENT_STAFF);
  hole.whacked = false;
  hole.hitReady = false;
  hole.state = 'rising';

  if (squashEl) {
    gsap.killTweensOf(squashEl);
    gsap.set(squashEl, { scaleX: 1, scaleY: 1, x: 0, y: 0 });
  }

  gsap.killTweensOf(holeEl);
  gsap.set(holeEl, { yPercent: 108, force3D: true });

  gsap.to(holeEl, {
    yPercent: 0,
    duration: phase.riseSec,
    ease: 'back.out(1.35)',
    force3D: true,
    onUpdate: () => {
      if (Number(gsap.getProperty(holeEl, 'yPercent')) <= 72) {
        hole.hitReady = true;
      }
    },
    onComplete: () => {
      if (gameState.value !== 'playing' || hole.whacked) return;
      hole.state = 'up';
      hole.hitReady = true;

      clearHoleStayTimeout(index);
      const stayDuration = randomInt(phase.stayMs[0], phase.stayMs[1]);
      holeStayTimeouts[index] = trackTimeout(() => {
        holeStayTimeouts[index] = null;
        if (gameState.value !== 'playing' || hole.whacked || hole.state !== 'up') return;
        hideHole(index, phase.hideSec);
      }, stayDuration);
    },
  });
};

const scheduleNextSpawn = () => {
  if (gameState.value !== 'playing') return;

  const now = performance.now();
  const remainingSec = Math.max(0, (gameEndAt - now) / 1000);
  if (remainingSec <= 0.15) return;

  const phase = getPhaseConfig(remainingSec);
  const activeCount = holes.value.filter((h) => h.state !== 'idle').length;

  if (activeCount < phase.maxConcurrent) {
    const candidates: number[] = [];
    holes.value.forEach((h, idx) => {
      if (h.state === 'idle' && now >= h.cooldownUntil) {
        candidates.push(idx);
      }
    });
    if (candidates.length > 0) {
      popHole(randomChoice(candidates), phase);
    }
  }

  const delay = randomInt(phase.spawnIntervalMs[0], phase.spawnIntervalMs[1]);
  spawnerTimeoutId = trackTimeout(scheduleNextSpawn, delay);
};

const finishGame = () => {
  if (gameState.value !== 'playing') return;

  clearAllTimers();
  killAllHoleTweens();
  remainingMs.value = 0;
  gameState.value = 'finished';

  holes.value.forEach((hole, index) => {
    hole.hitReady = false;
    const holeEl = holeEls.value[index];
    if (holeEl) {
      gsap.to(holeEl, {
        yPercent: 108,
        duration: 0.2,
        ease: 'power2.in',
        force3D: true,
        onComplete: () => {
          hole.state = 'idle';
          hole.whacked = false;
        },
      });
    } else {
      hole.state = 'idle';
      hole.whacked = false;
    }
  });

  if (score.value > highScore.value) {
    highScore.value = score.value;
    isNewRecord.value = true;
    saveHighScore(score.value);
  } else {
    isNewRecord.value = false;
  }

  const earnedTitle = getTitleByScore(score.value);
  lastEarnedTitleId.value = earnedTitle.id;
  if (!unlockedTitleIds.value.includes(earnedTitle.id)) {
    unlockedTitleIds.value = [...unlockedTitleIds.value, earnedTitle.id];
    isNewTitle.value = true;
    saveUnlockedTitles(unlockedTitleIds.value);
  } else {
    isNewTitle.value = false;
  }

  isCoolingDown.value = true;
  trackTimeout(() => {
    isCoolingDown.value = false;
  }, REPLAY_COOLDOWN_MS);
};

const tickTimer = () => {
  if (gameState.value !== 'playing') return;
  const left = Math.max(0, gameEndAt - performance.now());
  remainingMs.value = left;
  if (left <= 0) {
    finishGame();
    return;
  }
  rafId = requestAnimationFrame(tickTimer);
};

const startGame = () => {
  if (gameState.value === 'playing' || isCoolingDown.value) return;

  clearAllTimers();
  killAllHoleTweens();
  resetHolesImmediate();

  floatingMessages.value = [];
  hitSparks.value = [];
  isStaffFlashing.value = false;
  showTitleBook.value = false;

  score.value = 0;
  combo.value = 0;
  isNewRecord.value = false;
  isNewTitle.value = false;
  remainingMs.value = GAME_DURATION_MS;
  stats.value = {
    momijiHits: 0,
    neruHits: 0,
    staffHits: 0,
    maxCombo: 0,
  };

  gameState.value = 'playing';
  gameEndAt = performance.now() + GAME_DURATION_MS;
  rafId = requestAnimationFrame(tickTimer);

  // 開場立即喚醒第一隻暖身登場
  const initialPhase = getPhaseConfig(30);
  popHole(randomInt(0, HOLE_COUNT - 1), initialPhase);
  spawnerTimeoutId = trackTimeout(
    scheduleNextSpawn,
    randomInt(initialPhase.spawnIntervalMs[0], initialPhase.spawnIntervalMs[1])
  );
};

const whack = (index: number, event?: PointerEvent) => {
  const hole = holes.value[index];
  const holeEl = holeEls.value[index];
  const squashEl = squashEls.value[index];
  if (
    gameState.value !== 'playing' ||
    !hole ||
    !holeEl ||
    !hole.hitReady ||
    hole.whacked ||
    hole.state === 'idle'
  ) {
    return;
  }

  clearHoleStayTimeout(index);
  gsap.killTweensOf(holeEl);

  hole.whacked = true;
  hole.hitReady = false;
  hole.state = 'whacked';

  const roleCfg = ROLE_CONFIG[hole.role];
  if (roleCfg.isPenalty) {
    combo.value = 0;
    score.value += roleCfg.baseScore;
    stats.value.staffHits += 1;
    triggerStaffFlash();
    spawnHitEffects(
      index,
      event,
      randomChoice(STAFF_CALLOUTS),
      String(roleCfg.baseScore),
      true,
      false
    );
  } else {
    combo.value += 1;
    if (combo.value > stats.value.maxCombo) {
      stats.value.maxCombo = combo.value;
    }
    const mult = getComboMultiplier(combo.value);
    const gained = Math.round(roleCfg.baseScore * mult);
    score.value += gained;

    if (hole.role === 'momiji') {
      stats.value.momijiHits += 1;
    } else {
      stats.value.neruHits += 1;
    }

    const callout =
      hole.role === 'neru' ? randomChoice(NERU_CALLOUTS) : randomChoice(MOMIJI_CALLOUTS);
    const deltaText = mult > 1 ? `+${gained} ×${mult}` : `+${gained}`;
    spawnHitEffects(index, event, callout, deltaText, false, hole.role === 'neru');
  }

  if (squashEl) {
    gsap.killTweensOf(squashEl);
    gsap.to(squashEl, {
      scaleY: 0.78,
      scaleX: 1.12,
      y: 6,
      duration: 0.06,
      yoyo: true,
      repeat: 1,
      ease: 'power1.inOut',
    });
    gsap.to(squashEl, {
      x: 4,
      duration: 0.045,
      repeat: 3,
      yoyo: true,
      ease: 'none',
    });
  }

  trackTimeout(() => {
    if (gameState.value !== 'playing') return;
    hideHole(index, 0.22);
  }, 180);
};

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && showTitleBook.value) {
    showTitleBook.value = false;
  }
};

onMounted(() => {
  highScore.value = loadHighScore();
  unlockedTitleIds.value = loadUnlockedTitles();
  resetHolesImmediate();
  window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
  clearAllTimers();
  killAllHoleTweens();
});
</script>
