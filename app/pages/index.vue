<template lang="pug">
div(
  class="relative h-[100dvh] w-full flex flex-col items-center justify-center overflow-hidden bg-slate-900 retro-grid select-none custom-cursor font-pixel text-white"
  :class="{ 'animate-subtle-shake': isShaking }"
)
  // 主遊戲街機框體
  div(
    class="relative w-[95%] sm:w-full max-w-[650px] bg-green-800 border-[6px] border-indigo-500 rounded-lg shadow-[0_0_30px_rgba(99,102,241,0.5)] p-6 sm:p-8 z-10 flex flex-col justify-between"
  )
    // 頂部資訊列 (街機計分板)
    div(
      class="flex justify-between items-center bg-slate-900 border-b-4 border-indigo-500/50 p-4 sm:px-8 mb-8"
    )
      // 分數
      div(class="flex flex-col items-start")
        span(class="text-sky-400 text-[10px] sm:text-xs tracking-widest uppercase mb-2 drop-shadow-[0_0_5px_rgba(56,189,248,0.8)]") SCORE
        span(class="text-green-400 text-lg sm:text-xl tabular-nums drop-shadow-[0_0_8px_rgba(74,222,128,0.8)]") {{ score }}
      
      // 標題
      div(class="text-center hidden sm:block")
        h1(
          class="text-sm sm:text-base text-yellow-300 tracking-tight drop-shadow-[0_0_10px_rgba(253,224,71,0.8)] leading-snug"
        ) WHACK A<br>MOMIJI
        
      // 時間
      div(class="flex flex-col items-end")
        span(class="text-sky-400 text-[10px] sm:text-xs tracking-widest uppercase mb-2 drop-shadow-[0_0_5px_rgba(56,189,248,0.8)]") TIME
        span(
          class="text-green-400 text-lg sm:text-xl tabular-nums transition-colors duration-300 drop-shadow-[0_0_8px_rgba(74,222,128,0.8)]"
          :class="{ 'text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]': countdown <= 3 && startOn }"
        ) {{ countdown }}
        
    // 手機版標題
    div(class="text-center sm:hidden mb-6 mt-[-10px]")
      h1(class="text-xs text-yellow-300 tracking-tight drop-shadow-[0_0_10px_rgba(253,224,71,0.8)]") WHACK A MOMIJI

    // 遊戲區域
    div(
      class="grid grid-cols-3 gap-3 sm:gap-5 relative mt-2"
    )
      // 動態飄浮數字與擊中文字 (Retro style)
      div(
        v-for="msg in floatingMessages"
        :key="msg.id"
        :id="'float-' + msg.id"
        class="absolute z-50 flex flex-col items-center justify-center pointer-events-none opacity-100 font-pixel w-[100px] text-center"
        :style="{ left: msg.x + 'px', top: msg.y + 'px', transform: 'translateX(-50%)' }"
      ) 
        div(
          v-if="msg.text"
          class="text-sm sm:text-base mb-1 transform rotate-[-5deg]"
          :class="msg.score > 0 ? 'text-yellow-400 [text-shadow:2px_2px_0_#000,-2px_-2px_0_#000,2px_-2px_0_#000,-2px_2px_0_#000,4px_4px_0_#ef4444]' : 'text-red-500 [text-shadow:2px_2px_0_#000,-2px_-2px_0_#000,2px_-2px_0_#000,-2px_2px_0_#000,4px_4px_0_#fff]'"
        ) {{ msg.text }}
        div(
          class="text-[10px] sm:text-xs"
          :class="msg.score > 0 ? 'text-green-400 [text-shadow:2px_2px_0_#000,-2px_-2px_0_#000,2px_-2px_0_#000,-2px_2px_0_#000]' : 'text-red-500 [text-shadow:2px_2px_0_#000,-2px_-2px_0_#000,2px_-2px_0_#000,-2px_2px_0_#000]'"
        ) {{ msg.score > 0 ? '+' : '' }}{{ msg.score }}

      div(
        v-for="(momiji, index) in momijiList",
        class="aspect-square relative group",
        :class="{ 'z-30': index > 2, 'z-40': index > 5}"
      )
        // 坑洞背景 (像素網格底)
        div(
          class="z-0 absolute w-[105%] left-[-2.5%] bottom-[5%] h-[40%] rounded-[100%] border-4 border-indigo-900 bg-[radial-gradient(#4f46e5_2px,transparent_2px)] [background-size:12px_12px] opacity-80 pointer-events-none shadow-[inset_0_0_20px_#000]"
        )
        // 坑洞底部黑洞
        div(
          class="z-0 absolute w-full bottom-[5%] left-0 pointer-events-none scale-[1.05] drop-shadow-[0_0_10px_#000]"
        )
          img(src="~/assets/img/burrow-bg.png", draggable="false")

        // 坑洞前景 (遮罩用)
        div(
          class="z-20 absolute w-full bottom-[5%] left-0 pointer-events-none scale-[1.05] drop-shadow-[0_0_10px_#000]"
        )
          img(src="~/assets/img/burrow.png", draggable="false")

        // 角色 (地鼠)
        div.momiji(
          @mousedown="whack(index, $event)"
          class="z-10 absolute bottom-[20%] left-[10%] w-[80%] overflow-hidden max-h-0 cursor-pointer origin-bottom"
        )
          // Momiji
          div(
            v-if="momiji.role == 'momiji'"
            class="relative w-full h-full flex items-end justify-center pb-1"
          )
            img(src="~/assets/img/momiji.png", draggable="false", v-if="!momiji.whack", class="w-[90%] filter drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] transition-transform")
            img(src="~/assets/img/momiji-whack.png", draggable="false", v-else, class="w-[90%] filter drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] brightness-90 scale-95")
            
          // Neru
          div(
            v-else-if="momiji.role == 'neru'"
            class="relative w-full h-full flex items-end justify-center pb-1"
          )
            img(src="~/assets/img/neru.png", draggable="false", v-if="!momiji.whack", class="w-[90%] filter drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] transition-transform")
            img(src="~/assets/img/neru-whack.png", draggable="false", v-else, class="w-[90%] filter drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] brightness-90 scale-95")
            
          // Staff
          div(
            v-else-if="momiji.role == 'staff'"
            class="relative w-full h-full flex items-end justify-center pb-1"
          )
            img(src="~/assets/img/staff.jpg", draggable="false", v-if="!momiji.whack", class="w-[80%] rounded-full border-[4px] border-white shadow-[0_0_15px_#ef4444] transition-transform")
            img(src="~/assets/img/staff.jpg", draggable="false", v-else, class="w-[80%] rounded-full border-[4px] border-white grayscale-[0.8] scale-95 brightness-90")

    // 開始按鈕與規則覆蓋層 (街機感)
    transition(name="fade")
      div(
        v-if="!startOn"
        class="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 rounded-lg border-4 border-indigo-500/30"
      )
        // 遊戲結束時顯示結算分數
        div(
          v-if="hasPlayed"
          class="flex flex-col items-center mb-12"
        )
          h2(class="text-sky-400 text-sm sm:text-base tracking-widest uppercase mb-4 [text-shadow:2px_2px_0_#000]") FINAL SCORE
          div(class="text-2xl sm:text-4xl text-green-400 drop-shadow-[0_0_15px_rgba(74,222,128,0.8)] mb-4") {{ score }}
          
        div(
          v-else
          class="mb-12 flex flex-col items-center"
        )
          div(class="text-5xl text-center mb-6 animate-bounce") 👾
          h2(class="text-yellow-300 text-sm sm:text-base tracking-widest uppercase text-center leading-loose drop-shadow-[0_0_8px_rgba(253,224,71,0.6)]") GET READY<br>TO WHACK

        // 街機閃爍文字開始按鈕
        button(
          :disabled="isCoolingDown"
          class="group relative px-6 py-4 font-pixel text-[10px] sm:text-xs text-white tracking-widest border-2 border-white bg-transparent transition-all outline-none"
          :class="isCoolingDown ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white hover:text-black hover:shadow-[0_0_20px_#fff] animate-[pulse_1.5s_infinite] cursor-pointer'"
          @click="setWhackTime"
        ) 
          span(class="relative z-10") {{ hasPlayed ? 'INSERT COIN TO CONTINUE' : 'PRESS START' }}
