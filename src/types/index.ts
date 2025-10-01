// 通用响应类型
export interface ApiResponse<T = any> {
  code: number
  message: string
  data: T
}

// 分页参数类型
export interface PaginationParams {
  page: number
  pageSize: number
}

// 分页响应类型
export interface PaginatedResponse<T> {
  list: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
  }
}

// 菜单项
export interface Menu {
  id: string
  name: string
  path: string
  icon?: string
  parent_id?: string
  sort_order: number
  is_active: boolean
  children?: Menu[]
  created_at: string
  updated_at: string
}

// 兼容性别名
export type MenuItem = Menu

// 操作日志类型
export interface OperationLog {
  id: string
  user_id: string
  user_name: string
  operation: string
  module: string
  description: string
  ip_address: string
  created_at: string
}

// 附件类型
export interface Attachment {
  id: string
  user_id: string
  original_name: string
  file_name: string
  file_path: string
  mime_type: string
  file_size: number
  created_at: string
}

// 字典类型
export interface Dictionary {
  id: string
  name: string
  code: string
  description: string
  is_active: boolean
  items: DictionaryItem[]
  created_at: string
  updated_at: string
}

// 字典项类型
export interface DictionaryItem {
  id: string
  dictionary_id: string
  label: string
  value: string
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

// 系统设置类型
export interface SystemSettings {
  site_name: string
  site_logo: string
  site_description: string
  theme_color: string
  enable_registration: boolean
  password_min_length: number
  session_timeout: number
  max_login_attempts: number
}

// 统计数据类型
export interface DashboardStats {
  total_users: number
  active_users: number
  total_roles: number
  total_menus: number
  recent_logs: OperationLog[]
  user_growth_data: Array<{ date: string; count: number }>
  operation_stats: Array<{ name: string; value: number }>
}

// 类型已通过interface导出，无需重复导出

// 从auth模块导出User、Role类型
export type { User, Role } from './auth'
