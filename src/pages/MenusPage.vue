<template>
  <div class="menus-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">菜单管理</h2>
        <p class="page-description">管理系统菜单结构，包括菜单的创建、编辑、删除和排序</p>
      </div>
      <div class="header-right">
        <el-button class="action-button" type="primary" :icon="Plus" @click="handleAdd">
          添加菜单
        </el-button>
        <el-button class="action-button" :icon="Refresh" @click="loadMenus">刷新</el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-card">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="菜单名称">
          <el-input
            v-model="searchForm.name"
            placeholder="请输入菜单名称"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="菜单类型">
          <el-select
            v-model="searchForm.type"
            placeholder="请选择类型"
            clearable
            style="width: 120px"
          >
            <el-option label="目录" value="directory" />
            <el-option label="菜单" value="menu" />
            <el-option label="按钮" value="button" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="searchForm.is_active"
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

    <!-- 菜单树形表格 -->
    <div class="table-card">
      <el-table
        v-loading="loading"
        :data="filteredMenuList"
        row-key="id"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        :default-expand-all="false"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="name" label="菜单名称" min-width="200">
          <template #default="{ row }">
            <div class="menu-name">
              <el-icon class="menu-icon">
                <component :is="getMenuIcon(row.icon)" />
              </el-icon>
              <span>{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag class="status-tag" :type="getMenuTypeColor(row.type)" size="small">
              {{ getMenuTypeName(row.type) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="path" label="路由路径" min-width="150" show-overflow-tooltip />

        <el-table-column prop="component" label="组件路径" min-width="150" show-overflow-tooltip />

        <el-table-column prop="permission" label="权限标识" min-width="120" show-overflow-tooltip />

        <el-table-column prop="sort_order" label="排序" width="80" />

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

        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button
              class="action-button"
              type="primary"
              size="small"
              :icon="View"
              @click="handleView(row)"
            >
              查看
            </el-button>
            <el-button
              class="action-button"
              type="success"
              size="small"
              :icon="Plus"
              @click="handleAddChild(row)"
              v-if="row.type !== 'button'"
            >
              添加子菜单
            </el-button>
            <el-button
              class="action-button"
              type="warning"
              size="small"
              :icon="Edit"
              @click="handleEdit(row)"
            >
              编辑
            </el-button>
            <el-button
              class="action-button"
              type="danger"
              size="small"
              :icon="Delete"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 菜单详情/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="700px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="menuFormRef"
        :model="menuForm"
        :rules="menuRules"
        label-width="100px"
        class="menu-form"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="菜单名称" prop="name">
              <el-input
                v-model="menuForm.name"
                placeholder="请输入菜单名称"
                :disabled="dialogMode === 'view'"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="菜单类型" prop="type">
              <el-select
                v-model="menuForm.type"
                placeholder="请选择菜单类型"
                :disabled="dialogMode === 'view'"
                style="width: 100%"
              >
                <el-option label="目录" value="directory" />
                <el-option label="菜单" value="menu" />
                <el-option label="按钮" value="button" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="父级菜单">
              <el-tree-select
                v-model="menuForm.parent_id"
                :data="parentMenuOptions"
                :props="{ label: 'name', value: 'id', children: 'children' }"
                placeholder="请选择父级菜单"
                :disabled="dialogMode === 'view'"
                style="width: 100%"
                clearable
                check-strictly
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort_order">
              <el-input-number
                v-model="menuForm.sort_order"
                :min="0"
                :max="9999"
                :disabled="dialogMode === 'view'"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20" v-if="menuForm.type !== 'button'">
          <el-col :span="12">
            <el-form-item label="路由路径" prop="path">
              <el-input
                v-model="menuForm.path"
                placeholder="请输入路由路径"
                :disabled="dialogMode === 'view'"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="组件路径" prop="component">
              <el-input
                v-model="menuForm.component"
                placeholder="请输入组件路径"
                :disabled="dialogMode === 'view'"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="菜单图标">
              <el-input
                v-model="menuForm.icon"
                placeholder="请输入图标名称"
                :disabled="dialogMode === 'view'"
              >
                <template #prepend>
                  <el-icon>
                    <component :is="getMenuIcon(menuForm.icon)" />
                  </el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="权限标识">
              <el-input
                v-model="menuForm.permission"
                placeholder="请输入权限标识"
                :disabled="dialogMode === 'view'"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="是否隐藏">
              <el-switch v-model="menuForm.is_hidden" :disabled="dialogMode === 'view'" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-switch v-model="menuForm.is_active" :disabled="dialogMode === 'view'" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="菜单描述">
          <el-input
            v-model="menuForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入菜单描述"
            :disabled="dialogMode === 'view'"
          />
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
  import {
    Plus,
    Search,
    Refresh,
    View,
    Edit,
    Delete,
    Folder,
    Document,
    Setting,
    Menu as MenuIcon,
    Grid,
    User,
    Lock,
    Monitor,
    Files,
    DataBoard,
  } from '@element-plus/icons-vue'
  import { menuApi } from '@/mock/api'
  import type { Menu } from '@/types'

  // 响应式数据
  const loading = ref(false)
  const submitLoading = ref(false)
  const menuList = ref<Menu[]>([])
  const dialogVisible = ref(false)
  const dialogMode = ref<'add' | 'edit' | 'view'>('add')
  const menuFormRef = ref<FormInstance>()
  const parentMenuId = ref<string | null>(null)

  // 搜索表单
  const searchForm = reactive({
    name: '',
    type: '',
    is_active: null as boolean | null,
  })

  // 菜单表单
  const menuForm = reactive<
    Partial<
      Menu & {
        type: string
        permission: string
        is_hidden: boolean
        description: string
        component: string
      }
    >
  >({
    id: '',
    name: '',
    type: 'menu',
    parent_id: null,
    path: '',
    component: '',
    icon: '',
    permission: '',
    sort_order: 0,
    is_hidden: false,
    is_active: true,
    description: '',
  })

  // 表单验证规则
  const menuRules: FormRules = {
    name: [
      { required: true, message: '请输入菜单名称', trigger: 'blur' },
      { min: 2, max: 20, message: '菜单名称长度在 2 到 20 个字符', trigger: 'blur' },
    ],
    type: [{ required: true, message: '请选择菜单类型', trigger: 'change' }],
    path: [{ required: true, message: '请输入路由路径', trigger: 'blur' }],
    sort_order: [{ required: true, message: '请输入排序值', trigger: 'blur' }],
  }

  // 计算属性
  const dialogTitle = computed(() => {
    const titleMap = {
      add: parentMenuId.value ? '添加子菜单' : '添加菜单',
      edit: '编辑菜单',
      view: '查看菜单',
    }
    return titleMap[dialogMode.value]
  })

  // 过滤后的菜单列表
  const filteredMenuList = computed(() => {
    if (!searchForm.name && !searchForm.type && searchForm.is_active === null) {
      return menuList.value
    }

    const filterMenu = (menus: Menu[]): Menu[] => {
      return menus.filter(menu => {
        const nameMatch = !searchForm.name || menu.name.includes(searchForm.name)
        const typeMatch = !searchForm.type || (menu as any).type === searchForm.type
        const statusMatch = searchForm.is_active === null || menu.is_active === searchForm.is_active

        const match = nameMatch && typeMatch && statusMatch

        if (menu.children && menu.children.length > 0) {
          menu.children = filterMenu(menu.children)
          return match || menu.children.length > 0
        }

        return match
      })
    }

    return filterMenu([...menuList.value])
  })

  // 父级菜单选项
  const parentMenuOptions = computed(() => {
    const buildOptions = (menus: Menu[], level = 0): Menu[] => {
      const options: Menu[] = []

      menus.forEach(menu => {
        if ((menu as any).type !== 'button' && (!menuForm.id || menu.id !== menuForm.id)) {
          const option = {
            ...menu,
            name: '　'.repeat(level) + menu.name,
          }
          options.push(option)

          if (menu.children && menu.children.length > 0) {
            options.push(...buildOptions(menu.children, level + 1))
          }
        }
      })

      return options
    }

    return buildOptions(menuList.value)
  })

  // 获取菜单图标
  const getMenuIcon = (iconName?: string) => {
    const iconMap: Record<string, any> = {
      Folder: Folder,
      Document: Document,
      Setting: Setting,
      Menu: MenuIcon,
      Grid: Grid,
      User: User,
      Lock: Lock,
      Monitor: Monitor,
      Files: Files,
      DataBoard: DataBoard,
    }
    return iconMap[iconName || 'Document'] || Document
  }

  // 获取菜单类型颜色
  const getMenuTypeColor = (type: string) => {
    const colorMap: Record<string, string> = {
      directory: 'info',
      menu: 'success',
      button: 'warning',
    }
    return colorMap[type] || 'info'
  }

  // 获取菜单类型名称
  const getMenuTypeName = (type: string) => {
    const nameMap: Record<string, string> = {
      directory: '目录',
      menu: '菜单',
      button: '按钮',
    }
    return nameMap[type] || type
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('zh-CN')
  }

  // 加载菜单列表
  const loadMenus = async () => {
    try {
      loading.value = true

      const response = await menuApi.getMenus()

      if (response.code === 200) {
        menuList.value = response.data
      }
    } catch (error) {
      console.error('加载菜单列表失败:', error)
      ElMessage.error('加载菜单列表失败')
    } finally {
      loading.value = false
    }
  }

  // 搜索
  const handleSearch = () => {
    // 搜索逻辑在计算属性中处理
  }

  // 重置搜索
  const handleReset = () => {
    Object.assign(searchForm, {
      name: '',
      type: '',
      is_active: null,
    })
  }

  // 状态变化
  const handleStatusChange = async (menu: Menu) => {
    try {
      const response = await menuApi.updateMenu(menu.id, {
        is_active: menu.is_active,
      })

      if (response.code === 200) {
        ElMessage.success(`菜单已${menu.is_active ? '启用' : '禁用'}`)
      }
    } catch (error) {
      console.error('更新菜单状态失败:', error)
      ElMessage.error('更新菜单状态失败')
      // 恢复原状态
      menu.is_active = !menu.is_active
    }
  }

  // 重置表单
  const resetForm = () => {
    Object.assign(menuForm, {
      id: '',
      name: '',
      type: 'menu',
      parent_id: parentMenuId.value,
      path: '',
      component: '',
      icon: '',
      permission: '',
      sort_order: 0,
      is_hidden: false,
      is_active: true,
      description: '',
    })
    menuFormRef.value?.clearValidate()
  }

  // 添加菜单
  const handleAdd = () => {
    parentMenuId.value = null
    resetForm()
    dialogMode.value = 'add'
    dialogVisible.value = true
  }

  // 添加子菜单
  const handleAddChild = (menu: Menu) => {
    parentMenuId.value = menu.id
    resetForm()
    dialogMode.value = 'add'
    dialogVisible.value = true
  }

  // 查看菜单
  const handleView = (menu: Menu) => {
    Object.assign(menuForm, menu)
    dialogMode.value = 'view'
    dialogVisible.value = true
  }

  // 编辑菜单
  const handleEdit = (menu: Menu) => {
    Object.assign(menuForm, menu)
    dialogMode.value = 'edit'
    dialogVisible.value = true
  }

  // 删除菜单
  const handleDelete = async (menu: Menu) => {
    try {
      // 检查是否有子菜单
      if (menu.children && menu.children.length > 0) {
        ElMessage.warning('该菜单下有子菜单，请先删除子菜单')
        return
      }

      await ElMessageBox.confirm(`确定要删除菜单 "${menu.name}" 吗？`, '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = await menuApi.deleteMenu(menu.id)

      if (response.code === 200) {
        ElMessage.success('删除成功')
        loadMenus()
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除菜单失败:', error)
        ElMessage.error('删除菜单失败')
      }
    }
  }

  // 提交表单
  const handleSubmit = async () => {
    if (!menuFormRef.value) return

    try {
      const valid = await menuFormRef.value.validate()
      if (!valid) return

      submitLoading.value = true

      let response
      if (dialogMode.value === 'add') {
        response = await menuApi.createMenu(menuForm as any)
      } else {
        response = await menuApi.updateMenu(menuForm.id!, menuForm)
      }

      if (response.code === 200) {
        ElMessage.success(`${dialogMode.value === 'add' ? '添加' : '更新'}成功`)
        dialogVisible.value = false
        parentMenuId.value = null
        loadMenus()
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
    loadMenus()
  })
</script>

<style scoped>
  .menus-container {
    padding: 20px;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16px;
  }

  .header-left {
    flex: 1;
  }

  .page-title {
    margin: 0 0 8px 0;
    font-size: 24px;
    font-weight: 600;
    color: #303133;
  }

  .page-description {
    margin: 0;
    color: #909399;
    font-size: 14px;
  }

  .header-right {
    margin-top: 16px;
    margin-left: 20px;
    display: flex;
    gap: 12px;
  }

  .search-card {
    margin-bottom: 12px;
  }

  .search-form {
    margin-bottom: 0;
  }

  .table-card {
    border-radius: 8px;
  }

  .menu-name {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .menu-icon {
    color: #909399;
  }

  .menu-form {
    padding: 0 20px;
  }

  .dialog-footer {
    text-align: right;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .menus-container {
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
  }
</style>
