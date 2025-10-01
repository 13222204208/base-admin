import type { User, LoginForm, LoginResponse, UserInfoResponse, Role } from '@/types/auth'
import type {
  ApiResponse,
  PaginationParams,
  Menu,
  OperationLog,
  Attachment,
  Dictionary,
  DashboardStats,
} from '@/types'
import {
  STORAGE_KEYS,
  mockUsers,
  mockRoles,
  mockMenus,
  mockLogs,
  mockAttachments,
  mockDictionaries,
  mockDashboardStats,
  mockSettings,
  initMockData,
} from './data'

// 模拟网络延迟
const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms))

// 生成随机ID
const generateId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9)

// 生成JWT Token
const generateToken = (userId: string) => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ userId, exp: Date.now() + 24 * 60 * 60 * 1000 }))
  const signature = btoa(`signature_${userId}_${Date.now()}`)
  return `${header}.${payload}.${signature}`
}

// 验证Token
const verifyToken = (token: string): string | null => {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payload = JSON.parse(atob(parts[1]))
    if (payload.exp < Date.now()) return null
    return payload.userId
  } catch {
    return null
  }
}

// 获取当前用户
const getCurrentUser = (): User | null => {
  const token = localStorage.getItem(STORAGE_KEYS.USER_TOKEN)
  if (!token) return null

  const userId = verifyToken(token)
  if (!userId) return null

  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_DATA) || '[]')
  return users.find((user: User) => user.id === userId) || null
}

// 检查权限
const hasPermission = (permission: string): boolean => {
  const user = getCurrentUser()
  if (!user) return false

  const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES_DATA) || '[]')
  const userRoles = roles.filter((role: Role) => user.roles.includes(role.name))

  return userRoles.some(
    (role: Role) => role.permissions.includes('*') || role.permissions.includes(permission)
  )
}

// 记录操作日志
const logOperation = (operation: string, module: string, description: string) => {
  const user = getCurrentUser()
  if (!user) return

  const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS_DATA) || '[]')
  const newLog: OperationLog = {
    id: generateId(),
    user_id: user.id,
    user_name: user.name,
    operation,
    module,
    description,
    ip_address: '127.0.0.1',
    created_at: new Date().toISOString(),
  }

  logs.unshift(newLog)
  localStorage.setItem(STORAGE_KEYS.LOGS_DATA, JSON.stringify(logs))
}

// 初始化数据
initMockData()

// 认证相关API
export const authApi = {
  // 用户登录
  async login(data: LoginForm): Promise<ApiResponse<LoginResponse>> {
    await delay()

    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_DATA) || '[]')
    const user = users.find((u: User) => u.email === data.username)

    if (!user) {
      return {
        code: 400,
        message: '用户不存在',
        data: null,
      }
    }

    // 简单密码验证（实际项目中应该使用加密）
    if (data.password !== '123456') {
      return {
        code: 400,
        message: '密码错误',
        data: null,
      }
    }

    if (!user.is_active) {
      return {
        code: 400,
        message: '账户已被禁用',
        data: null,
      }
    }

    const token = generateToken(user.id)
    localStorage.setItem(STORAGE_KEYS.USER_TOKEN, token)
    localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user))

    // 获取用户权限
    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES_DATA) || '[]')
    const userRoles = roles.filter((role: Role) => user.roles.includes(role.name))
    const permissions = [...new Set(userRoles.flatMap((role: Role) => role.permissions))]

    console.log('🔐 用户登录权限信息:', {
      user: user.name,
      userRoles: user.roles,
      matchedRoles: userRoles.map((r: Role) => r.name),
      permissions,
    })

    logOperation('登录', '用户认证', `用户 ${user.name} 登录系统`)

    return {
      code: 200,
      message: '登录成功',
      data: {
        token,
        user,
        permissions: permissions as string[],
      },
    }
  },

  // 获取用户信息
  async getUserInfo(): Promise<ApiResponse<UserInfoResponse>> {
    await delay()

    const user = getCurrentUser()
    if (!user) {
      return {
        code: 401,
        message: '用户未登录',
        data: null,
      }
    }

    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES_DATA) || '[]')
    const userRoles = roles.filter((role: Role) => user.roles.includes(role.name))
    const permissions = [...new Set(userRoles.flatMap((role: Role) => role.permissions))]

    return {
      code: 200,
      message: '获取成功',
      data: {
        user,
        permissions: permissions as string[],
      },
    }
  },

  // 用户登出
  async logout(): Promise<ApiResponse<null>> {
    await delay()

    const user = getCurrentUser()
    if (user) {
      logOperation('登出', '用户认证', `用户 ${user.name} 退出系统`)
    }

    localStorage.removeItem(STORAGE_KEYS.USER_TOKEN)
    localStorage.removeItem(STORAGE_KEYS.USER_INFO)

    return {
      code: 200,
      message: '登出成功',
      data: null,
    }
  },
}

