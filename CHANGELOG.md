# CHANGELOG

## [1.1.0] 2026.12.10

- perf: 每个组件改为显式导入`navie-ui`组件，不再依赖自动导入插件
- feat: 新增各个文件类型预览组件在src为`null`、`undefined`或空白字符串时发送`error`事件
- feat(AudioViewer): 新增`coverSize`属性，删除废弃的`coverHeight`属性
- feat(AudioViewer): 新增`preload`属性，用来向`audio`标签传入`preload`属性
- feat(AudioViewer): 新增`crossorigin`属性，用来向`audio`标签传入`crossorigin`属性
- perf(AudioViewer): 没有传入封面图片时的封面图标尺寸改为之前的一半
- fix(AudioViewer): 修正暂停操作时封面动画旋转角度清零问题
- perf(AudioViewer): 没有传入标题时，标题元素不再渲染
- perf(DxfViewer): 优化内部实现
- perf(ImageViewer): 优化内部实现
- perf(OfficeViewer): 优化内部实现，去除默认文件名
- perf(PdfViewer): 优化内部实现，去除默认文件名
- perf(PdfViewer): `id`属性默认值修改为`only-office-pdf-editor`
- perf(ModelViewer): 优化内部实现
- feat(ErrorViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，之前该属性固定为`500`，现在默认为`error`
- fix(ErrorViewer): 修复之前`src`属性如果传入脚本代码会被执行的漏洞
- fix(UnknownViewer): 修复之前`src`属性如果传入脚本代码会被执行的漏洞
- feat(UnknownViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，之前该属性固定为`403`，现在默认为`warning`
- refactor(VideoViewer): 使用`@videojs/html`重新实现
- fix(JsonViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- fix(TextViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- fix(MarkdownViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- fix(FileList): 优化内部实现
- fix(FilePreview): 优化内部实现
- fix(FileViewer): 优化内部实现