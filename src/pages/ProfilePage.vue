<template>
  <div class="profile-container">
    <el-card class="profile-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">个人资料</span>
        </div>
      </template>

      <div class="profile-content">
        <div class="profile-avatar">
          <el-avatar :size="120" :src="userInfo.avatar_url" class="avatar">
            <el-icon><User /></el-icon>
          </el-avatar>
          <el-button type="primary" size="small" class="upload-btn">更换头像</el-button>
        </div>

        <div class="profile-form">
          <el-form
            ref="profileFormRef"
            :model="userInfo"
            :rules="profileRules"
            label-width="80px"
            class="form"
          >
            <el-form-item label="姓名" prop="name">
              <el-input v-model="userInfo.name" placeholder="请输入姓名" :disabled="!isEditing" />
            </el-form-item>

            <el-form-item label="邮箱" prop="email">
              <el-input
                v-model="userInfo.email"
                type="email"
                placeholder="请输入邮箱"
                :disabled="!isEditing"
              />
            </el-form-item>

            <el-form-item label="手机号" prop="phone">
              <el-input
                v-model="userInfo.phone"
                placeholder="请输入手机号"
                :disabled="!isEditing"
              />
            </el-form-item>

            <el-form-item label="角色">
              <el-tag v-for="role in userInfo.roles" :key="role" type="primary" class="role-tag">
                {{ getRoleName(role) }}
              </el-tag>
            </el-form-item>

            <el-form-item label="状态">
              <el-tag :type="userInfo.is_active ? 'success' : 'danger'">
                {{ userInfo.is_active ? '正常' : '禁用' }}
              </el-tag>
            </el-form-item>

            <el-form-item label="创建时间">
              <span class="info-text">{{ formatDate(userInfo.created_at) }}</span>
            </el-form-item>

            <el-form-item label="更新时间">
              <span class="info-text">{{ formatDate(userInfo.updated_at) }}</span>
            </el-form-item>

            <el-form-item>
              <el-button v-if="!isEditing" type="primary" @click="startEdit">编辑资料</el-button>

              <template v-else>
                <el-button type="primary" :loading="isLoading" @click="saveProfile">保存</el-button>
                <el-button @click="cancelEdit">取消</el-button>
              </template>
            </el-form-item>
          </el-form>
        </div>
      </div>
    </el-card>

    <!-- 修改密码卡片 -->
    <el-card class="password-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">修改密码</span>
        </div>
      </template>

      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="100px"
        class="password-form"
      >
        <el-form-item label="当前密码" prop="currentPassword">
          <el-input
            v-model="passwordForm.currentPassword"
            type="password"
            placeholder="请输入当前密码"
            show-password
          />
        </el-form-item>

        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>

        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            show-password
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="isPasswordLoading" @click="changePassword">
            修改密码
          </el-button>
          <el-button @click="resetPasswordForm">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, computed, onMounted } from 'vue'
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import { User } from '@element-plus/icons-vue'
  import { useAuthStore } from '@/stores/auth'
  import type { User as UserType } from '@/types/auth'

  const authStore = useAuthStore()

  // 表单引用
  const profileFormRef = ref<FormInstance>()
  const passwordFormRef = ref<FormInstance>()

  // 编辑状态
  const isEditing = ref(false)
  const isLoading = ref(false)
  const isPasswordLoading = ref(false)

  // 用户信息
  const userInfo = ref<UserType>({
    id: '',
    email: '',
    name: '',
    avatar_url: '',
    phone: '',
    is_active: true,
    roles: [],
    created_at: '',
    updated_at: '',
  })

  // 原始用户信息（用于取消编辑时恢复）
  const originalUserInfo = ref<UserType | null>(null)

  // 密码表单
  const passwordForm = reactive({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  // 表单验证规则
  const profileRules: FormRules = {
    name: [
      { required: true, message: '请输入姓名', trigger: 'blur' },
      { min: 2, max: 20, message: '姓名长度在 2 到 20 个字符', trigger: 'blur' },
    ],
    email: [
      { required: true, message: '请输入邮箱', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' },
    ],
    phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }],
  }

  const passwordRules: FormRules = {
    currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
    newPassword: [
      { required: true, message: '请输入新密码', trigger: 'blur' },
      { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
    ],
    confirmPassword: [
      { required: true, message: '请确认新密码', trigger: 'blur' },
      {
        validator: (rule, value, callback) => {
          if (value !== passwordForm.newPassword) {
            callback(new Error('两次输入的密码不一致'))
          } else {
            callback()
          }
        },
        trigger: 'blur',
      },
    ],
  }

  // 计算属性
  const getRoleName = (role: string) => {
    const roleMap: Record<string, string> = {
      super_admin: '超级管理员',
      manager: '部门经理',
      user: '普通用户',
    }
    return roleMap[role] || role
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('zh-CN')
  }

  // 开始编辑
  const startEdit = () => {
    originalUserInfo.value = { ...userInfo.value }
    isEditing.value = true
  }

  // 取消编辑
  const cancelEdit = () => {
    if (originalUserInfo.value) {
      userInfo.value = { ...originalUserInfo.value }
    }
    isEditing.value = false
    profileFormRef.value?.clearValidate()
  }

  // 保存资料
  const saveProfile = async () => {
    if (!profileFormRef.value) return

    try {
      const valid = await profileFormRef.value.validate()
      if (!valid) return

      isLoading.value = true

      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000))

      // 更新认证store中的用户信息
      if (authStore.user) {
        authStore.user.name = userInfo.value.name
        authStore.user.email = userInfo.value.email
        authStore.user.phone = userInfo.value.phone
        authStore.user.updated_at = new Date().toISOString()

        // 更新localStorage
        localStorage.setItem('admin_user_info', JSON.stringify(authStore.user))
      }

      isEditing.value = false
      ElMessage.success('个人资料更新成功')
    } catch (error) {
      console.error('更新失败:', error)
      ElMessage.error('更新失败，请稍后重试')
    } finally {
      isLoading.value = false
    }
  }

  // 修改密码
  const changePassword = async () => {
    if (!passwordFormRef.value) return

    try {
      const valid = await passwordFormRef.value.validate()
      if (!valid) return

      isPasswordLoading.value = true

      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000))

      resetPasswordForm()
      ElMessage.success('密码修改成功')
    } catch (error) {
      console.error('修改密码失败:', error)
      ElMessage.error('修改密码失败，请稍后重试')
    } finally {
      isPasswordLoading.value = false
    }
  }

  // 重置密码表单
  const resetPasswordForm = () => {
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
    passwordFormRef.value?.clearValidate()
  }

  // 初始化用户信息
  const initUserInfo = () => {
    if (authStore.user) {
      userInfo.value = { ...authStore.user }
    }
  }

  // 组件挂载时初始化
  onMounted(() => {
    initUserInfo()
  })
</script>

<style scoped>
  .profile-container {
    max-width: 800px;
    margin: 0 auto;
  }

  .profile-card,
  .password-card {
    margin-bottom: 20px;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .card-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }

  .profile-content {
    display: flex;
    gap: 40px;
  }

  .profile-avatar {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    min-width: 160px;
  }

  .avatar {
    border: 4px solid #f0f2f5;
  }

  .upload-btn {
    width: 100px;
  }

  .profile-form {
    flex: 1;
  }

  .form {
    max-width: 400px;
  }

  .role-tag {
    margin-right: 8px;
  }

  .info-text {
    color: #909399;
    font-size: 14px;
  }

  .password-card {
    margin-top: 20px;
  }

  .password-form {
    max-width: 400px;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .profile-content {
      flex-direction: column;
      gap: 20px;
    }

    .profile-avatar {
      align-self: center;
    }
  }
</style>
