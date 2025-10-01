<template>
  <div class="layout-container">
    <el-container class="layout-wrapper">
      <!-- 侧边栏 -->
      <el-aside :width="isCollapsed ? '64px' : '200px'" class="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <el-icon class="logo-icon">
              <Setting />
            </el-icon>
            <span v-show="!isCollapsed" class="logo-text">管理系统</span>
          </div>
        </div>

        <el-scrollbar class="sidebar-scrollbar">
          <el-menu
            :default-active="activeMenu"
            :collapse="isCollapsed"
            :unique-opened="false"
            router
            class="sidebar-menu"
            @select="handleMenuSelect"
          >
            <template v-for="menu in menuList" :key="menu.id">
              <!-- 有子菜单的情况 -->
              <el-sub-menu
                v-if="menu.children && menu.children.length > 0"
                :index="`menu-${menu.id}`"
              >
                <template #title>
                  <el-icon>
                    <component :is="menu.icon" />
                  </el-icon>
                  <span>{{ menu.name }}</span>
                </template>

                <el-menu-item v-for="child in menu.children" :key="child.id" :index="child.path">
                  <el-icon>
                    <component :is="child.icon" />
                  </el-icon>
                  <span>{{ child.name }}</span>
                </el-menu-item>
              </el-sub-menu>

              <!-- 没有子菜单的情况 -->
              <el-menu-item v-else :index="menu.path">
                <el-icon>
                  <component :is="menu.icon" />
                </el-icon>
                <span>{{ menu.name }}</span>
              </el-menu-item>
            </template>
          </el-menu>
        </el-scrollbar>
      </el-aside>

      <!-- 主内容区域 -->
      <el-container class="main-container">
        <!-- 顶部导航 -->
        <el-header class="header">
          <div class="header-left">
            <el-button type="text" class="collapse-btn" @click="toggleSidebar">
              <el-icon>
                <Expand v-if="isCollapsed" />
                <Fold v-else />
              </el-icon>
            </el-button>

            <!-- 面包屑导航 -->
            <el-breadcrumb class="breadcrumb" separator="/">
              <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
              <el-breadcrumb-item v-for="item in breadcrumbList" :key="item.path">
                {{ item.name }}
              </el-breadcrumb-item>
            </el-breadcrumb>
          </div>

          <div class="header-right">
            <!-- 全屏按钮 -->
            <el-tooltip content="全屏" placement="bottom">
              <el-button type="text" class="header-btn" @click="toggleFullscreen">
                <el-icon>
                  <FullScreen />
                </el-icon>
              </el-button>
            </el-tooltip>

            <!-- 用户下拉菜单 -->
            <el-dropdown class="user-dropdown" @command="handleUserCommand">
              <div class="user-info">
                <el-avatar :size="32" :src="authStore.user?.avatar_url" class="user-avatar">
                  <el-icon><User /></el-icon>
                </el-avatar>
                <span class="user-name">{{ authStore.user?.name }}</span>
                <el-icon class="dropdown-icon"><ArrowDown /></el-icon>
              </div>

              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">
                    <el-icon><User /></el-icon>
                    个人资料
                  </el-dropdown-item>
                  <el-dropdown-item command="settings">
                    <el-icon><Setting /></el-icon>
                    系统设置
                  </el-dropdown-item>

                  <el-dropdown-item divided command="logout">
                    <el-icon><SwitchButton /></el-icon>
                    退出登录
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </el-header>

        <!-- 主内容 -->
        <el-main class="main-content">
          <router-view v-slot="{ Component, route }">
            <transition :name="getTransitionName()" mode="out-in">
              <component :is="Component" :key="route.path" />
            </transition>
          </router-view>
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted, watch } from 'vue'
  import { useRouter, useRoute } from 'vue-router'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useAuthStore } from '@/stores/auth'
  import { menuApi } from '@/mock/api'
  import type { Menu } from '@/types'

  const router = useRouter()
  const route = useRoute()
  const authStore = useAuthStore()

  // 获取过渡动画名称 - 统一使用fade-transform
  const getTransitionName = () => 'fade-transform'

  const isCollapsed = ref(false)
  const menuList = ref<Menu[]>([])
  const activeMenu = ref('')
  const breadcrumbList = ref<{ name: string; path?: string }[]>([])

  // 根据路由路径查找对应的菜单项
  const findMenuByPath = (path: string, menus: Menu[]): Menu | null => {
    for (const menu of menus) {
      if (menu.path === path) {
        return menu
      }
      if (menu.children && menu.children.length > 0) {
        const found = findMenuByPath(path, menu.children)
        if (found) return found
      }
    }
    return null
  }

  // 更新菜单高亮状态 - 只高亮当前选中的菜单项，不高亮父级菜单
  const updateActiveMenu = () => {
    const currentPath = route.path
    // 直接设置当前路径，确保只有当前菜单项高亮
    activeMenu.value = currentPath
  }

  // 生成面包屑导航
  const generateBreadcrumb = () => {
    const currentPath = route.path
    const breadcrumbs: { name: string; path?: string }[] = []

    // 查找当前路由对应的菜单项
    const currentMenu = findMenuByPath(currentPath, menuList.value)

    if (currentMenu) {
      // 查找父级菜单
      for (const menu of menuList.value) {
        if (menu.children && menu.children.some(child => child.path === currentPath)) {
          breadcrumbs.push({ name: menu.name })
          break
        }
      }

      // 添加当前菜单
      breadcrumbs.push({ name: currentMenu.name, path: currentPath })
    } else {
      // 根据路由路径生成默认面包屑
      const pathMap: Record<string, string> = {
        '/dashboard': '仪表板',
        '/users': '用户管理',
        '/roles': '角色管理',
        '/menus': '菜单管理',
        '/logs': '操作日志',
        '/attachments': '附件管理',
        '/dictionaries': '字典管理',
        '/settings': '系统设置',
        '/profile': '个人资料',
      }

      const pageName = pathMap[currentPath] || '未知页面'
      breadcrumbs.push({ name: pageName, path: currentPath })
    }

    breadcrumbList.value = breadcrumbs
  }

  // 切换侧边栏
  const toggleSidebar = () => {
    isCollapsed.value = !isCollapsed.value
    localStorage.setItem('sidebar-collapsed', String(isCollapsed.value))
  }

  // 全屏切换
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
    } else {
      document.exitFullscreen()
    }
  }

  // 处理用户下拉菜单命令
  const handleUserCommand = async (command: string) => {
    switch (command) {
      case 'profile':
        await router.push('/profile')
        break
      case 'settings':
        await router.push('/settings')
        break
      case 'logout':
        try {
          await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
          })

          await authStore.logout()
          ElMessage.success({
            message: '已退出登录',
            customClass: 'logout-success-message',
          })
          await router.push('/login')
        } catch (error) {
          // 用户取消操作
        }
        break
    }
  }

  // 处理菜单选择事件
  const handleMenuSelect = (index: string) => {
    // 如果是父级菜单（以menu-开头），不进行路由跳转
    if (index.startsWith('menu-')) {
      return
    }

    // 路由跳转
    if (index !== route.path) {
      router.push(index)
    }
  }

  // 获取菜单数据
  const getMenuList = async () => {
    try {
      const response = await menuApi.getMenus()
      if (response.code === 200) {
        menuList.value = response.data || []
      }
    } catch (error) {
      ElMessage.error('获取菜单失败')
    }
  }

  // 初始化
  onMounted(async () => {
    // 恢复侧边栏状态
    const collapsed = localStorage.getItem('sidebar-collapsed')
    if (collapsed !== null) {
      isCollapsed.value = collapsed === 'true'
    }

    // 获取菜单数据
    await getMenuList()

    // 初始化菜单高亮和面包屑
    updateActiveMenu()
    generateBreadcrumb()
  })

  // 监听路由变化，更新菜单高亮和面包屑
  watch(
    () => route.path,
    () => {
      updateActiveMenu()
      generateBreadcrumb()
    },
    { immediate: true }
  )

  // 监听菜单数据变化，更新面包屑
  watch(
    () => menuList.value,
    () => {
      if (menuList.value.length > 0) {
        generateBreadcrumb()
      }
    }
  )
