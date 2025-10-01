import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { RouteRecordRaw } from 'vue-router'

// 定义路由配置
const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: {
      title: '登录',
      requiresAuth: false,
    },
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/pages/LayoutPage.vue'),
    redirect: '/dashboard',
    meta: {
      requiresAuth: true,
    },
    children: [
      {
        path: '/dashboard',
        name: 'Dashboard',
        component: () => import('@/pages/DashboardPage.vue'),
        meta: {
          title: '仪表板',
          icon: 'Dashboard',
        },
      },
      {
        path: '/profile',
        name: 'Profile',
        component: () => import('@/pages/ProfilePage.vue'),
        meta: {
          title: '个人资料',
          icon: 'User',
        },
      },
      {
        path: '/users',
        name: 'Users',
        component: () => import('@/pages/UsersPage.vue'),
        meta: {
          title: '用户管理',
          icon: 'User',
        },
      },
      {
        path: '/roles',
        name: 'Roles',
        component: () => import('@/pages/RolesPage.vue'),
        meta: {
          title: '角色管理',
          icon: 'UserFilled',
        },
      },
      {
        path: '/menus',
        name: 'Menus',
        component: () => import('@/pages/MenusPage.vue'),
        meta: {
          title: '菜单管理',
          icon: 'Menu',
        },
      },
      {
        path: '/logs',
        name: 'Logs',
        component: () => import('@/pages/LogsPage.vue'),
        meta: {
          title: '日志管理',
          icon: 'Document',
        },
      },
      {
        path: '/attachments',
        name: 'Attachments',
        component: () => import('@/pages/AttachmentsPage.vue'),
        meta: {
          title: '附件管理',
          icon: 'Folder',
        },
      },
      {
        path: '/dictionaries',
        name: 'Dictionaries',
        component: () => import('@/pages/DictionariesPage.vue'),
        meta: {
          title: '字典管理',
          icon: 'Collection',
        },
      },
      {
        path: '/settings',
        name: 'Settings',
        component: () => import('@/pages/SettingsPage.vue'),
        meta: {
          title: '系统设置',
          icon: 'Setting',
        },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/pages/NotFoundPage.vue'),
    meta: {
      title: '页面未找到',
    },
  },
]

// 创建路由实例
const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // 设置页面标题
  if (to.meta.title) {
    document.title = `${to.meta.title} - Panda Admin`
  }

  // 检查是否需要认证
  if (to.meta.requiresAuth !== false) {
    if (!authStore.isAuthenticated) {
      // 未登录，跳转到登录页
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }
  } else {
    // 如果已登录且访问登录页，跳转到首页
    if (authStore.isAuthenticated && to.name === 'Login') {
      next({ name: 'Dashboard' })
      return
    }
  }

  next()
})

export default router
