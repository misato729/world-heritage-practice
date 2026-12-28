<script setup lang="ts">
const route = useRoute()
const { grades, grade } = useGrade()
const changeGrade = (event: Event) => { window.location.assign('/?grade=' + (event.target as HTMLSelectElement).value) }
const menuOpen = ref(false)
const { isLoggedIn, user, ensureCurrentUser, logout } = useAuth()

const menuItems = computed(() => [
  { label: 'ホーム', to: '/', icon: 'i-lucide-house' },
  { label: '試験概要', to: '/exam-overview', icon: 'i-lucide-book-open' },
  { label: '問題演習', to: '/#practice-launcher', icon: 'i-lucide-pencil-line' },
  { label: '世界遺産マップ', to: '/map', icon: 'i-lucide-map' },
  ...(PAYMENTS_ENABLED ? [{ label: 'プレミアム会員', to: '/premium', icon: 'i-lucide-badge-check' }] : []),
  ...(isLoggedIn.value
    ? [
        { label: '解答履歴', to: '/history', icon: 'i-lucide-history' },
        ...(!PAYMENTS_ENABLED || user.value?.paid_content_access
          ? [{ label: 'お気に入り一覧', to: '/favorites', icon: 'i-lucide-star' }]
          : []),
        ...(user.value?.subscription ? [{ label: '契約・解約の管理', to: '/account#subscription-management', icon: 'i-lucide-credit-card' }] : []),
        { label: 'アカウント設定', to: '/account#account-settings', icon: 'i-lucide-user-round' },
        ...(user.value?.role === 'admin'
          ? [{ label: '管理画面', to: '/admin/questions', icon: 'i-lucide-shield-check' }]
          : []),
      ]
    : [{ label: 'ログイン', to: '/login', icon: 'i-lucide-log-in' }]),
])

watch(() => route.fullPath, () => { menuOpen.value = false })

const closeOnEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape') menuOpen.value = false
}

onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))

const openMenu = () => {
  menuOpen.value = true
  void ensureCurrentUser()
}

const handleLogout = async () => {
  menuOpen.value = false
  await logout()
  await navigateTo('/')
}
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <GradeLink
        class="brand"
        to="/"
        :aria-label="`${SITE.name}：ホームへ戻る`"
        :title="SITE.description"
      >
        <SiteLogo />
        <small class="brand-tagline">{{ SITE.exam_name }}</small>
      </GradeLink>

      <div class="header-actions">
        <label class="grade-picker"><span class="grade-picker-label">学習する級 </span><select aria-label="学習する級" :value="grade" @change="changeGrade"><option v-for="g in grades" :key="g.code" :value="g.code">{{ g.label }}</option></select></label>
        <GradeLink class="map-link" to="/map" title="世界遺産マップ" aria-label="地図（世界遺産マップ）">
          <UIcon name="i-lucide-map" aria-hidden="true" />
          <span>地図</span>
        </GradeLink>
        <GradeLink v-if="!isLoggedIn" class="login-link" to="/login">ログイン</GradeLink>
        <GradeLink v-else class="account-link" to="/account" title="マイページ">
          <UIcon name="i-lucide-circle-user-round" />
          <span class="account-label">マイページ</span>
        </GradeLink>
        <button
          class="menu-button"
          type="button"
          :aria-expanded="menuOpen"
          aria-controls="global-menu"
          title="メニューを開く"
          @click="openMenu"
        >
          <UIcon name="i-lucide-menu" />
          <span class="sr-only">メニューを開く</span>
        </button>
      </div>
    </div>
    <slot />
  </header>

  <Transition name="fade">
    <button
      v-if="menuOpen"
      class="menu-backdrop"
      type="button"
      aria-label="メニューを閉じる"
      @click="menuOpen = false"
    />
  </Transition>

  <Transition name="slide">
    <aside v-if="menuOpen" id="global-menu" class="menu-drawer" aria-label="メインメニュー">
      <div class="drawer-head">
        <strong>メニュー</strong>
        <button type="button" title="メニューを閉じる" @click="menuOpen = false">
          <UIcon name="i-lucide-x" />
          <span class="sr-only">メニューを閉じる</span>
        </button>
      </div>
      <nav>
        <GradeLink
          v-for="item in menuItems"
          :key="item.to"
          :to="item.to"
          :class="{ active: route.path + route.hash === item.to, 'mobile-login-link': item.to === '/login' }"
          @click="menuOpen = false"
        >
          <UIcon :name="item.icon" />
          <span>{{ item.label }}</span>
          <UIcon class="chevron" name="i-lucide-chevron-right" />
        </GradeLink>
        <button v-if="isLoggedIn" class="logout-button" type="button" @click="handleLogout">
          <UIcon name="i-lucide-log-out" />
          <span>ログアウト</span>
        </button>
      </nav>
    </aside>
  </Transition>
