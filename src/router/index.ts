import { createRouter, createWebHistory } from 'vue-router'

import { getSimOverview } from '@/api/simulation'
import { useAuthStore } from '@/stores/auth'
import type { AccountRole, PermissionCode } from '@/types/auth'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    permissions?: PermissionCode[]
    roles?: AccountRole[]
    appArea?: 'user' | 'admin'
  }
}

/** 所有基金与个人数据路由均由守卫要求已登录会话；后台路由额外需要服务端返回的权限。 */
export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.fullPath === from.fullPath) return false
    return { top: 0 }
  },
  routes: [
    { path: '/', redirect: { name: 'fund-market' } },
    {
      path: '/fund-managers', name: 'fund-managers',
      component: () => import('@/views/FundManagersPage.vue'),
      meta: { title: '基金经理', appArea: 'user', permissions: ['FUND_READ'] },
    },
    {
      path: '/fund-managers/:managerId', name: 'fund-manager-detail',
      component: () => import('@/views/FundManagerDetailPage.vue'),
      meta: { title: '经理详情', appArea: 'user', permissions: ['FUND_READ'] },
    },
    {
      path: '/fund-managers/:managerId/funds/:relatedFundId', name: 'manager-related-fund',
      component: () => import('@/views/ManagerRelatedFundPage.vue'),
      meta: { title: '关联基金资料', appArea: 'user', permissions: ['FUND_READ'] },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginPage.vue'),
      meta: { title: '登录', requiresAuth: false, guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterPage.vue'),
      meta: { title: '注册', requiresAuth: false, guestOnly: true },
    },
    {
      path: '/funds',
      name: 'fund-market',
      component: () => import('@/views/FundMarketPage.vue'),
      meta: { title: '基金市场', appArea: 'user' },
    },
    {
      path: '/funds/:fundCode',
      name: 'fund-detail',
      component: () => import('@/views/FundDetailPage.vue'),
      meta: { title: '基金详情', appArea: 'user' },
    },
    {
      path: '/watchlist',
      name: 'watchlist',
      component: () => import('@/views/WatchlistPage.vue'),
      meta: { title: '我的关注', appArea: 'user', permissions: ['WATCHLIST_SELF_READ'] },
    },
    {
      path: '/watchlist/prediction-1d',
      name: 'direction-1d',
      component: () => import('@/views/Direction1dPage.vue'),
      meta: { title: '下一交易日实验', appArea: 'user', permissions: ['FUND_READ', 'WATCHLIST_SELF_READ'] },
    },
    {
      path: '/watchlist/:fundCode',
      name: 'watchlist-fund-detail',
      component: () => import('@/views/WatchlistFundDetailPage.vue'),
      meta: { title: '完整关注资料', appArea: 'user', permissions: ['FUND_READ', 'WATCHLIST_SELF_READ'] },
    },
    {
      path: '/portfolio',
      name: 'portfolio-snapshot',
      component: () => import('@/views/SimulatedPortfolioPage.vue'),
      meta: { title: '我的持仓', appArea: 'user', permissions: ['PORTFOLIO_SELF_READ'] },
    },
    {
      path: '/portfolio/earnings',
      name: 'portfolio-earnings',
      component: () => import('@/views/SimulationEarningsPage.vue'),
      meta: { title: '收益明细', appArea: 'user', permissions: ['PORTFOLIO_SELF_READ'] },
    },
    {
      path: '/portfolio/advice',
      name: 'portfolio-advice',
      component: () => import('@/views/PortfolioAdvicePage.vue'),
      meta: { title: '持仓分析', appArea: 'user', permissions: ['PORTFOLIO_SELF_READ'] },
    },
    {
      path: '/portfolio/:fundCode(\\d{6})',
      name: 'portfolio-fund-detail',
      component: () => import('@/views/PortfolioFundDetailPage.vue'),
      meta: { title: '持仓详情', appArea: 'user', permissions: ['PORTFOLIO_SELF_READ'] },
    },
    // 旧的单基金建议地址保留并转发到新地址，外部书签与历史消息中的链接不失效。
    {
      path: '/portfolio/:fundCode/advice',
      name: 'portfolio-advice-legacy',
      redirect: (to) => ({ name: 'portfolio-advice', query: { ...to.query, fund: to.params.fundCode } }),
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('@/views/NotificationsPage.vue'),
      meta: { title: '站内提醒', appArea: 'user', permissions: ['NOTIFICATION_SELF_READ'] },
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/views/ProfilePage.vue'),
      meta: { title: '个人信息', appArea: 'user' },
    },
    {
      path: '/admin',
      name: 'admin-dashboard',
      component: () => import('@/views/AdminDashboardPage.vue'),
      meta: { title: '后台工作台', appArea: 'admin', permissions: ['ADMIN_DASHBOARD_VIEW'] },
    },
    {
      path: '/admin/sync',
      name: 'admin-sync-center',
      component: () => import('@/views/SyncCenterPage.vue'),
      meta: { title: '数据同步中心', appArea: 'admin', permissions: ['SYNC_JOB_READ'] },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('@/views/AdminUsersPage.vue'),
      meta: { title: '用户管理', appArea: 'admin', permissions: ['USER_ACCOUNT_READ'] },
    },
    {
      path: '/admin/sim-fee-rules',
      name: 'admin-sim-fee-rules',
      component: () => import('@/views/SimFeeRulesPage.vue'),
      meta: { title: '费率维护', appArea: 'admin', permissions: ['SIM_FEE_RULE_ADMIN'] },
    },
    {
      path: '/not-authorized',
      name: 'not-authorized',
      component: () => import('@/views/NotAuthorizedPage.vue'),
      meta: { title: '访问受限' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundPage.vue'),
      meta: { title: '页面不存在', requiresAuth: false },
    },
  ],
})

