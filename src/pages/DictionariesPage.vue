<template>
  <div class="dictionaries-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">字典管理</h2>
        <p class="page-description">管理系统字典类型和字典项，用于下拉选择和数据映射</p>
      </div>
      <div class="header-right">
        <el-button type="primary" :icon="Plus" @click="handleAdd">新增字典</el-button>
        <el-button :icon="Refresh" @click="loadDictionaries">刷新</el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-card">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="字典名称">
          <el-input
            v-model="searchForm.name"
            placeholder="请输入字典名称"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="字典编码">
          <el-input
            v-model="searchForm.code"
            placeholder="请输入字典编码"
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
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 字典列表 -->
    <div class="table-card">
      <el-table
        v-loading="loading"
        :data="dictionaryList"
        stripe
        style="width: 100%"
        row-key="id"
        :expand-row-keys="expandedRows"
        @expand-change="handleExpandChange"
      >
        <el-table-column type="expand">
          <template #default="{ row }">
            <div class="expand-content">
              <div class="expand-header">
                <h4>字典项列表</h4>
                <el-button type="primary" size="small" :icon="Plus" @click="handleAddItem(row)">
                  新增字典项
                </el-button>
              </div>

              <el-table :data="row.items || []" size="small" style="width: 100%">
                <el-table-column prop="label" label="标签" width="150" />
                <el-table-column prop="value" label="值" width="150" />
                <el-table-column prop="sort_order" label="排序" width="100" />
                <el-table-column prop="status" label="状态" width="100">
                  <template #default="{ row: item }">
                    <el-tag :type="item.status === 'active' ? 'success' : 'danger'" size="small">
                      {{ item.status === 'active' ? '启用' : '禁用' }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column
                  prop="description"
                  label="描述"
                  min-width="200"
                  show-overflow-tooltip
                />
                <el-table-column label="操作" width="150">
                  <template #default="{ row: item }">
                    <el-button
                      type="primary"
                      size="small"
                      :icon="Edit"
                      @click="handleEditItem(row, item)"
                    >
                      编辑
                    </el-button>
                    <el-button
                      type="danger"
                      size="small"
                      :icon="Delete"
                      @click="handleDeleteItem(row, item)"
                    >
                      删除
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="name" label="字典名称" width="200" />

        <el-table-column prop="code" label="字典编码" width="200" />

        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />

        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" :icon="Edit" @click="handleEdit(row)">
              编辑
            </el-button>
            <el-button type="danger" size="small" :icon="Delete" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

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
    </div>

    <!-- 字典表单对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑字典' : '新增字典'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="字典名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入字典名称" />
        </el-form-item>

        <el-form-item label="字典编码" prop="code">
          <el-input v-model="formData.code" placeholder="请输入字典编码" :disabled="isEdit" />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio label="active">启用</el-radio>
            <el-radio label="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入字典描述"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit" :loading="submitting">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 字典项表单对话框 -->
    <el-dialog
      v-model="itemDialogVisible"
      :title="isEditItem ? '编辑字典项' : '新增字典项'"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form ref="itemFormRef" :model="itemFormData" :rules="itemFormRules" label-width="80px">
        <el-form-item label="标签" prop="label">
          <el-input v-model="itemFormData.label" placeholder="请输入标签" />
        </el-form-item>

        <el-form-item label="值" prop="value">
          <el-input v-model="itemFormData.value" placeholder="请输入值" />
        </el-form-item>

        <el-form-item label="排序" prop="sort_order">
          <el-input-number
            v-model="itemFormData.sort_order"
            :min="0"
            :max="9999"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="itemFormData.status">
            <el-radio label="active">启用</el-radio>
            <el-radio label="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="itemFormData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入描述"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="itemDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleItemSubmit" :loading="submitting">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Search, Refresh, Plus, Edit, Delete } from '@element-plus/icons-vue'
  import { dictionaryApi } from '@/mock/api'
  import type { Dictionary, DictionaryItem, PaginationParams } from '@/types'

  // 响应式数据
  const loading = ref(false)
  const submitting = ref(false)
  const dictionaryList = ref<Dictionary[]>([])
  const dialogVisible = ref(false)
  const itemDialogVisible = ref(false)
  const isEdit = ref(false)
  const isEditItem = ref(false)
  const expandedRows = ref<string[]>([])
  const currentDictionary = ref<Dictionary | null>(null)
  const currentItem = ref<DictionaryItem | null>(null)
  const formRef = ref()
  const itemFormRef = ref()

  // 搜索表单
  const searchForm = reactive({
    name: '',
    code: '',
    status: '',
  })

  // 分页参数
  const pagination = reactive({
    page: 1,
    pageSize: 20,
    total: 0,
  })

  // 字典表单数据
  const formData = reactive({
    id: '',
    name: '',
    code: '',
    status: 'active',
    description: '',
  })

  // 字典项表单数据
  const itemFormData = reactive({
    id: '',
    label: '',
    value: '',
    sort_order: 0,
    status: 'active',
    description: '',
  })

  // 表单验证规则
  const formRules = {
    name: [{ required: true, message: '请输入字典名称', trigger: 'blur' }],
    code: [
      { required: true, message: '请输入字典编码', trigger: 'blur' },
      {
        pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
        message: '编码必须以字母开头，只能包含字母、数字和下划线',
        trigger: 'blur',
      },
    ],
    status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  }

  const itemFormRules = {
    label: [{ required: true, message: '请输入标签', trigger: 'blur' }],
    value: [{ required: true, message: '请输入值', trigger: 'blur' }],
    sort_order: [{ required: true, message: '请输入排序', trigger: 'blur' }],
    status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('zh-CN')
  }

  // 加载字典列表
  const loadDictionaries = async () => {
    try {
      loading.value = true

      const params: PaginationParams & typeof searchForm = {
        page: pagination.page,
        pageSize: pagination.pageSize,
        ...searchForm,
      }

      const response = await dictionaryApi.getDictionaries(params)

      if (response.code === 200) {
        dictionaryList.value = response.data.dictionaries
        pagination.total = response.data.total
      }
    } catch (error) {
      console.error('加载字典列表失败:', error)
      ElMessage.error('加载字典列表失败')
    } finally {
      loading.value = false
    }
  }

  // 搜索
  const handleSearch = () => {
    pagination.page = 1
    loadDictionaries()
  }

  // 重置搜索
  const handleReset = () => {
    Object.assign(searchForm, {
      name: '',
      code: '',
      status: '',
    })
    pagination.page = 1
    loadDictionaries()
  }

  // 分页处理
  const handleSizeChange = (size: number) => {
    pagination.pageSize = size
    pagination.page = 1
    loadDictionaries()
  }

  const handleCurrentChange = (page: number) => {
    pagination.page = page
    loadDictionaries()
  }

  // 展开行处理
  const handleExpandChange = async (row: Dictionary, expanded: boolean) => {
    if (expanded) {
      // 加载字典项
      try {
        const response = await dictionaryApi.getDictionaryItems(row.id)
        if (response.code === 200) {
          row.items = response.data
          expandedRows.value.push(row.id)
        }
      } catch (error) {
        console.error('加载字典项失败:', error)
        ElMessage.error('加载字典项失败')
      }
    } else {
      const index = expandedRows.value.indexOf(row.id)
      if (index > -1) {
        expandedRows.value.splice(index, 1)
      }
    }
  }

  // 新增字典
  const handleAdd = () => {
    isEdit.value = false
    Object.assign(formData, {
      id: '',
      name: '',
      code: '',
      status: 'active',
      description: '',
    })
    dialogVisible.value = true
  }

  // 编辑字典
  const handleEdit = (dictionary: Dictionary) => {
    isEdit.value = true
    Object.assign(formData, {
      id: dictionary.id,
      name: dictionary.name,
      code: dictionary.code,
      status: (dictionary as any).status,
      description: dictionary.description,
    })
    dialogVisible.value = true
  }

  // 删除字典
  const handleDelete = async (dictionary: Dictionary) => {
    try {
      await ElMessageBox.confirm(
        `确定要删除字典 "${dictionary.name}" 吗？删除后相关字典项也会被删除！`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      const response = await dictionaryApi.deleteDictionary(dictionary.id)

      if (response.code === 200) {
        ElMessage.success('删除成功')
        loadDictionaries()
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除字典失败:', error)
        ElMessage.error('删除失败')
      }
    }
  }

  // 提交字典表单
  const handleSubmit = async () => {
    try {
      await formRef.value?.validate()

      submitting.value = true

      let response
      if (isEdit.value) {
        response = await dictionaryApi.updateDictionary(formData.id, formData)
      } else {
        response = await dictionaryApi.createDictionary(formData)
      }

      if (response.code === 200) {
        ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
        dialogVisible.value = false
        loadDictionaries()
      }
    } catch (error) {
      console.error('提交字典失败:', error)
      ElMessage.error('操作失败')
    } finally {
      submitting.value = false
    }
  }

  // 新增字典项
  const handleAddItem = (dictionary: Dictionary) => {
    currentDictionary.value = dictionary
    isEditItem.value = false
    Object.assign(itemFormData, {
      id: '',
      label: '',
      value: '',
      sort_order: 0,
      status: 'active',
      description: '',
    })
    itemDialogVisible.value = true
  }

  // 编辑字典项
  const handleEditItem = (dictionary: Dictionary, item: DictionaryItem) => {
    currentDictionary.value = dictionary
    currentItem.value = item
    isEditItem.value = true
    Object.assign(itemFormData, {
      id: item.id,
      label: item.label,
      value: item.value,
      sort_order: item.sort_order,
      status: (item as any).status,
      description: (item as any).description,
    })
    itemDialogVisible.value = true
  }

  // 删除字典项
  const handleDeleteItem = async (dictionary: Dictionary, item: DictionaryItem) => {
    try {
      await ElMessageBox.confirm(`确定要删除字典项 "${item.label}" 吗？`, '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = await dictionaryApi.deleteDictionaryItem(dictionary.id, item.id)

      if (response.code === 200) {
        ElMessage.success('删除成功')
        // 重新加载字典项
        const itemsResponse = await dictionaryApi.getDictionaryItems(dictionary.id)
        if (itemsResponse.code === 200) {
          dictionary.items = itemsResponse.data
        }
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除字典项失败:', error)
        ElMessage.error('删除失败')
      }
    }
  }

  // 提交字典项表单
  const handleItemSubmit = async () => {
    try {
      await itemFormRef.value?.validate()

      if (!currentDictionary.value) return

      submitting.value = true

      let response
      if (isEditItem.value) {
        response = await dictionaryApi.updateDictionaryItem(itemFormData.id, itemFormData)
      } else {
        response = await dictionaryApi.createDictionaryItem(itemFormData)
      }

      if (response.code === 200) {
        ElMessage.success(isEditItem.value ? '更新成功' : '创建成功')
        itemDialogVisible.value = false

        // 重新加载字典项
        const itemsResponse = await dictionaryApi.getDictionaryItems(currentDictionary.value.id)
        if (itemsResponse.code === 200) {
          currentDictionary.value.items = itemsResponse.data
        }
      }
    } catch (error) {
      console.error('提交字典项失败:', error)
      ElMessage.error('操作失败')
    } finally {
      submitting.value = false
    }
  }

  // 组件挂载时加载数据
  onMounted(() => {
    loadDictionaries()
  })
</script>

<style scoped>
  .dictionaries-container {
    padding: 20px;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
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
    margin-left: 20px;
    display: flex;
    gap: 12px;
  }

  .search-card {
    margin-bottom: 20px;
  }

  .search-form {
    margin-bottom: 0;
  }

  .table-card {
    border-radius: 8px;
  }

  .expand-content {
    padding: 20px;
    background-color: #f8f9fa;
    border-radius: 4px;
    margin: 10px 0;
  }

  .expand-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .expand-header h4 {
    margin: 0;
    color: #303133;
    font-size: 16px;
    font-weight: 600;
  }

  .pagination-wrapper {
    display: flex;
    justify-content: center;
    margin-top: 20px;
  }

  .dialog-footer {
    text-align: right;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .dictionaries-container {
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

    .expand-header {
      flex-direction: column;
      gap: 12px;
      align-items: stretch;
    }

    .expand-content {
      padding: 15px;
    }
  }
</style>