// 用户管理API
export const userApi = {
  // 获取用户列表
  async getUsers(
    params: PaginationParams & {
      name?: string
      email?: string
      role?: string
      status?: boolean
    }
  ): Promise<ApiResponse<{ users: User[]; total: number }>> {
    await delay()
    let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_DATA) || '[]')

    // 过滤
    if (params.name) {
      users = users.filter((user: User) => user.name.includes(params.name!))
    }
    if (params.email) {
      users = users.filter((user: User) => user.email.includes(params.email!))
    }
    if (params.role) {
      users = users.filter((user: User) => user.roles.includes(params.role!))
    }
    if (params.status !== undefined) {
      users = users.filter((user: User) => user.is_active === params.status)
    }

    // 分页
    const { page = 1, pageSize = 10 } = params
    const start = (page - 1) * pageSize
    const end = start + pageSize
    const paginatedUsers = users.slice(start, end)

    return {
      code: 200,
      message: '获取成功',
      data: {
        users: paginatedUsers,
        total: users.length,
      },
    }
  },

  // 创建用户
  async createUser(
    userData: Omit<User, 'id' | 'created_at' | 'updated_at'>
  ): Promise<ApiResponse<User>> {
    await delay()

    if (!hasPermission('user:create')) {
      return {
        code: 403,
        message: '无权限操作',
        data: null,
      }
    }

    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_DATA) || '[]')

    // 检查邮箱是否已存在
    if (users.some((user: User) => user.email === userData.email)) {
      return {
        code: 400,
        message: '邮箱已存在',
        data: null,
      }
    }

    const newUser: User = {
      ...userData,
      id: generateId(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    users.push(newUser)
    localStorage.setItem(STORAGE_KEYS.USERS_DATA, JSON.stringify(users))

    logOperation('创建', '用户管理', `创建用户：${newUser.name}`)

    return {
      code: 200,
      message: '创建成功',
      data: newUser,
    }
  },

  // 更新用户
  async updateUser(id: string, userData: Partial<User>): Promise<ApiResponse<User>> {
    await delay()

    if (!hasPermission('user:update')) {
      return {
        code: 403,
        message: '无权限操作',
        data: null,
      }
    }

    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_DATA) || '[]')
    const userIndex = users.findIndex((user: User) => user.id === id)

    if (userIndex === -1) {
      return {
        code: 404,
        message: '用户不存在',
        data: null,
      }
    }

    // 检查邮箱是否已被其他用户使用
    if (
      userData.email &&
      users.some(
        (user: User, index: number) => index !== userIndex && user.email === userData.email
      )
    ) {
      return {
        code: 400,
        message: '邮箱已被使用',
        data: null,
      }
    }

    const updatedUser = {
      ...users[userIndex],
      ...userData,
      updated_at: new Date().toISOString(),
    }

    users[userIndex] = updatedUser
    localStorage.setItem(STORAGE_KEYS.USERS_DATA, JSON.stringify(users))

    logOperation('更新', '用户管理', `更新用户：${updatedUser.name}`)

    return {
      code: 200,
      message: '更新成功',
      data: updatedUser,
    }
  },

  // 删除用户
  async deleteUser(id: string): Promise<ApiResponse<null>> {
    await delay()

    if (!hasPermission('user:delete')) {
      return {
        code: 403,
        message: '无权限操作',
        data: null,
      }
    }

    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_DATA) || '[]')
    const userIndex = users.findIndex((user: User) => user.id === id)

    if (userIndex === -1) {
      return {
        code: 404,
        message: '用户不存在',
        data: null,
      }
    }

    const deletedUser = users[userIndex]
    users.splice(userIndex, 1)
    localStorage.setItem(STORAGE_KEYS.USERS_DATA, JSON.stringify(users))

    logOperation('删除', '用户管理', `删除用户：${deletedUser.name}`)

    return {
      code: 200,
      message: '删除成功',
      data: null,
    }
  },
}

// 角色管理API
export const roleApi = {
  // 获取角色列表
  async getRoles(params: PaginationParams): Promise<ApiResponse<{ roles: Role[]; total: number }>> {
    await delay()

    if (!hasPermission('role:view')) {
      return {
        code: 403,
        message: '无权限访问',
        data: null,
      }
    }

    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES_DATA) || '[]')
    const total = roles.length
    const { page = 1, pageSize = 10 } = params
    const start = (page - 1) * pageSize
    const end = start + pageSize
    const paginatedRoles = roles.slice(start, end)

    return {
      code: 200,
      message: '获取成功',
      data: {
        roles: paginatedRoles,
        total,
      },
    }
  },

  // 获取所有角色（用于下拉选择）
  async getAllRoles(): Promise<ApiResponse<Role[]>> {
    await delay()

    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES_DATA) || '[]')

    return {
      code: 200,
      message: '获取成功',
      data: roles.filter((role: Role) => role.is_active),
    }
  },

  async updateRole(id: string, roleData: Partial<Role>): Promise<ApiResponse<Role>> {
    await delay()
    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES_DATA) || '[]')
    const index = roles.findIndex((role: Role) => role.id === id)

    if (index === -1) {
      return {
        code: 404,
        message: '角色不存在',
        data: null,
      }
    }

    roles[index] = { ...roles[index], ...roleData, updated_at: new Date().toISOString() }
    localStorage.setItem(STORAGE_KEYS.ROLES_DATA, JSON.stringify(roles))

    return {
      code: 200,
      message: '更新成功',
      data: roles[index],
    }
  },
}