/** 前端守卫只用于用户体验；每个业务接口仍由 Java 服务端完成认证、授权与数据范围隔离。 */
router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  await authStore.restoreSession()

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    const redirect = typeof to.query.redirect === 'string' && to.query.redirect.startsWith('/')
      ? to.query.redirect
      : '/funds'
    return redirect
  }

  if (to.meta.requiresAuth === false) {
    return true
  }
  if (!authStore.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'portfolio-advice' && to.query.section === 'rules') {
    return { name: 'notifications', query: { section: 'holding-rules', fund: to.query.fund } }
  }
  if (to.name === 'notifications' && to.query.section === 'rules' && typeof to.query.fund === 'string' && /^\d{6}$/.test(to.query.fund)) {
    return { name: 'notifications', query: { ...to.query, section: 'holding-rules' } }
  }
  if (to.meta.permissions?.some((permission) => !authStore.hasPermission(permission))) {
    return { name: 'not-authorized' }
  }
  if (to.meta.roles && (!authStore.user || !to.meta.roles.includes(authStore.user.role))) {
    return { name: 'not-authorized' }
  }
  if (to.name === 'portfolio-advice') {
    const { fund, section, from, report, page, size, start, end } = to.query
    if (typeof fund === 'string' && /^\d{6}$/.test(fund)) {
      // 旧地址也支持仅关注的基金；只有在本人持仓账本中找到该基金才转入持仓详情。
      const overview = await getSimOverview().catch(() => null)
      if (overview?.positions.some(position => position.fundCode === fund)) {
        return { name: 'portfolio-fund-detail', params: { fundCode: fund },
          query: { tab: section === 'history' ? 'advice-history' : 'advice', from, report, page, size, start, end }, hash: to.hash }
      }
    }
  }
  return true
})

/** 根据当前页面的路由元数据更新浏览器标题。 */
router.afterEach((to) => {
  document.title = `${String(to.meta.title ?? '基金雷达')} · 基金雷达`
})
