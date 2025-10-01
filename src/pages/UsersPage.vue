<template>
  <div class="users-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <h1>用户管理</h1>
      <div class="header-actions">
        <el-button type="primary" :icon="Plus" @click="handleAdd" class="action-button primary">
          添加用户
        </el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-card">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="用户名">
          <el-input
            v-model="searchForm.name"
            placeholder="请输入用户名"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input
            v-model="searchForm.email"
            placeholder="请输入邮箱"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="角色">
          <el-select
            v-model="searchForm.role"
            placeholder="请选择角色"
            clearable
            style="width: 150px"
          >
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="部门经理" value="manager" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="searchForm.status"
            placeholder="请选择状态"
            clearable
            style="width: 120px"
          >
            <el-option label="正常" :value="true" />
            <el-option label="禁用" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 用户列表 -->
    <div class="table-card">
      <el-table
        v-loading="loading"
        :data="userList"
        stripe
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />

        <el-table-column prop="avatar_url" label="头像" width="80">
          <template #default="{ row }">
            <el-avatar :size="40" :src="row.avatar_url">
              <el-icon><User /></el-icon>
            </el-avatar>
          </template>
        </el-table-column>

        <el-table-column prop="name" label="用户名" min-width="120" />

        <el-table-column prop="email" label="邮箱" min-width="180" />

        <el-table-column prop="phone" label="手机号" min-width="130" />

        <el-table-column prop="roles" label="角色" min-width="150">
          <template #default="{ row }">
            <el-tag
              v-for="role in row.roles"
              :key="role"
              :type="getRoleTagType(role)"
              size="small"
              class="status-tag"
            >
              {{ getRoleName(role) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="is_active" label="状态" width="100">
          <template #default="{ row }">
            <el-switch v-model="row.is_active" @change="handleStatusChange(row)" />
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              :icon="View"
              @click="handleView(row)"
              class="action-button primary"
            >
              查看
            </el-button>
            <el-button
              type="warning"
              size="small"
              :icon="Edit"
              @click="handleEdit(row)"
              class="action-button warning"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              size="small"
              :icon="Delete"
              @click="handleDelete(row)"
              class="action-button danger"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 批量操作 -->
      <div class="batch-actions" v-if="selectedUsers.length > 0">
        <span class="batch-info">已选择 {{ selectedUsers.length }} 项</span>
        <div class="batch-buttons">
          <el-button
            type="danger"
            size="small"
            @click="handleBatchDelete"
            class="action-button danger"
          >
            批量删除
          </el-button>
          <el-button
            type="warning"
            size="small"
            @click="handleBatchDisable"
            class="action-button warning"
          >
            批量禁用
          </el-button>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.size"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 用户详情/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="userFormRef"
        :model="userForm"
        :rules="userRules"
        label-width="80px"
        class="user-form"
      >
        <el-form-item label="头像">
          <div class="avatar-upload">
            <el-avatar :size="80" :src="userForm.avatar_url">
              <el-icon><User /></el-icon>
            </el-avatar>
            <el-button type="text" size="small" class="upload-btn">更换头像</el-button>
          </div>
        </el-form-item>

        <el-form-item label="用户名" prop="name">
          <el-input
            v-model="userForm.name"
            placeholder="请输入用户名"
            :disabled="dialogMode === 'view'"
          />
        </el-form-item>

        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="userForm.email"
            type="email"
            placeholder="请输入邮箱"
            :disabled="dialogMode === 'view'"
          />
        </el-form-item>

        <el-form-item label="手机号" prop="phone">
          <el-input
            v-model="userForm.phone"
            placeholder="请输入手机号"
            :disabled="dialogMode === 'view'"
          />
        </el-form-item>

        <el-form-item label="密码" prop="password" v-if="dialogMode === 'add'">
          <el-input
            v-model="userForm.password"
            type="password"
            placeholder="请输入密码"
            show-password
          />
        </el-form-item>

        <el-form-item label="角色" prop="roles">
          <el-select
            v-model="userForm.roles"
            multiple
            placeholder="请选择角色"
            style="width: 100%"
            :disabled="dialogMode === 'view'"
          >
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="部门经理" value="manager" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-form-item>

        <el-form-item label="状态">
          <el-switch v-model="userForm.is_active" :disabled="dialogMode === 'view'" />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button
            v-if="dialogMode !== 'view'"
            type="primary"
            :loading="submitLoading"
            @click="handleSubmit"
          >
            确定
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted, computed } from 'vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import { Plus, Search, Refresh, View, Edit, Delete, User } from '@element-plus/icons-vue'
  import { userApi } from '@/mock/api'
  import type { User as UserType, PaginationParams } from '@/types'

  // 响应式数据
  const loading = ref(false)
  const submitLoading = ref(false)
  const userList = ref<UserType[]>([])
  const selectedUsers = ref<UserType[]>([])
  const dialogVisible = ref(false)
  const dialogMode = ref<'add' | 'edit' | 'view'>('add')
  const userFormRef = ref<FormInstance>()

  // 搜索表单
  const searchForm = reactive({
    name: '',
    email: '',
    role: '',
    status: null as boolean | null,
  })

  // 分页参数
  const pagination = reactive({
    page: 1,
    size: 20,
    total: 0,
  })

  // 用户表单
  const userForm = reactive<Partial<UserType> & { password?: string }>({
    id: '',
    name: '',
    email: '',
    phone: '',
    password: '',
    avatar_url: '',
    roles: [],
    is_active: true,
  })

  // 表单验证规则
  const userRules: FormRules = {
    name: [
      { required: true, message: '请输入用户名', trigger: 'blur' },
      { min: 2, max: 20, message: '用户名长度在 2 到 20 个字符', trigger: 'blur' },
    ],
    email: [
      { required: true, message: '请输入邮箱', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' },
    ],
    phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }],
    password: [
      { required: true, message: '请输入密码', trigger: 'blur' },
      { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
    ],
    roles: [{ required: true, message: '请选择角色', trigger: 'change' }],
  }

  // 计算属性
  const dialogTitle = computed(() => {
    const titleMap = {
      add: '添加用户',
      edit: '编辑用户',
      view: '查看用户',
    }
    return titleMap[dialogMode.value]
  })

  // 获取角色名称
  const getRoleName = (role: string) => {
    const roleMap: Record<string, string> = {
      super_admin: '超级管理员',
      manager: '部门经理',
      user: '普通用户',
    }
    return roleMap[role] || role
  }

  // 获取角色标签类型
  const getRoleTagType = (role: string) => {
    const typeMap: Record<string, string> = {
      super_admin: 'danger',
      manager: 'warning',
      user: 'primary',
    }
    return typeMap[role] || 'info'
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('zh-CN')
  }

  // 加载用户列表
  const loadUsers = async () => {
    try {
      loading.value = true

      const params: PaginationParams & typeof searchForm = {
        page: pagination.page,
        pageSize: pagination.size,
        ...searchForm,
      }

      const response = await userApi.getUsers(params)

      if (response.code === 200) {
        userList.value = response.data.users
        pagination.total = response.data.total
      }
    } catch (error) {
      console.error('加载用户列表失败:', error)
      ElMessage.error('加载用户列表失败')
    } finally {
      loading.value = false
    }
  }

  // 搜索
  const handleSearch = () => {
    pagination.page = 1
    loadUsers()
  }

  // 重置搜索
  const handleReset = () => {
    Object.assign(searchForm, {
      name: '',
      email: '',
      role: '',
      status: null,
    })
    pagination.page = 1
    loadUsers()
  }

  // 分页处理
  const handleSizeChange = (size: number) => {
    pagination.size = size
    pagination.page = 1
    loadUsers()
  }

  const handleCurrentChange = (page: number) => {
    pagination.page = page
    loadUsers()
  }

  // 选择变化
  const handleSelectionChange = (selection: UserType[]) => {
    selectedUsers.value = selection
  }

  // 状态变化
  const handleStatusChange = async (user: UserType) => {
    try {
      const response = await userApi.updateUser(user.id, {
        is_active: user.is_active,
      })

      if (response.code === 200) {
        ElMessage.success(`用户已${user.is_active ? '启用' : '禁用'}`)
      }
    } catch (error) {
      console.error('更新用户状态失败:', error)
      ElMessage.error('更新用户状态失败')
      // 恢复原状态
      user.is_active = !user.is_active
    }
  }

  // 重置表单
  const resetForm = () => {
    Object.assign(userForm, {
      id: '',
      name: '',
      email: '',
      phone: '',
      password: '',
      avatar_url: '',
      roles: [],
      is_active: true,
    })
    userFormRef.value?.clearValidate()
  }

  // 添加用户
  const handleAdd = () => {
    resetForm()
    dialogMode.value = 'add'
    dialogVisible.value = true
  }

  // 查看用户
  const handleView = (user: UserType) => {
    Object.assign(userForm, user)
    dialogMode.value = 'view'
    dialogVisible.value = true
  }

  // 编辑用户
  const handleEdit = (user: UserType) => {
    Object.assign(userForm, user)
    dialogMode.value = 'edit'
    dialogVisible.value = true
  }

  // 删除用户
  const handleDelete = async (user: UserType) => {
    try {
      await ElMessageBox.confirm(`确定要删除用户 "${user.name}" 吗？`, '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = await userApi.deleteUser(user.id)

      if (response.code === 200) {
        ElMessage.success('删除成功')
        loadUsers()
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除用户失败:', error)
        ElMessage.error('删除用户失败')
      }
    }
  }

  // 批量删除
  const handleBatchDelete = async () => {
    try {
      await ElMessageBox.confirm(
        `确定要删除选中的 ${selectedUsers.value.length} 个用户吗？`,
        '确认批量删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      const ids = selectedUsers.value.map(user => user.id)

      for (const id of ids) {
        await userApi.deleteUser(id)
      }

      ElMessage.success('批量删除成功')
      selectedUsers.value = []
      loadUsers()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('批量删除失败:', error)
        ElMessage.error('批量删除失败')
      }
    }
  }

  // 批量禁用
  const handleBatchDisable = async () => {
    try {
      await ElMessageBox.confirm(
        `确定要禁用选中的 ${selectedUsers.value.length} 个用户吗？`,
        '确认批量禁用',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      for (const user of selectedUsers.value) {
        await userApi.updateUser(user.id, { is_active: false })
      }

      ElMessage.success('批量禁用成功')
      selectedUsers.value = []
      loadUsers()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('批量禁用失败:', error)
        ElMessage.error('批量禁用失败')
      }
    }
  }

  // 提交表单
  const handleSubmit = async () => {
    if (!userFormRef.value) return

    try {
      const valid = await userFormRef.value.validate()
      if (!valid) return

      submitLoading.value = true

      let response
      if (dialogMode.value === 'add') {
        response = await userApi.createUser(userForm as any)
      } else {
        response = await userApi.updateUser(userForm.id!, userForm)
      }

      if (response.code === 200) {
        ElMessage.success(`${dialogMode.value === 'add' ? '添加' : '更新'}成功`)
        dialogVisible.value = false
        loadUsers()
      }
    } catch (error) {
      console.error('提交失败:', error)
      ElMessage.error('提交失败，请稍后重试')
    } finally {
      submitLoading.value = false
    }
  }

  // 组件挂载时加载数据
  onMounted(() => {
    loadUsers()
  })
</script>

<style scoped>
  .users-container {
    padding: 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    min-height: 100vh;
    position: relative;
  }

  .users-container::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background:
      radial-gradient(circle at 30% 70%, rgba(120, 119, 198, 0.08) 0%, transparent 50%),
      radial-gradient(circle at 70% 30%, rgba(255, 119, 198, 0.08) 0%, transparent 50%);
    pointer-events: none;
    z-index: 0;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16px;
    position: relative;
    z-index: 1;
    padding: 24px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: var(--border-radius-lg);
    box-shadow: var(--shadow-lg);
  }

  .header-left {
    flex: 1;
  }

  .page-title {
    margin: 0 0 12px 0;
    font-size: 28px;
    font-weight: 700;
    background: var(--gradient-primary);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    letter-spacing: -0.5px;
  }

  .page-description {
    margin: 0;
    color: var(--text-secondary);
    font-size: 15px;
    line-height: 1.5;
    font-weight: 500;
  }

  .header-right {
    margin-left: 24px;
  }

  .search-card {
    margin-bottom: 12px;
    border-radius: var(--border-radius-lg);
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.8) 100%
    );
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.3);
    box-shadow: var(--shadow-lg);
    transition: all var(--transition-duration) var(--transition-timing);
    position: relative;
    z-index: 1;
  }

  .search-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-xl);
  }

  .search-form {
    margin-bottom: 0;
    padding: 8px;
  }

  .table-card {
    border-radius: var(--border-radius-lg);
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.8) 100%
    );
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.3);
    box-shadow: var(--shadow-lg);
    transition: all var(--transition-duration) var(--transition-timing);
    position: relative;
    z-index: 1;
    overflow: hidden;
  }

  .table-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: var(--gradient-primary);
    opacity: 0;
    transition: opacity var(--transition-duration) var(--transition-timing);
  }

  .table-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-xl);
  }

  .table-card:hover::before {
    opacity: 1;
  }

  .role-tag {
    margin-right: 6px;
    margin-bottom: 4px;
    border-radius: var(--border-radius-full);
    font-weight: 600;
    backdrop-filter: blur(8px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .role-tag:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-sm);
  }

  .batch-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    margin: 20px 0;
    padding: 16px 20px;
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(147, 51, 234, 0.08) 100%);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(59, 130, 246, 0.2);
    border-radius: var(--border-radius-lg);
    position: relative;
    z-index: 1;
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .batch-actions::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--gradient-primary);
    border-radius: var(--border-radius-lg) var(--border-radius-lg) 0 0;
  }

  .selected-info {
    color: var(--text-primary);
    font-size: 15px;
    font-weight: 600;
    background: var(--gradient-primary);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .pagination-wrapper {
    display: flex;
    justify-content: center;
    margin-top: 16px;
    padding: 20px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: var(--border-radius-lg);
    box-shadow: var(--shadow-lg);
    position: relative;
    z-index: 1;
  }

  .user-form {
    padding: 0 24px;
  }

  .avatar-upload {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 16px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 250, 252, 0.9) 100%);
    border: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: var(--border-radius-lg);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .avatar-upload:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-sm);
  }

  .upload-btn {
    padding: 0;
    height: auto;
    border-radius: var(--border-radius-md);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .upload-btn:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-sm);
  }

  .dialog-footer {
    text-align: right;
    padding: 20px 24px;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.9) 0%, rgba(241, 245, 249, 0.9) 100%);
    border-top: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: 0 0 var(--border-radius-lg) var(--border-radius-lg);
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .users-container {
      padding: 10px;
    }

    .page-header {
      flex-direction: column;
      gap: 16px;
    }

    .header-right {
      margin-left: 0;
      align-self: stretch;
    }

    .search-form {
      display: flex;
      flex-direction: column;
    }

    .search-form .el-form-item {
      margin-right: 0;
      margin-bottom: 16px;
    }

    .batch-actions {
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
    }
  }
</style>
