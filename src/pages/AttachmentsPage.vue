<template>
  <div class="attachments-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">附件管理</h2>
        <p class="page-description">管理系统中的所有文件附件，支持上传、预览、下载和删除</p>
      </div>
      <div class="header-right">
        <el-button type="primary" :icon="Upload" @click="handleUpload">上传文件</el-button>
        <el-button :icon="Refresh" @click="loadAttachments">刷新</el-button>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div class="search-card">
      <el-form :model="searchForm" :inline="true" class="search-form">
        <el-form-item label="文件名">
          <el-input
            v-model="searchForm.filename"
            placeholder="请输入文件名"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="文件类型">
          <el-select
            v-model="searchForm.file_type"
            placeholder="请选择文件类型"
            clearable
            style="width: 150px"
          >
            <el-option label="图片" value="image" />
            <el-option label="文档" value="document" />
            <el-option label="视频" value="video" />
            <el-option label="音频" value="audio" />
            <el-option label="压缩包" value="archive" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="上传者">
          <el-input
            v-model="searchForm.uploaded_by"
            placeholder="请输入上传者"
            clearable
            style="width: 150px"
          />
        </el-form-item>
        <el-form-item label="文件大小">
          <el-select
            v-model="searchForm.size_range"
            placeholder="请选择大小范围"
            clearable
            style="width: 150px"
          >
            <el-option label="小于1MB" value="small" />
            <el-option label="1MB-10MB" value="medium" />
            <el-option label="10MB-100MB" value="large" />
            <el-option label="大于100MB" value="huge" />
          </el-select>
        </el-form-item>
        <el-form-item label="上传时间">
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

    <!-- 视图切换 -->
    <div class="table-card">
      <div class="view-header">
        <div class="view-controls">
          <el-radio-group v-model="viewMode" @change="handleViewModeChange">
            <el-radio-button label="list">
              <el-icon><List /></el-icon>
              列表视图
            </el-radio-button>
            <el-radio-button label="grid">
              <el-icon><Grid /></el-icon>
              网格视图
            </el-radio-button>
          </el-radio-group>
        </div>
        <div class="batch-actions" v-if="selectedAttachments.length > 0">
          <span class="selected-count">已选择 {{ selectedAttachments.length }} 个文件</span>
          <el-button type="danger" size="small" :icon="Delete" @click="handleBatchDelete">
            批量删除
          </el-button>
        </div>
      </div>

      <!-- 列表视图 -->
      <div v-if="viewMode === 'list'">
        <el-table
          v-loading="loading"
          :data="attachmentList"
          stripe
          style="width: 100%"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" />

          <el-table-column label="预览" width="80">
            <template #default="{ row }">
              <div class="file-preview">
                <el-image
                  v-if="isImage(row.file_type)"
                  :src="row.url"
                  :preview-src-list="[row.url]"
                  fit="cover"
                  class="preview-image"
                />
                <el-icon v-else class="file-icon" :class="getFileIconClass(row.file_type)">
                  <component :is="getFileIcon(row.file_type)" />
                </el-icon>
              </div>
            </template>
          </el-table-column>

          <el-table-column
            prop="original_name"
            label="文件名"
            min-width="200"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <div class="file-info">
                <div class="file-name">{{ row.original_name }}</div>
                <div class="file-meta">
                  {{ formatFileSize(row.size) }} · {{ getFileTypeName(row.file_type) }}
                </div>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="uploaded_by" label="上传者" width="120" />

          <el-table-column prop="created_at" label="上传时间" width="180">
            <template #default="{ row }">
              {{ formatDate(row.created_at) }}
            </template>
          </el-table-column>

          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" size="small" :icon="View" @click="handlePreview(row)">
                预览
              </el-button>
              <el-button type="success" size="small" :icon="Download" @click="handleDownload(row)">
                下载
              </el-button>
              <el-button type="danger" size="small" :icon="Delete" @click="handleDelete(row)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 网格视图 -->
      <div v-else class="grid-view">
        <div class="grid-container">
          <div
            v-for="attachment in attachmentList"
            :key="attachment.id"
            class="grid-item"
            :class="{ selected: selectedAttachments.includes(attachment.id) }"
            @click="handleGridItemClick(attachment)"
          >
            <div class="grid-item-content">
              <div class="grid-preview">
                <el-image
                  v-if="isImage((attachment as any).file_type || attachment.mime_type)"
                  :src="(attachment as any).url || attachment.file_path"
                  fit="cover"
                  class="grid-image"
                />
                <div v-else class="grid-file-icon">
                  <el-icon
                    :class="getFileIconClass((attachment as any).file_type || attachment.mime_type)"
                  >
                    <component
                      :is="getFileIcon((attachment as any).file_type || attachment.mime_type)"
                    />
                  </el-icon>
                </div>
              </div>
              <div class="grid-info">
                <div class="grid-filename" :title="attachment.original_name">
                  {{ attachment.original_name }}
                </div>
                <div class="grid-meta">
                  <span>
                    {{ formatFileSize((attachment as any).size || attachment.file_size) }}
                  </span>
                  <span>{{ formatDate(attachment.created_at) }}</span>
                </div>
              </div>
              <div class="grid-actions">
                <el-button
                  type="primary"
                  size="small"
                  :icon="View"
                  @click.stop="handlePreview(attachment)"
                />
                <el-button
                  type="success"
                  size="small"
                  :icon="Download"
                  @click.stop="handleDownload(attachment)"
                />
                <el-button
                  type="danger"
                  size="small"
                  :icon="Delete"
                  @click.stop="handleDelete(attachment)"
                />
              </div>
            </div>
            <div class="grid-checkbox">
              <el-checkbox
                :model-value="selectedAttachments.includes(attachment.id)"
                @change="handleGridCheckboxChange(attachment.id, $event)"
                @click.stop
              />
            </div>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.size"
          :page-sizes="[12, 24, 48, 96]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 上传对话框 -->
    <el-dialog
      v-model="uploadDialogVisible"
      title="上传文件"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-upload
        ref="uploadRef"
        class="upload-demo"
        drag
        multiple
        :auto-upload="false"
        :on-change="handleFileChange"
        :on-remove="handleFileRemove"
        :before-upload="beforeUpload"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">
          将文件拖到此处，或
          <em>点击上传</em>
        </div>
        <template #tip>
          <div class="el-upload__tip">支持多文件上传，单个文件大小不超过100MB</div>
        </template>
      </el-upload>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="uploadDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleConfirmUpload" :loading="uploading">
            确认上传
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 预览对话框 -->
    <el-dialog
      v-model="previewDialogVisible"
      :title="currentAttachment?.original_name"
      width="80%"
      :close-on-click-modal="false"
    >
      <div class="preview-content" v-if="currentAttachment">
        <el-image
          v-if="isImage((currentAttachment as any).file_type || currentAttachment.mime_type)"
          :src="(currentAttachment as any).url || currentAttachment.file_path"
          fit="contain"
          class="preview-image-large"
        />
        <div v-else class="preview-file-info">
          <div class="preview-icon">
            <el-icon
              :class="
                getFileIconClass(
                  (currentAttachment as any).file_type || currentAttachment.mime_type
                )
              "
            >
              <component
                :is="
                  getFileIcon((currentAttachment as any).file_type || currentAttachment.mime_type)
                "
              />
            </el-icon>
          </div>
          <div class="preview-details">
            <h3>{{ currentAttachment.original_name }}</h3>
            <p>
              文件类型:
              {{
                getFileTypeName((currentAttachment as any).file_type || currentAttachment.mime_type)
              }}
            </p>
            <p>
              文件大小:
              {{ formatFileSize((currentAttachment as any).size || currentAttachment.file_size) }}
            </p>
            <p>上传者: {{ (currentAttachment as any).uploaded_by || '未知' }}</p>
            <p>上传时间: {{ formatDate(currentAttachment.created_at) }}</p>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="previewDialogVisible = false">关闭</el-button>
          <el-button type="primary" @click="handleDownload(currentAttachment!)">下载文件</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import {
    Search,
    Refresh,
    Upload,
    View,
    Download,
    Delete,
    List,
    Grid,
    Document,
    Picture,
    VideoPlay,
    // Headphone,
    Files,
    UploadFilled,
  } from '@element-plus/icons-vue'
  import { attachmentApi } from '@/mock/api'
  import type { Attachment, PaginationParams } from '@/types'

  // 响应式数据
  const loading = ref(false)
  const uploading = ref(false)
  const attachmentList = ref<Attachment[]>([])
  const selectedAttachments = ref<string[]>([])
  const uploadDialogVisible = ref(false)
  const previewDialogVisible = ref(false)
  const currentAttachment = ref<Attachment | null>(null)
  const viewMode = ref<'list' | 'grid'>('list')
  const uploadRef = ref()

  // 搜索表单
  const searchForm = reactive({
    filename: '',
    file_type: '',
    uploaded_by: '',
    size_range: '',
    dateRange: null as [string, string] | null,
  })

  // 分页参数
  const pagination = reactive({
    page: 1,
    size: 24,
    total: 0,
  })

  // 判断是否为图片
  const isImage = (fileType: string) => {
    return fileType === 'image'
  }

  // 获取文件图标
  const getFileIcon = (fileType: string) => {
    const iconMap: Record<string, any> = {
      image: Picture,
      document: Document,
      video: VideoPlay,
      audio: VideoPlay, // 使用VideoPlay替代Headphone
      archive: Files,
      other: Document,
    }
    return iconMap[fileType] || Document
  }

  // 获取文件图标样式类
  const getFileIconClass = (fileType: string) => {
    const classMap: Record<string, string> = {
      image: 'file-icon-image',
      document: 'file-icon-document',
      video: 'file-icon-video',
      audio: 'file-icon-audio',
      archive: 'file-icon-archive',
      other: 'file-icon-other',
    }
    return classMap[fileType] || 'file-icon-other'
  }

  // 获取文件类型名称
  const getFileTypeName = (fileType: string) => {
    const nameMap: Record<string, string> = {
      image: '图片',
      document: '文档',
      video: '视频',
      audio: '音频',
      archive: '压缩包',
      other: '其他',
    }
    return nameMap[fileType] || '未知'
  }

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'

    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('zh-CN')
  }

  // 加载附件列表
  const loadAttachments = async () => {
    try {
      loading.value = true

      const params: PaginationParams & typeof searchForm = {
        page: pagination.page,
        pageSize: pagination.size,
        ...searchForm,
      }

      // 处理日期范围
      if (searchForm.dateRange && searchForm.dateRange.length === 2) {
        (params as any).start_time = searchForm.dateRange[0]
        ;(params as any).end_time = searchForm.dateRange[1]
      }

      const response = await attachmentApi.getAttachments(params)

      if (response.code === 200) {
        attachmentList.value = response.data.attachments
        pagination.total = response.data.total
      }
    } catch (error) {
      console.error('加载附件列表失败:', error)
      ElMessage.error('加载附件列表失败')
    } finally {
      loading.value = false
    }
  }

  // 搜索
  const handleSearch = () => {
    pagination.page = 1
    loadAttachments()
  }

  // 重置搜索
  const handleReset = () => {
    Object.assign(searchForm, {
      filename: '',
      file_type: '',
      uploaded_by: '',
      size_range: '',
      dateRange: null,
    })
    pagination.page = 1
    loadAttachments()
  }

  // 视图模式切换
  const handleViewModeChange = () => {
    selectedAttachments.value = []
  }

  // 分页处理
  const handleSizeChange = (size: number) => {
    pagination.size = size
    pagination.page = 1
    loadAttachments()
  }

  const handleCurrentChange = (page: number) => {
    pagination.page = page
    loadAttachments()
  }

  // 选择处理
  const handleSelectionChange = (selection: Attachment[]) => {
    selectedAttachments.value = selection.map(item => item.id)
  }

  const handleGridItemClick = (attachment: Attachment) => {
    const index = selectedAttachments.value.indexOf(attachment.id)
    if (index > -1) {
      selectedAttachments.value.splice(index, 1)
    } else {
      selectedAttachments.value.push(attachment.id)
    }
  }

  const handleGridCheckboxChange = (id: string, checked: boolean) => {
    if (checked) {
      if (!selectedAttachments.value.includes(id)) {
        selectedAttachments.value.push(id)
      }
    } else {
      const index = selectedAttachments.value.indexOf(id)
      if (index > -1) {
        selectedAttachments.value.splice(index, 1)
      }
    }
  }

  // 上传处理
  const handleUpload = () => {
    uploadDialogVisible.value = true
  }

  const handleFileChange = (file: any, fileList: any[]) => {
    console.log('文件变化:', file, fileList)
  }

  const handleFileRemove = (file: any, fileList: any[]) => {
    console.log('文件移除:', file, fileList)
  }

  const beforeUpload = (file: File) => {
    const isLt100M = file.size / 1024 / 1024 < 100
    if (!isLt100M) {
      ElMessage.error('文件大小不能超过100MB!')
    }
    return isLt100M
  }

  const handleConfirmUpload = async () => {
    try {
      uploading.value = true

      const fileList = uploadRef.value?.uploadFiles || []
      if (fileList.length === 0) {
        ElMessage.warning('请选择要上传的文件')
        return
      }

      // 模拟上传
      for (const file of fileList) {
        const formData = new FormData()
        formData.append('file', file.raw)

        const response = await attachmentApi.uploadAttachment(formData)
        if (response.code !== 200) {
          throw new Error(`上传文件 ${file.name} 失败`)
        }
      }

      ElMessage.success('文件上传成功')
      uploadDialogVisible.value = false
      uploadRef.value?.clearFiles()
      loadAttachments()
    } catch (error) {
      console.error('上传文件失败:', error)
      ElMessage.error('上传文件失败')
    } finally {
      uploading.value = false
    }
  }

  // 预览
  const handlePreview = (attachment: Attachment) => {
    currentAttachment.value = attachment
    previewDialogVisible.value = true
  }

  // 下载
  const handleDownload = (attachment: Attachment) => {
    // 创建下载链接
    const link = document.createElement('a')
    link.href = (attachment as any).url || attachment.file_path
    link.download = attachment.original_name
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    ElMessage.success('开始下载文件')
  }

  // 删除
  const handleDelete = async (attachment: Attachment) => {
    try {
      await ElMessageBox.confirm(`确定要删除文件 "${attachment.original_name}" 吗？`, '确认删除', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const response = await attachmentApi.deleteAttachment(attachment.id)

      if (response.code === 200) {
        ElMessage.success('删除成功')
        loadAttachments()
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除附件失败:', error)
        ElMessage.error('删除失败')
      }
    }
  }

  // 批量删除
  const handleBatchDelete = async () => {
    try {
      await ElMessageBox.confirm(
        `确定要删除选中的 ${selectedAttachments.value.length} 个文件吗？`,
        '确认批量删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )

      const response = await attachmentApi.batchDeleteAttachments(selectedAttachments.value)

      if (response.code === 200) {
        ElMessage.success('批量删除成功')
        selectedAttachments.value = []
        loadAttachments()
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('批量删除附件失败:', error)
        ElMessage.error('批量删除失败')
      }
    }
  }

  // 组件挂载时加载数据
  onMounted(() => {
    loadAttachments()
  })
</script>

<style scoped>
  .attachments-container {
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

  .view-card {
    border-radius: 8px;
  }

  .view-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }

  .batch-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .selected-count {
    color: #409eff;
    font-size: 14px;
  }

  .file-preview {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .preview-image {
    width: 40px;
    height: 40px;
    border-radius: 4px;
  }

  .file-icon {
    font-size: 24px;
  }

  .file-icon-image {
    color: #67c23a;
  }
  .file-icon-document {
    color: #409eff;
  }
  .file-icon-video {
    color: #e6a23c;
  }
  .file-icon-audio {
    color: #f56c6c;
  }
  .file-icon-archive {
    color: #909399;
  }
  .file-icon-other {
    color: #909399;
  }

  .file-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .file-name {
    font-weight: 500;
    color: #303133;
  }

  .file-meta {
    font-size: 12px;
    color: #909399;
  }

  .grid-view {
    min-height: 400px;
  }

  .grid-container {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
    margin-bottom: 20px;
  }

  .grid-item {
    position: relative;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    overflow: hidden;
    cursor: pointer;
    transition: all 0.3s;
  }

  .grid-item:hover {
    border-color: #409eff;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  }

  .grid-item.selected {
    border-color: #409eff;
    background-color: #f0f9ff;
  }

  .grid-item-content {
    padding: 12px;
  }

  .grid-preview {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 120px;
    background-color: #f5f7fa;
    border-radius: 4px;
    margin-bottom: 12px;
  }

  .grid-image {
    width: 100%;
    height: 100%;
    border-radius: 4px;
  }

  .grid-file-icon {
    font-size: 48px;
  }

  .grid-info {
    margin-bottom: 12px;
  }

  .grid-filename {
    font-weight: 500;
    color: #303133;
    margin-bottom: 4px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .grid-meta {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: #909399;
  }

  .grid-actions {
    display: flex;
    justify-content: center;
    gap: 8px;
  }

  .grid-checkbox {
    position: absolute;
    top: 8px;
    right: 8px;
  }

  .pagination-wrapper {
    display: flex;
    justify-content: center;
    margin-top: 20px;
  }

  .upload-demo {
    width: 100%;
  }

  .preview-content {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 400px;
  }

  .preview-image-large {
    max-width: 100%;
    max-height: 600px;
  }

  .preview-file-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
  }

  .preview-icon {
    font-size: 80px;
  }

  .preview-details {
    text-align: center;
  }

  .preview-details h3 {
    margin: 0 0 16px 0;
    color: #303133;
  }

  .preview-details p {
    margin: 8px 0;
    color: #606266;
  }

  .dialog-footer {
    text-align: right;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .attachments-container {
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

    .view-header {
      flex-direction: column;
      gap: 16px;
      align-items: stretch;
    }

    .grid-container {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
    }
  }
</style>
