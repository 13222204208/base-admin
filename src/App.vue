<template>
  <router-view />
</template>

<script setup lang="ts">
  import { onMounted } from 'vue'
  import { useAuthStore } from '@/stores/auth'

  const authStore = useAuthStore()

  // 应用启动时恢复用户状态
  onMounted(async () => {
    console.log('🚀 应用启动，检查用户状态...')

    // 如果有 token，尝试获取用户信息
    if (authStore.token) {
      console.log('📱 发现已存在的 token，恢复用户状态')
      await authStore.getUserInfo()
    } else {
      console.log('⚠️ 未发现 token，用户未登录')
    }
  })
</script>