</script>

<style scoped>
  .layout-container {
    height: 100vh;
    overflow: hidden;
  }

  .layout-wrapper {
    height: 100%;
  }

  /* 侧边栏样式 */
  .sidebar {
    background: linear-gradient(180deg, #1e293b 0%, #334155 50%, #475569 100%);
    transition: all var(--transition-base);
    overflow: hidden;
    position: relative;
    box-shadow: var(--shadow-lg);
  }

  .sidebar::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(45deg, rgba(59, 130, 246, 0.1) 0%, rgba(147, 51, 234, 0.1) 100%);
    pointer-events: none;
  }

  .sidebar-header {
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(10px);
    position: relative;
    z-index: 1;
  }

  .logo {
    display: flex;
    align-items: center;
    color: #fff;
    font-size: 18px;
    font-weight: 700;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
    position: relative;
  }

  .logo-icon {
    font-size: 28px;
    margin-right: 12px;
    background: linear-gradient(135deg, #3b82f6, #8b5cf6);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
    transition: all var(--transition-base);
  }

  .logo-icon:hover {
    transform: scale(1.1) rotate(5deg);
  }

  .logo-text {
    transition: all var(--transition-base);
    background: linear-gradient(135deg, #ffffff, #e2e8f0);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .sidebar-scrollbar {
    height: calc(100% - 60px);
    position: relative;
    z-index: 1;
  }

  .sidebar-menu {
    border: none;
    background: transparent;
    padding: var(--spacing-sm);
  }

  .sidebar-menu :deep(.el-menu-item),
  .sidebar-menu :deep(.el-sub-menu__title) {
    color: rgba(255, 255, 255, 0.8);
    border-bottom: none;
    border-radius: var(--radius-lg);
    margin: 4px 0;
    transition: all var(--transition-base);
    position: relative;
    overflow: hidden;
  }

  .sidebar-menu :deep(.el-menu-item::before),
  .sidebar-menu :deep(.el-sub-menu__title::before) {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
    transition: left var(--transition-base);
  }

  .sidebar-menu :deep(.el-menu-item:hover),
  .sidebar-menu :deep(.el-sub-menu__title:hover) {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
    transform: translateX(4px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  .sidebar-menu :deep(.el-menu-item:hover::before),
  .sidebar-menu :deep(.el-sub-menu__title:hover::before) {
    left: 100%;
  }

  .sidebar-menu :deep(.el-menu-item.is-active) {
    background-color: var(--el-color-primary-light-9) !important;
    color: var(--el-color-primary) !important;
    border-right: none !important;
  }

  .sidebar-menu :deep(.el-menu-item.is-active .el-icon) {
    color: var(--el-color-primary) !important;
  }

  .sidebar-menu :deep(.el-sub-menu .el-menu-item) {
    background: rgba(0, 0, 0, 0.1);
    margin-left: var(--spacing-md);
    border-radius: var(--radius-base);
  }

  .sidebar-menu :deep(.el-sub-menu .el-menu-item:hover) {
    background: rgba(255, 255, 255, 0.15);
    transform: translateX(2px);
  }

  /* 确保父级菜单不显示高亮状态 */
  .sidebar-menu :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
    background: transparent !important;
    color: rgba(255, 255, 255, 0.8) !important;
  }

  .sidebar-menu :deep(.el-sub-menu__title.is-active) {
    background: transparent !important;
    color: rgba(255, 255, 255, 0.8) !important;
  }

  .sidebar-menu :deep(.el-menu-item i),
  .sidebar-menu :deep(.el-sub-menu__title i) {
    font-size: 18px;
    margin-right: var(--spacing-sm);
    transition: all var(--transition-base);
  }

  .sidebar-menu :deep(.el-menu-item:hover i),
  .sidebar-menu :deep(.el-sub-menu__title:hover i) {
    transform: scale(1.1);
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
  }

  /* 主容器样式 */
  .main-container {
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    position: relative;
  }

  .main-container::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image:
      radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.05) 0%, transparent 50%),
      radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.05) 0%, transparent 50%),
      radial-gradient(circle at 40% 40%, rgba(120, 219, 255, 0.05) 0%, transparent 50%);
    pointer-events: none;
  }

  /* 头部样式 */
  .header {
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(229, 231, 235, 0.8);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--spacing-lg);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
    position: relative;
    z-index: 10;
  }

  .header::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      90deg,
      rgba(59, 130, 246, 0.02) 0%,
      rgba(147, 51, 234, 0.02) 50%,
      rgba(236, 72, 153, 0.02) 100%
    );
    pointer-events: none;
  }

  .header-left {
    display: flex;
    align-items: center;
    position: relative;
    z-index: 1;
  }

  .collapse-btn {
    font-size: 20px;
    margin-right: var(--spacing-lg);
    padding: var(--spacing-sm);
    border-radius: var(--radius-lg);
    transition: all var(--transition-base);
    color: var(--color-text-primary);
    background: rgba(59, 130, 246, 0.1);
    border: 1px solid rgba(59, 130, 246, 0.2);
  }

  .collapse-btn:hover {
    background: rgba(59, 130, 246, 0.15);
    transform: scale(1.05);
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
  }

  .breadcrumb {
    font-size: 14px;
    font-weight: 500;
    position: relative;
  }

  .breadcrumb :deep(.el-breadcrumb__item) {
    color: var(--color-text-secondary);
  }

  .breadcrumb :deep(.el-breadcrumb__item:last-child) {
    color: var(--color-primary);
    font-weight: 600;
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    position: relative;
    z-index: 1;
  }

  .header-btn {
    font-size: 18px;
    padding: var(--spacing-sm);
    border-radius: var(--radius-lg);
    transition: all var(--transition-base);
    color: var(--color-text-secondary);
    background: rgba(107, 114, 128, 0.1);
    border: 1px solid rgba(107, 114, 128, 0.2);
    position: relative;
    overflow: hidden;
  }

  .header-btn::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0;
    height: 0;
    background: radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 70%);
    transition: all var(--transition-base);
    transform: translate(-50%, -50%);
    border-radius: 50%;
  }

  .header-btn:hover {
    background: rgba(59, 130, 246, 0.15);
    color: var(--color-primary);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
  }

  .header-btn:hover::before {
    width: 40px;
    height: 40px;
  }

  .header-btn:active {
    transform: translateY(0);
  }

  .user-dropdown {
    cursor: pointer;
    position: relative;
  }

  .user-info {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    padding: var(--spacing-sm) var(--spacing-md);
    border-radius: var(--radius-xl);
    transition: all var(--transition-base);
    background: rgba(255, 255, 255, 0.8);
    border: 1px solid rgba(229, 231, 235, 0.8);
    backdrop-filter: blur(10px);
    position: relative;
    overflow: hidden;
  }

  .user-info::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.1), transparent);
    transition: left var(--transition-base);
  }

  .user-info:hover {
    background: rgba(255, 255, 255, 0.95);
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
    border-color: rgba(59, 130, 246, 0.3);
  }

  .user-info:hover::before {
    left: 100%;
  }

  .user-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--color-text-primary);
    position: relative;
    z-index: 1;
  }

  .dropdown-icon {
    font-size: 12px;
    color: var(--color-text-secondary);
    transition: all var(--transition-base);
    position: relative;
    z-index: 1;
  }

  .user-info:hover .dropdown-icon {
    color: var(--color-primary);
    transform: rotate(180deg);
  }

  /* 主内容样式 */
  .main-content {
    padding: 16px;
    overflow-y: auto;
  }

  /* 页面切换动画 */
  .fade-transform-enter-active,
  .fade-transform-leave-active {
    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  }

  .fade-transform-enter-from {
    opacity: 0;
    transform: translateX(20px) scale(0.98);
  }

  .fade-transform-leave-to {
    opacity: 0;
    transform: translateX(-20px) scale(0.98);
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 1000;
      height: 100vh;
    }

    .main-container {
      margin-left: 0;
    }

    .user-name {
      display: none;
    }
  }
</style>

<style>
  /* 使用 Element Plus 原生消息样式 */
</style>