// 菜单管理API
export const menuApi = {
  // 获取菜单列表
  async getMenus(): Promise<ApiResponse<Menu[]>> {
    await delay()

    const menus = JSON.parse(localStorage.getItem(STORAGE_KEYS.MENUS_DATA) || '[]')

    return {
      code: 200,
      message: '获取成功',
      data: menus,
    }
  },

  // 创建菜单
  async createMenu(menu: Partial<Menu>): Promise<ApiResponse<Menu>> {
    await delay()

    const menus = JSON.parse(localStorage.getItem(STORAGE_KEYS.MENUS_DATA) || '[]')
    const newMenu: Menu = {
      id: generateId(),
      name: menu.name || '',
      path: menu.path || '',
      icon: menu.icon,
      parent_id: menu.parent_id,
      sort_order: menu.sort_order || 0,
      is_active: menu.is_active !== false,
      children: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    menus.push(newMenu)
    localStorage.setItem(STORAGE_KEYS.MENUS_DATA, JSON.stringify(menus))

    logOperation('创建', '菜单管理', `创建菜单：${newMenu.name}`)

    return {
      code: 200,
      message: '创建成功',
      data: newMenu,
    }
  },

  // 更新菜单
  async updateMenu(id: string, menu: Partial<Menu>): Promise<ApiResponse<Menu>> {
    await delay()

    const menus = JSON.parse(localStorage.getItem(STORAGE_KEYS.MENUS_DATA) || '[]')
    const index = menus.findIndex((m: Menu) => m.id === id)

    if (index === -1) {
      return {
        code: 404,
        message: '菜单不存在',
        data: null,
      }
    }

    menus[index] = { ...menus[index], ...menu, updated_at: new Date().toISOString() }
    localStorage.setItem(STORAGE_KEYS.MENUS_DATA, JSON.stringify(menus))

    logOperation('更新', '菜单管理', `更新菜单：${menus[index].name}`)

    return {
      code: 200,
      message: '更新成功',
      data: menus[index],
    }
  },

  // 删除菜单
  async deleteMenu(id: string): Promise<ApiResponse<null>> {
    await delay()

    const menus = JSON.parse(localStorage.getItem(STORAGE_KEYS.MENUS_DATA) || '[]')
    const index = menus.findIndex((m: Menu) => m.id === id)

    if (index === -1) {
      return {
        code: 404,
        message: '菜单不存在',
        data: null,
      }
    }

    const deletedMenu = menus[index]
    menus.splice(index, 1)
    localStorage.setItem(STORAGE_KEYS.MENUS_DATA, JSON.stringify(menus))

    logOperation('删除', '菜单管理', `删除菜单：${deletedMenu.name}`)

    return {
      code: 200,
      message: '删除成功',
      data: null,
    }
  },
}

// 操作日志API
export const logsApi = {
  // 获取操作日志列表
  async getLogs(params: {
    page?: number
    pageSize?: number
    username?: string
    action?: string
    module?: string
    status?: string
    startDate?: string
    endDate?: string
  }): Promise<
    ApiResponse<{ list: any[]; total: number; page: number; pageSize: number; totalPages: number }>
  > {
    await delay()

    const {
      page = 1,
      pageSize = 10,
      username = '',
      action = '',
      module = '',
      status = '',
      startDate = '',
      endDate = '',
    } = params

    // 过滤数据
    let filteredLogs = mockLogs.filter(log => {
      const matchUsername =
        !username || log.user_name.toLowerCase().includes(username.toLowerCase())
      const matchAction = !action || log.operation.toLowerCase().includes(action.toLowerCase())
      const matchModule = !module || log.module.toLowerCase().includes(module.toLowerCase())
      const matchStatus = !status || log.status === status

      let matchDate = true
      if (startDate || endDate) {
        const logDate = new Date(log.created_at)
        if (startDate) {
          matchDate = matchDate && logDate >= new Date(startDate)
        }
        if (endDate) {
          matchDate = matchDate && logDate <= new Date(endDate + 'T23:59:59Z')
        }
      }

      return matchUsername && matchAction && matchModule && matchStatus && matchDate
    })

    // 按时间倒序排序
    filteredLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    // 分页
    const total = filteredLogs.length
    const start = (page - 1) * pageSize
    const end = start + pageSize
    const data = filteredLogs.slice(start, end)

    return {
      code: 200,
      message: '获取成功',
      data: {
        list: data,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    }
  },

  // 获取日志详情
  async getLogDetail(id: string): Promise<ApiResponse<any>> {
    await delay()

    const log = mockLogs.find(l => l.id === id)
    if (!log) {
      return {
        code: 404,
        message: '日志不存在',
        data: null,
      }
    }

    return {
      code: 200,
      message: '获取成功',
      data: log,
    }
  },

  // 清理日志（删除指定日期之前的日志）
  async clearLogs(
    beforeDate: string
  ): Promise<ApiResponse<{ deletedCount: number; remainingCount: number }>> {
    await delay()

    const targetDate = new Date(beforeDate)
    const beforeCount = mockLogs.length

    // 模拟删除操作（实际项目中会真正删除数据）
    const remainingLogs = mockLogs.filter(log => new Date(log.created_at) >= targetDate)
    const deletedCount = beforeCount - remainingLogs.length

    return {
      code: 200,
      message: `成功清理 ${deletedCount} 条日志记录`,
      data: {
        deletedCount,
        remainingCount: remainingLogs.length,
      },
    }
  },

  // 导出日志
  async exportLogs(params: {
    username?: string
    action?: string
    module?: string
    status?: string
    startDate?: string
    endDate?: string
    format?: 'csv' | 'excel'
  }): Promise<ApiResponse<{ fileName: string; count: number; downloadUrl: string }>> {
    await delay()

    const {
      username = '',
      action = '',
      module = '',
      status = '',
      startDate = '',
      endDate = '',
      format = 'excel',
    } = params

    // 过滤数据（与 getLogs 相同的逻辑）
    let filteredLogs = mockLogs.filter(log => {
      const matchUsername =
        !username || log.user_name.toLowerCase().includes(username.toLowerCase())
      const matchAction = !action || log.operation.toLowerCase().includes(action.toLowerCase())
      const matchModule = !module || log.module.toLowerCase().includes(module.toLowerCase())
      const matchStatus = !status || log.status === status

      let matchDate = true
      if (startDate || endDate) {
        const logDate = new Date(log.created_at)
        if (startDate) {
          matchDate = matchDate && logDate >= new Date(startDate)
        }
        if (endDate) {
          matchDate = matchDate && logDate <= new Date(endDate + 'T23:59:59Z')
        }
      }

      return matchUsername && matchAction && matchModule && matchStatus && matchDate
    })

    // 模拟文件下载
    const fileName = `操作日志_${new Date().toISOString().split('T')[0]}.${format}`

    return {
      code: 200,
      message: '导出成功',
      data: {
        fileName,
        count: filteredLogs.length,
        downloadUrl: `/api/logs/download/${fileName}`, // 模拟下载链接
      },
    }
  },
}

// 附件管理API
export const attachmentsApi = {
  // 获取附件列表
  async getAttachments(params: {
    page?: number
    pageSize?: number
    name?: string
    type?: string
    category?: string
    uploader?: string
    status?: string
    startDate?: string
    endDate?: string
  }): Promise<
    ApiResponse<{ list: any[]; total: number; page: number; pageSize: number; totalPages: number }>
  > {
    await delay()

    const {
      page = 1,
      pageSize = 10,
      name = '',
      type = '',
      category = '',
      uploader = '',
      status = '',
      startDate = '',
      endDate = '',
    } = params

    // 过滤数据
    let filteredAttachments = mockAttachments.filter(attachment => {
      const matchName = !name || attachment.name.toLowerCase().includes(name.toLowerCase())
      const matchType = !type || attachment.type === type
      const matchCategory =
        !category || attachment.category.toLowerCase().includes(category.toLowerCase())
      const matchUploader =
        !uploader || attachment.uploader_name.toLowerCase().includes(uploader.toLowerCase())
      const matchStatus = !status || attachment.status === status

      let matchDate = true
      if (startDate || endDate) {
        const attachmentDate = new Date(attachment.created_at)
        if (startDate) {
          matchDate = matchDate && attachmentDate >= new Date(startDate)
        }
        if (endDate) {
          matchDate = matchDate && attachmentDate <= new Date(endDate + 'T23:59:59Z')
        }
      }

      return matchName && matchType && matchCategory && matchUploader && matchStatus && matchDate
    })

    // 按创建时间倒序排序
    filteredAttachments.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )

    // 分页
    const total = filteredAttachments.length
    const start = (page - 1) * pageSize
    const end = start + pageSize
    const data = filteredAttachments.slice(start, end)

    return {
      code: 200,
      message: '获取成功',
      data: {
        list: data,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    }
  },

  // 获取附件详情
  async getAttachmentDetail(id: string): Promise<ApiResponse<any>> {
    await delay()

    const attachment = mockAttachments.find(a => a.id === id)
    if (!attachment) {
      return {
        code: 404,
        message: '附件不存在',
        data: null,
      }
    }

    return {
      code: 200,
      message: '获取成功',
      data: attachment,
    }
  },

  // 上传附件
  async uploadAttachment(file: {
    name: string
    type: string
    size: number
    category?: string
  }): Promise<ApiResponse<any>> {
    await delay()

    // 模拟文件大小限制（50MB）
    if (file.size > 50 * 1024 * 1024) {
      return {
        code: 400,
        message: '文件大小不能超过50MB',
        data: null,
      }
    }

    // 模拟文件类型检查
    const allowedTypes = ['image', 'document', 'video', 'audio', 'archive']
    if (!allowedTypes.includes(file.type)) {
      return {
        code: 400,
        message: '不支持的文件类型',
        data: null,
      }
    }

    // 生成新的附件记录
    const newAttachment = {
      id: Date.now().toString(),
      name: file.name,
      original_name: file.name,
      type: file.type,
      mime_type: getMimeType(file.name),
      size: file.size,
      url: `/uploads/${file.type}s/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${file.name}`,
      thumbnail_url:
        file.type === 'image'
          ? `/uploads/${file.type}s/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${file.name}`
          : `/images/file-icons/${file.type}.png`,
      path: `/uploads/${file.type}s/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${file.name}`,
      category: file.category || '其他',
      uploader_id: '1', // 当前用户ID
      uploader_name: '当前用户',
      status: 'active',
      download_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    // 模拟添加到数据中
    mockAttachments.unshift(newAttachment)

    return {
      code: 200,
      message: '上传成功',
      data: newAttachment,
    }
  },

  // 下载附件
  async downloadAttachment(
    id: string
  ): Promise<ApiResponse<{ downloadUrl: string; fileName: string }>> {
    await delay()

    const attachment = mockAttachments.find(a => a.id === id)
    if (!attachment) {
      return {
        code: 404,
        message: '附件不存在',
        data: null,
      }
    }

    // 增加下载次数
    attachment.download_count += 1

    return {
      code: 200,
      message: '获取下载链接成功',
      data: {
        downloadUrl: attachment.url,
        fileName: attachment.name,
      },
    }
  },

  // 删除附件
  async deleteAttachment(id: string): Promise<ApiResponse<null>> {
    await delay()

    const index = mockAttachments.findIndex(a => a.id === id)
    if (index === -1) {
      return {
        code: 404,
        message: '附件不存在',
        data: null,
      }
    }

    // 模拟删除
    mockAttachments.splice(index, 1)

    return {
      code: 200,
      message: '删除成功',
      data: null,
    }
  },

  // 批量删除附件
  async batchDeleteAttachments(ids: string[]): Promise<ApiResponse<{ deletedCount: number }>> {
    await delay()

    let deletedCount = 0
    ids.forEach(id => {
      const index = mockAttachments.findIndex(a => a.id === id)
      if (index !== -1) {
        mockAttachments.splice(index, 1)
        deletedCount++
      }
    })

    return {
      code: 200,
      message: `成功删除 ${deletedCount} 个附件`,
      data: { deletedCount },
    }
  },

  // 更新附件信息
  async updateAttachment(
    id: string,
    data: {
      name?: string
      category?: string
      status?: string
    }
  ): Promise<ApiResponse<any>> {
    await delay()

    const attachment = mockAttachments.find(a => a.id === id)
    if (!attachment) {
      return {
        code: 404,
        message: '附件不存在',
        data: null,
      }
    }

    // 更新附件信息
    if (data.name) attachment.name = data.name
    if (data.category) attachment.category = data.category
    if (data.status) attachment.status = data.status
    attachment.updated_at = new Date().toISOString()

    return {
      code: 200,
      message: '更新成功',
      data: attachment,
    }
  },

  // 获取附件统计信息
  async getAttachmentStats(): Promise<
    ApiResponse<{
      totalCount: number
      totalSize: number
      typeStats: { type: string; count: number; size: number }[]
      categoryStats: { category: string; count: number }[]
    }>
  > {
    await delay()

    const totalCount = mockAttachments.length
    const totalSize = mockAttachments.reduce((sum, attachment) => sum + attachment.size, 0)

    // 按类型统计
    const typeStatsMap = new Map()
    mockAttachments.forEach(attachment => {
      const type = attachment.type
      if (!typeStatsMap.has(type)) {
        typeStatsMap.set(type, { type, count: 0, size: 0 })
      }
      const stats = typeStatsMap.get(type)
      stats.count++
      stats.size += attachment.size
    })
    const typeStats = Array.from(typeStatsMap.values())

    // 按分类统计
    const categoryStatsMap = new Map()
    mockAttachments.forEach(attachment => {
      const category = attachment.category
      if (!categoryStatsMap.has(category)) {
        categoryStatsMap.set(category, { category, count: 0 })
      }
      categoryStatsMap.get(category).count++
    })
    const categoryStats = Array.from(categoryStatsMap.values())

    return {
      code: 200,
      message: '获取成功',
      data: {
        totalCount,
        totalSize,
        typeStats,
        categoryStats,
      },
    }
  },
}

// 辅助函数：根据文件名获取MIME类型
function getMimeType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase()
  const mimeTypes: { [key: string]: string } = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    mp4: 'video/mp4',
    avi: 'video/x-msvideo',
    mov: 'video/quicktime',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    zip: 'application/zip',
    rar: 'application/x-rar-compressed',
    txt: 'text/plain',
  }
  return mimeTypes[ext || ''] || 'application/octet-stream'
}

// 日志管理API
export const logApi = {
  // 获取操作日志
  async getLogs(
    params: PaginationParams
  ): Promise<ApiResponse<{ logs: OperationLog[]; total: number }>> {
    await delay()

    if (!hasPermission('log:view')) {
      return {
        code: 403,
        message: '无权限访问',
        data: null,
      }
    }

    const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS_DATA) || '[]')
    const total = logs.length
    const start = (params.page - 1) * params.pageSize
    const end = start + params.pageSize
    const paginatedLogs = logs.slice(start, end)

    return {
      code: 200,
      message: '获取成功',
      data: {
        logs: paginatedLogs,
        total,
      },
    }
  },
}