</template>

<script setup>
import { gsap } from 'gsap';
const score = ref(0);

const momijiList = ref([]);

const roleList = [
  {
    name: 'momiji',
    score: 100,
  },
  {
    name: 'neru',
    score: 209,
  },
  {
    name: 'staff',
    score: -209,
  },
]

for (let i = 0; i < 9; i += 1) {
  momijiList.value.push({
    whack: false,
    isAnimate: false,
    role: 'momiji',
    showHitSpark: false
  });
}

const countdown = ref(10.0);
const startOn = ref(false);
const hasPlayed = ref(false);
const isCoolingDown = ref(false);
const isShaking = ref(false);

const floatingMessages = ref([]);
let msgId = 0;

const comicTexts = ['BAM!', 'POW!', 'ZAP!', 'WHACK!', 'BOOM!'];

const showFloatingScore = (score, x, y) => {
  const id = msgId++;
  const text = score > 0 ? comicTexts[useRandom(0, comicTexts.length - 1)] : 'OUCH!';
  
  floatingMessages.value.push({ id, score, text, x, y });

  nextTick(() => {
    const el = document.getElementById(`float-${id}`);
    if (el) {
      gsap.to(el, {
        y: y - 250, // 上升幅度大大增加 (原本是 y - 100)
        opacity: 0,
        scale: 1.5, // 放大程度增加
        duration: 1.2, // 飄浮時間拉長
        ease: 'power2.out',
        onComplete: () => {
          floatingMessages.value = floatingMessages.value.filter(m => m.id !== id);
        }
      });
    }
  });
};

