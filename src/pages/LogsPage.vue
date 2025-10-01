<template>
  <div class="logs-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">日志管理</h2>
        <p class="page-description">查看系统操作日志，包括用户操作记录和系统事件</p>
      </div>
      <div class="header-right">
        <el-button class="action-button" :icon="Refresh" @click="loadLogs">刷新</el-button>
        <el-button class="action-button" type="danger" :icon="Delete" @click="handleClearLogs">
          清空日志
        </el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-card">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="操作用户">
          <el-input
            v-model="searchForm.user_name"
            placeholder="请输入用户名"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="操作类型">
          <el-select
            v-model="searchForm.action"
            placeholder="请选择操作类型"
            clearable
            style="width: 150px"
          >
            <el-option label="登录" value="login" />
            <el-option label="登出" value="logout" />
            <el-option label="创建" value="create" />
            <el-option label="更新" value="update" />
            <el-option label="删除" value="delete" />
            <el-option label="查看" value="view" />
          </el-select>
        </el-form-item>
        <el-form-item label="模块">
          <el-select
            v-model="searchForm.module"
            placeholder="请选择模块"
            clearable
            style="width: 150px"
          >
            <el-option label="用户管理" value="users" />
            <el-option label="角色管理" value="roles" />
            <el-option label="菜单管理" value="menus" />
            <el-option label="系统设置" value="settings" />
            <el-option label="认证" value="auth" />
          </el-select>
        </el-form-item>
        <el-form-item label="IP地址">
          <el-input
            v-model="searchForm.ip_address"
            placeholder="请输入IP地址"
            clearable
            style="width: 150px"
          />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="searchForm.dateRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 350px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 日志列表 -->
    <div class="table-card">
      <el-table
        v-loading="loading"
        :data="logList"
        stripe
        style="width: 100%"
        @row-click="handleRowClick"
      >
        <el-table-column prop="user_name" label="操作用户" width="120" />

        <el-table-column prop="action" label="操作类型" width="100">
          <template #default="{ row }">
            <el-tag class="status-tag" :type="getActionTypeColor(row.action)" size="small">
              {{ getActionTypeName(row.action) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="module" label="模块" width="120">
          <template #default="{ row }">
            <el-tag class="status-tag" type="info" size="small">
              {{ getModuleName(row.module) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column
          prop="description"
          label="操作描述"
          min-width="200"
          show-overflow-tooltip
        />

        <el-table-column prop="ip_address" label="IP地址" width="140" />

        <el-table-column prop="user_agent" label="用户代理" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="user-agent">
              <el-icon class="browser-icon">
                <Monitor />
              </el-icon>
              <span>{{ getBrowserInfo(row.user_agent) }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag
              class="status-tag"
              :type="row.status === 'success' ? 'success' : 'danger'"
              size="small"
            >
              {{ row.status === 'success' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="操作时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              class="action-button"
              type="primary"
              size="small"
              :icon="View"
              @click.stop="handleView(row)"
            >
              详情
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

    <!-- 日志详情对话框 -->
    <el-dialog v-model="dialogVisible" title="日志详情" width="800px" :close-on-click-modal="false">
      <div class="log-detail" v-if="currentLog">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="操作用户">
            <el-tag type="primary">{{ currentLog.user_name }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="操作类型">
            <el-tag :type="getActionTypeColor((currentLog as any).action)">
              {{ getActionTypeName((currentLog as any).action) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="模块">
            <el-tag type="info">{{ getModuleName(currentLog.module) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="(currentLog as any).status === 'success' ? 'success' : 'danger'">
              {{ (currentLog as any).status === 'success' ? '成功' : '失败' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="IP地址">
            {{ currentLog.ip_address }}
          </el-descriptions-item>
          <el-descriptions-item label="操作时间">
            {{ formatDate(currentLog.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="操作描述" :span="2">
            {{ currentLog.description }}
          </el-descriptions-item>
          <el-descriptions-item label="用户代理" :span="2">
            {{ (currentLog as any).user_agent }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="detail-section" v-if="(currentLog as any).details">
          <h4>详细信息</h4>
          <el-input
            v-model="(currentLog as any).details"
            type="textarea"
            :rows="8"
            readonly
            class="details-textarea"
          />
        </div>

        <div class="detail-section" v-if="(currentLog as any).error_message">
          <h4>错误信息</h4>
          <el-alert type="error" :title="(currentLog as any).error_message" :closable="false" />
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Search, Refresh, View, Delete, Monitor } from '@element-plus/icons-vue'
  import { logApi } from '@/mock/api'
  import type { OperationLog, PaginationParams } from '@/types'

  // 响应式数据
  const loading = ref(false)
  const logList = ref<OperationLog[]>([])
  const dialogVisible = ref(false)
  const currentLog = ref<OperationLog | null>(null)

  // 搜索表单
  const searchForm = reactive({
    user_name: '',
    action: '',
    module: '',
    ip_address: '',
    dateRange: null as [string, string] | null,
  })

  // 分页参数
  const pagination = reactive({
    page: 1,
    pageSize: 10,
    total: 0,
  })

  // 获取操作类型颜色
  const getActionTypeColor = (action: string) => {
    const colorMap: Record<string, string> = {
      login: 'success',
      logout: 'info',
      create: 'primary',
      update: 'warning',
      delete: 'danger',
      view: 'info',
    }
    return colorMap[action] || 'info'
  }

  // 获取操作类型名称
  const getActionTypeName = (action: string) => {
    const nameMap: Record<string, string> = {
      login: '登录',
      logout: '登出',
      create: '创建',
      update: '更新',
      delete: '删除',
      view: '查看',
    }
    return nameMap[action] || action
  }

  // 获取模块名称
  const getModuleName = (module: string) => {
    const nameMap: Record<string, string> = {
      users: '用户管理',
      roles: '角色管理',
      menus: '菜单管理',
      settings: '系统设置',
      auth: '认证',
    }
    return nameMap[module] || module
  }

  // 获取浏览器信息
  const getBrowserInfo = (userAgent: string) => {
    if (!userAgent) return '未知'

    if (userAgent.includes('Chrome')) return 'Chrome'
    if (userAgent.includes('Firefox')) return 'Firefox'
    if (userAgent.includes('Safari')) return 'Safari'
    if (userAgent.includes('Edge')) return 'Edge'

    return '其他浏览器'
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('zh-CN')
  }

  // 加载日志列表
  const loadLogs = async () => {
    try {
      loading.value = true

      const params: PaginationParams & typeof searchForm = {
        page: pagination.page,
        pageSize: pagination.pageSize,
        ...searchForm,
      }

      // 处理日期范围
      if (searchForm.dateRange && searchForm.dateRange.length === 2) {
        const dateRange = (searchForm as any).dateRange
        if (dateRange && dateRange.length >= 2) {
          ;(params as any).start_time = dateRange[0](params as any).end_time = dateRange[1]
        }
      }

      const response = await logApi.getLogs(params)

      if (response.code === 200) {
        logList.value = response.data.logs
        pagination.total = response.data.total
      }
    } catch (error) {
      console.error('加载日志列表失败:', error)
      ElMessage.error('加载日志列表失败')
    } finally {
      loading.value = false
    }
  }

  // 搜索
  const handleSearch = () => {
    pagination.page = 1
    loadLogs()
  }

  // 重置搜索
  const handleReset = () => {
    Object.assign(searchForm, {
      user_name: '',
      action: '',
      module: '',
      ip_address: '',
      dateRange: null,
    })
    pagination.page = 1
    loadLogs()
  }

  // 分页处理
  const handleSizeChange = (size: number) => {
    pagination.pageSize = size
    pagination.page = 1
    loadLogs()
  }

  const handleCurrentChange = (page: number) => {
    pagination.page = page
    loadLogs()
  }

  // 行点击
  const handleRowClick = (row: OperationLog) => {
    handleView(row)
  }

  // 查看详情
  const handleView = (log: OperationLog) => {
    currentLog.value = log
    dialogVisible.value = true
  }

  // 清空日志
  const handleClearLogs = async () => {
    try {
      await ElMessageBox.confirm('确定要清空所有日志吗？此操作不可恢复！', '确认清空', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = { code: 200, message: '清空成功', data: null }

      if (response.code === 200) {
        ElMessage.success('日志清空成功')
        loadLogs()
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('清空日志失败:', error)
        ElMessage.error('清空日志失败')
      }
    }
  }

  // 组件挂载时加载数据
  onMounted(() => {
    loadLogs()
  })
</script>

<style scoped>
  .logs-container {
    padding: 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    min-height: 100vh;
    position: relative;
  }

  .logs-container::before {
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
    display: flex;
    gap: 16px;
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

  .user-agent {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(255, 255, 255, 0.8) 100%);
    border: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: var(--border-radius-md);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .user-agent:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-sm);
  }

  .browser-icon {
    color: var(--text-secondary);
    font-size: 16px;
    transition: color var(--transition-duration) var(--transition-timing);
  }

  .user-agent:hover .browser-icon {
    color: var(--color-primary);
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

  .log-detail {
    padding: 0 24px;
  }

  .detail-section {
    margin-top: 32px;
    padding: 20px;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.9) 0%, rgba(255, 255, 255, 0.9) 100%);
    border: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: var(--border-radius-lg);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .detail-section:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-sm);
  }

  .detail-section h4 {
    margin: 0 0 16px 0;
    font-size: 18px;
    font-weight: 700;
    background: var(--gradient-primary);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .details-textarea {
    font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Roboto Mono', 'Courier New', monospace;
    font-size: 13px;
    line-height: 1.6;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.9) 0%, rgba(255, 255, 255, 0.9) 100%);
    border: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: var(--border-radius-md);
  }

  .dialog-footer {
    text-align: right;
    padding: 20px 24px;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.9) 0%, rgba(241, 245, 249, 0.9) 100%);
    border-top: 1px solid rgba(226, 232, 240, 0.5);
    border-radius: 0 0 var(--border-radius-lg) var(--border-radius-lg);
  }

  /* 表格行悬停效果 */
  :deep(.el-table__row) {
    cursor: pointer;
  }

  :deep(.el-table__row:hover) {
    background-color: #f5f7fa;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .logs-container {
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

    .log-detail {
      padding: 0 10px;
    }
  }
</style>