// 附件管理API
export const attachmentApi = {
  // 获取附件列表
  async getAttachments(
    params: PaginationParams
  ): Promise<ApiResponse<{ attachments: Attachment[]; total: number }>> {
    await delay()

    if (!hasPermission('attachment:view')) {
      return {
        code: 403,
        message: '无权限访问',
        data: null,
      }
    }

    const attachments = JSON.parse(localStorage.getItem(STORAGE_KEYS.FILES_DATA) || '[]')
    const total = attachments.length
    const start = (params.page - 1) * params.pageSize
    const end = start + params.pageSize
    const paginatedAttachments = attachments.slice(start, end)

    return {
      code: 200,
      message: '获取成功',
      data: {
        attachments: paginatedAttachments,
        total,
      },
    }
  },

  // 上传文件
  async uploadFile(file: File): Promise<ApiResponse<Attachment>> {
    await delay(1000) // 模拟上传时间

    if (!hasPermission('attachment:upload')) {
      return {
        code: 403,
        message: '无权限操作',
        data: null,
      }
    }

    const user = getCurrentUser()
    if (!user) {
      return {
        code: 403,
        message: '用户未登录',
        data: null,
      }
    }

    const attachments = JSON.parse(localStorage.getItem(STORAGE_KEYS.FILES_DATA) || '[]')
    const timestamp = Date.now()
    const fileName = `${timestamp}_${file.name}`
    const filePath = `/uploads/${file.type.startsWith('image/') ? 'images' : 'documents'}/${fileName}`

    const newAttachment: Attachment = {
      id: generateId(),
      user_id: user.id,
      original_name: file.name,
      file_name: fileName,
      file_path: filePath,
      mime_type: file.type,
      file_size: file.size,
      created_at: new Date().toISOString(),
    }

    attachments.unshift(newAttachment)
    localStorage.setItem(STORAGE_KEYS.FILES_DATA, JSON.stringify(attachments))

    logOperation('上传', '附件管理', `上传文件：${file.name}`)

    return {
      code: 200,
      message: '上传成功',
      data: newAttachment,
    }
  },

  async uploadAttachment(formData: FormData): Promise<ApiResponse<Attachment>> {
    const file = formData.get('file') as File
    return this.uploadFile(file)
  },

  async deleteAttachment(id: string): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '删除成功',
      data: null,
    }
  },

  async batchDeleteAttachments(ids: string[]): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '批量删除成功',
      data: null,
    }
  },
}

