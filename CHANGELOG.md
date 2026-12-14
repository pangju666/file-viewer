# CHANGELOG

## [2.0.0] 2026.12.10

- refactor: 将各个文件格式的预览依赖包改成`动态import`，相关依赖改为可选的`peerDependencies`
- perf: 每个组件改为显式导入`navie-ui`组件，不再依赖自动导入插件
- feat: 新增各个文件类型预览组件在src为`null`、`undefined`或空白字符串时发送`error`事件
- fix(AudioViewer): 修正暂停操作时封面动画旋转角度清零问题
- refactor(AudioViewer): 新增`coverSize`属性，删除废弃的`coverHeight`属性
- refactor(AudioViewer): 删除`controls`属性
- refactor(VideoViewer): `src`属性类型改为`UrlWithMimeType | string`类型，支持传入`mime-type`
- perf(AudioViewer): 没有传入标题时，标题元素不再渲染
- perf(AudioViewer): 将`coverFallbackIcon`属性的默认值更换为`ionicons5`的`MusicalNote`图标
- perf(AudioViewer): 当`@videojs/html`包加载成功时，使用`audio-player`来加载音频，否则使用`audio`标签
- feat(AudioViewer): 新增`preload`属性，用来向`audio`标签传入`preload`属性
- feat(AudioViewer): 新增`crossorigin`属性，用来向`audio`标签传入`crossorigin`属性
- feat(AudioViewer): 新增`loop`属性，用来向`audio`标签传入`loop`属性
- feat(AudioViewer): 新增`muted`属性，用来向`audio`标签传入`muted`属性
- feat(AudioViewer): 新增`language`属性，用来指定`@videojs/html`的国际化属性
- feat(AudioViewer): 新增支持`m3u8`格式的音频
- feat(AudioViewer): 新增`coverPlaceholderIcon`属性，表示封面加载时的占位图标
- refactor(VideoViewer): 使用`@videojs/html`重写视频预览组件
- refactor(VideoViewer): 删除`playerOptions`属性
- perf(VideoViewer): 当`@videojs/html`包加载成功时，使用`video-player`来加载视频，否则使用`video`标签
- feat(VideoViewer): 新增`loop`属性，用来向`video`标签传入`loop`属性
- feat(VideoViewer): 新增`muted`属性，用来向`video`标签传入`muted`属性
- feat(VideoViewer): 新增`language`属性，用来指定`@videojs/html`的国际化属性
- feat(VideoViewer): 新增`preload`属性，用来向`video`标签传入`preload`属性
- feat(VideoViewer): 新增`crossorigin`属性，用来向`video`标签传入`crossorigin`属性
- feat(VideoViewer): 新增`autoplay`属性，用来向`video`标签传入`autoplay`属性
- feat(VideoViewer): 新增`subtitles`属性，用来定义视频字幕
- feat(VideoViewer): 新增`title`属性，用来定义视频标题
- perf(ImageViewer): 当`viewerjs`包加载成功时，使用`viewerjs`来预览图像，否则使用`navie-ui`的`NImagePreview`组件
- fix(DxfViewer): 修复图层列表高度和滚动条高度不一致问题
- refactor(DxfViewer): `src`属性类型改为`UrlWithFileEncoding | string`类型，支持传入`fileEncoding`
- refactor(DxfViewer): `dxfViewerOptions`属性更名为`viewerOptions`
- perf(DxfViewer): 当`dxf-viewer`包加载失败时，不渲染任何内容
- perf(DxfViewer): 当`three`包加载失败时，不设置画布背景颜色，使用`dxf-viewer`的默认配置
- perf(DxfViewer): 去除`dxfViewerOptions`中的`fileEncoding`属性
- perf(DxfViewer): 去除进度条的圆角
- feat(DxfViewer): 新增`progressBarHeight`属性，表示加载进度条高度
- feat(DxfViewer): 新增`showAllLayers`属性，表示强制显示全部图层
- feat(DxfViewer): 新增`workerFactory`属性，用来向`dxf-viewer`的`Load`函数传递参数
- refactor(ModelViewer): `src`属性类型改为`ModelUrl | string`类型，支持传入`mime-type`和`extension`
- refactor(ModelViewer): `babylonViewerAttributes`属性更名为`viewerAttributes`，并参照官方文档补全类型定义
- feat(ModelViewer): 新增`showToolBar`属性，表示是否显示工具栏
- perf(ModelViewer): 当`@babylonjs/viewer`包加载失败时，不渲染任何内容
- perf(ModelViewer): 当`@babylonjs/core`和`@babylonjs/loaders`包加载失败时，尝试加载`@babylonjs/lite`包（仅支持`glb`、`gltf`类型和`WebGPU`引擎）
- perf(ModelViewer): 如果模型类型不为`glb`或`gltf`且`@babylonjs/core`和`@babylonjs/loaders`包加载失败时，不渲染任何内容
- perf(ModelViewer): 当`@babylonjs/core`和`@babylonjs/loaders`包加载失败时，`viewerAttributes.engine`属性强制为`WebGPU`

- fix(MarkdownViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- refactor(MarkdownViewer): `mdPreviewProps`属性更名为`viewerProps`

- fix(JsonViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- refactor(MarkdownViewer): `jsonViewerProps`属性更名为`viewerProps`



- fix(TextViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题




- perf(OfficeViewer): 优化内部实现，去除默认文件名
- perf(PdfViewer): 优化内部实现，去除默认文件名
- perf(PdfViewer): `id`属性默认值修改为`only-office-pdf-editor`

- feat(ErrorViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，之前该属性固定为`500`，现在默认为`error`
- fix(ErrorViewer): 修复之前`src`属性如果传入脚本代码会被执行的漏洞
- fix(UnknownViewer): 修复之前`src`属性如果传入脚本代码会被执行的漏洞
- feat(UnknownViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，之前该属性固定为`403`，现在默认为`warning`

- fix(FileList): 优化内部实现
- fix(FilePreview): 优化内部实现
- fix(FileViewer): 优化内部实现