<template>
  <div class="roles-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <h1>角色管理</h1>
      <div class="header-actions">
        <el-button type="primary" :icon="Plus" @click="handleAdd" class="action-button primary">
          添加角色
        </el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-card">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="角色名称">
          <el-input
            v-model="searchForm.name"
            placeholder="请输入角色名称"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="角色代码">
          <el-input
            v-model="searchForm.code"
            placeholder="请输入角色代码"
            clearable
            style="width: 200px"
          />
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

    <!-- 角色列表 -->
    <div class="table-card">
      <el-table
        v-loading="loading"
        :data="roleList"
        stripe
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />

        <el-table-column prop="name" label="角色名称" min-width="120" />

        <el-table-column prop="code" label="角色代码" min-width="120" />

        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />

        <el-table-column prop="permissions" label="权限数量" width="100">
          <template #default="{ row }">
            <el-tag type="info" size="small" class="status-tag">
              {{ row.permissions?.length || 0 }} 个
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

        <el-table-column label="操作" width="250" fixed="right">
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
              type="success"
              size="small"
              :icon="Key"
              @click="handlePermissions(row)"
              class="action-button success"
            >
              权限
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
      <div class="batch-actions" v-if="selectedRoles.length > 0">
        <span class="batch-info">已选择 {{ selectedRoles.length }} 项</span>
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
        v-model:page-size="pagination.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 角色详情/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="roleFormRef"
        :model="roleForm"
        :rules="roleRules"
        label-width="80px"
        class="role-form"
      >
        <el-form-item label="角色名称" prop="name">
          <el-input
            v-model="roleForm.name"
            placeholder="请输入角色名称"
            :disabled="dialogMode === 'view'"
          />
        </el-form-item>

        <el-form-item label="角色代码" prop="code">
          <el-input
            v-model="roleForm.code"
            placeholder="请输入角色代码"
            :disabled="dialogMode === 'view' || dialogMode === 'edit'"
          />
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="roleForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入角色描述"
            :disabled="dialogMode === 'view'"
          />
        </el-form-item>

        <el-form-item label="状态">
          <el-switch v-model="roleForm.is_active" :disabled="dialogMode === 'view'" />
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

    <!-- 权限分配对话框 -->
    <el-dialog
      v-model="permissionDialogVisible"
      title="权限分配"
      width="800px"
      :close-on-click-modal="false"
    >
      <div class="permission-content">
        <div class="permission-header">
          <h4>为角色 "{{ currentRole?.name }}" 分配权限</h4>
          <div class="permission-actions">
            <el-button size="small" @click="expandAll">展开全部</el-button>
            <el-button size="small" @click="collapseAll">收起全部</el-button>
            <el-button type="primary" size="small" @click="checkAll">全选</el-button>
            <el-button size="small" @click="uncheckAll">取消全选</el-button>
          </div>
        </div>

        <el-tree
          ref="permissionTreeRef"
          :data="permissionTree"
          :props="treeProps"
          node-key="id"
          show-checkbox
          :default-checked-keys="checkedPermissions"
          :default-expand-all="false"
          class="permission-tree"
        >
          <template #default="{ node, data }">
            <div class="tree-node">
              <el-icon class="node-icon">
                <component :is="getPermissionIcon(data.type)" />
              </el-icon>
              <span class="node-label">{{ data.name }}</span>
              <el-tag v-if="data.type" size="small" class="node-type">
                {{ getPermissionTypeName(data.type) }}
              </el-tag>
            </div>
          </template>
        </el-tree>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="permissionDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="permissionLoading" @click="handleSavePermissions">
            保存权限
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted, computed } from 'vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import {
    Plus,
    Search,
    Refresh,
    View,
    Edit,
    Delete,
    Key,
    Folder,
    Document,
    Setting,
  } from '@element-plus/icons-vue'
  import { roleApi, menuApi } from '@/mock/api'
  import type { Role, Menu, PaginationParams } from '@/types'

  // 响应式数据
  const loading = ref(false)
  const submitLoading = ref(false)
  const permissionLoading = ref(false)
  const roleList = ref<Role[]>([])
  const selectedRoles = ref<Role[]>([])
  const dialogVisible = ref(false)
  const permissionDialogVisible = ref(false)
  const dialogMode = ref<'add' | 'edit' | 'view'>('add')
  const roleFormRef = ref<FormInstance>()
  const permissionTreeRef = ref()
  const currentRole = ref<Role | null>(null)
  const permissionTree = ref<Menu[]>([])
  const checkedPermissions = ref<string[]>([])

  // 搜索表单
  const searchForm = reactive({
    name: '',
    code: '',
    status: null as boolean | null,
  })

  // 分页参数
  const pagination = reactive({
    page: 1,
    pageSize: 10,
    total: 0,
  })

  // 角色表单
  const roleForm = reactive<Partial<Role & { code: string }>>({
    id: '',
    name: '',
    code: '',
    description: '',
    permissions: [],
    is_active: true,
  })

  // 树形控件属性
  const treeProps = {
    children: 'children',
    label: 'name',
  }

  // 表单验证规则
  const roleRules: FormRules = {
    name: [
      { required: true, message: '请输入角色名称', trigger: 'blur' },
      { min: 2, max: 20, message: '角色名称长度在 2 到 20 个字符', trigger: 'blur' },
    ],
    code: [
      { required: true, message: '请输入角色代码', trigger: 'blur' },
      {
        pattern: /^[a-zA-Z_][a-zA-Z0-9_]*$/,
        message: '角色代码只能包含字母、数字和下划线，且以字母或下划线开头',
        trigger: 'blur',
      },
    ],
    description: [{ max: 200, message: '描述不能超过200个字符', trigger: 'blur' }],
  }

  // 计算属性
  const dialogTitle = computed(() => {
    const titleMap = {
      add: '添加角色',
      edit: '编辑角色',
      view: '查看角色',
    }
    return titleMap[dialogMode.value]
  })

  // 获取权限图标
  const getPermissionIcon = (type: string) => {
    const iconMap: Record<string, any> = {
      menu: Folder,
      button: Document,
      api: Setting,
    }
    return iconMap[type] || Document
  }

  // 获取权限类型名称
  const getPermissionTypeName = (type: string) => {
    const typeMap: Record<string, string> = {
      menu: '菜单',
      button: '按钮',
      api: '接口',
    }
    return typeMap[type] || type
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('zh-CN')
  }

  // 加载角色列表
  const loadRoles = async () => {
    try {
      loading.value = true

      const params: PaginationParams & typeof searchForm = {
        page: pagination.page,
        pageSize: pagination.pageSize,
        ...searchForm,
      }

      const response = await roleApi.getRoles(params)

      if (response.code === 200) {
        roleList.value = response.data.roles
        pagination.total = response.data.total
      }
    } catch (error) {
      console.error('加载角色列表失败:', error)
      ElMessage.error('加载角色列表失败')
    } finally {
      loading.value = false
    }
  }

  // 加载权限树
  const loadPermissionTree = async () => {
    try {
      const response = await menuApi.getMenus()

      if (response.code === 200) {
        permissionTree.value = response.data
      }
    } catch (error) {
      console.error('加载权限树失败:', error)
      ElMessage.error('加载权限树失败')
    }
  }

  // 搜索
  const handleSearch = () => {
    pagination.page = 1
    loadRoles()
  }

  // 重置搜索
  const handleReset = () => {
    Object.assign(searchForm, {
      name: '',
      code: '',
      status: null,
    })
    pagination.page = 1
    loadRoles()
  }

  // 分页处理
  const handleSizeChange = (size: number) => {
    pagination.pageSize = size
    pagination.page = 1
    loadRoles()
  }

  const handleCurrentChange = (page: number) => {
    pagination.page = page
    loadRoles()
  }

  // 选择变化
  const handleSelectionChange = (selection: Role[]) => {
    selectedRoles.value = selection
  }

  // 状态变化
  const handleStatusChange = async (role: Role) => {
    try {
      const response = await roleApi.updateRole(role.id, {
        is_active: role.is_active,
      })

      if (response.code === 200) {
        ElMessage.success(`角色已${role.is_active ? '启用' : '禁用'}`)
      }
    } catch (error) {
      console.error('更新角色状态失败:', error)
      ElMessage.error('更新角色状态失败')
      // 恢复原状态
      role.is_active = !role.is_active
    }
  }

  // 重置表单
  const resetForm = () => {
    Object.assign(roleForm, {
      id: '',
      name: '',
      code: '',
      description: '',
      permissions: [],
      is_active: true,
    })
    roleFormRef.value?.clearValidate()
  }

  // 添加角色
  const handleAdd = () => {
    resetForm()
    dialogMode.value = 'add'
    dialogVisible.value = true
  }

  // 查看角色
  const handleView = (role: Role) => {
    Object.assign(roleForm, role)
    dialogMode.value = 'view'
    dialogVisible.value = true
  }

  // 编辑角色
  const handleEdit = (role: Role) => {
    Object.assign(roleForm, role)
    dialogMode.value = 'edit'
    dialogVisible.value = true
  }

  // 权限分配
  const handlePermissions = async (role: Role) => {
    currentRole.value = role
    checkedPermissions.value = role.permissions || []

    if (permissionTree.value.length === 0) {
      await loadPermissionTree()
    }

    permissionDialogVisible.value = true
  }

  // 删除角色
  const handleDelete = async (role: Role) => {
    try {
      await ElMessageBox.confirm(`确定要删除角色 "${role.name}" 吗？`, '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      // 模拟删除角色
      const response = { code: 200, message: '删除成功' }

      if (response.code === 200) {
        ElMessage.success('删除成功')
        loadRoles()
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除角色失败:', error)
        ElMessage.error('删除角色失败')
      }
    }
  }

  // 批量删除
  const handleBatchDelete = async () => {
    try {
      await ElMessageBox.confirm(
        `确定要删除选中的 ${selectedRoles.value.length} 个角色吗？`,
        '确认批量删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      const ids = selectedRoles.value.map(role => role.id)

      for (const id of ids) {
        // 模拟批量删除角色
      }

      ElMessage.success('批量删除成功')
      selectedRoles.value = []
      loadRoles()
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
        `确定要禁用选中的 ${selectedRoles.value.length} 个角色吗？`,
        '确认批量禁用',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      for (const role of selectedRoles.value) {
        await roleApi.updateRole(role.id, { is_active: false })
      }

      ElMessage.success('批量禁用成功')
      selectedRoles.value = []
      loadRoles()
    } catch (error) {
      if (error !== 'cancel') {
        console.error('批量禁用失败:', error)
        ElMessage.error('批量禁用失败')
      }
    }
  }

  // 权限树操作
  const expandAll = () => {
    const tree = permissionTreeRef.value
    if (tree) {
      const expandKeys = getAllNodeKeys(permissionTree.value)
      tree.setExpandedKeys(expandKeys)
    }
  }

  const collapseAll = () => {
    const tree = permissionTreeRef.value
    if (tree) {
      tree.setExpandedKeys([])
    }
  }

  const checkAll = () => {
    const tree = permissionTreeRef.value
    if (tree) {
      const allKeys = getAllNodeKeys(permissionTree.value)
      tree.setCheckedKeys(allKeys)
    }
  }

  const uncheckAll = () => {
    const tree = permissionTreeRef.value
    if (tree) {
      tree.setCheckedKeys([])
    }
  }

  // 获取所有节点的key
  const getAllNodeKeys = (nodes: Menu[]): string[] => {
    const keys: string[] = []

    const traverse = (nodeList: Menu[]) => {
      nodeList.forEach(node => {
        keys.push(node.id)
        if (node.children && node.children.length > 0) {
          traverse(node.children)
        }
      })
    }

    traverse(nodes)
    return keys
  }

  // 保存权限
  const handleSavePermissions = async () => {
    if (!currentRole.value) return

    try {
      permissionLoading.value = true

      const tree = permissionTreeRef.value
      const checkedKeys = tree.getCheckedKeys()
      const halfCheckedKeys = tree.getHalfCheckedKeys()
      const allPermissions = [...checkedKeys, ...halfCheckedKeys]

      const response = await roleApi.updateRole(currentRole.value.id, {
        permissions: allPermissions,
      })

      if (response.code === 200) {
        ElMessage.success('权限保存成功')
        permissionDialogVisible.value = false
        loadRoles()
      }
    } catch (error) {
      console.error('保存权限失败:', error)
      ElMessage.error('保存权限失败')
    } finally {
      permissionLoading.value = false
    }
  }

  // 提交表单
  const handleSubmit = async () => {
    if (!roleFormRef.value) return

    try {
      const valid = await roleFormRef.value.validate()
      if (!valid) return

      submitLoading.value = true

      let response
      if (dialogMode.value === 'add') {
        // 模拟创建角色
        response = { code: 200, message: '创建成功', data: roleForm }
      } else {
        response = await roleApi.updateRole(roleForm.id!, roleForm)
      }

      if (response.code === 200) {
        ElMessage.success(`${dialogMode.value === 'add' ? '添加' : '更新'}成功`)
        dialogVisible.value = false
        loadRoles()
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
    loadRoles()
  })
</script>

<style scoped>
  .roles-container {
    padding: 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    min-height: 100vh;
    position: relative;
  }

  .roles-container::before {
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

  .role-form {
    padding: 0 24px;
  }

  .dialog-footer {
    text-align: right;
    padding: 20px 24px;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.9) 0%, rgba(241, 245, 249, 0.9) 100%);
    border-top: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: 0 0 var(--border-radius-lg) var(--border-radius-lg);
  }

  .permission-content {
    max-height: 500px;
    overflow-y: auto;
    padding: 8px;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.5) 0%, rgba(255, 255, 255, 0.5) 100%);
    border-radius: var(--border-radius-lg);
  }

  .permission-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
    padding: 20px 24px 16px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 250, 252, 0.9) 100%);
    border: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: var(--border-radius-lg) var(--border-radius-lg) 0 0;
    position: relative;
  }

  .permission-header::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 24px;
    right: 24px;
    height: 2px;
    background: var(--gradient-primary);
    border-radius: var(--border-radius-full);
  }

  .permission-header h4 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    background: var(--gradient-primary);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .permission-actions {
    display: flex;
    gap: 12px;
  }

  .permission-tree {
    border: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: var(--border-radius-lg);
    padding: 16px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 250, 252, 0.9) 100%);
    backdrop-filter: blur(8px);
    box-shadow: var(--shadow-sm);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .permission-tree:hover {
    box-shadow: var(--shadow-md);
    transform: translateY(-1px);
  }

  .tree-node {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    padding: 8px 12px;
    border-radius: var(--border-radius-md);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .tree-node:hover {
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(147, 51, 234, 0.05) 100%);
    transform: translateX(4px);
  }

  .node-icon {
    color: var(--text-secondary);
    transition: color var(--transition-duration) var(--transition-timing);
  }

  .tree-node:hover .node-icon {
    color: var(--color-primary);
  }

  .node-label {
    flex: 1;
    font-weight: 500;
    color: var(--text-primary);
  }

  .node-type {
    margin-left: auto;
    font-size: 12px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: var(--border-radius-full);
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(147, 51, 234, 0.1) 100%);
    color: var(--color-primary);
    border: 1px solid rgba(59, 130, 246, 0.2);
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .roles-container {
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

    .permission-header {
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
    }

    .permission-actions {
      justify-content: center;
      flex-wrap: wrap;
    }
  }
</style>
