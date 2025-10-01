<template>
  <div class="settings-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">系统设置</h2>
        <p class="page-description">管理系统配置、邮件设置、安全策略等系统参数</p>
      </div>
      <div class="header-right">
        <el-button type="primary" :icon="Check" @click="handleSaveAll" :loading="saving">
          保存所有设置
        </el-button>
        <el-button :icon="Refresh" @click="loadSettings">刷新</el-button>
      </div>
    </div>

    <!-- 设置内容 -->
    <div class="table-card">
      <el-tabs v-model="activeTab" type="border-card">
        <!-- 基础设置 -->
        <el-tab-pane label="基础设置" name="basic">
          <el-form
            ref="basicFormRef"
            :model="basicSettings"
            :rules="basicRules"
            label-width="120px"
            class="settings-form"
          >
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="系统名称" prop="system_name">
                  <el-input v-model="basicSettings.system_name" placeholder="请输入系统名称" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="系统版本" prop="system_version">
                  <el-input v-model="basicSettings.system_version" placeholder="请输入系统版本" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="公司名称" prop="company_name">
                  <el-input v-model="basicSettings.company_name" placeholder="请输入公司名称" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="联系电话" prop="contact_phone">
                  <el-input v-model="basicSettings.contact_phone" placeholder="请输入联系电话" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="联系邮箱" prop="contact_email">
                  <el-input v-model="basicSettings.contact_email" placeholder="请输入联系邮箱" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="网站地址" prop="website_url">
                  <el-input v-model="basicSettings.website_url" placeholder="请输入网站地址" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="系统描述" prop="system_description">
              <el-input
                v-model="basicSettings.system_description"
                type="textarea"
                :rows="3"
                placeholder="请输入系统描述"
              />
            </el-form-item>

            <el-form-item label="系统Logo" prop="logo_url">
              <div class="logo-upload">
                <el-upload
                  class="logo-uploader"
                  action="#"
                  :show-file-list="false"
                  :before-upload="handleLogoUpload"
                >
                  <img v-if="basicSettings.logo_url" :src="basicSettings.logo_url" class="logo" />
                  <el-icon v-else class="logo-uploader-icon"><Plus /></el-icon>
                </el-upload>
                <div class="logo-tips">
                  <p>建议尺寸：200x60px，支持 JPG、PNG 格式</p>
                </div>
              </div>
            </el-form-item>

            <div class="form-actions">
              <el-button type="primary" @click="handleSaveBasic" :loading="saving">
                保存基础设置
              </el-button>
            </div>
          </el-form>
        </el-tab-pane>

        <!-- 邮件设置 -->
        <el-tab-pane label="邮件设置" name="email">
          <el-form
            ref="emailFormRef"
            :model="emailSettings"
            :rules="emailRules"
            label-width="120px"
            class="settings-form"
          >
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="SMTP服务器" prop="smtp_host">
                  <el-input v-model="emailSettings.smtp_host" placeholder="请输入SMTP服务器地址" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="SMTP端口" prop="smtp_port">
                  <el-input-number
                    v-model="emailSettings.smtp_port"
                    :min="1"
                    :max="65535"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="发送邮箱" prop="smtp_username">
                  <el-input v-model="emailSettings.smtp_username" placeholder="请输入发送邮箱" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="邮箱密码" prop="smtp_password">
                  <el-input
                    v-model="emailSettings.smtp_password"
                    type="password"
                    placeholder="请输入邮箱密码或授权码"
                    show-password
                  />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="发送人名称" prop="from_name">
                  <el-input v-model="emailSettings.from_name" placeholder="请输入发送人名称" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="加密方式" prop="encryption">
                  <el-select v-model="emailSettings.encryption" style="width: 100%">
                    <el-option label="无加密" value="none" />
                    <el-option label="SSL" value="ssl" />
                    <el-option label="TLS" value="tls" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item>
              <el-checkbox v-model="emailSettings.enabled">启用邮件服务</el-checkbox>
            </el-form-item>

            <div class="form-actions">
              <el-button @click="handleTestEmail" :loading="testing">测试邮件发送</el-button>
              <el-button type="primary" @click="handleSaveEmail" :loading="saving">
                保存邮件设置
              </el-button>
            </div>
          </el-form>
        </el-tab-pane>

        <!-- 安全设置 -->
        <el-tab-pane label="安全设置" name="security">
          <el-form
            ref="securityFormRef"
            :model="securitySettings"
            :rules="securityRules"
            label-width="120px"
            class="settings-form"
          >
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="密码最小长度" prop="password_min_length">
                  <el-input-number
                    v-model="securitySettings.password_min_length"
                    :min="6"
                    :max="20"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="登录失败次数" prop="login_max_attempts">
                  <el-input-number
                    v-model="securitySettings.login_max_attempts"
                    :min="3"
                    :max="10"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="账户锁定时间" prop="account_lock_duration">
                  <el-input-number
                    v-model="securitySettings.account_lock_duration"
                    :min="5"
                    :max="1440"
                    style="width: 100%"
                  />
                  <div class="field-tip">单位：分钟</div>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="会话超时时间" prop="session_timeout">
                  <el-input-number
                    v-model="securitySettings.session_timeout"
                    :min="30"
                    :max="1440"
                    style="width: 100%"
                  />
                  <div class="field-tip">单位：分钟</div>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item>
              <el-checkbox v-model="securitySettings.password_complexity">
                启用密码复杂度检查
              </el-checkbox>
              <div class="field-tip">要求密码包含大小写字母、数字和特殊字符</div>
            </el-form-item>

            <el-form-item>
              <el-checkbox v-model="securitySettings.force_password_change">
                强制定期修改密码
              </el-checkbox>
              <div class="field-tip">用户需要定期修改密码</div>
            </el-form-item>

            <el-form-item>
              <el-checkbox v-model="securitySettings.enable_captcha">启用登录验证码</el-checkbox>
              <div class="field-tip">登录时需要输入验证码</div>
            </el-form-item>

            <el-form-item>
              <el-checkbox v-model="securitySettings.enable_two_factor">启用双因子认证</el-checkbox>
              <div class="field-tip">支持短信或邮箱验证码</div>
            </el-form-item>

            <div class="form-actions">
              <el-button type="primary" @click="handleSaveSecurity" :loading="saving">
                保存安全设置
              </el-button>
            </div>
          </el-form>
        </el-tab-pane>

        <!-- 存储设置 -->
        <el-tab-pane label="存储设置" name="storage">
          <el-form
            ref="storageFormRef"
            :model="storageSettings"
            :rules="storageRules"
            label-width="120px"
            class="settings-form"
          >
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="存储类型" prop="storage_type">
                  <el-select v-model="storageSettings.storage_type" style="width: 100%">
                    <el-option label="本地存储" value="local" />
                    <el-option label="阿里云OSS" value="aliyun" />
                    <el-option label="腾讯云COS" value="tencent" />
                    <el-option label="七牛云" value="qiniu" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="最大文件大小" prop="max_file_size">
                  <el-input-number
                    v-model="storageSettings.max_file_size"
                    :min="1"
                    :max="100"
                    style="width: 100%"
                  />
                  <div class="field-tip">单位：MB</div>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="允许的文件类型" prop="allowed_file_types">
              <el-input
                v-model="storageSettings.allowed_file_types"
                placeholder="请输入允许的文件扩展名，用逗号分隔"
              />
              <div class="field-tip">例如：jpg,png,gif,pdf,doc,docx</div>
            </el-form-item>

            <template v-if="storageSettings.storage_type !== 'local'">
              <el-row :gutter="20">
                <el-col :span="12">
                  <el-form-item label="Access Key" prop="access_key">
                    <el-input v-model="storageSettings.access_key" placeholder="请输入Access Key" />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="Secret Key" prop="secret_key">
                    <el-input
                      v-model="storageSettings.secret_key"
                      type="password"
                      placeholder="请输入Secret Key"
                      show-password
                    />
                  </el-form-item>
                </el-col>
              </el-row>

              <el-row :gutter="20">
                <el-col :span="12">
                  <el-form-item label="存储桶名称" prop="bucket_name">
                    <el-input
                      v-model="storageSettings.bucket_name"
                      placeholder="请输入存储桶名称"
                    />
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="访问域名" prop="domain">
                    <el-input v-model="storageSettings.domain" placeholder="请输入访问域名" />
                  </el-form-item>
                </el-col>
              </el-row>
            </template>

            <div class="form-actions">
              <el-button @click="handleTestStorage" :loading="testing">测试存储连接</el-button>
              <el-button type="primary" @click="handleSaveStorage" :loading="saving">
                保存存储设置
              </el-button>
            </div>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { Check, Refresh, Plus } from '@element-plus/icons-vue'
  import { settingsApi } from '@/mock/api'
  import type { SystemSettings } from '@/types'

  // 响应式数据
  const loading = ref(false)
  const saving = ref(false)
  const testing = ref(false)
  const activeTab = ref('basic')
  const basicFormRef = ref()
  const emailFormRef = ref()
  const securityFormRef = ref()
  const storageFormRef = ref()

  // 基础设置
  const basicSettings = reactive({
    system_name: '',
    system_version: '',
    company_name: '',
    contact_phone: '',
    contact_email: '',
    website_url: '',
    system_description: '',
    logo_url: '',
  })

  // 邮件设置
  const emailSettings = reactive({
    enabled: false,
    smtp_host: '',
    smtp_port: 587,
    smtp_username: '',
    smtp_password: '',
    from_name: '',
    encryption: 'tls',
  })

  // 安全设置
  const securitySettings = reactive({
    password_min_length: 8,
    password_complexity: true,
    login_max_attempts: 5,
    account_lock_duration: 30,
    session_timeout: 120,
    force_password_change: false,
    enable_captcha: true,
    enable_two_factor: false,
  })

  // 存储设置
  const storageSettings = reactive({
    storage_type: 'local',
    max_file_size: 10,
    allowed_file_types: 'jpg,png,gif,pdf,doc,docx,xls,xlsx',
    access_key: '',
    secret_key: '',
    bucket_name: '',
    domain: '',
  })

  // 表单验证规则
  const basicRules = {
    system_name: [{ required: true, message: '请输入系统名称', trigger: 'blur' }],
    system_version: [{ required: true, message: '请输入系统版本', trigger: 'blur' }],
    contact_email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }],
  }

  const emailRules = {
    smtp_host: [{ required: true, message: '请输入SMTP服务器地址', trigger: 'blur' }],
    smtp_port: [{ required: true, message: '请输入SMTP端口', trigger: 'blur' }],
    smtp_username: [
      { required: true, message: '请输入发送邮箱', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' },
    ],
    smtp_password: [{ required: true, message: '请输入邮箱密码', trigger: 'blur' }],
  }

  const securityRules = {
    password_min_length: [{ required: true, message: '请设置密码最小长度', trigger: 'blur' }],
    login_max_attempts: [{ required: true, message: '请设置登录失败次数', trigger: 'blur' }],
    account_lock_duration: [{ required: true, message: '请设置账户锁定时间', trigger: 'blur' }],
    session_timeout: [{ required: true, message: '请设置会话超时时间', trigger: 'blur' }],
  }

  const storageRules = {
    storage_type: [{ required: true, message: '请选择存储类型', trigger: 'change' }],
    max_file_size: [{ required: true, message: '请设置最大文件大小', trigger: 'blur' }],
    allowed_file_types: [{ required: true, message: '请设置允许的文件类型', trigger: 'blur' }],
  }

  // 加载系统设置
  const loadSettings = async () => {
    try {
      loading.value = true

      const response = await settingsApi.getSettings()

      if (response.code === 200) {
        const settings = response.data

        // 更新各个设置
        Object.assign(basicSettings, settings.basic || {})
        Object.assign(emailSettings, settings.email || {})
        Object.assign(securitySettings, settings.security || {})
        Object.assign(storageSettings, settings.storage || {})
      }
    } catch (error) {
      console.error('加载系统设置失败:', error)
      ElMessage.error('加载系统设置失败')
    } finally {
      loading.value = false
    }
  }

  // 保存基础设置
  const handleSaveBasic = async () => {
    try {
      await basicFormRef.value?.validate()

      saving.value = true

      const response = await settingsApi.updateBasicSettings(basicSettings)
      if (response.code === 200) {
        ElMessage.success('基础设置保存成功')
      }
    } catch (error) {
      console.error('保存基础设置失败:', error)
      ElMessage.error('保存失败')
    } finally {
      saving.value = false
    }
  }

  // 保存邮件设置
  const handleSaveEmail = async () => {
    try {
      await emailFormRef.value?.validate()

      saving.value = true

      const response = await settingsApi.updateEmailSettings(emailSettings)
      if (response.code === 200) {
        ElMessage.success('邮件设置保存成功')
      }
    } catch (error) {
      console.error('保存邮件设置失败:', error)
      ElMessage.error('保存失败')
    } finally {
      saving.value = false
    }
  }

  // 保存安全设置
  const handleSaveSecurity = async () => {
    try {
      await securityFormRef.value?.validate()

      saving.value = true

      const response = await settingsApi.updateSecuritySettings(securitySettings)
      if (response.code === 200) {
        ElMessage.success('安全设置保存成功')
      }
    } catch (error) {
      console.error('保存安全设置失败:', error)
      ElMessage.error('保存失败')
    } finally {
      saving.value = false
    }
  }

  // 保存存储设置
  const handleSaveStorage = async () => {
    try {
      await storageFormRef.value?.validate()

      saving.value = true

      const response = await settingsApi.updateStorageSettings(storageSettings)
      if (response.code === 200) {
        ElMessage.success('存储设置保存成功')
      }
    } catch (error) {
      console.error('保存存储设置失败:', error)
      ElMessage.error('保存失败')
    } finally {
      saving.value = false
    }
  }

  // 保存所有设置
  const handleSaveAll = async () => {
    try {
      saving.value = true

      const allSettings = {
        basic: basicSettings,
        email: emailSettings,
        security: securitySettings,
        storage: storageSettings,
      }

      // 分别保存各个模块的设置
      await settingsApi.updateBasicSettings(allSettings.basic)
      await settingsApi.updateEmailSettings(allSettings.email)
      await settingsApi.updateSecuritySettings(allSettings.security)
      const response = await settingsApi.updateStorageSettings(allSettings.storage)

      if (response.code === 200) {
        ElMessage.success('所有设置保存成功')
      }
    } catch (error) {
      console.error('保存所有设置失败:', error)
      ElMessage.error('保存失败')
    } finally {
      saving.value = false
    }
  }

  // 测试邮件发送
  const handleTestEmail = async () => {
    try {
      await emailFormRef.value?.validate()

      testing.value = true

      // 模拟邮件测试
      const response = { code: 200, message: '邮件发送成功' }

      if (response.code === 200) {
        ElMessage.success('邮件发送成功')
      }
    } catch (error) {
      console.error('测试邮件发送失败:', error)
      ElMessage.error('测试邮件发送失败')
    } finally {
      testing.value = false
    }
  }

  // 测试存储连接
  const handleTestStorage = async () => {
    try {
      await storageFormRef.value?.validate()

      testing.value = true

      // 模拟存储测试
      const response = { code: 200, message: '存储连接成功' }

      if (response.code === 200) {
        ElMessage.success('存储连接成功')
      }
    } catch (error) {
      console.error('存储连接测试失败:', error)
      ElMessage.error('存储连接测试失败')
    } finally {
      testing.value = false
    }
  }

  // 处理Logo上传
  const handleLogoUpload = (file: File) => {
    const isImage = file.type.startsWith('image/')
    const isLt2M = file.size / 1024 / 1024 < 2

    if (!isImage) {
      ElMessage.error('只能上传图片文件！')
      return false
    }
    if (!isLt2M) {
      ElMessage.error('上传图片大小不能超过 2MB！')
      return false
    }

    // 模拟上传
    const reader = new FileReader()
    reader.onload = e => {
      basicSettings.logo_url = e.target?.result as string
    }
    reader.readAsDataURL(file)

    return false // 阻止自动上传
  }

  // 组件挂载时加载数据
  onMounted(() => {
    loadSettings()
  })
</script>

<style scoped>
  .settings-container {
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

  .settings-card {
    border-radius: 8px;
  }

  .settings-form {
    padding: 20px;
  }

  .form-actions {
    margin-top: 30px;
    padding-top: 20px;
    border-top: 1px solid #ebeef5;
    text-align: right;
  }

  .field-tip {
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
  }

  .logo-upload {
    display: flex;
    align-items: flex-start;
    gap: 20px;
  }

  .logo-uploader {
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: border-color 0.3s;
  }

  .logo-uploader:hover {
    border-color: #409eff;
  }

  .logo-uploader-icon {
    font-size: 28px;
    color: #8c939d;
    width: 120px;
    height: 60px;
    line-height: 60px;
    text-align: center;
  }

  .logo {
    width: 120px;
    height: 60px;
    display: block;
    object-fit: contain;
  }

  .logo-tips {
    flex: 1;
  }

  .logo-tips p {
    margin: 0;
    font-size: 12px;
    color: #909399;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .settings-container {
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

    .settings-form {
      padding: 15px;
    }

    .logo-upload {
      flex-direction: column;
      gap: 12px;
    }

    .form-actions {
      text-align: center;
    }
  }
</style>
