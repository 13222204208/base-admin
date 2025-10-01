// 用户信息类型
export interface User {
  id: string
  email: string
  name: string
  avatar_url?: string
  phone?: string
  is_active: boolean
  roles: string[]
  created_at: string
  updated_at: string
}

// 登录表单类型
export interface LoginForm {
  username: string
  password: string
  remember?: boolean
}

// 登录响应类型
export interface LoginResponse {
  token: string
  user: User
  permissions: string[]
}

// 用户信息响应类型
export interface UserInfoResponse {
  user: User
  permissions: string[]
}

// 角色类型
export interface Role {
  id: string
  name: string
  description: string
  is_active: boolean
  permissions: string[]
  created_at: string
  updated_at: string
}

// 权限类型
export interface Permission {
  id: string
  name: string
  code: string
  description: string
  created_at: string
}