const setWhackTime = () => {
  if (!startOn.value) {
    startOn.value = true;
    gsap.killTweensOf('.momiji');
    score.value = 0;
    countdown.value = 10.0
    const timeArray = [];
    useForEach(momijiList.value, (value, index) => {
      const setWT = setInterval(() => {
        if (!value.isAnimate) {
          value.isAnimate = true;
          if (momijiList.value[index].whack) {
            momijiList.value[index].whack = false;
          }
          // 若目前畫面上已經有超過一定數量的地鼠 (例如：最多同時出現 3 隻)，就放棄這次出現的機會，降低擁擠感
          const activeCount = useFilter(momijiList.value, m => m.isAnimate).length;

          // 加入機率判定：每次判定只有 30% 到 40% 的機率真的會探頭，且最多只允許 3 隻同時在場上
          if (useRandom(1, 10) <= 6 || activeCount >= 4) {
            // 這次不出現，提早結束 interval 內的動作
            value.isAnimate = false;
            return;
          }

          if (useRandom(1, 5) > 4) {
            const roleFilter = useFilter(roleList, (role) => (role.name != 'momiji'));
            value.role = useGet(roleFilter[useRandom(0, (roleFilter.length - 1))], 'name')
            gsap.to(document.querySelectorAll('.momiji')[index], useRandom(0.4, 0.7), {
              ease: 'back.out(1.5)',
              'max-height': '100%',
              onComplete: () => {
                setTimeout(() => {
                  if (value.isAnimate) {
                    gsap.to(document.querySelectorAll('.momiji')[index], 0.3, {
                      ease: 'power2.in',
                      'max-height': '0px',
                      onComplete: () => {
                        value.isAnimate = false;
                        value.role = 'momiji'
                      }
                    })
                  }
                }, useRandom(0.4, 1.2) * 1000)
              }
            })
          } else {
            value.role = 'momiji'
            gsap.to(document.querySelectorAll('.momiji')[index], useRandom(0.4, 0.7), {
              ease: 'back.out(1.5)',
              'max-height': '100%',
              onComplete: () => {
                setTimeout(() => {
                  if (value.isAnimate) {
                    gsap.to(document.querySelectorAll('.momiji')[index], 0.3, {
                      ease: 'power2.in',
                      'max-height': '0px',
                      onComplete: () => {
                        value.isAnimate = false;
                      }
                    })
                  }
                }, useRandom(0.4, 1.2) * 1000)
              }
            })
          }
        }
      }, 500); // 將原先的 100ms 檢查間隔拉長，不要太過緊湊
      timeArray.push(setWT);
    })
    const countDownSet = setInterval(() => {
      countdown.value = (countdown.value - 0.1).toFixed(1);
    }, 100)
    setTimeout(() => {
      useForEach(timeArray, (value) => {
        clearInterval(value);
      })
      gsap.killTweensOf('.momiji');
      useForEach(momijiList.value, (value, index) => {
        gsap.to(document.querySelectorAll('.momiji')[index], 0.2, {
          ease: 'power3.out',
          'max-height': '0px',
          onComplete: () => {
            value.isAnimate = false;
          }
        })
      })
      clearInterval(countDownSet);

      // 結束遊戲時進入結算畫面，並開啟防誤觸冷卻機制
      startOn.value = false;
      hasPlayed.value = true;
      isCoolingDown.value = true;

      // 1.5 秒後才允許再次點擊「再玩一次」
      setTimeout(() => {
        isCoolingDown.value = false;
      }, 1500);

    }, 10000)
  }
}