// 字典管理API
export const dictionaryApi = {
  // 获取字典列表
  async getDictionaries(
    params: PaginationParams
  ): Promise<ApiResponse<{ dictionaries: Dictionary[]; total: number }>> {
    await delay()

    if (!hasPermission('dictionary:view')) {
      return {
        code: 403,
        message: '无权限访问',
        data: null,
      }
    }

    const dictionaries = JSON.parse(localStorage.getItem(STORAGE_KEYS.DICT_DATA) || '[]')
    const total = dictionaries.length
    const start = (params.page - 1) * params.pageSize
    const end = start + params.pageSize
    const paginatedDictionaries = dictionaries.slice(start, end)

    return {
      code: 200,
      message: '获取成功',
      data: {
        dictionaries: paginatedDictionaries,
        total,
      },
    }
  },

  async getDictionaryItems(dictionaryId: string): Promise<ApiResponse<any[]>> {
    return {
      code: 200,
      message: '获取成功',
      data: [],
    }
  },

  async createDictionaryItem(data: any): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '创建成功',
      data: { id: Date.now().toString(), ...data },
    }
  },

  async updateDictionaryItem(id: string, data: any): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '更新成功',
      data: { id, ...data },
    }
  },

  async deleteDictionaryItem(dictionaryId: string, itemId: string): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '删除成功',
      data: null,
    }
  },

  async createDictionary(data: any): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '创建成功',
      data: { id: Date.now().toString(), ...data },
    }
  },

  async updateDictionary(id: string, data: any): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '更新成功',
      data: { id, ...data },
    }
  },

  async deleteDictionary(id: string): Promise<ApiResponse<any>> {
    return {
      code: 200,
      message: '删除成功',
      data: null,
    }
  },
}

// 仪表板API
export const dashboardApi = {
  // 获取仪表板统计数据
  async getStats(): Promise<ApiResponse<DashboardStats>> {
    await delay()

    // 实时计算统计数据
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS_DATA) || '[]')
    const roles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLES_DATA) || '[]')
    const menus = JSON.parse(localStorage.getItem(STORAGE_KEYS.MENUS_DATA) || '[]')
    const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS_DATA) || '[]')

    const stats: DashboardStats = {
      ...mockDashboardStats,
      total_users: users.length,
      active_users: users.filter((user: User) => user.is_active).length,
      total_roles: roles.length,
      total_menus: menus.length,
      recent_logs: logs.slice(0, 5),
    }

    return {
      code: 200,
      message: '获取成功',
      data: stats,
    }
  },
}