</template>

<style scoped>
.grade-picker { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: var(--ink); }
.grade-picker select { min-height: 46px; min-width: 100px; padding: 8px 12px; border: 2px solid var(--teal); border-radius: 8px; background: white; color: var(--teal-dark); font: inherit; font-size: 17px; font-weight: 800; cursor: pointer; }
.grade-picker select:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
.site-header { position: sticky; top: 0; z-index: 30; border-bottom: 1px solid var(--line); background: var(--aqua); }
.header-inner {
  width: 100%;
  height: var(--header-height);
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}
.brand, .header-actions, .account-link { display: flex; align-items: center; }
.brand { min-width: 0; align-items: center; gap: 12px; color: var(--ink); text-decoration: none; }
.brand-tagline { min-width: 0; overflow-wrap: anywhere; margin-bottom: 4px; font-size: 12px; line-height: 1.4; font-weight: 700; }
.brand-tagline span { display: inline-block; white-space: nowrap; }
.header-actions { flex: 0 0 auto; gap: 18px; }
.login-link, .account-link { color: var(--ink); font-weight: 800; text-decoration: none; }
.map-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 46px;
  padding: 0 14px;
  border: 1px solid var(--teal-dark);
  border-radius: 8px;
  background: var(--surface);
  color: var(--teal-dark);
  font-weight: 800;
  text-decoration: none;
}
.map-link :deep(.iconify) { font-size: 20px; }
.map-link:hover, .map-link[aria-current="page"] { background: var(--teal-dark); color: white; }
.account-link { gap: 7px; }
.account-link :deep(svg) { width: 22px; height: 22px; }
.menu-button, .drawer-head button { display: grid; place-items: center; border: 0; cursor: pointer; }
.menu-button { width: 46px; height: 46px; border-radius: 6px; background: var(--teal-dark); color: #fff; font-size: 26px; }
.menu-backdrop { position: fixed; inset: 0; z-index: 40; border: 0; background: rgba(10, 31, 36, .42); }
.menu-drawer {
  position: fixed;
  inset: 0 0 0 auto;
  z-index: 50;
  width: min(360px, 88vw);
  padding: 22px;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  background: var(--surface-soft);
  box-shadow: -18px 0 50px rgba(18, 42, 48, .2);
}
.drawer-head { min-height: 52px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--line); }
.drawer-head strong { font-size: 20px; }
.drawer-head button { width: 40px; height: 40px; border-radius: 6px; background: var(--theme-soft); color: var(--ink); font-size: 22px; }
nav { display: grid; gap: 4px; padding-top: 18px; }
nav a, .logout-button {
  width: 100%;
  min-height: 52px;
  display: grid;
  grid-template-columns: 24px 1fr 20px;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #263840;
  font-weight: 700;
  text-decoration: none;
  text-align: left;
  cursor: pointer;
}
nav a:hover, nav a.active, .logout-button:hover { background: var(--theme-hover); color: var(--teal-dark); }
.logout-button { margin-top: 8px; border-top: 1px solid var(--line); border-radius: 0; }
.chevron { color: #7d9097; }
nav a.mobile-login-link { display: none; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.fade-enter-active, .fade-leave-active, .slide-enter-active, .slide-leave-active { transition: opacity 180ms ease, transform 220ms ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.slide-enter-from, .slide-leave-to { transform: translateX(100%); }

@media (max-width: 920px) {
  .brand-tagline, .grade-picker-label { display: none; }
}
@media (max-width: 760px) {
  .map-link { flex-direction: column; gap: 1px; width: 44px; padding: 0; font-size: 12px; line-height: 1.15; }
  .header-inner { padding: 0 12px; gap: 10px; }
  .brand { flex: 0 0 auto; }
  .brand :deep(.site-logo) { flex-shrink: 0; white-space: nowrap; }
  .account-label, .login-link { display: none; }
  .grade-picker select { min-width: 82px; width: 82px; padding: 8px 6px; }
  nav a.mobile-login-link { display: grid; }
  .header-actions { gap: 10px; }
}
@media (max-width: 480px) {
  .header-inner { padding: 0 8px; }
  .brand :deep(.site-logo) { gap: 5px; font-size: 16px; }
  .brand :deep(.logo-mark) { width: 32px; height: 32px; }
  .grade-picker select { min-width: 72px; width: 72px; padding: 6px 3px; font-size: 15px; }
  .menu-button { width: 44px; }
  .account-link { font-size: 22px; }
  .header-inner, .header-actions { gap: 6px; }
}
@media (max-width: 365px) {
  .brand :deep(.logo-mark) { display: none; }
  .header-inner, .header-actions { gap: 4px; }
  .header-inner { padding: 0 5px; }
}
</style>
