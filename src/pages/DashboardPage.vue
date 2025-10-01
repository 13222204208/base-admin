<template>
  <div class="dashboard-container">
    <!-- 统计卡片 -->
    <div class="stats-grid">
      <el-card v-for="stat in stats" :key="stat.key" class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-icon">
            <el-icon :size="32" :color="stat.color">
              <component :is="stat.icon" />
            </el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stat.value }}</div>
            <div class="stat-label">{{ stat.label }}</div>
          </div>
          <div class="stat-trend" :class="stat.trend">
            <el-icon :size="16">
              <ArrowUp v-if="stat.trend === 'up'" />
              <ArrowDown v-if="stat.trend === 'down'" />
              <Minus v-if="stat.trend === 'stable'" />
            </el-icon>
            <span>{{ stat.change }}</span>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 图表区域 -->
    <div class="charts-grid">
      <!-- 用户增长趋势 -->
      <el-card class="chart-card" header="用户增长趋势">
        <v-chart class="chart" :option="userGrowthOption" :loading="chartsLoading" />
      </el-card>

      <!-- 角色分布 -->
      <el-card class="chart-card" header="角色分布">
        <v-chart class="chart" :option="roleDistributionOption" :loading="chartsLoading" />
      </el-card>

      <!-- 操作日志统计 -->
      <el-card class="chart-card chart-card-full" header="操作日志统计">
        <v-chart class="chart" :option="operationLogsOption" :loading="chartsLoading" />
      </el-card>
    </div>

    <!-- 快捷操作 -->
    <el-card class="quick-actions-card" header="快捷操作">
      <div class="quick-actions">
        <el-button
          v-for="action in quickActions"
          :key="action.key"
          :type="action.type"
          :icon="action.icon"
          class="action-btn"
          @click="handleQuickAction(action.key)"
        >
          {{ action.label }}
        </el-button>
      </div>
    </el-card>

    <!-- 最近活动 -->
    <el-card class="recent-activities-card" header="最近活动">
      <el-timeline>
        <el-timeline-item
          v-for="activity in recentActivities"
          :key="activity.id"
          :timestamp="formatTime(activity.created_at)"
          :type="getActivityType((activity as any).action)"
        >
          <div class="activity-content">
            <div class="activity-user">{{ activity.user_name }}</div>
            <div class="activity-action">{{ getActionText((activity as any).action) }}</div>
            <div class="activity-target">{{ (activity as any).target }}</div>
          </div>
        </el-timeline-item>
      </el-timeline>

      <div class="view-more" v-if="recentActivities.length > 0">
        <el-button type="text" @click="$router.push('/logs')">
          查看更多
          <el-icon><ArrowRight /></el-icon>
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted, computed } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import {
    User,
    UserFilled,
    Setting,
    Document,
    ArrowUp,
    ArrowDown,
    Minus,
    ArrowRight,
    Plus,
    View,
  } from '@element-plus/icons-vue'
  import VChart from 'vue-echarts'
  import { use } from 'echarts/core'
  import { CanvasRenderer } from 'echarts/renderers'
  import { LineChart, PieChart, BarChart } from 'echarts/charts'
  import {
    TitleComponent,
    TooltipComponent,
    LegendComponent,
    GridComponent,
  } from 'echarts/components'
  import { dashboardApi } from '@/mock/api'
  import type { DashboardStats, OperationLog } from '@/types'

  // 注册ECharts组件
  use([
    CanvasRenderer,
    LineChart,
    PieChart,
    BarChart,
    TitleComponent,
    TooltipComponent,
    LegendComponent,
    GridComponent,
  ])

  const router = useRouter()

  // 响应式数据
  const loading = ref(false)
  const chartsLoading = ref(false)
  const dashboardData = ref<DashboardStats | null>(null)
  const recentActivities = ref<OperationLog[]>([])

  // 统计卡片数据
  const stats = computed(() => {
    if (!dashboardData.value) return []

    return [
      {
        key: 'users',
        label: '用户总数',
        value: dashboardData.value.total_users,
        icon: User,
        color: '#409EFF',
        trend: 'up',
        change: '+12%',
      },
      {
        key: 'roles',
        label: '角色数量',
        value: dashboardData.value.total_roles,
        icon: UserFilled,
        color: '#67C23A',
        trend: 'stable',
        change: '0%',
      },
      {
        key: 'menus',
        label: '菜单数量',
        value: dashboardData.value.total_menus,
        icon: Setting,
        color: '#E6A23C',
        trend: 'up',
        change: '+5%',
      },
      {
        key: 'logs',
        label: '今日操作',
        value: (dashboardData.value as any).today_operations || 0,
        icon: Document,
        color: '#F56C6C',
        trend: 'down',
        change: '-8%',
      },
    ]
  })

  // 快捷操作
  const quickActions = [
    { key: 'add_user', label: '添加用户', type: 'primary', icon: Plus },
    { key: 'add_role', label: '添加角色', type: 'success', icon: Plus },
    { key: 'view_logs', label: '查看日志', type: 'info', icon: View },
    { key: 'system_settings', label: '系统设置', type: 'warning', icon: Setting },
  ]

  // 用户增长趋势图表配置
  const userGrowthOption = computed(() => ({
    tooltip: {
      trigger: 'axis',
    },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月'],
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        data: [120, 132, 101, 134, 90, 230],
        type: 'line',
        smooth: true,
        itemStyle: {
          color: '#409EFF',
        },
      },
    ],
  }))

  // 角色分布饼图配置
  const roleDistributionOption = computed(() => ({
    tooltip: {
      trigger: 'item',
    },
    legend: {
      orient: 'vertical',
      left: 'left',
    },
    series: [
      {
        type: 'pie',
        radius: '50%',
        data: [
          { value: 1048, name: '普通用户' },
          { value: 735, name: '部门经理' },
          { value: 580, name: '超级管理员' },
        ],
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      },
    ],
  }))

  // 操作日志统计柱状图配置
  const operationLogsOption = computed(() => ({
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      data: ['登录', '创建', '更新', '删除'],
    },
    xAxis: {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        name: '登录',
        type: 'bar',
        data: [120, 132, 101, 134, 90, 230, 210],
      },
      {
        name: '创建',
        type: 'bar',
        data: [220, 182, 191, 234, 290, 330, 310],
      },
      {
        name: '更新',
        type: 'bar',
        data: [150, 232, 201, 154, 190, 330, 410],
      },
      {
        name: '删除',
        type: 'bar',
        data: [320, 332, 301, 334, 390, 330, 320],
      },
    ],
  }))

  // 获取活动类型
  const getActivityType = (action: string) => {
    const typeMap: Record<string, string> = {
      login: 'primary',
      create: 'success',
      update: 'warning',
      delete: 'danger',
    }
    return typeMap[action] || 'info'
  }

  // 获取操作文本
  const getActionText = (action: string) => {
    const actionMap: Record<string, string> = {
      login: '登录了系统',
      create: '创建了',
      update: '更新了',
      delete: '删除了',
    }
    return actionMap[action] || action
  }

  // 格式化时间
  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60000) {
      return '刚刚'
    } else if (diff < 3600000) {
      return `${Math.floor(diff / 60000)}分钟前`
    } else if (diff < 86400000) {
      return `${Math.floor(diff / 3600000)}小时前`
    } else {
      return date.toLocaleDateString('zh-CN')
    }
  }

  // 处理快捷操作
  const handleQuickAction = (key: string) => {
    switch (key) {
      case 'add_user':
        router.push('/users')
        break
      case 'add_role':
        router.push('/roles')
        break
      case 'view_logs':
        router.push('/logs')
        break
      case 'system_settings':
        router.push('/settings')
        break
      default:
        ElMessage.info('功能开发中...')
    }
  }

  // 加载仪表板数据
  const loadDashboardData = async () => {
    try {
      loading.value = true
      chartsLoading.value = true

      const statsResponse = await dashboardApi.getStats()

      if (statsResponse.code === 200) {
        dashboardData.value = statsResponse.data
      }

      // 使用statsResponse中的recent_logs数据
      if (statsResponse.code === 200 && statsResponse.data.recent_logs) {
        recentActivities.value = statsResponse.data.recent_logs.slice(0, 10)
      }
    } catch (error) {
      console.error('加载仪表板数据失败:', error)
      ElMessage.error('加载数据失败')
    } finally {
      loading.value = false
      chartsLoading.value = false
    }
  }

  // 组件挂载时加载数据
  onMounted(() => {
    loadDashboardData()
  })