// 字典管理 API
export const dictionariesApi = {
  // 获取字典列表
  getDictionaries: (params: any) => {
    return new Promise(resolve => {
      setTimeout(() => {
        let filteredDictionaries = [...mockDictionaries]

        // 按名称搜索
        if (params.name) {
          filteredDictionaries = filteredDictionaries.filter(
            dict => dict.name.includes(params.name) || dict.code.includes(params.name)
          )
        }

        // 按类型过滤
        if (params.type) {
          filteredDictionaries = filteredDictionaries.filter(dict => dict.type === params.type)
        }

        // 按状态过滤
        if (params.status) {
          filteredDictionaries = filteredDictionaries.filter(dict => dict.status === params.status)
        }

        // 分页
        const page = params.page || 1
        const pageSize = params.pageSize || 10
        const start = (page - 1) * pageSize
        const end = start + pageSize
        const paginatedDictionaries = filteredDictionaries.slice(start, end)

        resolve({
          code: 200,
          message: '获取成功',
          data: {
            list: paginatedDictionaries,
            total: filteredDictionaries.length,
            page,
            pageSize,
          },
        })
      }, 500)
    })
  },

  // 获取字典详情
  getDictionaryDetail: (id: string) => {
    return new Promise(resolve => {
      setTimeout(() => {
        const dictionary = mockDictionaries.find(dict => dict.id === id)
        if (dictionary) {
          resolve({
            code: 200,
            message: '获取成功',
            data: dictionary,
          })
        } else {
          resolve({
            code: 404,
            message: '字典不存在',
            data: null,
          })
        }
      }, 300)
    })
  },

  // 创建字典
  createDictionary: (data: any) => {
    return new Promise(resolve => {
      setTimeout(() => {
        // 检查权限
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
        if (
          !currentUser.permissions?.includes('*') &&
          !currentUser.permissions?.includes('dictionary:create')
        ) {
          resolve({
            code: 403,
            message: '没有权限创建字典',
            data: null,
          })
          return
        }

        // 检查字典代码是否已存在
        const existingDict = mockDictionaries.find(dict => dict.code === data.code)
        if (existingDict) {
          resolve({
            code: 400,
            message: '字典代码已存在',
            data: null,
          })
          return
        }

        const newDictionary = {
          id: Date.now().toString(),
          ...data,
          items: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }

        mockDictionaries.push(newDictionary)

        // 记录操作日志
        const logEntry = {
          id: Date.now().toString(),
          user_id: currentUser.id,
          user_name: currentUser.username,
          operation: '创建字典',
          module: '字典管理',
          description: `创建字典：${data.name}`,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent,
          status: 'success',
          created_at: new Date().toISOString(),
        }
        mockLogs.unshift(logEntry)

        resolve({
          code: 200,
          message: '创建成功',
          data: newDictionary,
        })
      }, 800)
    })
  },

  // 更新字典
  updateDictionary: (id: string, data: any) => {
    return new Promise(resolve => {
      setTimeout(() => {
        // 检查权限
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
        if (
          !currentUser.permissions?.includes('*') &&
          !currentUser.permissions?.includes('dictionary:update')
        ) {
          resolve({
            code: 403,
            message: '没有权限更新字典',
            data: null,
          })
          return
        }

        const dictionaryIndex = mockDictionaries.findIndex(dict => dict.id === id)
        if (dictionaryIndex === -1) {
          resolve({
            code: 404,
            message: '字典不存在',
            data: null,
          })
          return
        }

        // 检查字典代码是否与其他字典冲突
        if (data.code && data.code !== mockDictionaries[dictionaryIndex].code) {
          const existingDict = mockDictionaries.find(
            dict => dict.code === data.code && dict.id !== id
          )
          if (existingDict) {
            resolve({
              code: 400,
              message: '字典代码已存在',
              data: null,
            })
            return
          }
        }

        mockDictionaries[dictionaryIndex] = {
          ...mockDictionaries[dictionaryIndex],
          ...data,
          updated_at: new Date().toISOString(),
        }

        // 记录操作日志
        const logEntry = {
          id: Date.now().toString(),
          user_id: currentUser.id,
          user_name: currentUser.username,
          operation: '更新字典',
          module: '字典管理',
          description: `更新字典：${mockDictionaries[dictionaryIndex].name}`,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent,
          status: 'success',
          created_at: new Date().toISOString(),
        }
        mockLogs.unshift(logEntry)

        resolve({
          code: 200,
          message: '更新成功',
          data: mockDictionaries[dictionaryIndex],
        })
      }, 800)
    })
  },

  // 删除字典
  deleteDictionary: (id: string) => {
    return new Promise(resolve => {
      setTimeout(() => {
        // 检查权限
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
        if (
          !currentUser.permissions?.includes('*') &&
          !currentUser.permissions?.includes('dictionary:delete')
        ) {
          resolve({
            code: 403,
            message: '没有权限删除字典',
            data: null,
          })
          return
        }

        const dictionaryIndex = mockDictionaries.findIndex(dict => dict.id === id)
        if (dictionaryIndex === -1) {
          resolve({
            code: 404,
            message: '字典不存在',
            data: null,
          })
          return
        }

        const deletedDictionary = mockDictionaries[dictionaryIndex]
        mockDictionaries.splice(dictionaryIndex, 1)

        // 记录操作日志
        const logEntry = {
          id: Date.now().toString(),
          user_id: currentUser.id,
          user_name: currentUser.username,
          operation: '删除字典',
          module: '字典管理',
          description: `删除字典：${deletedDictionary.name}`,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent,
          status: 'success',
          created_at: new Date().toISOString(),
        }
        mockLogs.unshift(logEntry)

        resolve({
          code: 200,
          message: '删除成功',
          data: null,
        })
      }, 600)
    })
  },

  // 批量删除字典
  batchDeleteDictionaries: (ids: string[]) => {
    return new Promise(resolve => {
      setTimeout(() => {
        // 检查权限
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
        if (
          !currentUser.permissions?.includes('*') &&
          !currentUser.permissions?.includes('dictionary:delete')
        ) {
          resolve({
            code: 403,
            message: '没有权限删除字典',
            data: null,
          })
          return
        }

        const deletedCount = ids.length
        ids.forEach(id => {
          const index = mockDictionaries.findIndex(dict => dict.id === id)
          if (index !== -1) {
            mockDictionaries.splice(index, 1)
          }
        })

        // 记录操作日志
        const logEntry = {
          id: Date.now().toString(),
          user_id: currentUser.id,
          user_name: currentUser.username,
          operation: '批量删除字典',
          module: '字典管理',
          description: `批量删除 ${deletedCount} 个字典`,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent,
          status: 'success',
          created_at: new Date().toISOString(),
        }
        mockLogs.unshift(logEntry)

        resolve({
          code: 200,
          message: `成功删除 ${deletedCount} 个字典`,
          data: null,
        })
      }, 1000)
    })
  },

  // 获取字典项列表
  getDictionaryItems: (dictId: string, params: any = {}) => {
    return new Promise(resolve => {
      setTimeout(() => {
        const dictionary = mockDictionaries.find(dict => dict.id === dictId)
        if (!dictionary) {
          resolve({
            code: 404,
            message: '字典不存在',
            data: null,
          })
          return
        }

        let filteredItems = [...dictionary.items]

        // 按标签搜索
        if (params.label) {
          filteredItems = filteredItems.filter(
            item => item.label.includes(params.label) || item.value.includes(params.label)
          )
        }

        // 按状态过滤
        if (params.status) {
          filteredItems = filteredItems.filter(item => item.status === params.status)
        }

        // 排序
        filteredItems.sort((a, b) => a.sort_order - b.sort_order)

        resolve({
          code: 200,
          message: '获取成功',
          data: {
            list: filteredItems,
            total: filteredItems.length,
            dictionary: {
              id: dictionary.id,
              name: dictionary.name,
              code: dictionary.code,
            },
          },
        })
      }, 300)
    })
  },

  // 创建字典项
  createDictionaryItem: (dictId: string, data: any) => {
    return new Promise(resolve => {
      setTimeout(() => {
        // 检查权限
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
        if (
          !currentUser.permissions?.includes('*') &&
          !currentUser.permissions?.includes('dictionary:update')
        ) {
          resolve({
            code: 403,
            message: '没有权限创建字典项',
            data: null,
          })
          return
        }

        const dictionaryIndex = mockDictionaries.findIndex(dict => dict.id === dictId)
        if (dictionaryIndex === -1) {
          resolve({
            code: 404,
            message: '字典不存在',
            data: null,
          })
          return
        }

        // 检查值是否已存在
        const existingItem = mockDictionaries[dictionaryIndex].items.find(
          item => item.value === data.value
        )
        if (existingItem) {
          resolve({
            code: 400,
            message: '字典项值已存在',
            data: null,
          })
          return
        }

        const newItem = {
          id: `${dictId}-${Date.now()}`,
          dict_id: dictId,
          ...data,
          created_at: new Date().toISOString(),
        }

        mockDictionaries[dictionaryIndex].items.push(newItem)
        mockDictionaries[dictionaryIndex].updated_at = new Date().toISOString()

        // 记录操作日志
        const logEntry = {
          id: Date.now().toString(),
          user_id: currentUser.id,
          user_name: currentUser.username,
          operation: '创建字典项',
          module: '字典管理',
          description: `在字典 ${mockDictionaries[dictionaryIndex].name} 中创建字典项：${data.label}`,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent,
          status: 'success',
          created_at: new Date().toISOString(),
        }
        mockLogs.unshift(logEntry)

        resolve({
          code: 200,
          message: '创建成功',
          data: newItem,
        })
      }, 600)
    })
  },

  // 更新字典项
  updateDictionaryItem: (dictId: string, itemId: string, data: any) => {
    return new Promise(resolve => {
      setTimeout(() => {
        // 检查权限
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
        if (
          !currentUser.permissions?.includes('*') &&
          !currentUser.permissions?.includes('dictionary:update')
        ) {
          resolve({
            code: 403,
            message: '没有权限更新字典项',
            data: null,
          })
          return
        }

        const dictionaryIndex = mockDictionaries.findIndex(dict => dict.id === dictId)
        if (dictionaryIndex === -1) {
          resolve({
            code: 404,
            message: '字典不存在',
            data: null,
          })
          return
        }

        const itemIndex = mockDictionaries[dictionaryIndex].items.findIndex(
          item => item.id === itemId
        )
        if (itemIndex === -1) {
          resolve({
            code: 404,
            message: '字典项不存在',
            data: null,
          })
          return
        }

        // 检查值是否与其他项冲突
        if (data.value && data.value !== mockDictionaries[dictionaryIndex].items[itemIndex].value) {
          const existingItem = mockDictionaries[dictionaryIndex].items.find(
            item => item.value === data.value && item.id !== itemId
          )
          if (existingItem) {
            resolve({
              code: 400,
              message: '字典项值已存在',
              data: null,
            })
            return
          }
        }

        mockDictionaries[dictionaryIndex].items[itemIndex] = {
          ...mockDictionaries[dictionaryIndex].items[itemIndex],
          ...data,
        }
        mockDictionaries[dictionaryIndex].updated_at = new Date().toISOString()

        // 记录操作日志
        const logEntry = {
          id: Date.now().toString(),
          user_id: currentUser.id,
          user_name: currentUser.username,
          operation: '更新字典项',
          module: '字典管理',
          description: `更新字典项：${mockDictionaries[dictionaryIndex].items[itemIndex].label}`,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent,
          status: 'success',
          created_at: new Date().toISOString(),
        }
        mockLogs.unshift(logEntry)

        resolve({
          code: 200,
          message: '更新成功',
          data: mockDictionaries[dictionaryIndex].items[itemIndex],
        })
      }, 600)
    })
  },

  // 删除字典项
  deleteDictionaryItem: (dictId: string, itemId: string) => {
    return new Promise(resolve => {
      setTimeout(() => {
        // 检查权限
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}')
        if (
          !currentUser.permissions?.includes('*') &&
          !currentUser.permissions?.includes('dictionary:update')
        ) {
          resolve({
            code: 403,
            message: '没有权限删除字典项',
            data: null,
          })
          return
        }

        const dictionaryIndex = mockDictionaries.findIndex(dict => dict.id === dictId)
        if (dictionaryIndex === -1) {
          resolve({
            code: 404,
            message: '字典不存在',
            data: null,
          })
          return
        }

        const itemIndex = mockDictionaries[dictionaryIndex].items.findIndex(
          item => item.id === itemId
        )
        if (itemIndex === -1) {
          resolve({
            code: 404,
            message: '字典项不存在',
            data: null,
          })
          return
        }

        const deletedItem = mockDictionaries[dictionaryIndex].items[itemIndex]
        mockDictionaries[dictionaryIndex].items.splice(itemIndex, 1)
        mockDictionaries[dictionaryIndex].updated_at = new Date().toISOString()

        // 记录操作日志
        const logEntry = {
          id: Date.now().toString(),
          user_id: currentUser.id,
          user_name: currentUser.username,
          operation: '删除字典项',
          module: '字典管理',
          description: `删除字典项：${deletedItem.label}`,
          ip_address: '127.0.0.1',
          user_agent: navigator.userAgent,
          status: 'success',
          created_at: new Date().toISOString(),
        }
        mockLogs.unshift(logEntry)

        resolve({
          code: 200,
          message: '删除成功',
          data: null,
        })
      }, 500)
    })
  },
}

