import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, LoginForm } from '@/types/auth'
import { authApi } from '@/mock/api'

export const useAuthStore = defineStore('auth', () => {
  const isLoading = ref(false)
  const token = ref<string | null>(localStorage.getItem('admin_user_token'))
  const user = ref<User | null>(JSON.parse(localStorage.getItem('admin_user_info') || 'null'))

  // Getters
  const isAuthenticated = computed(() => !!token.value)

  // Actions
  const login = async (loginForm: LoginForm) => {
    isLoading.value = true

    try {
      const response = await authApi.login(loginForm)

      if (response.code === 200 && response.data) {
        token.value = response.data.token
        user.value = response.data.user

        // 保存到 localStorage
        localStorage.setItem('admin_user_token', token.value)
        localStorage.setItem('admin_user_info', JSON.stringify(user.value))

        // 获取用户信息（确保最新）
        await getUserInfo()

        return { success: true, message: response.message }
      } else {
        return { success: false, message: response.message }
      }
    } catch (error) {
      console.error('登录异常:', error)
      return { success: false, message: '登录失败，请稍后重试' }
    } finally {
      isLoading.value = false
    }
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch (error) {
      console.error('登出失败:', error)
    } finally {
      token.value = null
      user.value = null
      localStorage.removeItem('admin_user_token')
      localStorage.removeItem('admin_user_info')
    }
  }

  const getUserInfo = async () => {
    if (!token.value) {
      return
    }

    try {
      const response = await authApi.getUserInfo()

      if (response.code === 200 && response.data) {
        user.value = response.data.user

        // 保存到 localStorage
        localStorage.setItem('admin_user_info', JSON.stringify(user.value))
      } else {
        // 如果获取用户信息失败，清除认证状态
        await logout()
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
      await logout()
    }
  }

  // 初始化认证状态
  const initAuth = async () => {
    if (token.value) {
      await getUserInfo()
    }
  }

  return {
    // State
    isLoading,
    token,
    user,
    // Getters
    isAuthenticated,
    // Actions
    login,
    logout,
    getUserInfo,
    initAuth,
  }
})