</script>

<style scoped>
  .dashboard-container {
    padding: 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    min-height: 100vh;
    position: relative;
  }

  .dashboard-container::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background:
      radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.1) 0%, transparent 50%),
      radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.1) 0%, transparent 50%);
    pointer-events: none;
    z-index: 0;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 24px;
    margin-bottom: 32px;
    position: relative;
    z-index: 1;
  }

  .stat-card {
    border-radius: var(--border-radius-lg);
    transition: all var(--transition-duration) var(--transition-timing);
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: var(--shadow-lg);
    position: relative;
    overflow: hidden;
  }

  .stat-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 4px;
    background: var(--gradient-primary);
    transform: scaleX(0);
    transition: transform var(--transition-duration) var(--transition-timing);
  }

  .stat-card:hover {
    transform: translateY(-8px) scale(1.02);
    box-shadow: var(--shadow-xl);
  }

  .stat-card:hover::before {
    transform: scaleX(1);
  }

  .stat-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px;
  }

  .stat-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(135deg, rgba(64, 158, 255, 0.1) 0%, rgba(64, 158, 255, 0.05) 100%);
    position: relative;
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .stat-icon::before {
    content: '';
    position: absolute;
    inset: -2px;
    border-radius: 50%;
    background: var(--gradient-primary);
    opacity: 0;
    transition: opacity var(--transition-duration) var(--transition-timing);
    z-index: -1;
  }

  .stat-card:hover .stat-icon::before {
    opacity: 0.1;
  }

  .stat-info {
    flex: 1;
    margin-left: 20px;
  }

  .stat-value {
    font-size: 28px;
    font-weight: 700;
    color: var(--text-primary);
    margin-bottom: 6px;
    background: var(--gradient-primary);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .stat-label {
    font-size: 14px;
    color: var(--text-secondary);
    font-weight: 500;
    letter-spacing: 0.5px;
  }

  .stat-trend {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    padding: 6px 12px;
    border-radius: var(--border-radius-full);
    backdrop-filter: blur(8px);
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .stat-trend.up {
    color: var(--color-success);
    background: rgba(103, 194, 58, 0.1);
    border: 1px solid rgba(103, 194, 58, 0.2);
  }

  .stat-trend.down {
    color: var(--color-error);
    background: rgba(245, 108, 108, 0.1);
    border: 1px solid rgba(245, 108, 108, 0.2);
  }

  .stat-trend.stable {
    color: var(--text-secondary);
    background: rgba(144, 147, 153, 0.1);
    border: 1px solid rgba(144, 147, 153, 0.2);
  }

  .charts-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-bottom: 32px;
    position: relative;
    z-index: 1;
  }

  .chart-card {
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
    overflow: hidden;
  }

  .chart-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: var(--gradient-secondary);
    opacity: 0;
    transition: opacity var(--transition-duration) var(--transition-timing);
  }

  .chart-card:hover {
    transform: translateY(-4px);
    box-shadow: var(--shadow-xl);
  }

  .chart-card:hover::before {
    opacity: 1;
  }

  .chart-card-full {
    grid-column: 1 / -1;
  }

  .chart {
    height: 320px;
    width: 100%;
    transition: all var(--transition-duration) var(--transition-timing);
  }

  .quick-actions-card {
    margin-bottom: 24px;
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

  .quick-actions-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-xl);
  }

  .quick-actions {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    padding: 8px;
  }

  .action-btn {
    min-width: 140px;
    border-radius: var(--border-radius-md);
    font-weight: 600;
    transition: all var(--transition-duration) var(--transition-timing);
    position: relative;
    overflow: hidden;
  }

  .action-btn::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
    transition: left 0.6s;
  }

  .action-btn:hover::before {
    left: 100%;
  }

  .action-btn:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }

  .recent-activities-card {
    margin-bottom: 24px;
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

  .recent-activities-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-xl);
  }

  .activity-content {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 12px;
    border-radius: var(--border-radius-md);
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.6) 0%, rgba(255, 255, 255, 0.3) 100%);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    transition: all var(--transition-duration) var(--transition-timing);
    margin: 4px 0;
  }

  .activity-content:hover {
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.5) 100%);
    transform: translateX(4px);
    box-shadow: var(--shadow-sm);
  }

  .activity-user {
    font-weight: 700;
    color: var(--text-primary);
    font-size: 15px;
    background: var(--gradient-primary);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .activity-action {
    color: var(--text-secondary);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
  }

  .activity-target {
    color: var(--text-muted);
    font-size: 13px;
    font-weight: 400;
    opacity: 0.8;
  }

  .view-more {
    text-align: center;
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid rgba(235, 238, 245, 0.5);
    position: relative;
  }

  .view-more::before {
    content: '';
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 60px;
    height: 1px;
    background: var(--gradient-primary);
  }

  /* 响应式设计 */
  @media (max-width: 1200px) {
    .charts-grid {
      grid-template-columns: 1fr;
    }

    .chart-card-full {
      grid-column: 1;
    }
  }

  @media (max-width: 768px) {
    .dashboard-container {
      padding: 10px;
    }

    .stats-grid {
      grid-template-columns: 1fr;
    }

    .stat-content {
      flex-direction: column;
      text-align: center;
      gap: 12px;
    }

    .stat-info {
      margin-left: 0;
    }

    .quick-actions {
      justify-content: center;
    }

    .action-btn {
      flex: 1;
      min-width: auto;
    }
  }
</style>