// 系统设置API
export const settingsApi = {
  // 获取所有设置
  async getSettings(): Promise<ApiResponse<any>> {
    await delay()
    return {
      code: 200,
      message: '获取成功',
      data: mockSettings,
    }
  },

  // 获取指定模块设置
  async getModuleSettings(module: string): Promise<ApiResponse<any>> {
    await delay()
    const moduleData = mockSettings[module as keyof typeof mockSettings]
    if (!moduleData) {
      return {
        code: 404,
        message: '模块不存在',
        data: null,
      }
    }
    return {
      code: 200,
      message: '获取成功',
      data: moduleData,
    }
  },

  // 更新基础设置
  async updateBasicSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.basic, data)
    logOperation('更新', '系统设置', '更新基础设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.basic,
    }
  },

  // 更新邮件设置
  async updateEmailSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.email, data)
    logOperation('更新', '系统设置', '更新邮件设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.email,
    }
  },

  // 测试邮件发送
  async testEmail(email: string): Promise<ApiResponse<any>> {
    await delay(1000) // 模拟较长的测试时间
    const success = Math.random() > 0.2 // 80% 成功率
    return {
      code: success ? 200 : 500,
      message: success ? '测试邮件发送成功' : '测试邮件发送失败，请检查邮件配置',
      data: null,
    }
  },

  // 更新存储设置
  async updateStorageSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.storage, data)
    logOperation('更新', '系统设置', '更新存储设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.storage,
    }
  },

  // 测试存储连接
  async testStorage(driver: string, config: any): Promise<ApiResponse<any>> {
    await delay(1500) // 模拟较长的测试时间
    const success = Math.random() > 0.3 // 70% 成功率
    return {
      code: success ? 200 : 500,
      message: success ? '存储连接测试成功' : '存储连接测试失败，请检查配置',
      data: null,
    }
  },

  // 更新安全设置
  async updateSecuritySettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.security, data)
    logOperation('更新', '系统设置', '更新安全设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.security,
    }
  },

  // 更新监控设置
  async updateMonitoringSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.monitoring, data)
    logOperation('更新', '系统设置', '更新监控设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.monitoring,
    }
  },

  // 更新缓存设置
  async updateCacheSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.cache, data)
    logOperation('更新', '系统设置', '更新缓存设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.cache,
    }
  },

  // 清理缓存
  async clearCache(): Promise<ApiResponse<any>> {
    await delay(800)
    logOperation('清理', '系统缓存', '手动清理系统缓存')
    return {
      code: 200,
      message: '缓存清理成功',
      data: null,
    }
  },

  // 更新队列设置
  async updateQueueSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.queue, data)
    logOperation('更新', '系统设置', '更新队列设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.queue,
    }
  },

  // 更新备份设置
  async updateBackupSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.backup, data)
    logOperation('更新', '系统设置', '更新备份设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.backup,
    }
  },

  // 执行备份
  async executeBackup(): Promise<ApiResponse<any>> {
    await delay(2000) // 模拟较长的备份时间
    const success = Math.random() > 0.1 // 90% 成功率
    logOperation('执行', '系统备份', success ? '手动备份执行成功' : '手动备份执行失败')
    return {
      code: success ? 200 : 500,
      message: success ? '备份执行成功' : '备份执行失败',
      data: success
        ? {
            backup_file: `backup_${Date.now()}.sql`,
            size: '15.6 MB',
            created_at: new Date().toISOString(),
          }
        : null,
    }
  },

  // 更新第三方集成设置
  async updateIntegrationsSettings(data: any): Promise<ApiResponse<any>> {
    await delay()
    Object.assign(mockSettings.integrations, data)
    logOperation('更新', '系统设置', '更新第三方集成设置')
    return {
      code: 200,
      message: '更新成功',
      data: mockSettings.integrations,
    }
  },

  // 获取系统信息
  async getSystemInfo(): Promise<ApiResponse<any>> {
    await delay()
    return {
      code: 200,
      message: '获取成功',
      data: {
        server: {
          os: 'Linux Ubuntu 20.04',
          php_version: '8.1.0',
          mysql_version: '8.0.28',
          redis_version: '6.2.6',
          nginx_version: '1.20.2',
        },
        application: {
          name: 'Panda Admin',
          version: '1.0.0',
          environment: 'production',
          debug: false,
          timezone: 'Asia/Shanghai',
        },
        performance: {
          cpu_usage: Math.floor(Math.random() * 30 + 20), // 20-50%
          memory_usage: Math.floor(Math.random() * 40 + 30), // 30-70%
          disk_usage: Math.floor(Math.random() * 20 + 40), // 40-60%
          load_average: (Math.random() * 2 + 0.5).toFixed(2),
        },
        database: {
          connections: Math.floor(Math.random() * 50 + 10),
          queries_per_second: Math.floor(Math.random() * 100 + 50),
          slow_queries: Math.floor(Math.random() * 5),
        },
      },
    }
  },
}