const whack = (index, event) => {
  if (!momijiList.value[index].whack && startOn.value) {
    momijiList.value[index].whack = true;
    const findRole = useFind(roleList, { name: momijiList.value[index].role })
    score.value += findRole.score;

    // 依需求移除螢幕震動特效

    // 柔化光暈特效
    momijiList.value[index].showHitSpark = true;
    setTimeout(() => { momijiList.value[index].showHitSpark = false; }, 200);

    // 顯示飄浮分數
    if (event) {
      const gridContainer = document.querySelectorAll('.grid')[0];
      const gridRect = gridContainer.getBoundingClientRect();
      const x = event.clientX - gridRect.left;
      const y = event.clientY - gridRect.top;

      showFloatingScore(findRole.score, x, y);
    }

    gsap.killTweensOf(document.querySelectorAll('.momiji')[index]);

    // 壓扁動畫維持簡潔
    const imgWrapper = document.querySelectorAll('.momiji')[index].firstElementChild;
    gsap.to(imgWrapper, 0.05, {
      scaleY: 0.8,
      scaleX: 1.05,
      y: 8,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: 1,
    });

    setTimeout(() => {
      const imgTarget = document.querySelectorAll('.momiji')[index].querySelector('img');
      if (imgTarget) {
        gsap.to(imgTarget, 0.1, {
          x: 3,
          ease: 'none',
          repeat: -1,
          yoyo: true,
        })
      }
      gsap.to(document.querySelectorAll('.momiji')[index], 0.25, {
        ease: 'power2.in',
        'max-height': '0px',
        delay: 0.1,
        onComplete: () => {
          gsap.killTweensOf(document.querySelectorAll('.momiji')[index]);
          if (imgTarget) gsap.killTweensOf(imgTarget);
          if (imgTarget) gsap.set(imgTarget, { x: 0 });
          gsap.set(imgWrapper, { scaleY: 1, scaleX: 1, y: 0 });
          momijiList.value[index].isAnimate = false;
        }
      })
    }, 40)
  }
}

useHead({
  title: 'Whack A Momiji'
})
</script>

<style>
/* 自訂槌子滑鼠游標 (保留) */
.custom-cursor {
  cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><text y="40" font-size="40" style="filter: drop-shadow(1px 1px 0 rgba(0,0,0,0.2))">🔨</text></svg>') 5 15, auto;
}
.custom-cursor:active {
  cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><g transform="rotate(-40 24 24)"><text y="40" font-size="40" style="filter: drop-shadow(1px 2px 0 rgba(0,0,0,0.2))">🔨</text></g></svg>') 5 25, auto;
}

/* 復古網格背景 (Retro Grid) */
.retro-grid {
  background-size: 40px 40px;
  background-image: 
    linear-gradient(to right, rgba(99, 102, 241, 0.2) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(99, 102, 241, 0.2) 1px, transparent 1px);
  position: relative;
}
.retro-grid::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 30%, #0f172a 100%);
  pointer-events: none;
  z-index: 0;
}

/* 減弱後的螢幕微震動 */
@keyframes subtle-shake {
  0% { transform: translate(1px, 1px) rotate(0deg); }
  25% { transform: translate(-1px, 0px) rotate(-0.5deg); }
  50% { transform: translate(0px, -1px) rotate(0.5deg); }
  75% { transform: translate(1px, 0px) rotate(0deg); }
  100% { transform: translate(0px, 0px) rotate(0deg); }
}
.animate-subtle-shake {
  animation: subtle-shake 0.1s ease-in-out both;
}

/* Vue Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>