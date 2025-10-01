<template>
  <div class="login-container">
    <!-- 背景装饰元素 -->
    <div class="bg-decoration">
      <div class="floating-shapes">
        <div class="shape shape-1"></div>
        <div class="shape shape-2"></div>
        <div class="shape shape-3"></div>
        <div class="shape shape-4"></div>
        <div class="shape shape-5"></div>
        <div class="shape shape-6"></div>
      </div>
      <div class="gradient-orbs">
        <div class="orb orb-1"></div>
        <div class="orb orb-2"></div>
        <div class="orb orb-3"></div>
      </div>
    </div>

    <div class="login-card">
      <div class="login-header">
        <h1 class="login-title">Vue3 后台管理系统</h1>
        <p class="login-subtitle">欢迎登录管理后台</p>
      </div>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            type="email"
            placeholder="请输入邮箱"
            size="large"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            size="large"
            :prefix-icon="Lock"
            show-password
            clearable
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-form-item>
          <el-checkbox v-model="loginForm.remember">记住我</el-checkbox>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login-button"
            :loading="authStore.isLoading"
            @click="handleLogin"
          >
            {{ authStore.isLoading ? '登录中...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-tips">
        <el-divider>测试账号</el-divider>
        <div class="test-accounts">
          <div class="account-item" @click="fillTestAccount('admin@example.com')">
            <span class="account-label">管理员：</span>
            <span class="account-info">admin@example.com / 123456</span>
          </div>
          <div class="account-item" @click="fillTestAccount('manager@example.com')">
            <span class="account-label">经理：</span>
            <span class="account-info">manager@example.com / 123456</span>
          </div>
          <div class="account-item" @click="fillTestAccount('user@example.com')">
            <span class="account-label">用户：</span>
            <span class="account-info">user@example.com / 123456</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import { User, Lock } from '@element-plus/icons-vue'
  import { useAuthStore } from '@/stores/auth'
  import type { LoginForm } from '@/types/auth'

  const router = useRouter()
  const authStore = useAuthStore()

  // 表单引用
  const loginFormRef = ref<FormInstance>()

  // 登录表单数据
  const loginForm = reactive<LoginForm>({
    username: '',
    password: '',
    remember: false,
  })

  // 表单验证规则
  const loginRules: FormRules = {
    username: [
      { required: true, message: '请输入邮箱', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' },
    ],
    password: [
      { required: true, message: '请输入密码', trigger: 'blur' },
      { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
    ],
  }

  // 处理登录
  const handleLogin = async () => {
    if (!loginFormRef.value) return

    try {
      const valid = await loginFormRef.value.validate()
      if (!valid) return

      const result = await authStore.login(loginForm)

      if (result.success) {
        ElMessage.success({
          message: result.message,
          customClass: 'login-success-message',
        })
        // 登录成功后跳转到仪表板
        router.push('/dashboard')
      } else {
        ElMessage.error(result.message)
      }
    } catch (error) {
      console.error('登录失败:', error)
      ElMessage.error('登录失败，请稍后重试')
    }
  }

  // 快速填充测试账号
  const fillTestAccount = (email: string) => {
    loginForm.username = email
    loginForm.password = '123456'
  }
</script>

<style scoped>
  .login-container {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
    background-size: 400% 400%;
    animation: gradientShift 15s ease infinite;
    padding: 20px;
  }

  /* 背景渐变动画 */
  @keyframes gradientShift {
    0% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
    100% {
      background-position: 0% 50%;
    }
  }

  /* 标题文字颜色动画 - 与背景同步 */
  @keyframes titleTextColorShift {
    0% {
      color: #667eea;
    }
    25% {
      color: #764ba2;
    }
    50% {
      color: #f093fb;
    }
    75% {
      color: #667eea;
    }
    100% {
      color: #764ba2;
    }
  }

  /* 按钮颜色动画 - 与背景同步 */
  @keyframes buttonColorShift {
    0% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
    100% {
      background-position: 0% 50%;
    }
  }

  /* 背景装饰容器 */
  .bg-decoration {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 1;
  }

  /* 浮动几何图形 */
  .floating-shapes {
    position: absolute;
    width: 100%;
    height: 100%;
  }

  .shape {
    position: absolute;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 50%;
    backdrop-filter: blur(10px);
    animation: float 20s infinite linear;
  }

  .shape-1 {
    width: 80px;
    height: 80px;
    top: 10%;
    left: 10%;
    animation-delay: 0s;
    animation-duration: 25s;
  }

  .shape-2 {
    width: 120px;
    height: 120px;
    top: 20%;
    right: 15%;
    animation-delay: -5s;
    animation-duration: 30s;
    border-radius: 30%;
  }

  .shape-3 {
    width: 60px;
    height: 60px;
    bottom: 30%;
    left: 20%;
    animation-delay: -10s;
    animation-duration: 20s;
  }

  .shape-4 {
    width: 100px;
    height: 100px;
    bottom: 20%;
    right: 25%;
    animation-delay: -15s;
    animation-duration: 35s;
    border-radius: 20%;
  }

  .shape-5 {
    width: 40px;
    height: 40px;
    top: 60%;
    left: 5%;
    animation-delay: -8s;
    animation-duration: 18s;
  }

  .shape-6 {
    width: 90px;
    height: 90px;
    top: 70%;
    right: 10%;
    animation-delay: -12s;
    animation-duration: 28s;
    border-radius: 40%;
  }

  @keyframes float {
    0% {
      transform: translateY(0px) rotate(0deg);
      opacity: 0.7;
    }
    33% {
      transform: translateY(-30px) rotate(120deg);
      opacity: 0.4;
    }
    66% {
      transform: translateY(30px) rotate(240deg);
      opacity: 0.8;
    }
    100% {
      transform: translateY(0px) rotate(360deg);
      opacity: 0.7;
    }
  }

  /* 渐变光球 */
  .gradient-orbs {
    position: absolute;
    width: 100%;
    height: 100%;
  }

  .orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(40px);
    animation: orbFloat 25s infinite ease-in-out;
  }

  .orb-1 {
    width: 300px;
    height: 300px;
    background: radial-gradient(circle, rgba(102, 126, 234, 0.4) 0%, transparent 70%);
    top: -150px;
    left: -150px;
    animation-delay: 0s;
  }

  .orb-2 {
    width: 400px;
    height: 400px;
    background: radial-gradient(circle, rgba(240, 147, 251, 0.3) 0%, transparent 70%);
    bottom: -200px;
    right: -200px;
    animation-delay: -10s;
  }

  .orb-3 {
    width: 250px;
    height: 250px;
    background: radial-gradient(circle, rgba(118, 75, 162, 0.4) 0%, transparent 70%);
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    animation-delay: -5s;
  }

  @keyframes orbFloat {
    0%,
    100% {
      transform: translate(0, 0) scale(1);
    }
    25% {
      transform: translate(30px, -50px) scale(1.1);
    }
    50% {
      transform: translate(-20px, 30px) scale(0.9);
    }
    75% {
      transform: translate(50px, 20px) scale(1.05);
    }
  }

  .login-card {
    width: 100%;
    max-width: 400px;
    background: rgba(255, 255, 255, 0.95);
    border-radius: 20px;
    box-shadow:
      0 8px 32px rgba(0, 0, 0, 0.1),
      0 2px 16px rgba(0, 0, 0, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.4);
    padding: 40px;
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    position: relative;
    z-index: 10;
    transform: translateY(0);
    transition: all 0.3s ease;
    animation: cardSlideIn 0.8s ease-out;
  }

  .login-card:hover {
    transform: translateY(-5px);
    box-shadow:
      0 12px 40px rgba(0, 0, 0, 0.15),
      0 4px 20px rgba(0, 0, 0, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.4);
  }

  @keyframes cardSlideIn {
    0% {
      opacity: 0;
      transform: translateY(30px) scale(0.95);
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .login-header {
    text-align: center;
    margin-bottom: 32px;
    animation: headerFadeIn 1s ease-out 0.3s both;
  }

  .login-title {
    font-size: 28px;
    font-weight: 600;
    margin: 0 0 8px 0;
    position: relative;
    animation: titleTextColorShift 15s ease infinite;
    color: #667eea;
  }

  .login-title::after {
    content: '';
    position: absolute;
    bottom: -4px;
    left: 50%;
    transform: translateX(-50%);
    width: 60px;
    height: 3px;
    background: linear-gradient(135deg, #667eea, #764ba2);
    border-radius: 2px;
    animation: underlineExpand 0.8s ease-out 0.8s both, titleUnderlineColorShift 15s ease infinite 0.8s;
    background-size: 400% 400%;
  }

  @keyframes underlineExpand {
    0% {
      width: 0;
    }
    100% {
      width: 60px;
    }
  }

  /* 标题下划线颜色动画 */
  @keyframes titleUnderlineColorShift {
    0% {
      background: linear-gradient(135deg, #667eea, #764ba2);
    }
    25% {
      background: linear-gradient(135deg, #764ba2, #f093fb);
    }
    50% {
      background: linear-gradient(135deg, #f093fb, #667eea);
    }
    75% {
      background: linear-gradient(135deg, #667eea, #764ba2);
    }
    100% {
      background: linear-gradient(135deg, #764ba2, #f093fb);
    }
  }

  .login-subtitle {
    font-size: 14px;
    color: #7f8c8d;
    margin: 0;
    margin-top: 12px;
  }

  @keyframes headerFadeIn {
    0% {
      opacity: 0;
      transform: translateY(-20px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .login-form {
    margin-bottom: 24px;
    animation: formSlideIn 0.8s ease-out 0.5s both;
  }

  .login-form :deep(.el-form-item) {
    margin-bottom: 20px;
    animation: formItemSlideIn 0.6s ease-out both;
  }

  .login-form :deep(.el-form-item:nth-child(1)) {
    animation-delay: 0.6s;
  }

  .login-form :deep(.el-form-item:nth-child(2)) {
    animation-delay: 0.7s;
  }

  .login-form :deep(.el-form-item:nth-child(3)) {
    animation-delay: 0.8s;
  }

  .login-form :deep(.el-form-item:nth-child(4)) {
    animation-delay: 0.9s;
  }

  @keyframes formSlideIn {
    0% {
      opacity: 0;
      transform: translateY(20px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes formItemSlideIn {
    0% {
      opacity: 0;
      transform: translateX(-20px);
    }
    100% {
      opacity: 1;
      transform: translateX(0);
    }
  }

  .login-form :deep(.el-input__wrapper) {
    border-radius: 12px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    transition: all 0.3s ease;
    border: 1px solid rgba(0, 0, 0, 0.08);
  }

  .login-form :deep(.el-input__wrapper:hover) {
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.15);
    border-color: rgba(102, 126, 234, 0.3);
    animation: inputBorderShift 15s ease infinite;
  }

  .login-form :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 4px 16px rgba(102, 126, 234, 0.25);
    border-color: #667eea;
    animation: inputBorderShift 15s ease infinite;
  }

  /* 输入框边框颜色动画 */
  @keyframes inputBorderShift {
    0% { border-color: rgba(102, 126, 234, 0.3); }
    25% { border-color: rgba(118, 75, 162, 0.3); }
    50% { border-color: rgba(240, 147, 251, 0.3); }
    75% { border-color: rgba(102, 126, 234, 0.3); }
    100% { border-color: rgba(118, 75, 162, 0.3); }
  }

  .login-button {
    width: 100%;
    height: 44px;
    font-size: 16px;
    font-weight: 500;
    border-radius: 12px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
    border: none;
    position: relative;
    overflow: hidden;
    transition: all 0.3s ease;
    animation: buttonColorShift 15s ease infinite;
    background-size: 400% 400%;
  }

  .login-button :deep(.el-button__text) {
    animation: buttonTextColorShift 15s ease infinite;
    color: white;
  }

  /* 按钮文字颜色动画 */
  @keyframes buttonTextColorShift {
    0% {
      color: white;
    }
    25% {
      color: rgba(255, 255, 255, 0.95);
    }
    50% {
      color: rgba(255, 255, 255, 0.9);
    }
    75% {
      color: white;
    }
    100% {
      color: rgba(255, 255, 255, 0.95);
    }
  }

  .login-button::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
    transition: left 0.5s ease;
  }

  .login-button:hover::before {
    left: 100%;
  }

  .login-button:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
  }

  .login-button:active {
    transform: translateY(0);
  }

  .login-tips {
    margin-top: 24px;
    animation: tipsSlideIn 0.8s ease-out 1s both;
  }

  @keyframes tipsSlideIn {
    0% {
      opacity: 0;
      transform: translateY(20px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .login-tips :deep(.el-divider__text) {
    background: rgba(255, 255, 255, 0.95);
    color: #667eea;
    font-weight: 500;
    animation: textColorShift 15s ease infinite;
  }

  /* 文字颜色动画 */
  @keyframes textColorShift {
    0% { color: #667eea; }
    25% { color: #764ba2; }
    50% { color: #f093fb; }
    75% { color: #667eea; }
    100% { color: #764ba2; }
  }

  .test-accounts {
    margin-top: 16px;
  }

  .account-item {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    font-size: 13px;
    cursor: pointer;
    padding: 8px 12px;
    border-radius: 8px;
    transition: all 0.3s ease;
    border: 1px solid transparent;
    background: rgba(255, 255, 255, 0.5);
    backdrop-filter: blur(10px);
  }

  .account-item:hover {
    background: rgba(102, 126, 234, 0.1);
    border-color: rgba(102, 126, 234, 0.2);
    transform: translateX(4px);
    box-shadow: 0 2px 8px rgba(102, 126, 234, 0.15);
    animation: accountHoverShift 15s ease infinite;
  }

  /* 测试账号悬停颜色动画 */
  @keyframes accountHoverShift {
    0% { 
      background: rgba(102, 126, 234, 0.1);
      border-color: rgba(102, 126, 234, 0.2);
      box-shadow: 0 2px 8px rgba(102, 126, 234, 0.15);
    }
    25% { 
      background: rgba(118, 75, 162, 0.1);
      border-color: rgba(118, 75, 162, 0.2);
      box-shadow: 0 2px 8px rgba(118, 75, 162, 0.15);
    }
    50% { 
      background: rgba(240, 147, 251, 0.1);
      border-color: rgba(240, 147, 251, 0.2);
      box-shadow: 0 2px 8px rgba(240, 147, 251, 0.15);
    }
    75% { 
      background: rgba(102, 126, 234, 0.1);
      border-color: rgba(102, 126, 234, 0.2);
      box-shadow: 0 2px 8px rgba(102, 126, 234, 0.15);
    }
    100% { 
      background: rgba(118, 75, 162, 0.1);
      border-color: rgba(118, 75, 162, 0.2);
      box-shadow: 0 2px 8px rgba(118, 75, 162, 0.15);
    }
  }

  .account-label {
    font-weight: 500;
    color: #667eea;
    min-width: 60px;
    animation: textColorShift 15s ease infinite;
  }

  .account-info {
    color: #7f8c8d;
    font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
    font-size: 12px;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .login-container {
      padding: 16px;
    }

    .login-card {
      padding: 32px 24px;
      margin: 0 8px;
    }

    .login-title {
      font-size: 24px;
    }

    .shape {
      display: none; /* 在移动设备上隐藏浮动图形以提升性能 */
    }

    .orb {
      filter: blur(20px); /* 减少模糊效果以提升性能 */
    }

    .orb-1,
    .orb-2 {
      width: 200px;
      height: 200px;
    }

    .orb-3 {
      width: 150px;
      height: 150px;
    }
  }

  @media (max-width: 480px) {
    .login-container {
      padding: 12px;
    }

    .login-card {
      padding: 24px 20px;
      margin: 0;
      border-radius: 16px;
    }

    .login-title {
      font-size: 22px;
    }

    .login-subtitle {
      font-size: 13px;
    }

    .account-item {
      padding: 6px 10px;
      font-size: 12px;
    }

    .account-label {
      min-width: 50px;
    }

    .account-info {
      font-size: 11px;
    }

    .bg-decoration {
      display: none; /* 在小屏幕上完全隐藏背景装饰 */
    }

    .login-container {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      background-size: 100% 100%;
      animation: none;
    }
  }
</style>

<style>
  /* 使用 Element Plus 原生消息样式 */
</style>
